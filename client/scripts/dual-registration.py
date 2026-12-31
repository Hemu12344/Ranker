"""Run only via server/scripts/dual-registration.mjs. All identity providers are fakes."""
import os, shutil, sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1]
assert urlparse(base).hostname == '127.0.0.1'
shots = os.getenv('ENTRY_SHOTS')
errors = []

def snap(p,name):
    p.evaluate("document.fonts.ready")
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),name
    if shots:
        p.screenshot(path=str(Path(shots)/(name+'.png')),full_page=True,animations='disabled')

def local(route):
    if not route.request.url.startswith(base+'/'):
        errors.append(urlparse(route.request.url).hostname)
        return route.abort()
    route.continue_()

def mobile(p,kind,number,intent):
    tel=p.locator('input[type=tel]')
    expect(tel).to_be_visible()
    expect(p.locator('input[type=email]')).to_have_count(0)
    snap(p,intent+'-phone')
    tel.fill(number)
    with p.expect_response('**/auth/mobile/'+kind+'/send') as sent:
        p.locator('.gb-intake .ga-submit').click()
    assert sent.value.ok,sent.value.status
    expect(p.locator('.gb-otp-demo')).to_have_attribute('data-story',intent)
    snap(p,intent+'-sms')
    code=p.request.get(base+'/fixture/sms').json()['code']
    with p.expect_response('**/auth/mobile/'+kind+'/verify') as verified:
        if kind=='first':
            p.evaluate('(value)=>window.deliver(value)',code)
        else:
            p.locator('input[autocomplete=one-time-code]').fill(code)
    assert verified.value.ok,verified.value.status
    assert number not in p.url and number not in p.evaluate('JSON.stringify([sessionStorage,localStorage])')
    if kind=='first':
        proof=verified.value.json()['data']['proof']
        assert proof not in p.url and proof not in p.evaluate('JSON.stringify([sessionStorage,localStorage])')
        assert not p.evaluate("localStorage.getItem('rankai_token')")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'))
    for idx,(intent,lang,width) in enumerate([('local','hi',360),('web','hinglish',390),('team','en',1280)]):
        p=browser.new_page(viewport={'width':width,'height':860},service_workers='block',reduced_motion='reduce')
        p.set_default_timeout(15000)
        p.on('pageerror',lambda e:errors.append(str(e)[:80]))
        p.route('**/*',local)
        p.add_init_script("""window.OTPCredential=class {}
          Object.defineProperty(navigator,'credentials',{value:{
            get(){return new Promise(resolve=>{window.deliver=code=>resolve({code})})}
          }})
          window.google={accounts:{id:{
            initialize(options){this.options=options},
            renderButton(target){
              const btn=document.createElement('button')
              btn.textContent='Google (test)'
              btn.onclick=()=>this.options.callback({credential:this.options.nonce})
              target.appendChild(btn)
            }
          }}}""")
        with p.expect_response('**/api/site') as site:
            p.goto(base+'/login?mode=register&lang='+lang)
        assert site.value.json()['dualSignup']
        expect(p.locator('.gb-path')).to_have_count(0)
        expect(p.locator('.gb-language-start button')).to_have_count(3)
        snap(p,intent+'-language')
        p.locator('[data-language='+lang+']').click()
        expect(p.locator('.gb-path')).to_have_count(3)
        snap(p,intent+'-choice')
        if intent=='local':
            p.evaluate('''void (window.SpeechRecognition=class {
              start(){this.onresult({results:[[{transcript:'मेरा थोक का व्यापार है'}]]});this.onend()}
              stop(){} abort(){}
            })''')
            p.once('dialog',lambda d:d.accept())
            p.locator('.gb-speak').click()
        else:
            p.locator('.gb-path').nth(idx).click()
        if intent=='local':
            mobile(p,'first','९०००००००२०',intent)
        expect(p.locator('.ga-google button').first).to_be_visible()
        snap(p,intent+'-account')
        if intent=='local':
            expect(p.locator('input[name=password],input[name=email]')).to_have_count(0)
            p.locator('.gb-code-option').click()
        with p.expect_response('**/api/account/verify') as sent:
            if intent=='web':
                p.get_by_text('Google (test)').click()
            else:
                for name,value in [('name','Example Owner'),('email',intent+'@example.invalid'),('password','Example-only-2026')]:
                    p.locator('input[name='+name+']').fill(value)
                    p.locator('form .ga-submit').click()
        assert sent.value.ok,sent.value.status
        expect(p.locator('.verify-code')).to_be_visible()
        expect(p.locator('.gs-shell')).to_have_count(0)
        snap(p,intent+'-email')
        with p.expect_response('**/api/account/otp') as checked:
            p.locator('.verify-code').fill(p.request.get(base+'/fixture/email').json()['code'])
        assert checked.value.ok,checked.value.status
        if intent!='local':
            expect(p.locator('.gs-shell')).to_have_count(0)
            mobile(p,'member','900000002'+str(idx),intent)
        expect(p.locator('.gs-shell')).to_be_visible()
        snap(p,intent+'-ready')
        print('PASS',lang,intent,'both codes, automatic continuation and onboarding',flush=True)
        p.evaluate('localStorage.clear()')
        p.goto(base+'/login?start='+intent+'&lang='+lang)
        expect(p.locator('.gb-login input:visible')).to_have_count(1)
        expect(p.locator('input[name=password]')).to_have_count(0)
        snap(p,intent+'-identifier')
        address=['+91 ९०००००००२०','web@example.invalid','9000000022'][idx]
        p.locator('input[name=username]').fill(address)
        p.locator('.gb-login .ga-submit').click()
        expect(p.locator('.gb-login .gb-code-option')).to_be_visible()
        snap(p,intent+'-methods')
        if intent=='team':
            p.locator('input[name=password]').fill('Example-only-2026')
            with p.expect_response('**/api/auth/login') as signed:
                p.locator('.gb-login .ga-submit').click()
        else:
            with p.expect_response('**/api/auth/login/code/send') as sent:
                p.locator('.gb-login .gb-code-option').click()
            assert sent.value.ok
            expect(p.locator('input[autocomplete=one-time-code]')).to_be_visible()
            snap(p,intent+'-login-code')
            code=p.request.get(base+'/fixture/'+('sms' if idx==0 else 'email')).json()['code']
            with p.expect_response('**/api/auth/login/code/verify') as signed:
                if idx==0:p.evaluate('(value)=>window.deliver(value)',code)
                else:p.locator('input[autocomplete=one-time-code]').fill(code)
        assert signed.value.ok,signed.value.status
        p.wait_for_function("Boolean(localStorage.getItem('rankai_token'))")
        assert address not in p.url
        print('PASS unified login',intent,flush=True)
        p.close()
    assert not errors,errors
    browser.close()
