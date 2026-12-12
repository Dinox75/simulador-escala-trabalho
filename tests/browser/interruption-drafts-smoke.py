"""Close and reopen the PWA offline, in the same browser context, using fictitious data."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def reopen(context, page, url):
    page.close()
    result = context.new_page()
    result.goto(url)
    return result


def month_day(page, day):
    page.get_by_role("button", name="Mês", exact=True).tap()
    target = page.locator(f'[data-calendar-date="{day}"]')
    if not target.count():
        query = page.locator("#reviewDate")
        query.fill(day + ("T10:00" if query.get_attribute("type") == "datetime-local" else ""))
        page.get_by_role("button", name="Consultar data", exact=True).tap()
    return target


def run(browser, url, flow, start):
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True,
                                  locale="pt-BR", reduced_motion="reduce")
    errors = []
    context.on("page", lambda new_page: new_page.on("pageerror", lambda error: errors.append(str(error))))
    page = context.new_page()
    schedule = url + "?browserOnly#configurar"
    field = "#startDateTime" if flow == "hours" else "#startDate"
    page.goto(schedule)
    page.wait_for_function("navigator.serviceWorker.controller")
    page.locator(f'[data-guide-flow="{flow}"]').tap()
    page.locator(field).fill(start)
    context.set_offline(True)
    page = reopen(context, page, schedule)
    expect(page.locator("#guideReview")).to_be_hidden()
    expect(page.locator("#guideConfig")).to_be_hidden()
    page.get_by_role("button", name="Descartar rascunho da escala").tap()
    page = reopen(context, page, schedule)
    expect(page.locator("#guideDraft")).to_be_hidden()
    page.locator(f'[data-guide-flow="{flow}"]').tap()
    page.locator(field).fill(start)
    page = reopen(context, page, schedule)
    page.get_by_role("button", name="Retomar rascunho da escala").tap()
    expect(page.locator(field)).to_have_value(start)
    expect(page.locator("#guideReview")).to_be_hidden()
    page.get_by_role("button", name="Conferir próximos dias").tap()
    page.get_by_role("button", name="Guardar esta consulta").tap()
    expect(page.locator("#guideSaveFeedback")).to_contain_text("Consulta e referência guardadas")
    page = reopen(context, page, url + "?browserOnly#consultar")
    expect(page.locator("#guideDraft")).to_be_hidden()
    expect(page.locator("#guideReview")).to_be_visible()

    target = "2026-12-15"
    day = month_day(page, target)
    day.tap()
    page.get_by_role("button", name="Observação", exact=True).tap()
    page.get_by_role("textbox", name="Observação").fill("Rascunho fictício")
    page.get_by_label("Como fica esse dia?").select_option("off")
    page = reopen(context, page, url + "?browserOnly#consultar")
    day = month_day(page, target)
    assert day.get_attribute("data-adjusted") is None
    day.tap()
    expect(page.get_by_role("textbox", name="Observação")).to_be_hidden()
    expect(page.locator(".day-dialog-info")).not_to_contain_text("Rascunho fictício")
    page.get_by_role("button", name="Retomar rascunho do dia").tap()
    expect(page.get_by_role("textbox", name="Observação")).to_have_value("Rascunho fictício")
    expect(page.get_by_label("Como fica esse dia?")).to_have_value("off")
    page.get_by_role("button", name="Salvar dia").tap()
    expect(day).to_have_attribute("data-adjusted", "true")
    day.tap()
    expect(page.locator("#dayDraft")).to_be_hidden()
    expect(page.locator(".day-dialog-info")).to_contain_text("Rascunho fictício")
    page.get_by_role("button", name="Observação", exact=True).tap()
    page.get_by_role("textbox", name="Observação").fill("Descartar esta alteração")
    page = reopen(context, page, url + "?browserOnly#consultar")
    day = month_day(page, target)
    day.tap()
    page.get_by_role("button", name="Descartar rascunho do dia").tap()
    expect(page.locator("#dayDraft")).to_be_hidden()
    page.get_by_role("button", name="Observação", exact=True).tap()
    expect(page.get_by_role("textbox", name="Observação")).to_have_value("Rascunho fictício")
    assert not errors, errors
    context.close()
    print(f"PASS: {flow}, retomada e descarte sem rede; escala confirmada preservada")


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=ROOT / "docs")) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("SIMULADOR_BROWSER"), args=["--no-sandbox"])
            url = f"http://127.0.0.1:{server.server_port}/demo/simulador.html"
            run(browser, url, "admin", "2026-12-07")
            run(browser, url, "hours", "2026-12-07T18:00")
            browser.close()
