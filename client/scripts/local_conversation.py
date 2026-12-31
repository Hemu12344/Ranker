"""Standard owner flow using only local Chromium fixtures."""
from urllib.parse import urlsplit
from playwright.sync_api import expect


def verify_conversation(browser, base, capture):
    writes, errors = [], []
    failure = {}
    def reply(route):
        req = route.request
        path = urlsplit(req.url).path
        if not req.url.startswith(base+"/"):
            return route.abort()
        if not path.startswith("/api/"):
            return route.continue_()
        if path == "/api/site":
            return route.fulfill(json={"content":{"pages":{}}})
        if path == "/api/auth/me":
            return route.fulfill(json={"data":{"user":{"id":"owner","emailVerified":True,
                "workspaceRole":"owner"},"workspace":{"id":"workspace"}}})
        if req.method not in ("GET", "OPTIONS"):
            writes.append((path, req.post_data_json))
            if path == "/api/businesses":
                if failure.get("create"):
                    return route.abort()
                return route.fulfill(status=201,json={"data":{"_id":"shop"}})
            if path == "/api/experience":
                if failure.pop("preferences",False):
                    return route.fulfill(status=503,json={})
                return route.fulfill(json={"data":req.post_data_json})
        return route.fulfill(status=404,json={})

    def owner(width=390, language="en"):
        page=browser.new_page(viewport={"width":width,"height":920}, reduced_motion="reduce")
        page.set_default_timeout(9000)
        page.route("**/*", reply)
        page.on("pageerror", lambda e:errors.append(str(e)))
        page.add_init_script("""localStorage.setItem('rankai_token','fixture')
            localStorage.setItem('rankai_onboarding_pending','true')
            window.SpeechRecognition=window.webkitSpeechRecognition=undefined""")
        page.goto(base+"/onboarding?start=local&lang="+language)
        expect(page.locator(".gs-chat textarea")).to_be_visible()
        return page

    def send(page, answer):
        page.locator(".gs-chat textarea").fill(answer)
        page.locator(".gs-chat .gs-primary").click()

    page=owner(1360, "hinglish")
    expect(page.locator(".gs-language select")).to_have_value("hinglish")
    capture(page,"local-desktop")
    page.set_viewport_size({"width":390,"height":915})
    page.locator(".gs-reply button").click()
    expect(page.get_by_role("alert")).to_be_visible()
    send(page, "Meera Studio")
    page.locator(".gs-language select").select_option("hi")
    send(page, "Jaipur")
    capture(page,"local-phone")
    send(page, "Kirana")
    expect(page.locator(".gs-proof")).to_contain_text("Jaipur")
    capture(page,"local-review")
    page.locator(".gs-language select").select_option("en")
    page.get_by_label("Business category").fill("Retail")
    page.locator(".gs-progress button").click()
    page.locator(".gs-chat>button").nth(1).click()
    send(page, "Ajmer")
    expect(page.get_by_label("Business category")).to_have_value("Retail")
    expect(page.locator(".gs-proof")).to_contain_text("Ajmer")
    assert not writes
    failure["preferences"]=True
    page.locator(".gs-primary").click()
    expect(page.get_by_role("alert")).to_contain_text("business is saved")
    expect(page.get_by_label("Business category")).to_be_disabled()
    page.get_by_role("button",name="Save preferences").click()
    expect(page).to_have_url(base+"/dashboard?business=shop")
    assert [path for path,_ in writes]==["/api/businesses", "/api/experience", "/api/experience"]
    assert writes[0][1]["city"]=="Ajmer" and writes[0][1]["products"]==["Kirana"]
    assert writes[0][1]["category"]=="Retail" and writes[1][1]["mode"]=="simple"
    assert writes[1]==writes[2]
    page.close()
    print("PASS: multilingual owner chat, voice fallback, correction, approval and preference retry")

    writes.clear()
    page=owner(320)
    send(page,"Meera")
    page.get_by_role("button",name="Google Maps or full setup").click()
    expect(page.locator("input[name=name]")).to_have_value("Meera")
    expect(page.locator(".listing-search")).to_be_visible()
    page.close()
    for expired in (True,False):
        page=owner(320)
        send(page,"Test Salon")
        send(page,"Agra")
        send(page,"Salon")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        if expired:
            page.evaluate("localStorage.setItem('rankai_token','another-account')")
        else:
            failure["create"]=True
        page.locator(".gs-primary").click()
        expect(page.get_by_role("alert")).to_contain_text("session changed" if expired else "could not verify")
        expect(page.locator(".gs-primary")).to_have_text("Open dashboard")
        if not expired:
            page.locator(".gs-primary").click()
            expect(page).to_have_url(base+"/dashboard")
            assert not page.evaluate("localStorage.getItem('rankai_onboarding_pending')")
        assert len(writes)==(0 if expired else 1)
        page.close()
    assert not errors, errors
    print("PASS: full setup alternative, changed account and lost create response")
