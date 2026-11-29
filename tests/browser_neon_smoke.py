"""Actual NeonGlyphs WebGL2 shader and fallback checks with synthetic local data."""
import os,sys,tempfile,threading
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory(prefix="mc-neon-") as tmp:
    os.environ["DATABASE_URL"]="sqlite:///"+str(Path(tmp)/"test.db")
    os.environ["SECRET_KEY"]="neon-smoke-synthetic"
    os.environ["SECURE_COOKIES"]="0"
    from app import app,db
    from werkzeug.serving import make_server
    from playwright.sync_api import sync_playwright,expect
    app.config.update(TESTING=True,SESSION_COOKIE_SECURE=False)
    with app.app_context(): db.create_all()
    server=make_server("127.0.0.1",0,app,threaded=True)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(args=["--enable-webgl","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            page=browser.new_page(viewport={"width":640,"height":480},reduced_motion="no-preference")
            errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(base+"/login")
            layer=page.locator("[data-neon-glyphs]")
            expect(layer).to_have_attribute("data-glyph-renderer","webgl2",timeout=60000)
            frame=int(layer.get_attribute("data-glyph-frame"))
            page.wait_for_function("(n)=>Number(document.querySelector('[data-neon-glyphs]').dataset.glyphFrame)>n",arg=frame,timeout=20000)
            assert layer.evaluate("(el)=>getComputedStyle(el).pointerEvents")=="none"
            page.locator("[data-neon-toggle]").click()
            expect(layer).to_have_attribute("data-glyph-paused","")
            frame=layer.get_attribute("data-glyph-frame")
            page.wait_for_timeout(500)
            assert layer.get_attribute("data-glyph-frame")==frame
            page.locator("[data-neon-toggle]").click()
            page.emulate_media(reduced_motion="reduce")
            expect(layer).to_be_hidden()
            page.emulate_media(reduced_motion="no-preference")
            expect(layer).to_be_visible()
            assert not errors,errors
            print("Actual WebGL2 renderer, advancing frames, non-blocking layer and pause verified")
            browser.close()
            fallback=p.chromium.launch(args=["--disable-webgl"])
            page=fallback.new_page(viewport={"width":640,"height":480},reduced_motion="no-preference")
            page.goto(base+"/login")
            expect(page.locator("[data-neon-glyphs]")).to_have_attribute("data-glyph-renderer","fallback")
            assert page.locator("#auth-email").is_visible()
            assert page.locator(".mc-neon-fallback canvas").count()==1
            fallback.close()
            print("No-WebGL fallback retains login")
    finally: server.shutdown()
