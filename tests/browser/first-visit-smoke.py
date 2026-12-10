"""Run: pip install playwright; playwright install chromium; python tests/browser/first-visit-smoke.py."""

import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test_first_visit(browser, url, width):
    context = browser.new_context(
        viewport={"width": width, "height": 844},
        has_touch=width < 700, locale="pt-BR", reduced_motion="reduce",
    )
    page = context.new_page()
    page.goto(url, wait_until="domcontentloaded")
    example = page.locator("#calendario-exemplo")
    expect(example.get_by_text("DADOS FICTÍCIOS", exact=False)).to_be_visible()
    initial_storage = page.evaluate("Object.keys(localStorage)")
    page.get_by_role("link", name="Testar com exemplo").click()
    expect(example).to_be_focused()
    saturday = example.get_by_role("button", name="sábado, 12 de dezembro: Folga")
    saturday.focus()
    saturday.press("Enter")
    expect(page.locator("#exampleDetail")).to_contain_text("Dia inteiro de folga")
    assert saturday.evaluate("(el) => getComputedStyle(el).transform") == "none"
    if width < 700:
        example.get_by_role("button", name="12×36").tap()
    else:
        example.get_by_role("button", name="12×36").click()
    example.get_by_role("button", name="terça-feira, 8 de dezembro: Trabalho e folga").click()
    expect(page.locator("#exampleDetail")).to_contain_text("00:00–06:00 · Trabalho")
    expect(page.locator("#exampleDetail")).to_contain_text("06:00–24:00 · Folga")
    assert page.evaluate("Object.keys(localStorage)") == initial_storage
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.get_by_role("link", name="Montar minha escala").click()
    expect(page.locator("#guideModels")).to_be_visible()
    expect(page.locator(".calendar-workspace")).to_be_hidden()
    page.locator("[data-guide-flow='hours']").click()
    expect(page.locator("#queryDateTime")).to_be_hidden()
    page.locator("#startDateTime").fill("2026-10-01T18:00")
    page.get_by_role("button", name="Conferir próximos dias").click()
    expect(page.locator("#guideReview")).to_be_visible()
    expect(page.locator("#resultTitle")).to_be_focused()
    page.get_by_label("Qual data e hora você quer consultar?").fill("2026-10-02T06:00")
    page.get_by_role("button", name="Consultar data", exact=True).click()
    expect(page.locator("#resultTitle")).to_contain_text("Folga")

    # Keep the keyboard position when a day selection rebuilds the calendar.
    page.get_by_role("button", name="7 dias", exact=True).click()
    day = page.locator('#calendarGrid [data-calendar-date="2026-10-03"]')
    day.focus()
    day.press("Enter")
    expect(day).to_have_attribute("aria-pressed", "true")
    expect(day).to_be_focused()
    day.press("Tab")
    next_day = page.locator('#calendarGrid [data-calendar-date="2026-10-04"]')
    expect(next_day).to_be_focused()
    next_day.press("Space")
    expect(next_day).to_have_attribute("aria-pressed", "true")
    expect(next_day).to_be_focused()

    page.get_by_role("button", name="Mês", exact=True).click()
    projected = page.locator('#calendarGrid [data-calendar-date="2026-10-01"]')
    expect(projected).to_have_accessible_name("01/10/2026: 06:00 · Folga · anterior ao início, projeção não confirmada")
    if width <= 420:
        time = projected.get_by_text("06:00", exact=True)
        assert time.evaluate("(el) => parseFloat(getComputedStyle(el).fontSize)") >= 10
        expect(projected.get_by_text("Proj.", exact=True)).to_be_visible()
        expect(page.get_by_text("Proj. = antes do início", exact=True)).to_be_visible()
        assert projected.evaluate("""day => [...day.querySelectorAll('small span')].every(el => {
            if (!el.getClientRects().length) return true;
            const range = document.createRange();
            range.selectNodeContents(el);
            const cell = day.getBoundingClientRect();
            const text = [...range.getClientRects()].filter(r => r.width > 0);
            return text.length === 1 && text[0].right <= cell.right;
        })""")
    else:
        expect(projected.get_by_text("Projeção", exact=True)).to_be_visible()

    page.get_by_label("Qual data e hora você quer consultar?").fill("2026-10-03T20:00")
    page.get_by_role("button", name="Consultar data", exact=True).click()
    working = page.locator('#calendarGrid [data-calendar-date="2026-10-03"]')
    expect(working).to_have_accessible_name("03/10/2026: 20:00 · Trabalhando, data consultada")
    expect(working.get_by_text("Trab." if width <= 420 else "Trabalho", exact=True)).to_be_visible()

    page.get_by_role("button", name="Guardar esta consulta").click()
    expect(page.locator("#guideSaveFeedback")).to_contain_text("Consulta e referência guardadas")
    page.goto(url + "demo/simulador.html#consultar")
    expect(page.locator("#guideReview")).to_be_visible()
    expect(page.locator("#guideResultSummary")).to_contain_text("12x36")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    context.close()


def main():
    root = Path(__file__).resolve().parents[2] / "docs"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=root)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("SIMULADOR_BROWSER") or None)
                for width in (320, 390, 1440):
                    test_first_visit(browser, url, width)
                    print(f"PASS: landing, example, real setup, consultation and restored schedule at {width}px")
                context = browser.new_context(java_script_enabled=False)
                page = context.new_page()
                page.goto(url)
                expect(page.locator("#exampleFallback")).to_be_visible()
                expect(page.locator("#exampleControls")).to_be_hidden()
                context.close()
                print("PASS: fallback without JavaScript")
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
