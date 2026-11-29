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
            expect(page.locator(".ascend-hero-title")).to_be_visible()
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
            animated.goto(base+"/?ascend=1")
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
            page.set_viewport_size({"width":1366,"height":768})
            page.goto(base+"/")
            page.locator("#cta a[href^='/login']").click()
            expect(page.locator("#auth-email")).to_be_visible()
            expect(page.locator("body")).to_have_attribute("data-ascend-scene","ready",timeout=90000)
            assert page.locator(".auth-v2-story").evaluate("el=>getComputedStyle(el).backgroundImage==='none'")
            expect(page.frame_locator(".ascend-planet").locator("canvas")).to_have_attribute("data-progress","0.3200",timeout=30000)
            assert page.locator(".auth-v2-form-panel").evaluate("el=>getComputedStyle(el).boxShadow==='none'")
            expect(page.locator(".studio-auth-title")).to_be_visible()
            assert page.locator(".auth-v2-story").bounding_box()["x"] < page.locator(".auth-v2-form-panel").bounding_box()["x"]
            page.set_viewport_size({"width":390,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+3")
            page.screenshot(path=str(out/"login-mobile.png"),full_page=True)
            page.set_viewport_size({"width":1366,"height":768})
            page.screenshot(path=str(out/"login.png"),full_page=True)
            page.goto(base+"/register?ascend=1")
            expect(page.locator("#auth-email")).to_be_visible()
            page.locator("#auth-full-name").fill("Ascend Test")
            page.locator("#auth-email").fill("ascend-test@example.test")
            page.locator("#auth-password").fill("ascend-test-password-123")
            page.locator(".auth-submit-button").click()
            page.wait_for_url("**/dashboard")
            expect(page.locator("[data-quick-support-button]")).to_be_visible()
            expect(page.locator(".ascend-planet")).to_have_count(1)
            expect(page.locator("body")).to_have_attribute("data-ascend-scene","ready",timeout=90000)
            expect(page.locator(".editorial-journal")).to_be_visible()
            expect(page.locator(".patient-top-tiles,.dashboard-grid,.mc-app-hero-art")).to_have_count(0)
            assert page.locator(".patient-today").evaluate("el=>getComputedStyle(el).boxShadow==='none'")
            page.screenshot(path=str(out/"patient.png"))
            expect(page.locator("#milo-roamer")).to_have_count(0)
            for route in ("/games","/family","/reminders","/help","/settings"):
                page.goto(base+route)
                expect(page.locator("main")).to_be_visible()
                assert page.evaluate("document.documentElement.classList.contains('mc-ascend')")
                expect(page.locator("body")).to_have_attribute("data-ascend-scene","ready",timeout=90000)
                if route=="/help":
                    assert page.locator(".sos-callout h2").evaluate("el=>getComputedStyle(el).color")=="rgb(255, 180, 181)"
                    assert page.locator(".sos-callout").evaluate("el=>getComputedStyle(el).backgroundColor")=="rgb(36, 23, 30)"
                    expect(page.locator(".sos-callout a[href='tel:112']")).to_be_visible()
                if route=="/settings":
                    assert page.locator(".settings-options").evaluate("el=>getComputedStyle(el).backgroundColor")=="rgba(0, 0, 0, 0)"
                page.screenshot(path=str(out/(route[1:]+".png")))
                if route in ("/help","/settings","/reminders","/games","/family"):
                    page.set_viewport_size({"width":390,"height":844})
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+3"),route
                    page.set_viewport_size({"width":1366,"height":768})
            for slug in ("cards","words","numbers","pictures","puzzle","family"):
                response=page.goto(base+"/games/"+slug)
                assert response.status==200
                expect(page.locator("main")).to_be_visible()
                page.screenshot(path=str(out/("play-"+slug+".png")))
            page.goto(base+"/dashboard")
            page.set_viewport_size({"width":390,"height":844})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+3")
            page.screenshot(path=str(out/"patient-mobile.png"),full_page=True)
            page.set_viewport_size({"width":1366,"height":768})
            caregiver=browser.new_page(viewport={"width":1366,"height":768},reduced_motion="reduce")
            caregiver.on("pageerror",lambda e:errors.append(str(e)))
            caregiver.on("console",console)
            caregiver.goto(base+"/register?ascend=1")
            caregiver.locator("#auth-full-name").fill("Ascend Caregiver")
            caregiver.locator("#auth-email").fill("ascend-caregiver@example.test")
            caregiver.locator("#auth-password").fill("ascend-caregiver-password-123")
            caregiver.locator('label.auth-role-choice:has(input[value="caregiver"])').click()
            expect(caregiver.locator('input[name="role"][value="caregiver"]')).to_be_checked()
            caregiver.locator(".auth-submit-button").click()
            caregiver.wait_for_url("**/dashboard")
            expect(caregiver.locator(".caregiver-v2")).to_be_visible()
            expect(caregiver.locator("body")).to_have_attribute("data-ascend-scene","ready",timeout=90000)
            caregiver.screenshot(path=str(out/"caregiver.png"))
            caregiver.close()
            page.goto(base+"/dashboard?ascend=0&cinema=0")
            expect(page.locator(".editorial-journal")).to_be_visible()
            expect(page.locator("[data-ascend-toggle],[data-cinema-toggle],.simple-dashboard")).to_have_count(0)
            expect(page.locator(".ascend-planet")).to_have_count(1)
            assert not errors,errors
            assert not shader_errors,shader_errors
            browser.close()
    finally: server.shutdown()
