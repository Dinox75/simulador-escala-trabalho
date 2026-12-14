"""Exercise export and restore in separate Chromium profiles without an account."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(browser, base):
    # Save via the real UI with no record under "Minhas escalas".
    origin = browser.new_context(viewport={"width": 390, "height": 844})
    page = origin.new_page()
    page.goto(base + "simulador.html?browserOnly#configurar")
    page.locator("#guideConfigure").evaluate("(button) => button.click()")
    page.locator('[data-guide-flow=admin]').click()
    page.locator("#startDate").fill("2026-12-07")
    page.locator("#simulatorForm").evaluate("(form) => form.requestSubmit()")
    expect(page.locator("body")).to_have_attribute("data-result-ready", "true")
    page.locator("#guideSave").click()
    expect(page.locator("#activeScaleSummary")).to_contain_text("5x2 administrativo")
    active_before = page.evaluate("localStorage.getItem('simulador_escala_active_v1')")

    page.goto(base + "dados.html")
    expect(page.locator("#storedCount")).to_contain_text("5x2 administrativo")
    with page.expect_download() as event:
        page.locator("#exportBackup").click()
    download = event.value
    assert download.suggested_filename.startswith("escalou-backup-v3-")
    data = download.path().read_bytes()
    assert json.loads(data)["version"] == 3

    page.get_by_text("Formatos para versões antigas").click()
    with page.expect_download() as event:
        page.locator("#exportCompatBackup").click()
    v2 = event.value
    assert v2.suggested_filename.startswith("backup-escalas-v2-")
    legacy = json.loads(v2.path().read_bytes())
    assert legacy["version"] == 2 and "active" not in legacy

    fresh = browser.new_context(viewport={"width": 390, "height": 844})
    restored = fresh.new_page()
    restored.goto(base + "dados.html")
    restored.locator("#importFile").set_input_files(
        {"name": "escalou-backup-v3.json", "mimeType": "application/json", "buffer": data}
    )
    expect(restored.locator("#importPreview")).to_contain_text("5x2 administrativo")
    assert restored.evaluate("localStorage.getItem('simulador_escala_active_v1')") is None
    restored.once("dialog", lambda prompt: prompt.accept())
    restored.locator("#confirmImport").click()
    expect(restored.locator("#dataFeedback")).to_contain_text("Backup restaurado")
    assert restored.evaluate("localStorage.getItem('simulador_escala_active_v1')") == active_before
    restored.goto(base + "simulador.html?browserOnly#consultar")
    expect(restored.locator("#activeScaleSummary")).to_contain_text("5x2 administrativo")
    expect(restored.locator("body")).to_have_attribute("data-result-ready", "true")
    restored.wait_for_function("navigator.serviceWorker?.controller !== null && navigator.serviceWorker?.controller",
                               timeout=10000)
    fresh.set_offline(True)
    restored.reload(wait_until="domcontentloaded")
    expect(restored.locator("#activeScaleSummary")).to_contain_text("5x2 administrativo")
    expect(restored.locator("body")).to_have_attribute("data-result-ready", "true")
    fresh.close()
    origin.close()


if __name__ == "__main__":
    directory = Path(__file__).resolve().parents[2] / "docs"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(directory))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("SIMULADOR_BROWSER"), args=["--no-sandbox"])
            run(browser, f"http://127.0.0.1:{server.server_port}/demo/")
            browser.close()
        server.shutdown()
    print("Backup v3: exportação e restauração em perfis separados aprovadas.")
