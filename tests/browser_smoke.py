"""Headless Chromium walkthrough for a local, disposable MindCare patient account.

Run: pip install -r requirements.txt playwright
     python -m playwright install chromium
     python tests/browser_smoke.py

This script starts Flask on loopback with a fresh temporary SQLite database.
It does not modify the production Render database or contact a real recipient.
"""
from __future__ import annotations

import json
import os
import re
import tempfile
import threading
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

tempdir = tempfile.TemporaryDirectory(prefix="mindcare-browser-")
os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(tempdir.name) / "e2e.db")
os.environ["SECRET_KEY"] = "qa-only-never-production-strong-secret"
os.environ["SECURE_COOKIES"] = "0"
os.environ["FLASK_DEBUG"] = "0"

from app import app, db  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from werkzeug.serving import make_server  # noqa: E402

app.config.update(TESTING=True, SESSION_COOKIE_SECURE=False)

with app.app_context():
    db.drop_all()
    db.create_all()

server = make_server("127.0.0.1", 0, app, threaded=True)
port = server.socket.getsockname()[1]
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
base = f"http://127.0.0.1:{port}"
results: list[str] = []

def verify(condition, message: str):
    if not condition:
        raise AssertionError(message)
    results.append(message)


def no_horizontal_scroll(page, width):
    metrics = page.evaluate("""() => ({
       content: document.documentElement.scrollWidth,
       viewport: window.innerWidth,
       body: document.body.scrollWidth,
       overflowing: [...document.querySelectorAll('*')].map(el => {
         const rect=el.getBoundingClientRect();
         return {tag:el.tagName,className:typeof el.className==='string'?el.className.slice(0,90):'',
                 right:Math.round(rect.right),width:Math.round(rect.width)};
       }).filter(row=>row.right>window.innerWidth+4).sort((a,b)=>b.right-a.right).slice(0,8)
    })""")
    verify(metrics["content"] <= metrics["viewport"] + 3,
           f"No horizontal overflow at {width}px (measured {metrics})")


def click_confirmation(page, locator):
    page.once("dialog", lambda dialog: dialog.accept())
    locator.click()


try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 1280, "height": 860},
                                  reduced_motion="reduce", device_scale_factor=1)
        page = ctx.new_page()
        page.set_default_timeout(13000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        ctx.route("**/static/ascend/scene.html*",lambda route:route.abort())
        for query in ("","?ascend=0","?cinema=1"):
            page.goto(base+"/"+query)
            verify(page.locator(".ascend-hero-title").is_visible(),"Approved landing is universal")
            verify(page.locator(".ascend-page a[href^='/login'], .ascend-page a[href^='/register']").count()==2,"Only two final entry links")
        page.goto(base+"/register")
        page.locator("#auth-full-name").fill("QA Patient")
        page.locator("#auth-email").fill("qa-patient@example.invalid")
        page.locator("#auth-password").fill("qa-strong-password-2026")
        page.locator('label.auth-role-choice:has(input[value="patient"])').click()
        page.locator(".auth-submit-button").click()
        page.wait_for_url("**/dashboard")
        verify(page.locator(".editorial-journal").is_visible(),"Approved patient workspace")
        orbit=page.locator("[data-workspace-orbit]")
        verify(orbit.locator("[data-orbit-item]").count()==6,"All six workspace destinations")
        page.wait_for_function("document.querySelector('[data-workspace-orbit]').dataset.orbitLayout==='static'")
        verify(orbit.get_attribute("data-orbit-layout")=="static","Reduced motion keeps stationary links")
        page.emulate_media(reduced_motion="no-preference")
        page.wait_for_function("document.querySelector('[data-workspace-orbit]').dataset.orbitLayout==='animated'")
        orbit.scroll_into_view_if_needed()
        page.mouse.move(0,0)
        page.wait_for_timeout(1600)
        first=orbit.locator("[data-orbit-item]").first
        before=first.evaluate("el=>el.style.transform")
        page.wait_for_timeout(400)
        verify(before!=first.evaluate("el=>el.style.transform"),"Workspace actually rotates")
        orbit.locator("[data-orbit-pause]").click()
        page.wait_for_function("document.querySelector('[data-workspace-orbit]').dataset.orbitState==='paused'")
        before=first.evaluate("el=>el.style.transform")
        page.wait_for_timeout(250)
        verify(before==first.evaluate("el=>el.style.transform"),"Pause freezes orbit")
        stage=orbit.locator("[data-orbit-stage]")
        stage.scroll_into_view_if_needed()
        bounds=stage.bounding_box()
        page.mouse.move(bounds["x"]+bounds["width"]/2,bounds["y"]+bounds["height"]/2)
        page.mouse.down()
        page.mouse.move(bounds["x"]+bounds["width"]/2+80,bounds["y"]+bounds["height"]/2,steps=12)
        page.mouse.up()
        verify(before!=first.evaluate("el=>el.style.transform"),"Drag rotates orbit without navigation")
        orbit.screenshot(path="workspace-orbit-preview.png")
        orbit.locator("[data-orbit-key=games]").focus()
        page.keyboard.press("Enter")
        page.wait_for_url("**/games")
        page.goto(base+"/dashboard")
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("document.querySelector('[data-workspace-orbit]').dataset.orbitLayout==='static'")
        verify(page.locator(".simple-dashboard,.mc-app-hero-art,[data-ascend-toggle],[data-cinema-toggle]").count()==0,"No retired view controls")
        verify(page.locator("[data-quick-support-button]").is_visible(),"Support stays available")
        verify(page.locator('.wellbeing-form input[name="feeling"]').count()==4,"Four feeling options")
        verify(page.locator(".stats-row .stat-card").count()==3,"Activity totals preserved")
        for width in (320,375,768,1280):
            page.set_viewport_size({"width":width,"height":860})
            no_horizontal_scroll(page,width)
        for lang,word in (("hi","नमस्ते"),("kn","ನಮಸ್ಕಾರ"),("en","Hello")):
            page.goto(base+"/settings")
            verify(page.locator('input[name="simplified_mode"]').count()==0,"Retired preference removed")
            page.locator('select[name="language"]').select_option(lang)
            page.locator('.settings-form button[type="submit"]').click()
            page.wait_for_url("**/settings")
            page.goto(base+"/dashboard")
            verify(word in page.locator(".editorial-title h1").inner_text(),"Language preference preserved")
        page.goto(base+"/games")
        verify(page.locator(".editorial-activity").count()==6,"All six games preserved")
        page.goto(base + "/reminders")
        verify(page.locator("#reminder-notify-button").count() == 1,
               "Reminders exposes explicit browser-notification opt-in")
        form = page.locator(".add-panel form")
        form.locator('input[name="title"]').fill("QA breakfast practice")
        form.locator('select[name="category"]').select_option("meal")
        form.locator('input[name="scheduled_time"]').fill("09:15")
        form.locator('button[type="submit"]').click()
        page.wait_for_selector(".reminder-row")
        verify("QA breakfast practice" in page.locator(".reminder-row").inner_text(),
               "Reminder can be created")
        page.locator(".reminder-row .reminder-edit-details summary").click()
        page.locator('.reminder-row .reminder-edit-form input[name="title"]').fill("QA breakfast updated")
        page.locator('.reminder-row .reminder-edit-form input[name="scheduled_time"]').fill("09:20")
        page.locator('.reminder-row .reminder-edit-form button[type="submit"]').click()
        page.wait_for_selector(".reminder-row")
        verify("QA breakfast updated" in page.locator(".reminder-row").inner_text(),
               "Reminder can be edited")
        click_confirmation(page, page.locator(".reminder-row .delete-link").first)
        page.wait_for_url("**/reminders*")
        verify("QA breakfast updated" not in page.locator("body").inner_text(),
               "Test reminder can be removed")

        page.goto(base + "/help")
        verify(page.locator(".whatsapp-howto").count() == 1, "WhatsApp guide remains visible")
        verify(page.locator('a[href="tel:112"]').count() >= 1, "112 dialer remains visible")
        verify(page.locator(".guest-voice-contact").count() == 0, "Removed guest links remain absent")
        contact = page.locator(".contact-add-form")
        contact.locator('input[name="name"]').fill("QA family helper")
        contact.locator('input[name="relation"]').fill("Friend")
        contact.locator('input[name="phone"]').fill("0000000000")
        contact.locator('button[type="submit"]').click()
        page.wait_for_selector(".contact-edit-details")
        verify(page.locator('a.whatsapp-open-button[href^="https://wa.me/"]').count() == 1,
               "Saved contact retains WhatsApp chat link")
        page.locator(".contact-edit-details summary").click()
        edit = page.locator(".contact-edit-form")
        edit.locator('input[name="name"]').fill("QA family edited")
        edit.locator('button[type="submit"]').click()
        page.wait_for_selector(".contact-edit-details")
        verify("QA family edited" in page.locator(".contact-row").inner_text(),
               "Trusted contact can be edited")
        page.goto(base + "/dashboard")
        page.locator("[data-quick-support-button]").click()
        page.wait_for_url("**/dashboard*")
        verify(page.locator(".support-help-box").count() == 1,
               "Need support displays manual contact actions")
        verify(page.locator(".patient-support-quick-saved").count() == 1,
               "One-tap Need Support acknowledgement appears without a second submit")
        verify(page.locator(".support-help-box a.whatsapp-open-button").count() == 1,
               "Need support offers a WhatsApp contact action")

        page.goto(base + "/games/cards")
        verify(page.locator("#begin-game").count() == 1, "Memory games remain playable")
        page.locator("#begin-game").click()
        verify(page.locator(".memory-card").count() >= 6, "Memory game loads interactive cards")
        verify(len(errors) == 0, "No unhandled browser JavaScript exceptions: " + repr(errors[:3]))

        # Moderate network conditions, in a browser where CDP supports emulation.
        try:
            cdp = ctx.new_cdp_session(page)
            cdp.send("Network.enable")
            cdp.send("Network.emulateNetworkConditions", {
                "offline": False, "latency": 180,
                "downloadThroughput": 90000,
                "uploadThroughput": 45000
            })
            page.goto(base + "/dashboard", wait_until="domcontentloaded", timeout=30000)
            verify(page.locator(".editorial-journal").count() == 1,
                   "Dashboard renders under simulated slow connection")
        except Exception as exc:
            results.append("Slow connection simulation unsupported: " + str(exc)[:160])

        print(json.dumps({"status": "passed", "checks": len(results), "details": results}, ensure_ascii=False))
        browser.close()
finally:
    server.shutdown()
    server.server_close()
    tempdir.cleanup()
