"""Mobile Chromium and WebKit smoke tests against disposable synthetic data."""
import os
import sys
import tempfile
import threading
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory(prefix="mindcare-mobile-") as tmp:
    os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(tmp) / "test.db")
    os.environ["SECRET_KEY"] = "local-synthetic-test-only"
    os.environ["SECURE_COOKIES"] = "0"
    from app import app, db
    from playwright.sync_api import sync_playwright
    from werkzeug.serving import make_server
    app.config.update(TESTING=True, SESSION_COOKIE_SECURE=False)
    with app.app_context():
        db.create_all()
    server = make_server("127.0.0.1", 0, app, threaded=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as p:
            for engine, device, role in [
                ("chromium", "Pixel 7", "patient"),
                ("webkit", "iPhone 13", "caregiver"),
            ]:
                browser = getattr(p, engine).launch()
                ctx = browser.new_context(**p.devices[device], reduced_motion="reduce")
                page = ctx.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.emulate_media(reduced_motion="no-preference")
                page.add_init_script("""(() => {
                    window.__mobileComet={starts:[],ends:[]};
                    document.addEventListener('mindcare:comet-started',e=>{
                        const el=document.getElementById('mc-carpet-intro');
                        window.__mobileComet.starts.push({...e.detail,
                            particles:el.querySelectorAll('.mc-comet-spark').length,
                            filter:getComputedStyle(el.querySelector('.mc-comet-blade')).filter,
                            covered:document.querySelector('.mc-world-root').inert});
                    });
                    document.addEventListener('mindcare:comet-finished',e=>window.__mobileComet.ends.push(e.detail));
                })()""")
                page.goto(base + "/?ascend=0")
                portal = page.locator("#mc-carpet-intro")
                portal.wait_for(state="hidden", timeout=6000)
                trace = page.evaluate("window.__mobileComet")
                assert len(trace["starts"]) == 1 and len(trace["ends"]) == 1, (engine, trace)
                start = trace["starts"][0]
                assert start["covered"] and start["particles"] == 14 and start["filter"] == "none", (engine, trace)
                assert start["x0"] > 0 > start["x1"] and start["y0"] < 0 < start["y1"] and start["travel"] <= 500, (engine, trace)
                assert trace["ends"][0]["reason"] in ("complete","deadline") and trace["ends"][0]["elapsed"] < 4000, (engine, trace)
                assert page.locator("#mc-carpet-enter,#mc-carpet-skip,.mc-comet-spark").count() == 0
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 3")
                print(engine, device, "automatic comet:", trace, flush=True)
                assert page.locator(".mc-hero-enter").is_visible()
                assert not page.locator(".mc-world-root").evaluate("el => el.inert")
                page.evaluate("window.MindcareGravity=undefined")
                page.evaluate("window.__portalNode = document.getElementById(\"mc-vortex\")")
                page.evaluate("""() => {
                    window.__openingTerminal = null;
                    window.__motionPhases = [];
                    document.addEventListener("mindcare:vortex-motion", event => {
                        const scene = document.querySelector(".mc-vacuum-scene");
                        const a = scene.getAnimations()[0];
                        const b = document.querySelector(".mc-vortex-space").getAnimations()[0];
                        window.__motionPhases.push({phase:event.detail.phase, shared:a.startTime === b.startTime, duration:a.effect.getTiming().duration,path:a.effect.getKeyframes().map(k=>({transform:k.transform,offset:k.computedOffset}))});
                    });
                    document.addEventListener('mindcare:vortex-opened', event => {
                        window.__openingTerminal = event.detail;
                    });
                }""")
                page.locator(".mc-hero-enter").click()
                assert page.locator("#mc-vortex").is_visible()
                page.wait_for_url("**/login", timeout=10000)
                assert page.evaluate("window.__portalNode === document.getElementById('mc-vortex')")
                terminal = page.evaluate("window.__openingTerminal")
                assert terminal is not None and terminal["landingOpacity"] <= .01 and abs(terminal["portalScale"] - 1) <= .01, (engine, "incomplete synchronized opening", terminal)
                page.wait_for_function("() => !document.documentElement.classList.contains('mc-vortex-arriving')", timeout=10000)
                assert page.locator("#auth-email").is_visible()
                assert page.locator("#mc-vortex").is_hidden()
                phases = page.evaluate("window.__motionPhases")
                assert [phase["phase"] for phase in phases] == ["absorbing", "emitting"] and all(phase["shared"] and phase["duration"] == 1650 for phase in phases), (engine, phases)
                assert len(phases[0]["path"]) == 33 and len(phases[1]["path"]) == 33 and all(a["transform"] == b["transform"] and abs(a["offset"] + b["offset"] - 1) < .00001 for a,b in zip(phases[0]["path"],reversed(phases[1]["path"]))), (engine, "spiral must reverse exactly")
                page.emulate_media(reduced_motion="reduce")
                page.goto(base + "/register")
                assert page.locator("#main").get_attribute("tabindex") == "-1"
                assert page.locator(".skip").count() == 1
                assert page.locator("#main").count() == 1
                assert page.locator(".auth-v2-email-form").is_visible()
                page.locator('input[name="name"]').fill("Synthetic " + role)
                page.locator('input[name="email"]').fill(role + "@example.invalid")
                page.locator('input[name="password"]').fill("demo-only-strong-password-2026")
                page.locator(f'input[name="role"][value="{role}"]').check(force=True)
                page.get_by_role("button", name="Create my account", exact=False).click()
                page.wait_for_url("**/dashboard")
                paths = ["/dashboard", "/reminders", "/family", "/account/security"]
                if role == "patient":
                    paths += ["/games", "/help", "/settings"]
                for path in paths:
                    response = page.goto(base + path)
                    assert response.status == 200, (engine, path, response.status)
                    page.wait_for_load_state("domcontentloaded")
                    assert page.locator("#main").is_visible()
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 3"), (engine, path)
                    assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
                assert not errors, (engine, errors)
                print(f"{engine} / {device} / {role}: passed {len(paths)} authenticated routes")
                ctx.close()
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
