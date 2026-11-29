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
            shader_errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            def console(m):
                if m.type=="error":
                    print("CONSOLE",m.text)
                    if "Shader Error" in m.text or "VALIDATE_STATUS" in m.text or "THREE.WebGLProgram" in m.text: shader_errors.append(m.text)
            page.on("console",console)
            page.goto(base+"/")
            expect(page.locator(".ascend-hero-title")).to_be_visible(timeout=20000)
            expect(page.locator(".ascend-planet")).to_have_count(1)
            expect(page.locator(".ascend-page a[href^='/login'], .ascend-page a[href^='/register']")).to_have_count(2)
            expect(page.locator("#cta a[href^='/login'], #cta a[href^='/register']")).to_have_count(2)
            expect(page.locator(".ascend-hero a[href^='/login'], .ascend-hero a[href^='/register'], #solutions a[href^='/register'], .ascend-nav a[href='#cta']")).to_have_count(0)
            page.locator("body[data-ascend-scene=ready], body[data-ascend-scene=error]").wait_for(timeout=120000)
            assert page.locator("body").get_attribute("data-ascend-scene")=="ready",page.locator("body").get_attribute("data-ascend-error")
            expect(page.locator("body")).to_have_attribute("data-ascend-markers","60")
            expect(page.locator("body")).to_have_attribute("data-ascend-clouds","3")
            frame=page.frame_locator(".ascend-planet")
            expect(frame.locator("canvas")).to_have_attribute("data-ready","true")
            assert float(frame.locator("canvas").get_attribute("data-world-scale"))==2.15
            expect(frame.locator("canvas")).to_have_attribute("data-earth-drawn","true")
            expect(frame.locator("canvas")).to_have_attribute("data-entry-opacity","1")
            expect(frame.locator("canvas")).to_have_attribute("data-landing-glyph-count","112")
            expect(frame.locator("canvas")).to_have_attribute("data-landing-glyph-drawn","false")
            page.screenshot(path=str(out/"hero.png"))
            page.set_viewport_size({"width":1440,"height":1026})
            page.wait_for_timeout(800)
            page.screenshot(path=str(out/"hero-reference-aspect.png"))
            page.set_viewport_size({"width":1366,"height":768})
            for percent in (0,.32,.64,1):
                page.evaluate("(p)=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p)",percent)
                page.wait_for_function("p=>Math.abs(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)-p)<.015",arg=percent,timeout=15000)
                expect(frame.locator("canvas")).to_have_attribute("data-progress",f"{percent:.4f}",timeout=30000) if percent in (0,1) else None
                for _ in range(60):
                    if abs(float(frame.locator("canvas").get_attribute("data-progress"))-percent)<.03: break
                    page.wait_for_timeout(250)
                assert abs(float(frame.locator("canvas").get_attribute("data-progress"))-percent)<.03
                page.screenshot(path=str(out/f"scroll-{percent}.png"))
            for w,h in [(390,844),(320,780),(1920,1080)]:
                page.set_viewport_size({"width":w,"height":h})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+3")
                if w==390: page.screenshot(path=str(out/"mobile.png"))
            # Real normal-motion path at a practical software-GPU viewport.
            animated=browser.new_page(viewport={"width":960,"height":540},reduced_motion="no-preference")
            animated.on("console",console)
            # Delay the actual iframe request to prove content never flashes first.
            pending=[]
            animated.route("**/static/ascend/scene.html?*",lambda route: pending.append(route))
            animated.goto(base+"/?ascend=1",wait_until="domcontentloaded")
            assert pending, "Expected the held Earth scene request"
            assert animated.locator("html").get_attribute("data-ascend-intro")=="waiting"
            expect(animated.locator(".ascend-hero-title")).to_be_hidden()
            expect(animated.locator(".ascend-nav")).to_be_hidden()
            pending[0].continue_()
            expect(animated.locator("body")).to_have_attribute("data-ascend-scene","ready",timeout=90000)
            ac=animated.frame_locator(".ascend-planet").locator("canvas")
            start_frame=int(ac.get_attribute("data-frames"))
            for _ in range(100):
                if ac.get_attribute("data-entry-complete")=="true": break
                animated.wait_for_timeout(200)
            assert float(ac.get_attribute("data-entry"))>=1.18
            assert -6.06<=float(ac.get_attribute("data-first-world-y"))<=-5.95
            assert float(ac.get_attribute("data-entry-opacity"))==1.0
            assert ac.get_attribute("data-entry-complete")=="true"
            assert int(ac.get_attribute("data-frames"))>start_frame
            expect(animated.locator("html")).to_have_attribute("data-ascend-intro","complete",timeout=15000)
            expect(animated.locator(".ascend-hero-title")).to_be_visible()
            expect(ac).to_have_attribute("data-landing-glyph-count","112")
            expect(ac).to_have_attribute("data-landing-glyph-drawn","true",timeout=20000)
            glyph_frames=int(ac.get_attribute("data-landing-glyph-frames"))
            animated.locator(".ascend-nav [data-ascend-motion]").click()
            animated.wait_for_timeout(500)
            paused_frames=int(ac.get_attribute("data-landing-glyph-frames"))
            animated.wait_for_timeout(500)
            assert int(ac.get_attribute("data-landing-glyph-frames"))==paused_frames
            animated.locator(".ascend-nav [data-ascend-motion]").click()
            for _ in range(40):
                if int(ac.get_attribute("data-landing-glyph-frames"))>paused_frames: break
                animated.wait_for_timeout(200)
            assert int(ac.get_attribute("data-landing-glyph-frames"))>paused_frames
            animated.screenshot(path=str(out/"animated-hero.png"))
            animated.evaluate("scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.32)")
            for _ in range(100):
                if abs(float(ac.get_attribute("data-progress"))-.32)<.025 and abs(float(ac.get_attribute("data-world-x"))+2.48)<.18: break
                animated.wait_for_timeout(200)
            assert abs(float(ac.get_attribute("data-progress"))-.32)<.04
            assert abs(float(ac.get_attribute("data-world-x"))+2.48)<.18
            print("Animated frame timing",ac.get_attribute("data-median-frame-ms"),"ms; render scale",ac.get_attribute("data-resolution-scale"),flush=True)
            animated.screenshot(path=str(out/"animated-left-stop.png"))
            animated.close()
            # A failed 3D scene must not trap visitors on an empty landing page.
            fallback=browser.new_page(viewport={"width":800,"height":600},reduced_motion="reduce")
            fallback.route("**/static/ascend/scene.html?*",lambda route: route.abort())
            fallback.goto(base+"/")
            expect(fallback.locator(".ascend-hero-title")).to_be_visible(timeout=20000)
            expect(fallback.locator("html")).to_have_attribute("data-ascend-intro","fallback-timeout")
            fallback.close()
            page.set_viewport_size({"width":1366,"height":768})
            page.goto(base+"/")
            page.locator("#cta a[href^='/login']").click(timeout=20000)
            expect(page.locator("#auth-email")).to_be_visible()
            expect(page.locator(".ascend-planet,.studio-auth-title,[data-cinema-toggle]")).to_have_count(0)
            page.screenshot(path=str(out/"classic-login.png"),full_page=True)
            assert not errors,errors
            assert not shader_errors,shader_errors
            browser.close()
    finally: server.shutdown()
