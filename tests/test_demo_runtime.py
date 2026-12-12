"""Contracts for browser runtime selection and offline loading."""
import re
import shutil
import subprocess
from pathlib import Path

import pytest


DEMO = Path(__file__).resolve().parents[1] / "docs" / "demo"


def test_runtime_module_loads_before_ui_and_is_precached():
    pages = 0
    for page in sorted(DEMO.glob("*.html")):
        scripts = re.findall(r'<script\b[^>]*\bsrc="([^"]+)"[^>]*>', page.read_text(encoding="utf-8"))
        if "script.js" not in scripts:
            continue
        pages += 1
        assert scripts.count("runtime-mode.js") == 1, page.name
        assert scripts.index("runtime-mode.js") < scripts.index("script.js"), page.name
    assert pages > 0
    worker = (DEMO / "sw.js").read_text(encoding="utf-8")
    shell = worker.split("const SHELL = [", 1)[1].split("];", 1)[0]
    assert '"runtime-mode.js"' in shell


def test_runtime_mode_keeps_hosted_pages_local_and_local_api_optional():
    node = shutil.which("node")
    if not node:
        pytest.skip("Node.js necessário para executar a matriz de modos da demo.")
    result = subprocess.run(
        [node, "--test", str(Path(__file__).parent / "browser" / "runtime-mode.test.cjs")],
        capture_output=True, text=True, timeout=20,
    )
    assert result.returncode == 0, result.stdout + result.stderr
