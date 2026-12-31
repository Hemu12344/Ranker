"""Exercise guided manual paths against the disposable release server only."""
import json
import re
import sys
import shutil
from playwright.sync_api import sync_playwright,expect

config=json.load(sys.stdin)
base=config["base"]
assert re.fullmatch(r'http://127\.0\.0\.1:\d+',base)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
    for intent,token in config["sessions"].items():
        page=browser.new_page(viewport={"width":360,"height":800})
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base+"/") else r.abort())
        page.add_init_script("localStorage.setItem('rankai_token',"+json.dumps(token)+")")
        page.goto(base+"/onboarding")
        if intent=="web":
            page.get_by_role("button",name="Grow my existing website").click()
            page.get_by_label("Website address").fill("ceramics.example.com")
            page.get_by_role("button",name="Enter details without reading").click()
        else:
            page.get_by_role("button",name="Manage several businesses").click()
            page.get_by_role("button",name="Continue without a website").click()
        page.get_by_label("Shop or business name").fill("Ceramics "+intent)
        page.get_by_label("City or town").fill("Jaipur")
        page.get_by_label("Business category").fill("Pottery")
        page.reload()
        expect(page.get_by_label("City or town")).to_have_value("Jaipur")
        with page.expect_response("**/api/experience/entry/confirm") as response:
            page.get_by_role("button",name="Confirm and save privately").click()
        assert response.value.status==201
        expect(page).to_have_url(base+"/dashboard?business="+response.value.json()["businessId"])
        expect(page.get_by_label("Active business",exact=True).first).to_contain_text("Ceramics "+intent)
        assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('growbhaya:shop:'))")
        page.close()
    browser.close()
    print('PASS: mobile website and first-client profile, resume, owner approval and correct dashboard')
