"""Mobile guided registration. Network calls are limited to a local build and fixtures."""
import os
import shutil
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:4173"
previews, saved, errors = [], [], []

def api(route):
    req = route.request
    path = urlparse(req.url).path
    if not req.url.startswith(BASE+"/"):
        return route.abort()
    if not path.startswith("/api/"):
        return route.continue_()
    if path == "/api/site":
        return route.fulfill(json={"content":{"pages":{}}})
    if path == "/api/auth/register":
        return route.fulfill(status=201,json={"data":{"token":"demo-only"}})
    if path == "/api/auth/me":
        return route.fulfill(json={"data":{
            "user":{"id":"user","emailVerified":True,"workspaceRole":"owner"},
            "workspace":{"id":"brand","simpleSetup":{"first":True,"adaptive":True}}}})
    if path == "/api/experience/entry/preview":
        previews.append(req.post_data_json)
        if len(previews)==1:
            return route.abort()
        return route.fulfill(json={"website":"https://bakery.example.com/","fields":{
            "name":"Fresh Bread","city":"Agra","category":"Bakery","about":"Rye bread"}})
    if path == "/api/experience/entry/confirm":
        saved.append(req.post_data_json)
        return route.abort() if len(saved)==1 else route.fulfill(status=409,json={})
    route.fulfill(status=404,json={})

def capture(page,name):
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), name
    if os.getenv('SCREEN_DIR'):
        page.screenshot(path=os.path.join(os.environ["SCREEN_DIR"],name+".png"),animations="disabled")

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
    page=browser.new_page(viewport={"width":1360,"height":900},reduced_motion="reduce")
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/*",api)
    page.goto(BASE)
    expect(page.locator(".gb-start")).to_be_visible()
    capture(page,"entry-desktop")
    for width in [1360,768,390,320]:
        page.set_viewport_size({"width":width,"height":880})
        for tab in range(3):
            page.locator(".gb-entry-tools button").nth(tab).click()
            for language in ["en","hi","hinglish"]:
                page.locator(".gb-entry-tools select").select_option(language)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            page.locator(".gb-entry-tools select").select_option("en")
            if width==390: capture(page,"entry-"+str(tab))
            page.locator(".gb-direct button").nth(1).click()
            expect(page.locator(".gb-direct button").nth(1)).to_have_attribute("aria-pressed","true")
            if tab==0:
                switch=page.locator(".gb-design-options button").last
                switch.click()
                expect(switch).to_have_attribute("aria-pressed","true")
                if width==390: capture(page,"entry-studio")
            for index in [2,0]:
                page.locator(".gb-direct button").nth(index).click()
                expect(page.locator(".gb-direct button").nth(index)).to_have_attribute("aria-pressed","true")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert not previews and not saved
    print("PASS: responsive landing, 3 languages, 3 routes and interactive samples at 320 to 1360 px")

    # All public signup entry points must carry the same two allowlisted values.
    page.goto(BASE+"/?start=local&lang=hinglish&ref=discard")
    expect(page.locator(".gb-window")).to_be_visible()
    for mode in ("Ocean","Plum","Forest"):
        if mode=="Ocean":
            page.locator(".gb-direct button").nth(1).click()
        page.locator(".gb-design-options button").filter(has_text=mode).click()
        expect(page.locator(".gb-window")).to_have_attribute("data-palette",mode)
        assert page.locator(".gb-shelf li").count()==3
    page.locator(".gb-entry-tools button").nth(2).click()
    page.reload()
    expect(page.locator(".gb-entry-tools button").last).to_have_attribute("aria-pressed","true")
    signup="/login?mode=register&start=team&lang=hinglish"
    for selector in (".gb-actions .gb-primary",".gb-start .gb-primary",".gb-map a[href*='mode=register']"):
        expect(page.locator(selector)).to_have_attribute("href",signup)
    page.locator(".gb-actions .gb-primary").click()
    expect(page).to_have_url(BASE+signup)
    page.locator("[data-language=hinglish]").click()
    expect(page.locator(".ga h2")).to_have_text("Aap kya karna chahte hain?")
    page.locator(".gb-path").last.click()
    expect(page.locator(".ga h2")).to_have_text("Apna account banayein")
    expect(page.locator(".ga-workspace")).not_to_have_attribute("open","")
    expect(page.locator(".ga-choice")).to_have_text("Mere clients")
    page.locator("input[name=name]").fill("Sample Owner")
    page.locator(".ga-submit").click()
    page.locator("input[name=email]").fill("sample@example.invalid")
    page.locator(".ga-submit").click()
    page.locator("input[name=password]").fill("demo-value")
    page.locator(".ga footer button").click()
    expect(page.locator("input[name=password]")).to_have_count(0)
    expect(page.locator("input[name=username]")).to_have_value("")
    page.locator("input[name=username]").fill("sample@example.invalid")
    page.locator(".gb-login .ga-submit").click()
    expect(page.locator("input[name=password]")).to_have_value("")
    page.locator(".ga footer button").click()
    expect(page).to_have_url(BASE+signup)
    page.locator(".gb-path").last.click()
    page.locator(".ga-choice").click()
    expect(page.locator(".gb-entry-tools select")).to_have_value("hinglish")
    page.locator(".gb-entry-tools select").select_option("hi")
    page.locator(".gb-entry-tools button").first.click()
    page.locator(".gb-start .gb-primary").click()
    page.locator("[data-language=hi]").click()
    page.locator(".gb-path").first.click()
    expect(page.locator(".gb-shop-chat")).to_contain_text("वेबसाइट का मुफ़्त नमूना")
    page.locator(".gb-later").click()
    expect(page.locator(".ga h2")).to_have_text("अपना खाता बनाएँ")
    expect(page.locator(".ga-choice")).to_have_text("मेरी दुकान")
    capture(page,"signup-hindi")
    page.go_back()
    expect(page.locator(".gb-entry-tools select")).to_have_value("hi")
    assert not previews and not saved
    print("PASS: design changes, refresh, all three signup links, Hindi, Hinglish and return without password retention")
    page.goto(BASE)
    page.get_by_role("button",name="My website").click()
    page.locator(".gb-start .gb-primary").click()
    expect(page).to_have_url(BASE+"/login?mode=register&start=web&lang=en")
    page.locator("[data-language=en]").click()
    page.locator(".gb-path").nth(1).click()
    page.get_by_label("Full name").fill("Test Owner")
    page.locator(".ga-submit").click()
    page.get_by_label("Email address").fill("owner@example.invalid")
    page.locator(".ga-submit").click()
    page.locator("input[name=password]").fill("Test-setup-only")
    page.locator(".ga-submit").click()
    url=page.get_by_label("Website address")
    expect(url).to_be_visible()
    url.fill("https://127.0.0.1")
    page.get_by_role("button",name="Read my homepage").click()
    expect(page.get_by_role("alert")).to_contain_text("public domain")
    assert not previews
    url.fill("bakery.example.com")
    page.get_by_role("button",name="Read my homepage").click()
    expect(page.get_by_role("alert")).to_contain_text("Connection lost")
    page.get_by_role("button",name="Read my homepage").click()
    expect(page.get_by_label("City or town")).to_have_value("Agra")
    assert previews==[{"consent":True,"website":"https://bakery.example.com/"}]*2 and not saved
    page.get_by_label("City or town").fill("Mathura")
    page.reload()
    expect(page.get_by_label("City or town")).to_have_value("Mathura")
    capture(page,"entry-review")
    page.get_by_role("button",name="Confirm and save privately").click()
    expect(page.get_by_role("alert")).to_contain_text("Retry safely")
    page.get_by_role("button",name="Confirm and save privately").click()
    expect(page.get_by_role("alert")).to_contain_text("already has a business")
    assert len(saved)==2 and saved[0]==saved[1] and saved[0]["city"]=="Mathura" and saved[0]["approved"]
    assert len(previews)==2
    print("PASS: registration intent, invalid address, offline retry, correction, refresh and explicit approval")
    page.get_by_role("button",name="Choose another starting point").click()
    page.get_by_role("button",name="Manage several businesses").click()
    page.get_by_role("button",name="Continue without a website").click()
    expect(page.get_by_label("City or town")).to_have_value("")
    page.get_by_label("City or town").fill("Jaipur")
    page.get_by_label("Business category").fill("Salon")
    page.get_by_label("Shop or business name").fill("Test Salon")
    page.get_by_role("button",name="Confirm and save privately").click()
    expect(page.get_by_role("alert")).to_contain_text("already has a business")
    assert len(saved)==3 and "website" not in saved[2] and saved[2]["intent"]=="team"
    page.evaluate("localStorage.setItem('rankai_token','different-account')")
    page.get_by_role("button",name="Confirm and save privately").click()
    expect(page.get_by_role("alert")).to_contain_text("session changed")
    assert len(saved)==3 and len(previews)==2
    assert not errors, errors
    print("PASS: team workspace without a site, separate drafts and shared-phone session changes")
    from local_conversation import verify_conversation
    verify_conversation(browser, BASE, capture)
    from landing_tools import verify_landing_tools
    verify_landing_tools(browser, BASE, capture)
    browser.close()
