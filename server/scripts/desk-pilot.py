"""Review private portfolio and website decisions against the paired local API."""
import json
import os
import re
import shutil
import sys
from playwright.sync_api import sync_playwright,expect

config=json.load(sys.stdin)
base=config["base"]
assert re.fullmatch(r'http://127\.0\.0\.1:\d+',base)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
    errors=[]
    for intent,token in config["sessions"].items():
        page=browser.new_page(viewport={"width":360,"height":850},reduced_motion="reduce")
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base+"/") else r.abort())
        page.add_init_script("localStorage.setItem('rankai_token',"+json.dumps(token)+")")
        page.goto(base+("/owner?tab=Operations" if intent=="owner" else "/dashboard?business="+config["businesses"][intent]))
        def picture(name,selector):
            el=page.locator(selector)
            expect(el).to_be_visible()
            for width in [320,390,1280]:
                page.set_viewport_size({"width":width,"height":980})
                page.evaluate("document.fonts.ready")
                assert el.evaluate("e=>e.scrollWidth<=e.clientWidth+1"), (name,width)
                if os.getenv("SCREEN_DIR"):
                    page.mouse.move(2,2)
                    el.evaluate("e=>window.scrollBy({top:e.getBoundingClientRect().top-135, behavior:'instant'})")
                    el.screenshot(path=os.path.join(os.environ["SCREEN_DIR"],name+str(width)+".png"),animations="disabled")
        page.on("dialog",lambda d:d.accept("Fixture review") if d.type=="prompt" else d.accept())
        if intent=="web":
            expect(page.locator(".gd-work")).to_contain_text("Page title")
            page.get_by_label("Proposed text").fill("Jaipur pottery | Ceramics")
            page.get_by_role("button",name="Approve & track").click()
            expect(page.locator(".gd-work")).to_contain_text("Waiting for a new check")
            expect(page.locator(".gd-work")).to_contain_text("Jaipur pottery | Ceramics")
            with page.expect_download() as task:
                page.get_by_role("button",name="Download instructions").click()
            assert "Jaipur pottery | Ceramics" in task.value.path().read_text()
            picture("growth",".gd-growth")
            page.get_by_role("button",name="Close review").click()
            expect(page.get_by_role("button",name="Approve & track")).to_be_visible()
        elif intent=="team":
            expect(page.locator(".gd-clients a")).to_have_count(3)
            page.get_by_role("button",name="Approve report").click()
            expect(page.get_by_role("button",name="Download report")).to_be_visible()
            picture("portfolio",".gd-team")
            with page.expect_download() as saved:
                page.get_by_role("button",name="Download report").click()
            html=saved.value.path().read_text()
            assert "Ceramics team" in html and "Other client" not in html and "<script" not in html
            page.get_by_role("button",name="Withdraw approval").click()
            expect(page.get_by_role("button",name="Approve report")).to_be_visible()
        else:
            group=page.locator(".ops-controls").filter(has_text="AI budgets")
            group.get_by_role("button",name="Pause",exact=True).first.click()
            expect(group.get_by_role("button",name="Resume",exact=True)).to_be_visible()
            picture("operator",".ops-controls:has-text('AI budgets')")
            group.get_by_role("button",name="Resume",exact=True).click()
            expect(group.get_by_role("button",name="Pause",exact=True)).to_have_count(4)
        page.close()
    assert not errors,errors
    browser.close()
    print("PASS: Growth consent, signed-off client download, withdrawal and provider pause on paired app at 320, 390 and 1280 px")
