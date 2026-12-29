import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { extractStaticPage, STATIC_PAGE_LIMITS } from '../src/services/staticPage.js'
import { analyzeSEOContent } from '../src/services/seoContent.js'
import { analyzeCrawledPage } from '../src/services/crawler/pageAnalyzer.js'

const sample = `<!doctype html><html lang="en"><head>
<title>Fresh &amp; Local</title><meta name="description" content="Fresh groceries">
<link rel="canonical" href="/shop"><meta name="robots" content="noindex">
<script>throw new Error("must not run")</script></head><body>
<h1>Fresh <em>Mart</em></h1><h2>Rice &amp; flour</h2>
<p>Mathura groceries</p> <a href="/rice?a=1&amp;b=2">Rice</a>
<a href="https://external.example/rice">External</a>
<style>.secret{display:none}</style><script>hidden_keyword</script>
<noscript>hidden_keyword</noscript><template><p>hidden_keyword</p><a href="/unpublished">draft</a></template>
</body></html>`

test('static extraction preserves metadata, decoded entities, heading order and real links', () => {
  const page = extractStaticPage(sample)
  assert.equal(page.title, 'Fresh & Local')
  assert.equal(page.description, 'Fresh groceries')
  assert.equal(page.canonical, '/shop')
  assert.deepEqual(page.robots, ['noindex'])
  assert.deepEqual(page.headings, [{ level: 1, text: 'Fresh Mart' }, { level: 2, text: 'Rice & flour' }])
  assert.deepEqual(page.hrefs, ['/rice?a=1&b=2','https://external.example/rice'])
  assert.match(page.bodyText,/Mathura groceries/)
  assert.doesNotMatch(page.bodyText,/hidden_keyword|must not run|secret/)
})

test('content audit retains business facts and excludes hidden script or template keywords', () => {
  const content = analyzeSEOContent(sample, { name: 'Fresh Mart', city: 'Mathura', services: ['groceries'], keywords: ['rice','hidden_keyword'] })
  assert.equal(content.title, 'Fresh & Local')
  assert.equal(content.keywordCoverage[0].inHeadings, true)
  assert.equal(content.keywordCoverage[1].inContent, false)
  assert.equal(content.serviceCoverage[0].found, true)
  assert.equal(content.checks.find(x=>x.key==='entity_name').status, 'passed')
})

test('crawler keeps index restrictions and same-site link classification', () => {
  const website = 'https://freshbasket.example.com/'
  const response = { url: website, statusCode: 200, body: sample, headers: {}, responseTime: 20 }
  const result = analyzeCrawledPage(response, website)
  assert.equal(result.status, 'success')
  assert.equal(result.title, 'Fresh & Local')
  assert.equal(result.description, 'Fresh groceries')
  assert.equal(result.canonical, '/shop')
  assert.equal(result.indexable, false)
  assert.deepEqual(result.internalLinks,['https://freshbasket.example.com/rice?a=1&b=2'])
  assert.ok(!result.internalLinks.some(url=>url.includes('unpublished')))
  assert.equal(analyzeCrawledPage({ ...response, body: '<title>Test</title><p>Body</p>',headers:{'x-robots-tag':'noindex'} },website).indexable,false)
})

test('rejects oversized and excessively nested markup without reporting fake SEO scores', () => {
  assert.throws(()=>extractStaticPage('x'.repeat(STATIC_PAGE_LIMITS.bytes+1)), {status:422})
  assert.throws(()=>extractStaticPage('<div>'.repeat(STATIC_PAGE_LIMITS.depth+1) + 'text'), {status:422})
})

test('malformed HTML is parsed without executing active content', () => {
  const page = extractStaticPage('<title>Sample</title><h1>Local shop<p>Groceries &amp; more<script>not-visible</script>')
  assert.equal(page.title,'Sample')
  assert.match(page.bodyText,/Groceries & more/)
  assert.doesNotMatch(page.bodyText,/not-visible/)
})

test('removed parser and unused Swagger packages have no remaining source imports', async () => {
  const imports = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)['"](?:cheerio|swagger-jsdoc|swagger-ui-express)(?:['"/])/
  const hits = []
  async function inspect(dir) {
    for(const entry of await readdir(dir,{withFileTypes:true})) {
      const path = new URL(entry.name + (entry.isDirectory()?'/':''),dir)
      if(entry.isDirectory()) {
        if(!['node_modules','.git','dist','coverage'].includes(entry.name)) await inspect(path)
      }
      else if(/\.[cm]?[jt]s$/.test(entry.name) && imports.test(await readFile(path,'utf8'))) hits.push(path.pathname)
    }
  }
  await inspect(new URL('../',import.meta.url))
  assert.deepEqual(hits,[])
})
