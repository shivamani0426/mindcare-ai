"""Soda experience with disposable database; verifies real renderer and original routes."""
import os, sys, tempfile, threading
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory(prefix="mc-soda-") as tmp:
    os.environ["DATABASE_URL"]="sqlite:///"+str(Path(tmp)/"test.db")
    os.environ["SECRET_KEY"]="soda-smoke-not-production"
    os.environ["SECURE_COOKIES"]="0"
    from app import app, db
    from playwright.sync_api import sync_playwright, expect
    from werkzeug.serving import make_server
    app.config.update(TESTING=True, SESSION_COOKIE_SECURE=False)
    with app.app_context(): db.create_all()
    server=make_server("127.0.0.1",0,app,threaded=True)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.socket.getsockname()[1]}"
    out=os.getenv("MC_SODA_SCREENSHOTS")
    if out: Path(out).mkdir(parents=True,exist_ok=True)
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,args=["--no-sandbox","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            page=browser.new_page(viewport={"width":1920,"height":1080},reduced_motion="reduce")
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(base+"/?soda=1")
            expect(page.locator("[data-soda-world]")).to_be_visible()
            expect(page.locator("[data-soda-canvas]")).to_have_attribute("data-rendered","true")
            expect(page.locator("[data-soda-motion]")).to_have_attribute("aria-pressed","true")
            for n in range(6):
                page.locator(f"[data-soda-index='{n}']").click()
                expect(page.locator("[data-soda-world]")).to_have_attribute("data-scene",str(n))
                expect(page.locator("[data-soda-count]")).to_have_text(f"{n+1:02d} / 06")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+3")
                if out: page.screenshot(path=str(Path(out)/f"scene-{n}.png"))
            page.emulate_media(reduced_motion="no-preference")
            page.locator("[data-soda-next]").click()
            expect(page.locator("[data-soda-world]")).to_have_attribute("data-switching","true")
            expect(page.locator("[data-soda-world]")).to_have_attribute("data-switching","false",timeout=7000)
            expect(page.locator("[data-soda-world]")).to_have_attribute("data-scene","0")
            page.locator("[data-soda-motion]").click()
            for w,h in [(1366,768),(390,844),(320,780)]:
                page.set_viewport_size({"width":w,"height":h})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+3"), f"Overflow at {w}x{h}: {page.evaluate('document.documentElement.scrollWidth')}"
            if out: page.screenshot(path=str(Path(out)/"mobile.png"),full_page=True)
            page.set_viewport_size({"width":1366,"height":768})
            page.locator(".soda-sign").click()
            expect(page.locator("#auth-email")).to_be_visible()
            expect(page.locator(".soda-interior-art canvas")).to_have_attribute("data-rendered","true")
            assert page.evaluate("getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)' && getComputedStyle(document.body).backgroundAttachment === 'scroll'")
            if out: page.screenshot(path=str(Path(out)/"auth.png"),full_page=True)
            page.goto(base+"/register?soda=1")
            page.locator("#auth-full-name").fill("Soda Test")
            page.locator("#auth-email").fill("soda-test@example.test")
            page.locator("#auth-password").fill("soda-test-password-123")
            page.locator(".auth-submit-button").click()
            page.wait_for_url("**/dashboard")
            expect(page.locator("[data-quick-support-button]")).to_be_visible()
            expect(page.locator("#milo-roamer, #milo-panel, #milo-nav-toggle")).to_have_count(0)
            assert page.evaluate("document.documentElement.classList.contains('mc-soda')")
            expect(page.locator(".soda-interior-art canvas")).to_have_attribute("data-rendered","true")
            assert page.evaluate("getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)' && getComputedStyle(document.body).backgroundAttachment === 'scroll'")
            if out: page.screenshot(path=str(Path(out)/"patient.png"),full_page=True)
            for route in ("/games","/reminders","/family","/help","/settings"):
                page.goto(base+route)
                expect(page.locator("main")).to_be_visible()
                expect(page.locator("#milo-roamer")).to_have_count(0)
                if route in ("/games","/reminders","/family"):
                    expect(page.locator(".soda-interior-art canvas")).to_have_attribute("data-rendered","true")
                    assert page.evaluate("getComputedStyle(document.body).backgroundColor !== 'rgba(0, 0, 0, 0)' && getComputedStyle(document.body).backgroundAttachment === 'scroll'")
                    if out: page.screenshot(path=str(Path(out)/(route[1:]+".png")),full_page=True)
            page.goto(base+"/dashboard")
            page.set_viewport_size({"width":800,"height":768})
            expect(page.locator(".soda-interior-art")).to_have_count(0)
            page.set_viewport_size({"width":1366,"height":768})
            expect(page.locator(".soda-interior-art canvas")).to_have_attribute("data-rendered","true")
            page.goto(base+"/dashboard?soda=0")
            assert not page.evaluate("document.documentElement.classList.contains('mc-soda')")
            assert not errors,errors
            browser.close()
    finally: server.shutdown()
