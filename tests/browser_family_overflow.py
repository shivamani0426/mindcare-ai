"""Regression: seven photos must scroll inside My people, not the document."""
import base64
import os
import sys
import tempfile
import threading
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory(prefix="mindcare-family-overflow-") as tmp:
    os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(tmp) / "test.db")
    os.environ["SECRET_KEY"] = "synthetic-family-regression-only"
    os.environ["SECURE_COOKIES"] = "0"
    from app import app, db, User, FamilyMember
    from werkzeug.security import generate_password_hash
    from werkzeug.serving import make_server
    from playwright.sync_api import sync_playwright
    app.config.update(TESTING=True, SESSION_COOKIE_SECURE=False)
    with app.app_context():
        db.create_all()
        patient = User(name="Synthetic Patient", email="family-test@example.invalid",
                       password_hash=generate_password_hash("test-only-password-2026"),
                       role="patient", invite_code="QA123456")
        db.session.add(patient)
        db.session.flush()
        png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/GLwAAAAASUVORK5CYII=")
        for i in range(7):
            db.session.add(FamilyMember(patient_id=patient.id, name=f"Person {i+1}",
                                        relation="Family", image_bytes=png, mime_type="image/png"))
        db.session.commit()
    server = make_server("127.0.0.1", 0, app, threaded=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            for engine in ("firefox", "chromium"):
                browser = getattr(p, engine).launch()
                page = browser.new_page(viewport={"width":1649,"height":900})
                page.goto(url+"/login")
                page.locator('input[name="email"]').fill("family-test@example.invalid")
                page.locator('input[name="password"]').fill("test-only-password-2026")
                page.locator('.auth-v2-email-form button[type="submit"]').click()
                page.wait_for_url("**/dashboard")
                for width in (1649,1280,768,375,320):
                    page.set_viewport_size({"width":width,"height":900})
                    page.goto(url+"/family")
                    gallery=page.locator(".family-circular-gallery")
                    assert gallery.locator(".family-card").count()==7
                    page.evaluate("document.fonts.ready")
                    page.wait_for_function("""() => {
                      const el=document.querySelector('.family-circular-gallery');
                      return el.scrollWidth > el.clientWidth && el.getAttribute('aria-label').includes('image 1 of 7');
                    }""")
                    metrics=page.evaluate("""() => {
                      const g=document.querySelector('.family-circular-gallery');
                      const card=g.querySelector('.family-card');
                      const rect=g.getBoundingClientRect();
                      const heading=document.querySelector('.page-heading').getBoundingClientRect();
                      const back=document.querySelector('.cosmos-back').getBoundingClientRect();
                      return {viewport:innerWidth,doc:document.documentElement.scrollWidth,
                        left:rect.left,right:rect.right,headingLeft:heading.left,
                        headingRight:heading.right,backLeft:back.left,
                        centerError:Math.abs(card.offsetLeft+card.offsetWidth/2-g.scrollLeft-g.clientWidth/2)};
                    }""")
                    assert metrics["doc"] <= width+3, (engine,width,metrics)
                    assert metrics["left"] >= -1 and metrics["right"] <= width+1, (engine,width,metrics)
                    assert metrics["headingLeft"] >= 0 and metrics["headingRight"] <= width+1 and metrics["backLeft"] >= 0, (engine,width,metrics)
                    assert metrics["centerError"] <= 4, (engine,width,metrics)
                    page.locator(".family-gallery-next").click()
                    page.wait_for_function("document.querySelector('.family-circular-gallery').getAttribute('aria-label').includes('image 2 of 7')")
                    gallery.focus()
                    page.keyboard.press("End")
                    page.wait_for_function("document.querySelector('.family-circular-gallery').getAttribute('aria-label').includes('image 7 of 7')")
                    gallery.locator(".family-photo-trigger").last.click()
                    assert page.locator(".family-photo-viewer").is_visible()
                    page.locator(".family-viewer-close").click()
                    print(f"{engine} {width}px: seven photos, centered, no document overflow, navigation and viewer work")
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
