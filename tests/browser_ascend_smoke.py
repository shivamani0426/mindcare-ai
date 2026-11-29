"""Verify the original Earth assets and scroll scene on disposable local data."""
import os,sys,tempfile,threading
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory(prefix="mc-ascend-") as tmp:
    os.environ["DATABASE_URL"]="sqlite:///"+str(Path(tmp)/"test.db")
    os.environ["SECRET_KEY"]="ascend-smoke-not-production"
    os.environ["SECURE_COOKIES"]="0"
    from app import app,db
    from playwright.sync_api import sync_playwright,expect
    from werkzeug.serving import make_server
    app.config.update(TESTING=True,SESSION_COOKIE_SECURE=False)
    with app.app_context(): db.create_all()
    server=make_server("127.0.0.1",0,app,threaded=True)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.socket.getsockname()[1]}"
    out=Path(os.environ.get("MC_ASCEND_SCREENSHOTS","ascend-screenshots"))
    out.mkdir(parents=True,exist_ok=True)
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,args=["--no-sandbox","--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            page=browser.new_page(viewport={"width":1366,"height":768},reduced_motion="reduce")
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("console",lambda m: print("CONSOLE",m.text) if m.type=="error" else None)
            page.goto(base+"/?ascend=1")
            expect(page.locator(".ascend-hero-title")).to_be_visible()
            page.wait_for_function("document.body.dataset.ascendScene === 'ready' || document.body.dataset.ascendScene === 'error'",timeout=120000)
            assert page.locator("body").get_attribute("data-ascend-scene")=="ready",page.locator("body").get_attribute("data-ascend-error")
            expect(page.locator("body")).to_have_attribute("data-ascend-markers","60")
            expect(page.locator("body")).to_have_attribute("data-ascend-clouds","3")
            frame=page.frame_locator(".ascend-planet")
            expect(frame.locator("canvas")).to_have_attribute("data-ready","true")
            assert float(frame.locator("canvas").get_attribute("data-world-scale"))==2.15
            for percent in (0,.32,.64,1):
                page.evaluate("(p)=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p)",percent)
                page.wait_for_function("p=>Math.abs(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)-p)<.015",arg=percent)
                page.wait_for_timeout(700)
                assert abs(float(frame.locator("canvas").get_attribute("data-progress"))-percent)<.03
                page.screenshot(path=str(out/f"scroll-{percent}.png"))
            for w,h in [(390,844),(320,780),(1920,1080)]:
                page.set_viewport_size({"width":w,"height":h})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+3")
                if w==390: page.screenshot(path=str(out/"mobile.png"))
            page.set_viewport_size({"width":1366,"height":768})
            page.goto(base+"/register?ascend=1")
            expect(page.locator("#auth-email")).to_be_visible()
            page.locator("#auth-full-name").fill("Ascend Test")
            page.locator("#auth-email").fill("ascend-test@example.test")
            page.locator("#auth-password").fill("ascend-test-password-123")
            page.locator(".auth-submit-button").click()
            page.wait_for_url("**/dashboard")
            expect(page.locator("[data-quick-support-button]")).to_be_visible()
            expect(page.locator(".ascend-planet")).to_have_count(1)
            expect(page.locator("#milo-roamer")).to_have_count(0)
            for route in ("/games","/family","/reminders","/help","/settings"):
                page.goto(base+route)
                expect(page.locator("main")).to_be_visible()
                assert page.evaluate("document.documentElement.classList.contains('mc-ascend')")
            page.goto(base+"/dashboard?ascend=0&cinema=0")
            expect(page.locator(".ascend-planet")).to_have_count(0)
            assert not errors,errors
            browser.close()
    finally: server.shutdown()
