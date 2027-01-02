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
    expect(p.locator(".gb-role-heading")).to_have_attribute("data-role","intro")
    capture(p,"choice")
    p.locator(".gb-notice-options button").last.click()
    p.locator(".gb-entry-tools button").nth(1).click()
    expect(p.locator(".gb-scene")).to_have_attribute("data-intent","web")
    p.locator(".gb-entry-tools select").select_option("hi")
    expect(p.locator(".gb-start")).to_have_attribute("lang","hi")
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
    p.locator(".gb-sheet > .gb-select-work button").last.click()
    p.locator(".gb-free-design input").first.fill("Sound equipment for rent")
    expect(p.locator(".gb-free-design .ap-use")).to_have_count(3)
    p.locator(".gb-free-design .at-edit").first.click()
    desk=p.locator("dialog.at-dialog")
    expect(desk).to_be_visible()
    desk.get_by_role("button",name="Split",exact=True).click()
    expect(desk.locator(".at-stage")).to_have_attribute("data-format","split")
    desk.get_by_role("button",name="Undo",exact=True).click()
    expect(desk.locator(".at-stage")).to_have_attribute("data-format","panorama")
    desk.get_by_role("button",name="Framed",exact=True).click()
    desk.get_by_role("button",name="Use this design",exact=True).click()
    expect(desk).to_have_count(0)
    expect(p.locator(".gb-sample-page .at-stage")).to_have_attribute("data-format","poster")
    expect(p.locator(".gb-free-design .ds-cta button")).to_have_text("Check dates")
    # The mobile close control must stay outside the scrollable design options.
    original=p.viewport_size
    p.set_viewport_size({"width":320,"height":720})
    p.locator(".gb-sheet").evaluate("el=>el.scrollTop=el.scrollHeight")
    assert p.locator(".gb-close-tool").evaluate("""el=>{
        const button=el.getBoundingClientRect(), panel=document.querySelector('.gb-sheet')
        return button.top>=0 && button.bottom<=panel.getBoundingClientRect().top+1
            && panel.scrollTop>0 && panel.scrollWidth<=panel.clientWidth+1
    }""")
    p.set_viewport_size(original)
    p.locator(".gb-free-design .ds-cta button").click()
    expect(p.locator(".gb-questions")).to_be_visible()
    p.locator(".gb-free-design .gb-select-work button").last.click()
    expect(p.locator(".sg-card")).to_have_count(3)
    expect(p.locator(".sg-samples select")).to_have_value("music")
    p.locator(".sg-dots button").last.click()
    expect(p.locator(".sg-card").last).to_have_attribute("aria-pressed","true")
    p.locator(".sg-primary").click()
    expect(p.locator(".sg-viewport .sg-items")).to_contain_text("Sound equipment for rent")
    expect(p.locator(".sg-buy")).to_have_text("Check dates")
    p.locator(".sg-primary").click()
    p.locator(".sg-toolbar button").first.click()
    expect(p.locator(".gb-free-design input").first).to_have_value("Sound equipment for rent")
    p.locator(".gb-sheet > .gb-select-work button").first.click()
    expect(p.locator(".gb-workbench input")).to_have_value("Baked in Agra")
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
    expect(p.locator(".gb-try button")).to_have_text("Compare free")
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
    heading=p.locator(".gb-role-heading")
    expect(heading).to_have_attribute("data-role","intro")
    p.evaluate("document.fonts.ready")
    expect(p.locator(".gf-pair a")).to_have_count(2)
    expect(p.locator(".ga-start input").first).to_be_visible()
    heading.evaluate("el=>el.scrollIntoView({behavior:'instant',block:'center'})")
    field_y=p.locator(".gb-try").bounding_box()["y"]
    for role in ("model","human"):
        expect(heading).to_have_attribute("data-role",role,timeout=8000)
        expect(p.locator(".gb-changing>span:visible")).to_have_count(1)
        assert abs(p.locator(".gb-try").bounding_box()["y"]-field_y)<1
    expect(p.locator(".gb-notice")).to_be_visible(timeout=8500)
    p.locator(".gb-notice-options button").first.click()
    p.locator(".gb-watch-button").click()
    # Wait for the film itself after the longer scroll past the review card.
    expect(p.locator(".gb-film")).to_be_in_viewport(ratio=0.95,timeout=10000)
    playable=p.evaluate("""Boolean(document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"'))""")
    assert not p.locator('.gb-transport,.gb-chapter button,button.gb-chapter,.gb-ribbon button,.gb-play,.gb-scene footer').count()

    def advance(selector):
        # Exercise native end events quickly without a production test switch.
        if playable:
            p.wait_for_function("s=>document.querySelector(s)?.currentTime>.18",arg=selector)
            assert p.locator(selector).evaluate("v=>v.muted && v.playsInline && !v.controls && !v.loop")
            p.locator(selector).evaluate("v=>v.currentTime=v.duration-.15")
        else:
            p.locator(selector).evaluate("v=>v.dispatchEvent(new Event('ended'))")

    groups=[["local","local-shop","local-book","local-route"],["web","web-title","web-sources","web-leads"],
            ["team","team-branches","team-access","team-report"]]
    for i,group in enumerate(groups):
        p.locator(".gb-watch-nav button").nth(i).click()
        expect(p.locator(".gb-chapter")).to_have_count(4)
        expect(p.locator(".gb-film")).to_be_in_viewport(ratio=0.95,timeout=10000)
        for index,kind in enumerate(group):
            expect(p.locator(".gb-film video")).to_have_attribute("src","/tours/"+kind+".mp4")
            expect(p.locator(".gb-chapter").nth(index)).to_have_attribute("aria-current","step")
            advance(".gb-film video")
        expect(p.locator(".gb-film .gb-reel")).to_have_attribute("data-story",group[0])
        expect(p.locator(".gb-copy h1")).to_have_count(1)
        p.locator(".gb-review .gb-try-review").click()
        expect(p.locator("#human-review")).to_be_focused()
        proposal=p.locator(".gb-proposal")
        expect(proposal).to_be_in_viewport(ratio=0.95,timeout=10000)
        expect(proposal).to_have_attribute("data-kind",group[0])
        expect(proposal).to_have_attribute("data-state","review")
        expect(p.locator(".gb-decision")).to_have_text("Waiting for you")
        before=p.locator(".gb-changes strong").last.inner_text()
        p.locator(".gb-decide button").first.click()
        p.locator(".gb-edit-sample button").first.click()
        expect(p.locator(".gb-changes strong").last).not_to_have_text(before)
        expect(proposal).to_have_attribute("data-state","review")
        p.locator(".gb-decide button").nth(1).click()
        expect(proposal).to_have_attribute("data-state","rejected")
        p.locator(".gb-decide button").click()
        expect(p.locator(".gb-changes strong").last).to_have_text(before)
        p.locator(".gb-approve").click()
        expect(p.locator(".gb-checkpoint")).to_contain_text("Nothing sent")
        expect(proposal).to_have_attribute("data-state","approved")
        p.locator(".gb-watch").evaluate("el=>el.scrollIntoView({behavior:'instant'})")
    p.locator(".gb-models button").nth(2).click()
    expect(p.locator(".gb-models p")).to_contain_text("Claude")
    p.locator(".gb-story").scroll_into_view_if_needed()
    expect(p.locator(".gb-film video")).to_have_count(0)
    expect(p.locator(".gb-story video")).to_have_attribute("src","/tours/team-branches.mp4")
    advance(".gb-story video")
    expect(p.locator(".gb-story .gb-reel")).to_have_attribute("data-audience","local")
    p.locator(".gb-demo-preference input").check()
    expect(p.locator(".gb-reel video")).to_have_count(0)
    p.locator(".gb-demo-preference input").uncheck()
    assert not hits and not errors,(hits,errors)
    print("PASS: 12 automatic movies, wraparound, owner review, offscreen and static modes")

    p.evaluate("scrollTo({top:0,behavior:'instant'})")
    p.mouse.move(5,5)
    for i in range(3):
        p.locator(".gb-trigger>button").nth(i).hover()
        expect(p.locator(".gb-mini")).to_have_attribute("data-audience","team")
        expect(p.locator(".gb-mini")).to_have_attribute("data-audience","local",timeout=7500)
        assert not p.locator(".gb-panel img,.gb-panel video").count()
        p.keyboard.press("Escape")
        expect(p.locator(".gb-panel")).to_have_count(0)
    p.set_viewport_size({"width":320,"height":812})
    p.locator(".dv-menu").click()
    p.locator(".gb-trigger>button").last.click()
    expect(p.locator(".gb-mini")).to_be_visible()
    capture(p,"resources-mini")
    p.keyboard.press("Escape")
    p.keyboard.press("Escape")
    print("PASS: original menu animations, automatic rotation, Escape and mobile navigation")

    # Google challenge initialization is a POST on the login page. Handle
    # just that exact local URL here. Never forward a request to a provider.
    p.route(base+"/api/auth/google/challenge",lambda r:r.fulfill(json={"enabled":False}))
    p.set_viewport_size({"width":1360,"height":920})
    p.goto(base+"/login?mode=register&start=web&lang=en")
    p.locator("[data-language=en]").click()
    p.locator(".gb-path").nth(1).click()
    p.locator("input[name=name]").fill("Sample owner")
    for intent in ["web","team","local"]:
        expect(p.locator(".ga-stories .gb-reel")).to_have_attribute("data-audience",intent)
        advance(".ga-stories video")
    expect(p.locator(".ga-stories .gb-reel")).to_have_attribute("data-story","web-title")
    expect(p.locator("input[name=name]")).to_have_value("Sample owner")
    assert p.url.endswith("mode=register&start=web&lang=en")
    p.goto(base+"/login?mode=register")
    expect(p.locator(".ga-stories .gb-reel")).to_have_attribute("data-audience","local")
    # The new language picker is shorter. Start with the reel fully below the fold.
    p.set_viewport_size({"width":320,"height":510})
    expect(p.locator(".ga-stories .gb-reel")).not_to_be_in_viewport()
    assert p.locator(".ga-grid section").bounding_box()["y"] < p.locator(".ga-stories").bounding_box()["y"]
    expect(p.locator(".ga-stories video")).to_have_count(0)
    p.locator(".ga-stories").scroll_into_view_if_needed()
    expect(p.locator(".ga-stories video")).to_have_count(1)
    p.set_viewport_size({"width":320,"height":812})
    capture(p,"mobile-signup-films")
    assert not hits and not errors,(hits,errors)
    p.close()
    print("PASS: shared signup rotates across audiences without changing form fields, registration path or mobile ordering")

    # Save-Data also applies when the operating system permits motion.
    media.clear()
    p=browser.new_page(viewport={"width":390,"height":840},reduced_motion="no-preference")
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.route("**/*",intercept)
    p.add_init_script("Object.defineProperty(navigator,'connection',{value:{saveData:true}})")
    p.goto(base+"/?start=team&lang=hinglish")
    p.locator(".gb-watch-button").click()
    expect(p.locator(".gb-film .gb-poster")).to_be_in_viewport()
    p.wait_for_function("document.querySelector('.gb-film .gb-poster').naturalWidth>0",timeout=12000)
    p.locator(".dv-menu").click()
    p.locator(".gb-trigger>button").last.click()
    expect(p.locator(".gb-mini")).to_have_attribute("data-active","false")
    expect(p.locator(".gb-reel video")).to_have_count(0)
    assert not media and not hits and not errors,(media,hits,errors)
    p.close()
    print("PASS: mobile data saver keeps posters, disables menu motion and requests no films")

    # A denied play promise must still allow the next illustration to appear.
    p=browser.new_page(viewport={"width":1280,"height":900},reduced_motion="no-preference")
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.route("**/*",intercept)
    p.add_init_script("""HTMLMediaElement.prototype.play=()=>Promise.reject(
        new DOMException('Autoplay denied','NotAllowedError'))""")
    p.goto(base+"/?start=local&lang=en")
    p.locator(".gb-watch-button").click()
    expect(p.locator(".gb-film .gb-reel")).to_have_attribute("data-story","local-shop",timeout=17500)
    p.wait_for_function("document.querySelector('.gb-film .gb-poster').naturalWidth>0",timeout=12000)
    assert not hits and not errors,(hits,errors)
    p.close()
    print("PASS: denied autoplay falls back to rotating posters without an unhandled error")
