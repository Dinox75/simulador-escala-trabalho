"""Exercise export and restore in separate Chromium profiles without an account."""
import os
from datetime import datetime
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


def check_mobile_calendar(browser, base, width):
    context = browser.new_context(viewport={"width": width, "height": 844},
                                  is_mobile=True, has_touch=True, reduced_motion="reduce")
    page = context.new_page()
    page.clock.set_fixed_time(datetime(2026, 12, 14, 9))
    page.add_init_script("""localStorage.setItem('simulador_escala_active_v1', JSON.stringify({
        version: 1, flow: 'custom', start: '2026-12-14', offStart: 6,
        scale: {nome: 'Escala fictícia para testes', tipo: 'turno_rotativo',
                sequencia_turnos: ['Tarde', 'Noite', 'Noite', 'Noite', 'Folga', 'Folga', 'Manhã']}
    }));""")
    page.goto(base + "simulador.html?browserOnly#consultar")
    expect(page.locator("body")).to_have_attribute("data-result-ready", "true")
    for kind, tone, status in (("today", "afternoon", "Tarde"), ("tomorrow", "night", "Noite"),
                               ("off", "off", "Folga")):
        card = page.locator(f'[data-plain-day="{kind}"]')
        expect(card).to_have_attribute("data-tone", tone)
        expect(card.locator("strong")).to_have_text(status)
    assert page.locator("#plain-overview").get_by_text("Horário não informado").count() == 0
    assert page.locator("#calendarGrid [data-calendar-date]").count() == 7

    def fills_calendar_controls():
        assert page.evaluate("""() => {
          const box = (s) => document.querySelector(s).getBoundingClientRect();
          const toolbar = box('.calendar-toolbar');
          const rows = ['.calendar-view-buttons', '.calendar-nav', '#calendarFlat'].map(box).filter(a => a.width > 0);
          return rows.every(row => Math.abs(row.left - toolbar.left) < 2 && Math.abs(row.right - toolbar.right) < 2)
            && document.documentElement.scrollWidth <= window.innerWidth;
        }"""), f"Controles não preenchem a largura de {width}px"

    fills_calendar_controls()
    for view in ("3", "month", "7"):
        page.locator(f'[data-calendar-view="{view}"]').click()
        expect(page.locator("#calendarGrid")).to_have_attribute("data-view", view)
        fills_calendar_controls()
    page.locator('[data-plain-day="tomorrow"]').click()
    expect(page.locator("#resultTitle")).to_contain_text("Noite")
    if os.getenv("ESCALOU_MOBILE_SCREENSHOT") and width == 390:
        page.locator("html").evaluate("el => el.ownerDocument.defaultView.scrollTo(0,0)")
        page.screenshot(path=os.environ["ESCALOU_MOBILE_SCREENSHOT"],full_page=True)
    context.close()


if __name__ == "__main__":
    directory = Path(__file__).resolve().parents[2] / "docs"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(directory))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("SIMULADOR_BROWSER"), args=["--no-sandbox"])
            base = f"http://127.0.0.1:{server.server_port}/demo/"
            run(browser, base)
            for width in (320, 390, 430):
                check_mobile_calendar(browser, base, width)
            browser.close()
        server.shutdown()
    print("Backup v3: restauração offline e layout móvel em 320, 390 e 430 px aprovados.")
