"""Desktop Cinema opt-in browser smoke. Uses disposable local data only."""
import os
import sys
import tempfile
import threading
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory(prefix="mc-cinema-") as tmp:
    os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(tmp) / "test.db")
    os.environ["SECRET_KEY"] = "cinema-smoke-test-not-production"
    os.environ["SECURE_COOKIES"] = "0"
    from app import app, db
    from playwright.sync_api import sync_playwright, expect
    from werkzeug.serving import make_server
    app.config.update(TESTING=True, SESSION_COOKIE_SECURE=False)
    with app.app_context():
        db.create_all()
    server = make_server("127.0.0.1", 0, app, threaded=True)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.socket.getsockname()[1]}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            page = browser.new_page(viewport={"width": 1366, "height": 768}, reduced_motion="reduce")
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            page.goto(base + "/?cinema=1")
            expect(page.locator(".cinema-world")).to_be_visible()
            expect(page.locator("[data-cinema-motion]")).to_have_attribute("aria-pressed", "true")
            expect(page.locator("[data-cinema-reference]")).to_be_visible()
            expect(page.locator("[data-cinema-canvas]")).to_be_hidden()
            page.wait_for_function("document.querySelector('[data-cinema-reference]').naturalWidth === 1672")
            assert page.locator("[data-cinema-reference]").evaluate("(im) => im.naturalHeight === 941")
            page.locator("[data-cinema-index='3']").click()
            expect(page.locator("[data-cinema-canvas]")).to_be_visible()
            expect(page.locator("[data-cinema-canvas]")).to_have_attribute("data-rendered", "true")
            # Count actual GPU pixels after draw; no fallback-only or empty canvas can pass.
            page.evaluate("""() => {const c=document.querySelector("[data-cinema-canvas]"); const gl=c.getContext("webgl"); window.mcPixels=[]; const original=gl.drawArrays.bind(gl); gl.drawArrays=(...args)=>{original(...args);const pixel=new Uint8Array(4);let visible=0;for(let y=1;y<8;y++)for(let x=1;x<8;x++){gl.readPixels(Math.floor(c.width*x/8),Math.floor(c.height*y/8),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);if(pixel[3]>0)visible++}window.mcPixels.push(visible)} }""")
            screenshot_dir = os.environ.get('MC_CINEMA_SCREENSHOTS')
            if screenshot_dir:
                Path(screenshot_dir).mkdir(parents=True, exist_ok=True)
            for n in range(6):
                page.locator(f"[data-cinema-index='{n}']").click()
                expect(page.locator(".cinema-world")).to_have_attribute("data-theme", str(n))
                expect(page.locator("[data-cinema-count]")).to_have_text(f"{n+1:02d} / 06")
                expect(page.locator("[data-cinema-index][aria-current]")).to_have_count(1)
                if n == 0:
                    expect(page.locator("[data-cinema-reference]")).to_be_visible()
                    expect(page.locator("[data-cinema-canvas]")).to_be_hidden()
                elif n in (1, 2):
                    expect(page.locator(".cinema-feature-photo")).to_be_visible()
                    page.wait_for_function("document.querySelector('.cinema-feature-photo').naturalWidth > 0")
                    expect(page.locator("[data-cinema-canvas]")).to_be_hidden()
                else:
                    expect(page.locator("[data-cinema-canvas]")).to_be_visible()
                    expect(page.locator("[data-cinema-reference]")).to_be_hidden()
                    assert page.evaluate("window.mcPixels.at(-1) > 0"), f"Scene {n} has no visible GPU pixels"
                if screenshot_dir:
                    page.screenshot(path=str(Path(screenshot_dir) / f"scene-{n}.png"))
            if screenshot_dir:
                page.set_viewport_size({"width":1920,"height":1080})
                page.locator("[data-cinema-index='0']").click()
                page.screenshot(path=str(Path(screenshot_dir) / "home-full-hd.png"))
            for w,h in [(1366,768),(1920,1080),(390,844)]:
                page.set_viewport_size({"width":w,"height":h})
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 3")
            page.locator("[data-cinema-index='0']").click()
            expect(page.locator("[data-cinema-reference]")).to_be_visible()
            if screenshot_dir:
                page.screenshot(path=str(Path(screenshot_dir) / "home-mobile.png"), full_page=True)
            page.set_viewport_size({"width":1366,"height":768})
            page.locator("[data-cinema-dot='1']").click()
            expect(page.locator(".cinema-world")).to_have_attribute("data-theme","1")
            page.locator("[data-cinema-index='0']").click()
            page.locator(".cinema-sign").click()
            expect(page.locator("#auth-email")).to_be_visible()
            if screenshot_dir:
                page.screenshot(path=str(Path(screenshot_dir) / "auth.png"), full_page=True)
            expect(page.locator(".interior-sculpture[data-render='photo']")).to_have_count(1)
            page.wait_for_function("document.querySelector('.interior-photo').naturalWidth > 0")
            expect(page.locator("input[name=csrf_token]").first).to_have_count(1)
            page.goto(base + "/register?cinema=1")
            page.locator("#auth-full-name").fill("Cinema Test")
            page.locator("#auth-email").fill("cinema-test@example.test")
            page.locator("#auth-password").fill("cinema-test-password-123")
            page.locator(".auth-submit-button").click()
            page.wait_for_url("**/dashboard")
            expect(page.locator(".welcome-banner, .simple-banner").first).to_be_visible()
            expect(page.locator(".open-world-navigation")).to_be_visible()
            if screenshot_dir:
                page.screenshot(path=str(Path(screenshot_dir) / "patient-home.png"), full_page=True)
            page.goto(base + "/games")
            expect(page.locator(".catalog-card")).to_have_count(6)
            expect(page.locator(".catalog-card:visible")).to_have_count(1)
            expect(page.locator("[data-open-select]")).to_have_count(6)
            for i in range(6):
                page.locator(f"[data-open-select='{i}']").click()
                expect(page.locator(".catalog-card:visible")).to_have_count(1)
                expect(page.locator(".catalog-card:visible .catalog-sculpture canvas")).to_have_attribute("data-rendered","true")
            page.locator("[data-open-select='0']").click()
            if screenshot_dir:
                page.screenshot(path=str(Path(screenshot_dir) / "game-showcase.png"), full_page=True)
            expect(page.locator(".interior-sculpture")).to_have_count(1)
            page.locator(".catalog-card a").first.click()
            expect(page.locator("#game-root")).to_be_visible()
            page.locator("#begin-game").click()
            expect(page.locator(".game-toolbar")).to_be_visible()
            for slug in ("words", "numbers", "pictures", "puzzle", "family"):
                page.goto(base + "/games/" + slug)
                expect(page.locator("#game-root")).to_be_visible()
                page.locator("#begin-game").click()
                expect(page.locator(".game-toolbar")).to_be_visible()
            page.goto(base + "/reminders")
            expect(page.locator(".interior-sculpture")).to_have_count(1)
            if screenshot_dir:
                page.screenshot(path=str(Path(screenshot_dir) / "reminders.png"), full_page=True)
            page.goto(base + "/family")
            expect(page.locator(".interior-sculpture[data-render='photo']")).to_have_count(1)
            page.wait_for_function("document.querySelector('.interior-photo').naturalWidth > 0")
            if screenshot_dir:
                page.screenshot(path=str(Path(screenshot_dir) / "family.png"), full_page=True)
            page.goto(base + "/dashboard")
            expect(page.locator(".interior-sculpture")).to_have_count(1)
            expect(page.locator("[data-quick-support-panel]")).to_be_visible()
            expect(page.locator(".open-world-navigation")).to_be_visible()
            for i in range(6):
                page.locator(f"[data-open-select='{i}']").click()
                expect(page.locator("[data-quick-support-panel]")).to_be_visible()
            page.locator("[data-open-select='2']").click()
            expect(page.locator(".patient-checkin")).to_be_visible()
            expect(page.locator(".welcome-banner")).to_be_hidden()
            expect(page.locator(".patient-checkin .focus-sculpture")).to_have_count(1)
            assert page.locator(".patient-checkin").evaluate("(el)=>getComputedStyle(el).boxShadow === 'none'")
            if screenshot_dir:
                page.screenshot(path=str(Path(screenshot_dir) / "patient-wellbeing.png"), full_page=True)
            page.locator("[data-open-select='0']").click()
            page.set_viewport_size({"width":800,"height":768})
            expect(page.locator(".open-world-navigation")).to_have_count(0)
            expect(page.locator(".patient-checkin")).to_be_visible()
            page.set_viewport_size({"width":1366,"height":768})
            expect(page.locator(".open-world-navigation")).to_be_visible()
            page.goto(base + "/?cinema=0")
            # Signed-in home may redirect; check that the visual opt-out works on the destination.
            page.goto(base + "/dashboard?cinema=0")
            assert not page.evaluate("document.documentElement.classList.contains('mc-cinema')")
            expect(page.locator(".interior-sculpture")).to_have_count(0)
            assert not errors, errors
            caregiver = browser.new_page(viewport={"width": 1920, "height": 1080}, reduced_motion="reduce")
            caregiver.on("pageerror", lambda err: errors.append(str(err)))
            caregiver.goto(base + "/register?cinema=1")
            caregiver.locator("#auth-full-name").fill("Cinema Caregiver")
            caregiver.locator("#auth-email").fill("cinema-caregiver@example.test")
            caregiver.locator("#auth-password").fill("cinema-test-password-123")
            caregiver.locator("input[name=role][value=caregiver]").check()
            caregiver.locator(".auth-submit-button").click()
            caregiver.wait_for_url("**/dashboard")
            expect(caregiver.locator(".caregiver-hero .interior-sculpture")).to_have_count(1)
            expect(caregiver.locator(".caregiver-stats")).to_be_visible()
            if screenshot_dir:
                caregiver.screenshot(path=str(Path(screenshot_dir) / "caregiver-home.png"), full_page=True)
            caregiver.locator("[data-open-select='1']").click()
            expect(caregiver.locator(".caregiver-connect-form")).to_be_visible()
            expect(caregiver.locator(".caregiver-support-section")).to_be_visible()
            expect(caregiver.locator("body")).to_have_attribute("data-cinema-palette", "4")
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
