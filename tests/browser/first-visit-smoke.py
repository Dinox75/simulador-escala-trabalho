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
    if width >= 390:
        days = example.locator("#exampleDays").bounding_box()
        assert days and days["y"] + days["height"] <= 844, "O exemplo deve aparecer na primeira tela"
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
                context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="no-preference")
                page = context.new_page()
                page.goto(url)
                initial_storage = page.evaluate("Object.keys(localStorage)")
                page.get_by_role("link", name="Testar com exemplo").click()
                page.wait_for_function("document.querySelector('#calendario-exemplo').classList.contains('is-playing')")
                page.wait_for_function("!document.querySelector('#calendario-exemplo').classList.contains('is-playing')")
                card = page.locator("#calendario-exemplo")
                box = card.bounding_box()
                page.mouse.move(box["x"] + 25, box["y"] + 25)
                page.wait_for_timeout(220)
                first_angle = card.evaluate("el => getComputedStyle(el).transform")
                page.mouse.move(box["x"] + box["width"] - 25, box["y"] + box["height"] - 25)
                page.wait_for_timeout(220)
                second_angle = card.evaluate("el => getComputedStyle(el).transform")
                assert first_angle != "none" and first_angle != second_angle
                page.locator("#exampleMotionToggle").click()
                expect(card).to_have_css("transform", "none")
                card.get_by_role("button", name="sábado, 12 de dezembro: Folga").click()
                expect(page.locator("#exampleDetail")).to_contain_text("Dia inteiro de folga")
                assert page.evaluate("Object.keys(localStorage)") == initial_storage
                context.close()
                print("PASS: pointer tilt varies, motion toggle flattens the scene, no scale stored")
                context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, reduced_motion="no-preference")
                page = context.new_page()
                page.goto(url)
                page.get_by_role("link", name="Testar com exemplo").tap()
                page.get_by_role("button", name="12×36").tap()
                page.get_by_role("button", name="terça-feira, 8 de dezembro: Trabalho e folga").tap()
                expect(page.locator("#exampleDetail")).to_contain_text("06:00–24:00 · Folga")
                assert page.evaluate("getComputedStyle(document.querySelector('#exampleDays [aria-pressed=true]')).transform") != "none"
                page.evaluate("scrollTo(0, document.body.scrollHeight)")
                assert page.evaluate("scrollY") > 0
                assert page.evaluate("Object.keys(localStorage).length") == 0
                context.close()
                print("PASS: touch lifts the selected day and scroll remains available")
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
