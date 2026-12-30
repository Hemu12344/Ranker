import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { legalPages, getLegalPage, legalContact, supportMailto, prepaidRefundNotice } from '../src/legal/content.js'

test('five unique public paths with valid content and links', () => {
  assert.deepEqual(legalPages.map(p => p.path), ['/privacy', '/terms', '/data-deletion', '/refund-policy', '/contact'])
  for (const page of legalPages) {
    assert.equal(getLegalPage(page.path), page)
    assert.equal(getLegalPage(page.path + '/'), page)
    assert.ok(page.title && page.intro && page.subject && page.sections.length)
    assert.ok(page.sections.every(([heading, body]) => heading && body))
    assert.ok(page.related.every(path => getLegalPage(path)))
  }
  assert.equal(getLegalPage('/dashboard'), undefined)
})
test('unconfirmed operator and contact cannot hide policy preview', () => {
  assert.equal(legalContact({}, 'support@rankai.in').confirmed, false)
  assert.equal(legalContact({VITE_LEGAL_CONTACT_CONFIRMED:'true'}, 'support@rankai.in').confirmed, false)
  assert.equal(legalContact({VITE_SUPPORT_EMAIL:'invalid'}, 'support@rankai.in').email, '')
  const env = {VITE_SUPPORT_EMAIL:'support@example.com', VITE_LEGAL_OPERATOR:'Operator', VITE_LEGAL_ADDRESS:'Address', VITE_LEGAL_CONTACT_CONFIRMED:'true'}
  assert.equal(legalContact(env, '').confirmed, true)
  assert.equal(supportMailto('support@example.com', 'Data deletion request'), 'mailto:support@example.com?subject=Data%20deletion%20request')
})
test('public route is resolved before authentication and email verification', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8').split('export default function App()')[1]
  const route = app.indexOf('if (legalPage) return <LegalPage')
  assert.ok(route >= 0)
  assert.ok(route < app.indexOf('if (loading)'))
  assert.ok(route < app.indexOf('!user.emailVerified'))
})
test('landing links use shared legal registry, and SPA handles direct links', () => {
  const landing = readFileSync(new URL('../src/src/components/landingPage.jsx', import.meta.url), 'utf8')
  const footer = landing.split('<footer className="dv-wrap dv-between dv-legal-footer">')[1]?.split('</footer>')[0]
  assert.ok(footer?.includes('<LegalLinks />'))
  const links = readFileSync(new URL('../src/legal/LegalLinks.jsx', import.meta.url), 'utf8')
  assert.ok(links.includes('legalPages') && links.includes('to={page.path}'))
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  assert.ok(config.rewrites.some(rule => rule.destination === '/index.html'))
})


test('no voluntary refunds are disclosed in legal pages and before checkout', () => {
  assert.match(prepaidRefundNotice, /non-refundable/)
  assert.match(prepaidRefundNotice, /applicable law/)
  assert.equal(getLegalPage('/refund-policy').intro, prepaidRefundNotice)
  assert.ok(getLegalPage('/terms').sections.some(([, body]) => body.includes(prepaidRefundNotice)))
  assert.ok(getLegalPage('/refund-policy').sections.some(([, body]) => body.includes('duplicate or incorrect charges')))
  const checkout = readFileSync(new URL('../src/src/pages/Subscription.jsx', import.meta.url), 'utf8')
  assert.ok(checkout.includes('to="/refund-policy"') && checkout.includes('to="/terms"'))
  const review = checkout.split('aria-label="Review purchase">')[1]?.split('</dialog>')[0]
  assert.ok(review)
  assert.match(review, /No automatic renewal[\s\S]*\{prepaidRefundNotice\}[\s\S]*checkout\(selection\)/)
})
