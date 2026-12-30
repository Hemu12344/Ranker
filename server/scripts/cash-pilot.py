"""Real checkout in a mobile browser. Owner confirmation uses a separate browser session. Mail delivery is simulated."""
import json
import shutil
import sys
import uuid
from playwright.sync_api import sync_playwright, expect

config = json.load(sys.stdin)
base = config["base"]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
    page = browser.new_page(viewport={"width":360,"height":800})
    page.set_default_timeout(15000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base+"/") else r.abort())
    page.on("pageerror", lambda e: print("Browser error",e))
    def api(path, data=None, method="POST", status=200, actor="owner"):
        response = page.request.fetch(base+"/api"+config["manage"]+path, data=data,
            method=method if data is not None else "GET", headers={"Authorization":"Bearer "+config[actor]})
        assert response.status == status, (path,response.status,response.text()[:400])
        if status < 300:
            return response.json().get("data")
    signup = browser.new_page(viewport={"width":360,"height":800})
    signup.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base+"/") else r.abort())
    signup.goto(base+"/login?mode=register")
    signup.get_by_label("Full name").fill("Demo Owner")
    signup.get_by_label("Email address").fill("signup@example.invalid")
    signup.locator('input[name=password]').fill("Fixture-only-2026")
    expect(signup.get_by_role("link",name="Privacy Policy")).to_be_visible()
    assert signup.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    with signup.expect_response("**/api/auth/register") as created:
        signup.get_by_role("button",name="Create account",exact=True).click()
    assert created.value.status == 201
    assert "workspaceName" not in created.value.request.post_data_json
    expect(signup.get_by_text("Check your inbox",exact=True)).to_be_visible(timeout=15000)
    code = signup.request.get(base+"/fixture/inbox").json()["code"]
    signup.get_by_label("Verification code").fill(code)
    signup.get_by_role("button",name="Verify and continue").click()
    expect(signup.get_by_role("heading",name="Set up your business")).to_be_visible(timeout=15000)
    signup.close()
    print("PASS: 360px signup without workspace name and OTP via fake mailbox")
    profile = dict(name="Pilot Grocery",location="Demo",about="A test grocery",hours="",whatsapp="",theme="Forest",catalogue=["Rice"],
                   website=dict(enabled=True,design="Modern",headline="Pilot Grocery",tagline="",cta="",aboutTitle="",gallery=False,services=[],faq=[],
                                commerce=dict(mode="manual",supportEmail="",delivery="",refund="",terms="",privacy="")))
    api("",dict(action="publish",revision=0,handle="pilot-grocery",profile=profile), "PUT",201)
    api("/products",dict(sku="RICE",tax=dict(hsn="1006",rateBps=500),name="Rice",category="Grains",description="1 kg",priceMinor=14900,stock=1,active=True),status=201)
    api("/pricing",dict(revision=0,earnPercent=5,seller=dict(gstin="09ABCDE1234F1Z5",legalName="Synthetic Grocery",address="Example locality",shippingRateBps=500),returns=dict(enabled=True,days=7),cash=dict(delivery=True,pickup=True),slots=["Evening"],
        delivery=dict(enabled=True,feeMinor=3500,freeAboveMinor=50000,pins=["281001"]),coupons=[]),"PUT")
    url=base+"/p/pilot-grocery"
    page.goto(url)
    def click(name):
        page.get_by_role("button",name=name,exact=True).click()
    def width():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),page.url
    click("Add to cart")
    width()
    page.get_by_role("navigation",name="Quick shop navigation").get_by_role("link",name="Cart",exact=True).click()
    page.locator('input[name=name]').fill("Synthetic buyer")
    page.locator('input[type=tel]').fill("9000000001")
    page.get_by_label("How would").select_option("delivery")
    page.get_by_label("Delivery address").fill("Test street")
    page.get_by_label("Delivery PIN code").fill("281001")
    page.get_by_label("Preferred delivery window").select_option("Evening")
    page.locator("select").filter(has=page.locator("option[value=cash]")).select_option("cash")
    click("Apply coupon / review total")
    page.locator('#store-cart input[name=consent]').check()
    width()
    click("Place cash order")
    expect(page.get_by_text("Order received",exact=True)).to_be_visible()
    order=api("/orders")[0]
    assert order["totalMinor"]==18400 and order["cash"] and order["slot"]=="Evening"
    assert api("/products")[0]["stock"]==0
    path="/orders/"+order["_id"]
    def operation(action,**kwargs):
        return dict(action=action,key=str(uuid.uuid4()),**kwargs)
    collect=operation("collect",amountMinor=18400)
    ops=path+"/operations"
    api(ops,collect,status=403,actor="viewer")
    api(ops,collect,status=404,actor="other")
    api(ops,collect,status=409)
    owner = browser.new_page(viewport={"width":390,"height":840})
    owner.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base+"/") else r.abort())
    owner.add_init_script("localStorage.setItem('rankai_token',"+json.dumps(config['owner'])+")")
    owner.goto(base+"/dashboard/presence")
    owner.get_by_role("button",name="Products, orders & bookings").click(timeout=20000)
    owner.get_by_role("group",name="Store management sections").get_by_role("button",name="Orders").click()
    confirm=owner.get_by_role("button",name="Confirm order",exact=True)
    expect(confirm).to_be_visible(timeout=12000)
    assert owner.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    owner.once("dialog",lambda d:d.dismiss())
    confirm.click()
    assert api("/orders")[0]["status"]=="pending"
    owner.once("dialog",lambda d:d.accept())
    with owner.expect_response("**/orders/*/status") as changed:
        confirm.click()
    assert changed.value.status==200
    assert api("/orders")[0]["status"]=="confirmed"
    owner.close()
    print("PASS: 390px owner order review, dismissal and explicit confirmation")
    api(path+"/status",dict(status="fulfilled"),"PATCH",409)
    api(ops,operation("courier",carrier="Demo",awb="TR123",url="https://example.invalid/track"))
    for step in ["dispatched","outForDelivery"]:
        api(path+"/progress",dict(progress=step),"PATCH")
    api(ops,operation("collect",amountMinor=1),status=409)
    api(ops,collect)
    api(ops,collect)
    api(ops,dict(collect,amountMinor=1),status=409)
    for value,state in [(17000,"discrepancy"),(18000,"settled")]:
        result=api(ops,operation("settle",amountMinor=value,feeMinor=400,reference="S1"))
        assert result["remittance"]==state
    def draft(credit=False,fmt="csv"):
        result=page.request.post(base+"/api"+config["manage"]+path+"/tax-draft",data=dict(destination="09",credit=credit,format=fmt),headers={"Authorization":"Bearer "+config["owner"]})
        assert result.ok,result.text()[:240]
        return result.body()
    original=draft()
    assert original==draft() and b'1006' in original
    assert draft(fmt="pdf").startswith(b'%PDF')
    page.goto(url+"/track")
    page.locator('input[type=tel]').fill("9000000001")
    click("Find my order")
    expect(page.get_by_text("AWB TR123",exact=False)).to_be_visible()
    page.get_by_label("Reason").fill("Damaged bag")
    click("Request return")
    expect(page.get_by_text("Return status: requested")).to_be_visible()
    width()
    api(path+"/return",dict(action="approve"),"PATCH")
    api(path+"/return",dict(action="receive",restock=True),"PATCH")
    api(path+"/return",dict(action="close",manualResolved=True),"PATCH",409)
    api(ops,operation("refund",amountMinor=18400,reference="REF1",reason="Returned"))
    api(path+"/return",dict(action="close"),"PATCH")
    assert api("/products")[0]["stock"]==1
    assert b'DC' in draft(True)
    assert api("/store-insights")["orders"]["paidMinor"]==0
    print("PASS: Mobile buyer, courier COD, reconciliation, return, stock and refund")
    browser.close()
