"""Smoke-test the actual HTML assets Gradle prepares for the Android WebView."""
import os
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, base, width, reduction):
    ctx = browser.new_context(viewport={"width": width, "height": 800}, is_mobile=True,
                              has_touch=True, reduced_motion=reduction)
    ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base)
              else route.abort())
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.set_fixed_time(datetime(2026, 12, 14, 9))
    page.add_init_script("""if (!localStorage.getItem('simulador_escala_active_v1'))
      localStorage.setItem('simulador_escala_active_v1', JSON.stringify({
        version:1, flow:'custom', offStart:6, start:'2026-12-14',
        scale:{nome:'Semana de teste',tipo:'turno_rotativo',
          sequencia_turnos:['Manhã','Tarde','Noite','Noite','Folga','Folga','Manhã']}
      }));""")
    page.goto(base+"demo/simulador.html#consultar")
    scene = page.locator("#apk-week-art")
    expect(scene).to_be_visible()
    for index, tone, label, photo in [
      (0, "morning", "Manhã", "options"),
      (1, "afternoon", "Tarde", "admin"),
      (2, "night", "Noite", "rotating"),
      (4, "off", "Folga", "alternative")
    ]:
        cell=page.locator("#calendarGrid [data-calendar-date]").nth(index)
        cell.tap()
        expect(scene).to_have_attribute("data-tone",tone)
        expect(scene.locator(".apk-week-status")).to_have_text(label)
        expect(page.locator("#resultTitle")).to_have_text(label)
        page.wait_for_function("(file) => { const i=document.querySelector('.apk-week-photo'); return i.complete && i.naturalWidth > 0 && i.getAttribute('src')?.endsWith('/'+file+'.webp'); }",arg=photo)
    depth = lambda: scene.evaluate("el => +el.style.getPropertyValue('--week-depth')")
    move = "(el, depth) => window.scrollTo({top:scrollY+el.getBoundingClientRect().top+el.offsetHeight/2-innerHeight*depth, behavior:'instant'})"
    if reduction == "no-preference":
        scene.evaluate(move,.66)
        page.wait_for_function("+document.querySelector('#apk-week-art').style.getPropertyValue('--week-depth') < -.20",timeout=6000)
        scene.evaluate(move,.30)
        page.wait_for_function("+document.querySelector('#apk-week-art').style.getPropertyValue('--week-depth') > .20",timeout=6000)
    else:
        scene.evaluate(move,.44)
        assert depth()==0
        expect(scene.locator(".apk-week-photo")).to_have_css("transform","none")

    page.locator('[data-calendar-view="month"]').tap()
    expect(scene).to_be_hidden()
    page.locator('[data-calendar-view="7"]').tap()
    expect(scene).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if os.getenv("ESCALOU_APK_CAPTURE") and width == 390:
        scene.evaluate(move,.46)
        page.wait_for_timeout(450)
        page.screenshot(path=os.environ["ESCALOU_APK_CAPTURE"])
    nav=page.get_by_role("navigation",name="Navegação do aplicativo")
    expect(nav.locator(".apk-liquid")).to_be_visible()
    page.evaluate("""() => {
      window._liquidObserved=false;
      const shape=document.querySelector('.apk-liquid g');
      new MutationObserver(records => {
        if(shape.hasAttribute('filter') || records.some(r=>r.oldValue==='url(#apkLiquidGel)'))
          window._liquidObserved=true;
      }).observe(shape,{attributes:true,attributeOldValue:true,attributeFilter:['filter']});
    }""")
    nav.get_by_role("link",name="Minhas escalas").tap()
    expect(nav.get_by_role("link",name="Minhas escalas")).to_have_attribute("aria-current","page")
    if reduction=="no-preference":
        page.wait_for_function("window._liquidObserved",timeout=7000)
    else:
        assert nav.locator(".apk-liquid g").get_attribute("filter") is None
    nav.get_by_role("link",name="Mais").tap()
    expect(nav.get_by_role("link",name="Mais")).to_have_attribute("aria-current","page")
    expect(nav.locator(".apk-liquid")).to_be_visible()
    assert not errors, errors
    ctx.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]/"app/build/generated/escalouAssets/public"
    with ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=str(root))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv("SIMULADOR_BROWSER"),args=["--no-sandbox"])
            for width,reduction in [(320,"reduce"),(390,"no-preference"),(430,"no-preference")]:
                check(browser,f"http://127.0.0.1:{server.server_port}/",width,reduction)
            browser.close()
        server.shutdown()
    print("Pacote Android: cenas embutidas, rolagem, menu líquido e redução de movimento aprovados em 320/390/430 px.")
