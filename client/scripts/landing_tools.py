"""No-login flows. Deny writes and external requests, including submitted URLs."""
from urllib.parse import urlsplit
from playwright.sync_api import expect


def verify_landing_tools(browser, base, capture):
    errors, hits, media = [], [], []

    def intercept(route):
        req = route.request
        url = urlsplit(req.url)
        if not req.url.startswith(base+"/") or req.method!="GET":
            hits.append(req.method+" "+url.path)
            return route.abort()
        if url.path=="/api/site":
            return route.fulfill(json={"content":{"pages":{}}})
        if url.path.startswith("/api/"):
            hits.append(url.path)
            return route.abort()
        if url.path.endswith(".mp4"):
            media.append(url.path)
        return route.continue_()

    def visit(width, motion):
        p=browser.new_page(viewport={"width":width,"height":870},reduced_motion=motion)
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.set_default_timeout(15000)
        p.route("**/*",intercept)
        p.goto(base+"/")
        expect(p.locator(".gb-try")).to_be_visible(timeout=15000)
        return p

    p=visit(390,"reduce")
    assert not p.context.cookies()
    expect(p.locator(".gb-notice")).to_have_count(0)
    expect(p.locator(".gb-notice")).to_be_visible(timeout=9000)
    capture(p,"choice")
    p.locator(".gb-notice-options button").last.click()
    p.locator(".gb-entry-tools button").nth(1).click()
    p.locator(".gb-entry-tools select").select_option("hi")
    p.goto(base+"/")
    expect(p.locator(".gb-entry-tools select")).to_have_value("hi")
    expect(p.locator(".gb-scene")).to_have_attribute("data-intent","web")
    p.locator(".gb-cookie-settings").click()
    p.locator(".gb-notice-options button").first.click()
    assert p.evaluate("document.cookie")=="gb_landing_v1=essential"
    p.goto(base+"/")
    expect(p.locator(".gb-scene")).to_have_attribute("data-intent","local")
    expect(p.locator(".gb-entry-tools select")).to_have_value("en")
    p.locator(".gb-watch-button").click()
    p.wait_for_timeout(300)
    assert not media,media
    print("PASS: deferred consent, remember and revoke, no reduced-motion video transfer")

    def enter(text):
        p.locator(".gb-try input").fill(text)
        p.locator(".gb-try button").click()

    def download():
        with p.expect_download() as receipt:
            p.locator(".gb-export").click()
        data=receipt.value.path().read_bytes()
        receipt.value.delete()
        return data

    enter("Asha Bakery")
    expect(p.locator(".gb-workbench select")).to_have_value("food",timeout=12000)
    p.locator(".gb-workbench input").fill("Baked in Agra")
    p.locator(".gb-swatches button").last.click()
    capture(p,"free-design")
    assert download().startswith(b"\x89PNG")
    p.keyboard.press("Escape")
    expect(p.locator(".gb-try input")).to_be_focused()
    assert "Asha" not in p.url and not p.evaluate("JSON.stringify(localStorage).includes('Asha Bakery')")
    p.set_viewport_size({"width":320,"height":760})
    p.locator(".gb-entry-tools button").nth(1).click()
    enter("https://name@example.org")
    expect(p.locator(".gb-try [role=alert]")).to_be_visible()
    enter("example.org/india/Pottery_shop")
    expect(p.locator(".gb-snippet")).to_contain_text("Pottery shop")
    p.locator(".gb-sheet textarea").fill("A local ceramics workshop")
    capture(p,"free-search")
    assert b"ceramics workshop" in download()
    p.locator(".gb-close-tool").click()
    p.locator(".gb-entry-tools button").last.click()
    enter("Meera Ceramics")
    expect(p.locator(".gb-compare")).to_be_visible()
    assert b"Meera Ceramics" in download()
    p.locator(".gb-sheet input").first.fill("Blue Studio")
    fields=p.locator(".gb-counts input")
    for n,value in enumerate(["20","32","8"]):
        fields.nth(n).fill(value)
    expect(p.locator(".gb-export")).to_be_disabled()
    fields.nth(1).fill("12")
    expect(p.locator(".gb-compare")).to_contain_text("60%")
    capture(p,"free-compare")
    assert b"percentage points   20" in download()
    p.locator(".gb-close-tool").click()
    assert not hits and not errors,(hits,errors)
    p.close()
    print("PASS: no-login shop image, URL snippet and comparison downloads without remote requests")

    p=visit(1280,"no-preference")
    p.locator(".gb-watch-button").click()
    expect(p.locator(".gb-watch")).to_be_in_viewport()
    # Some Linux Chromium builds do not ship the H.264 codec.
    playable=p.evaluate("""Boolean(document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"'))""")
    if playable:
        p.wait_for_function("document.querySelector('.gb-film video').currentTime>.2")
        p.locator(".gb-transport button").click()
        p.locator(".gb-watch").scroll_into_view_if_needed()
        assert p.locator(".gb-film video").evaluate("v=>v.paused && v.muted")
    expect(p.locator(".gb-notice")).to_be_visible(timeout=8000)
    p.locator(".gb-notice-options button").first.click()
    for i,kind in enumerate(["local","web","team"]):
        p.locator(".gb-watch-nav button").nth(i).click()
        expect(p.locator(".gb-film video")).to_have_attribute("src","/tours/"+kind+".mp4")
        p.locator(".gb-chapter").nth(1).click()
        if playable:
            p.wait_for_function("document.querySelector('.gb-film video').currentTime>6 && document.querySelector('.gb-film video').paused")
        p.locator(".gb-choice-row button").first.click()
        expect(p.locator(".gb-choice-row")).to_contain_text("kept for edits")
        p.locator(".gb-choice-row button").click()
        p.locator(".gb-choice-row button").last.click()
        expect(p.locator(".gb-choice-row")).to_contain_text("Nothing sent")
    p.locator(".gb-models button").nth(2).click()
    expect(p.locator(".gb-models p")).to_contain_text("Claude")
    assert not hits and not errors,(hits,errors)
    p.close()
    print("PASS: three film paths, pause and seek when supported, change request and simulated approval")
