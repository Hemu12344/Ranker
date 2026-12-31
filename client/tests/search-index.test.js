import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pageList } from '../src/src/components/publicPages.js'
import { legalPages, getLegalPage } from '../src/legal/content.js'
import { searchIndexPolicy } from '../src/searchIndex.mjs'
import { marketingOrigin } from '../src/publicOrigin.mjs'

const origin = 'https://growbhaya.com'
test('sitemap lists public platform pages exactly once and no tenant or account pages', () => {
  const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
  const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), match => match[1])
  assert.match(sitemap, /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/)
  assert.deepEqual(urls, [...pageList, ...legalPages].map(page => origin + page.path))
  assert.equal(new Set(urls).size, urls.length)
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8')
  assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap.xml'))
})
test('private routes and PR previews are noindex; marketing and published stores are unchanged', () => {
  const rule = (path, host = 'www.growbhaya.com') => searchIndexPolicy(path, host, pageList, getLegalPage(path))
  for (const path of ['/dashboard', '/owner', '/onboarding', '/login', '/feedback/token', '/account/reset', '/accept-invitation', '/unknown']) assert.equal(rule(path), 'noindex')
  for (const path of ['/', '/products/seo', '/pricing/', '/privacy', '/p/demo', '/p/demo/menu']) assert.equal(rule(path), null)
  for (const host of ['pr-37.example.amplify.app', 'test--example.amplify.app', 'growbhaya-git-branch.vercel.app']) {
    assert.equal(rule('/', host), 'noindex')
    assert.equal(rule('/p/demo', host), 'noindex')
  }
})

test('the root domain is canonical for marketing while preview and independent origins are preserved', () => {
  for (const host of ['https://growbhaya.com','https://www.growbhaya.com','https://growbhaya-b9nwrd.amplify.app']) assert.equal(marketingOrigin(host), origin)
  for (const host of ['https://shop.example','https://pr-39.example.amplify.app','http://localhost:5173']) assert.equal(marketingOrigin(host), host)
})
