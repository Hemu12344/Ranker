"""Synthetic phone signup. Refuse all non-loopback requests, including SMS providers."""
from pathlib import Path
import os, shutil, sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1]
assert urlparse(base).hostname == '127.0.0.1'
shots = os.getenv("ENTRY_SHOTS")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'))
    page = browser.new_page(viewport={"width": 390, "height": 844}, locale="hi-IN", reduced_motion="reduce",
                            service_workers="block")
    errors = []
    def local(route):
        if route.request.url.startswith(base + '/'):
            return route.continue_()
        errors.append(urlparse(route.request.url).hostname)
        route.abort()

    page.route('**/*', local)
    page.on('pageerror', lambda error: errors.append(str(error)[:90]))
    page.on('dialog', lambda dialog: dialog.accept())
    page.add_init_script("""window.SpeechRecognition=class {
        start(){window.lastVoice=this.lang;this.onresult({results:[[{transcript:'मुझे दुकान ऑनलाइन लानी है'}]]});this.onend()}
        stop(){} abort(){}
    }""")
    def snap(name):
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), name
        if shots:
            page.screenshot(path=str(Path(shots)/(name+'.png')),full_page=True)
    def button(name):
        return page.get_by_role('button',name=name,exact=True)

    page.goto(base+'/login?mode=register&lang=hi')
    expect(page.locator('.gb-intake h2')).to_have_text('आप क्या करना चाहते हैं?')
    snap('hindi')
    button('बोलकर जवाब दें').click()
    expect(page.locator('.gb-path').first).to_have_attribute('data-suggest','true')
    assert page.evaluate('window.lastVoice')=='hi-IN'
    button('Hinglish').click()
    expect(page.locator('.gb-intake h2')).to_have_text('Aap kya karna chahte hain?')
    page.locator('.gb-path').nth(1).click()
    expect(page.locator('input[name=email]')).to_be_visible()
    assert 'start=web&lang=hinglish' in page.url
    page.locator('input[name=name]').fill('Example')
    button('English').click()
    expect(page.locator('input[name=name]')).to_have_value('Example')
    button('Change my answer').click()
    page.locator('.gb-path').last.click()
    assert 'start=team&lang=en' in page.url
    expect(page.locator('input[name=password]')).to_be_visible()
    page.set_viewport_size({"width":1366,"height":910})
    snap('agency')
    button('Change my answer').click()
    snap('english')
    page.set_viewport_size({"width":320,"height":740})
    button('हिन्दी').click()
    page.locator('.gb-path').first.click()
    tel=page.locator('input[type=tel]')
    expect(tel).to_be_visible()
    expect(page.locator('input[type=email]')).to_have_count(0)
    tel.fill('९००००००००४')
    button('Hinglish').click()
    expect(tel).to_have_value('9000000004')
    snap('mobile')
    button('Mujhe OTP bhejein').click()
    otp=page.locator('input[autocomplete=one-time-code]')
    expect(otp).to_be_visible()
    assert not page.locator('.gb-intake [aria-pressed]').count()
    button('हिन्दी').click()
    code=page.request.get(base+'/fixture/code').json()['code']
    otp.fill('111111' if code=='000000' else '000000')
    button('जाँच करके आगे बढ़ें').click()
    expect(page.locator('.gb-intake [role=alert]')).to_contain_text('कोड')
    otp.fill('')
    snap('otp')
    otp.fill(code)
    button('जाँच करके आगे बढ़ें').click()
    chat=page.locator('.gs-chat')
    expect(chat).to_be_visible(timeout=15000)
    assert 'start=local&lang=hi' in page.url
    assert '9000000004' not in page.evaluate('JSON.stringify(localStorage)')
    snap('shop-chat')
    for value in ['मीरा कैफ़े','आगरा','कॉफ़ी और चाय']:
        chat.locator('textarea').fill(value)
        chat.locator('.gs-primary').click()
    expect(page.locator('.gb-wishes')).to_be_visible()
    button('तस्वीरें').click()
    button('ऑर्डर').click()
    page.locator('.gs-language select').select_option('hinglish')
    expect(button('Photos')).to_have_attribute('aria-pressed','true')
    expect(page.locator('.gs-proof')).to_contain_text('मीरा')
    page.set_viewport_size({"width":390,"height":900})
    snap('wish-list')
    button('Haan, save karein').click()
    page.wait_for_url('**/dashboard?business=*',timeout=16000)
    expect(page.locator('body')).to_contain_text('मीरा',timeout=15000)
    # The professional route still uses its own verified account and URL-first setup.
    page = browser.new_page(viewport={"width":390,"height":850},service_workers="block")
    page.route('**/*', local)
    page.on('pageerror', lambda error: errors.append(str(error)[:90]))
    page.goto(base+'/login?mode=register&start=web&lang=hi')
    page.locator('.gb-path').nth(1).click()
    page.locator('input[name=name]').fill('Demo Shop')
    page.locator('input[name=email]').fill('website@example.invalid')
    page.locator('input[name=password]').fill('Private-fixture-only')
    page.locator('form .ga-submit').click()
    expect(page.locator('.verifyV h1')).to_have_text('ईमेल की पुष्टि करें')
    expect(page.locator('#verify-feedback')).to_contain_text('अपना ईमेल देखें',timeout=12000)
    snap('email-verify')
    page.locator('.verify-code').fill(page.request.get(base+'/fixture/email').json()['code'])
    page.locator('.verifyV .primary-button').click()
    expect(page.locator('.gs-shell[lang=hi]')).to_be_visible(timeout=14000)
    expect(page.locator('.gs-content input').first).to_be_visible()
    assert 'start=web&lang=hi' in page.url
    snap('website')
    assert not errors,errors
    browser.close()
    print('PASS 3 language paths, voice confirmation, professional accounts, phone OTP with retry, private brief and dashboard')
