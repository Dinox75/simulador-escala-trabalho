"""Static PWA contract and backup validation in an isolated Chrome profile."""

from __future__ import annotations

import html
import json
import os
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import pytest


DEMO = Path(__file__).resolve().parents[1] / "docs" / "demo"


def test_public_site_has_distinct_indexable_entry_and_small_product_images() -> None:
    docs = DEMO.parent
    entry = (docs / "index.html").read_text(encoding="utf-8")
    gateway = (DEMO / "index.html").read_text(encoding="utf-8")
    assert 'href="https://dinox75.github.io/simulador-escala-trabalho/"' in entry
    assert 'href="demo/simulador.html"' in entry
    assert 'content="noindex,follow"' in gateway
    assert '<h1' in entry and 'og:image' in entry
    for name in ("previa-calendario.webp", "compartilhar.webp"):
        image = docs / "assets" / name
        assert image.read_bytes().startswith(b"RIFF")
        assert image.stat().st_size < 300_000
    sitemap = ET.parse(docs / "sitemap.xml")
    locations = [node.text for node in sitemap.findall(".//{*}loc")]
    assert len(locations) == 6
    assert "https://dinox75.github.io/simulador-escala-trabalho/" in locations
    assert all("simulador.html" not in url and "relatorio.html" not in url for url in locations)


def test_manifest_is_scoped_to_demo_and_has_real_png_icons() -> None:
    manifest = json.loads((DEMO / "manifest.webmanifest").read_text(encoding="utf-8"))
    for base in (
        "https://dinox75.github.io/simulador-escala-trabalho/demo/",
        "http://127.0.0.1:5500/docs/demo/",
    ):
        manifest_url = urljoin(base, "manifest.webmanifest")
        assert urljoin(manifest_url, manifest["start_url"]) == urljoin(base, "simulador.html")
        assert urljoin(manifest_url, manifest["scope"]) == base
    assert manifest["display"] == "standalone"
    assert manifest["id"] == "./simulador.html"
    assert manifest["start_url"] == "./simulador.html"
    assert manifest["scope"] == "./"
    assert {icon["src"] for icon in manifest["icons"]} == {
        "icons/icon-v5-192.png", "icons/icon-v5-512.png",
        "icons/icon-maskable-v5-192.png", "icons/icon-maskable-v5-512.png",
    }
    for icon in manifest["icons"]:
        width, height = map(int, icon["sizes"].split("x"))
        content = (DEMO / icon["src"]).read_bytes()
        assert content[:8] == b"\x89PNG\r\n\x1a\n"
        assert (int.from_bytes(content[16:20], "big"), int.from_bytes(content[20:24], "big")) == (width, height)
    assert {icon["sizes"] for icon in manifest["icons"]} == {"192x192", "512x512"}
    assert [icon["purpose"] for icon in manifest["icons"]] == ["any", "any", "maskable", "maskable"]
    assert (DEMO / "icons/escala-v5-3d-source.svg").is_file()
    assert (DEMO / "icons/escala-v5-3d-maskable-source.svg").is_file()
    assert all((DEMO / f"icons/{name}-{size}.png").is_file()
               for name in ("icon-v2", "icon-maskable-v2") for size in (192, 512))


def test_every_demo_page_has_only_local_runtime_assets_in_precache() -> None:
    worker = (DEMO / "sw.js").read_text(encoding="utf-8")
    shell = worker.split("const SHELL = [", 1)[1].split("];", 1)[0]
    precached = set(re.findall(r'"([^"]+)"', shell))
    assert {"./", "simulador.html", "comparador.html", "relatorio.html", "dados.html"} <= precached
    for page in DEMO.glob("*.html"):
        source = page.read_text(encoding="utf-8")
        assert page.name in precached
        assert 'href="manifest.webmanifest"' in source
        assert 'href="icons/icon-v5-192.png"' in source
        assert 'icon-v2-' not in source
        assert 'src="pwa.js"' in source
        for resource in re.findall(r'<script[^>]+src="([^"]+)"', source):
            assert not resource.startswith("http")
            path = urlsplit(resource).path
            assert not urlsplit(resource).netloc, resource
            assert (DEMO / path).is_file(), resource
            assert path in precached, resource
        for resource in re.findall(r'<link[^>]+(?:rel="stylesheet"|rel="manifest"|rel="icon"|rel="apple-touch-icon")[^>]+href="([^"]+)"', source):
            assert not resource.startswith("http")
            path = urlsplit(resource).path
            assert not urlsplit(resource).netloc, resource
            assert (DEMO / path).is_file(), resource
            assert path in precached, resource
    install = worker.split('self.addEventListener("install"', 1)[1].split('self.addEventListener("message"', 1)[0]
    assert "skipWaiting" not in install
    assert 'event.data?.type === "SKIP_WAITING"' in worker
    assert "event.waitUntil(self.skipWaiting())" in worker
    assert "url.origin !== self.location.origin" in worker


def test_backup_core_accepts_valid_scales_and_rejects_bad_data_in_chrome() -> None:
    if os.environ.get("CI") and not os.environ.get("SIMULADOR_BROWSER"):
        pytest.skip("Defina SIMULADOR_BROWSER para executar Chrome headless no CI.")
    browser = os.environ.get("SIMULADOR_BROWSER") or r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    if not Path(browser).is_file():
        pytest.skip("Chrome não encontrado; defina SIMULADOR_BROWSER para testar o backup.")
    runner = Path(__file__).parent / "browser" / "backup-core.html"
    with tempfile.TemporaryDirectory(prefix="simulador-backup-chrome-", ignore_cleanup_errors=True) as profile:
        args = [browser, "--headless=new", "--disable-extensions", "--disable-gpu",
                "--no-first-run", f"--user-data-dir={profile}", "--dump-dom", runner.as_uri()]
        if sys.platform.startswith("linux"):
            args.insert(1, "--no-sandbox")
        result = subprocess.run(args, capture_output=True, text=True, timeout=60, check=False)
    assert result.returncode == 0, result.stderr[-2000:]
    error = re.search(r'data-test-error="([^"]+)"', result.stdout)
    assert "PASS 20:" in result.stdout, html.unescape(error.group(1)) if error else result.stdout[-2000:]


def test_calendar_entry_keeps_existing_destinations_and_local_media() -> None:
    page = (DEMO / "simulador.html").read_text(encoding="utf-8")
    home = (DEMO.parent / "index.html").read_text(encoding="utf-8")
    worker = (DEMO / "sw.js").read_text(encoding="utf-8")
    assert 'href="demo/simulador.html#configurar"' in home
    assert 'href="simulador.html#consultar">Meu calendário</a>' in page
    assert 'href="simulador.html#minhas-escalas">Escalas salvas</a>' in page
    assert 'href="beta/?destino=android"' in home
    assert len(re.findall(r'data-entry-day="[0-6]"', page)) == 7
    assert len(re.findall(r'data-chapter="[0-2]"', page)) == 3
    for asset in ("scale-art/rotating.webp", "scale-art/hours.webp",
                  "scale-art/alternative.webp", "scale-art/entry-date.gif"):
        assert f'"{asset}"' in worker and (DEMO / asset).is_file()
    assert (DEMO / "scale-art/entry-date.gif").read_bytes().startswith(b"GIF89a")
