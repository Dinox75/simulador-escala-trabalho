"""Run: pip install playwright; playwright install chromium; python tests/browser/first-visit-smoke.py."""

import os
import re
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
    example = page.locator("#demo")
    initial_storage = page.evaluate("Object.keys(localStorage)")
    page.get_by_role("link", name="App Android", exact=True).click()
    expect(page).to_have_url(re.compile(r"#baixar$"))
    install = page.get_by_role("region", name="Sua escala no celular")
    expect(install.get_by_text("Android em beta fechado.", exact=True)).to_be_visible()
    expect(install.get_by_role("link", name="Usar no navegador")).to_have_attribute("href", "demo/simulador.html")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_role("link", name="Testar com exemplo").click()
    expect(example.get_by_role("heading", name="Minha semana")).to_be_focused()
    expect(example.get_by_text("Dados fictícios", exact=False)).to_be_visible()
    saturday = example.get_by_role("button", name="sábado, 6 de março: folga")
    saturday.press("Enter")
    expect(page.locator("#selected-result")).to_contain_text("Você está de folga")
    expect(example).to_have_attribute("data-scene", "off")
    assert saturday.evaluate("(el) => getComputedStyle(el).transform") == "none"
    if width < 700:
        example.get_by_role("button", name="12×36").tap()
    else:
        example.get_by_role("button", name="12×36").click()
    example.get_by_role("button", name="quarta-feira, 3 de março: trabalho, 06h às 18h").click()
    expect(page.locator("#selected-result")).to_contain_text("06h às 18h")
    example.get_by_role("button", name="Noite").click()
    expect(example).to_have_attribute("data-scene", "night")
    expect(page.locator("#selected-result")).to_contain_text("06h às 18h")
    assert page.evaluate("Object.keys(localStorage)") == initial_storage
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    page.get_by_role("link", name="Montar minha escala").first.click()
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


def test_cover_motion_preference(browser, url):
    context = browser.new_context(
        viewport={"width": 1440, "height": 900}, reduced_motion="reduce",
    )
    page = context.new_page()
    page.goto(url)
    page.locator("#mosaic").scroll_into_view_if_needed()
    page.get_by_text("Animação da capa", exact=True).click(timeout=2500)
    choice = page.get_by_label("Zoom ao rolar")
    expect(choice).to_have_value("system")
    assert not page.evaluate("!!window.ScrollTrigger")
    choice.select_option("on")
    page.wait_for_function("window.ScrollTrigger?.getAll().length === 1")
    before = page.locator("#demo").bounding_box()["width"]
    page.evaluate("()=>{const t=ScrollTrigger.getAll()[0]; scrollTo(0,t.start + (t.end-t.start)*.97)}")
    page.wait_for_function("(w)=>document.querySelector('#demo').getBoundingClientRect().width > w*1.2", arg=before)
    page.reload()
    page.get_by_text("Animação da capa", exact=True).click()
    expect(choice).to_have_value("on")
    choice.select_option("system")
    expect(page.locator("html")).not_to_have_class(re.compile(r"\bhas-scroll-motion\b"))
    page.get_by_role("button", name="sábado, 6 de março: folga").click()
    expect(page.locator("#selected-result")).to_contain_text("Você está de folga")
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("window.ScrollTrigger?.getAll().length === 1")
    choice.select_option("off")
    expect(page.locator("html")).not_to_have_class(re.compile(r"\bhas-scroll-motion\b"))
    context.close()
    print("PASS: preferência do sistema, ativação voluntária, expansão, persistência e retorno")


def test_month_edit(browser, url, width):
    context = browser.new_context(viewport={"width": width, "height": 844}, has_touch=width < 700)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "demo/simulador.html#configurar")
    page.locator("[data-guide-flow='admin']").click()
    page.locator("#startDate").fill("2026-12-07")
    page.get_by_role("button", name="Conferir próximos dias").click()
    page.get_by_role("button", name="Guardar esta consulta").click()
    page.get_by_role("button", name="Mês", exact=True).click()
    december = page.locator('[data-calendar-date="2026-12-16"]')
    if not december.count():
        page.get_by_label("Qual data você quer consultar?").fill("2026-12-16")
        page.get_by_role("button", name="Consultar data", exact=True).click()
    if width < 700:
        december.tap()
    else:
        december.press("Enter")
    expect(page.get_by_role("dialog")).to_be_visible()
    page.get_by_role("button", name="Alterar o dia").click()
    page.get_by_label("Como fica esse dia?").select_option("off")
    page.get_by_role("textbox", name="Observação").fill("Troca de plantão de teste")
    page.get_by_role("button", name="Salvar dia").click()
    expect(december).to_be_focused()
    assert december.evaluate("(el) => getComputedStyle(el).transform") == "none"
    expect(page.locator("#orbit-day-summary")).to_contain_text("Troca de plantão de teste")
    page.goto(url + "demo/simulador.html#consultar")
    page.reload()
    page.get_by_role("button", name="Mês", exact=True).click()
    if not december.count():
        page.get_by_label("Qual data você quer consultar?").fill("2026-12-16")
        page.get_by_role("button", name="Consultar data", exact=True).click()
    expect(december).to_have_attribute("data-adjusted", "true")
    december.click()
    expect(page.get_by_role("dialog")).to_contain_text("Troca de plantão de teste")
    page.keyboard.press("Escape")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.goto(url + "demo/mais.html")
    backup = page.get_by_role("button", name="Neste dispositivo", exact=False)
    backup.click()
    expect(backup).to_have_attribute("aria-expanded", "true")
    expect(page.get_by_role("link", name="Backup e importação", exact=False)).to_be_visible()
    assert not errors, errors
    context.close()
    print(f"PASS: edição mensal preservada e menu Mais em {width}px")



def main():
    root = Path(__file__).resolve().parents[2] / "docs"
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=root)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.getenv("SIMULADOR_BROWSER") or None, args=["--no-sandbox"])
                for width in (320, 390, 1440):
                    test_first_visit(browser, url, width)
                    print(f"PASS: landing, example, real setup, consultation and restored schedule at {width}px")
                test_cover_motion_preference(browser, url)
                context = browser.new_context(viewport={"width": 1440, "height": 900})
                page = context.new_page()
                page.goto(url)
                strip = page.locator("#story-strip")
                strip.scroll_into_view_if_needed()
                page.mouse.move(10, 15)
                page.wait_for_function("document.querySelector('#story-strip').scrollLeft > 20", timeout=8500)
                page.get_by_role("button", name="Pausar").click()
                expect(page.get_by_role("button", name="Reproduzir")).to_be_visible()
                context.close()
                print("PASS: carrossel avança sozinho e oferece pausa")
                for width in (320, 390, 1440):
                    test_month_edit(browser, url, width)
                context = browser.new_context(java_script_enabled=False)
                page = context.new_page()
                page.goto(url)
                expect(page.get_by_role("heading", name="Minha semana")).to_be_visible()
                expect(page.locator("#selected-result")).to_contain_text("08h às 17h")
                expect(page.get_by_role("link", name="Abrir simulador")).to_be_visible()
                context.close()
                print("PASS: capa mantém acesso ao simulador sem JavaScript")
                browser.close()
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
