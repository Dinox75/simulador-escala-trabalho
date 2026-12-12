"""Run with Playwright and SIMULADOR_BROWSER; BASE_REF defaults to the previous public release."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import check_output
from tempfile import TemporaryDirectory
from threading import Thread
import os
import tarfile
from io import BytesIO

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
RELEASE = "2c7f362bd71c52513d47050be5e380c8a18b80e4"
BASE_PATH = "simulador-escala-trabalho"
TARGET = "2026-12-21"


class Handler(SimpleHTTPRequestHandler):
    active = None

    def log_message(self, *args):
        pass

    def translate_path(self, path):
        relative = Path(super().translate_path(path)).relative_to(self.directory)
        return str(self.active.joinpath(*relative.parts[1:])) if relative.parts[:1] == (BASE_PATH,) else str(Path(self.directory) / "not-found")


def select_month_and_day(page):
    page.get_by_role("button", name="Mês", exact=True).tap()
    day = page.locator(f'[data-calendar-date="{TARGET}"]')
    if not day.count():
        field = page.locator("#reviewDate")
        field.fill(TARGET + ("T12:00" if field.get_attribute("type") == "datetime-local" else ""))
        page.get_by_role("button", name="Consultar data", exact=True).tap()
    return day


def configure(page, url, flow):
    page.goto(url + "?browserOnly#configurar")
    page.reload()
    page.locator(f'[data-guide-flow="{flow}"]').tap()
    field = "#startDateTime" if flow == "hours" else "#startDate"
    page.locator(field).fill("2026-12-07T18:00" if flow == "hours" else "2026-12-07")
    page.get_by_role("button", name="Conferir próximos dias").tap()
    page.get_by_role("button", name="Guardar esta consulta").tap()
    expect(page.locator("#guideSaveFeedback")).to_contain_text("Consulta e referência guardadas")
    return select_month_and_day(page)


def save_note(page, day, note):
    day.tap()
    page.get_by_role("button", name="Alterar o dia").tap()
    page.get_by_label("Como fica esse dia?").select_option("off")
    page.get_by_role("textbox", name="Observação").fill(note)
    page.get_by_role("button", name="Salvar dia").tap()
    expect(day).to_have_attribute("data-adjusted", "true")


def read_note(page, day, note):
    day.tap()
    expect(page.get_by_role("dialog")).to_contain_text(note)
    page.keyboard.press("Escape")


def main():
    with TemporaryDirectory(prefix="escalou-notas-legado-") as temp:
        archive = check_output(["git", "archive", os.environ.get("BASE_REF", RELEASE), "docs"], cwd=ROOT)
        with tarfile.open(fileobj=BytesIO(archive)) as files:
            files.extractall(temp, filter="data")
        Handler.active = Path(temp) / "docs"
        with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=temp)) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            url = f"http://127.0.0.1:{server.server_port}/{BASE_PATH}/demo/simulador.html"
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv("SIMULADOR_BROWSER"), args=["--no-sandbox"])
                ctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True)
                page = ctx.new_page()
                cdp = ctx.new_cdp_session(page)
                def zone(tz):
                    cdp.send("Emulation.setTimezoneOverride", {"timezoneId": tz})
                    assert page.evaluate("Intl.DateTimeFormat().resolvedOptions().timeZone") == tz
                zone("America/Sao_Paulo")
                save_note(page, configure(page, url, "admin"), "Nota da escala 5x2")
                save_note(page, configure(page, url, "hours"), "Nota exclusiva da 12x36")
                page.goto(url + "?browserOnly#consultar")
                page.wait_for_function("navigator.serviceWorker.controller && caches.keys().then(x=>x.some(k=>k.endsWith('pwa-12')))")
                zone("America/Manaus")
                page.reload()
                expect(select_month_and_day(page)).not_to_have_attribute("data-has-note", "true")
                zone("America/Sao_Paulo")
                page.reload()
                read_note(page, select_month_and_day(page), "Nota exclusiva da 12x36")
                print("CONFIRMADO: na versão anterior as notas somem em Manaus e reaparecem em São Paulo.")
                Handler.active = ROOT / "docs"
                page.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())")
                expect(page.locator("#pwaUpdateBanner")).to_be_visible(timeout=15000)
                page.once("dialog", lambda confirm: confirm.accept())
                page.get_by_role("button", name="Atualizar agora").tap()
                page.wait_for_function("navigator.serviceWorker.controller && caches.keys().then(x=>x.some(k=>k.endsWith('pwa-13'))&&!x.some(k=>k.endsWith('pwa-12')))")
                page.wait_for_function("""caches.open('simulador-demo-shell-pwa-13').then(c=>c.match('script.js')).then(async r=>r && (await r.text()).includes('legacyScope'))""",timeout=10000)
                page.reload()
                read_note(page, select_month_and_day(page), "Nota exclusiva da 12x36")
                read_note(page, configure(page, url, "admin"), "Nota da escala 5x2")
                # Remove the origin from the network as well as enabling browser offline mode.
                server.shutdown()
                server.server_close()
                ctx.set_offline(True)
                zone("America/Manaus")
                page.goto(url + "?browserOnly#consultar")
                page.reload()
                read_note(page, select_month_and_day(page), "Nota da escala 5x2")
                read_note(page, configure(page, url, "hours"), "Nota exclusiva da 12x36")
                zone("America/Sao_Paulo")
                page.goto(url + "?browserOnly#consultar")
                page.reload()
                read_note(page, select_month_and_day(page), "Nota exclusiva da 12x36")
                assert page.evaluate("fetch('/network-only-test', {cache:'no-store'}).then(()=>false,()=>true)")
                browser.close()
                print("PASS: a atualização preserva as notas das duas escalas no mesmo perfil ao trocar de fuso e consultar offline.")


if __name__ == "__main__":
    main()
