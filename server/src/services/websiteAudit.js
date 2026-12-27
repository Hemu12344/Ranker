import dns from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import { isIP } from 'node:net'
const err = message => Object.assign(new Error(message), { status: 422 })
export function isPublicIPv4(ip) {
  if (isIP(ip) !== 4) return false
  const [a,b,c] = ip.split('.').map(Number)
  return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113))
}
import {
  calculateSEOScore,
  buildSEOActionPlan,
} from './seoScoring.js'

import { analyzeSEOContent } from './seoContent.js'
import { analyzePageSpeed } from './pageSpeed.js'
export function parseAuditURL(value) {
  let url
  try { url = new URL(value) } catch { throw err('Set a valid http or https website URL in the business profile.') }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port ||
    isIP(url.hostname) || !url.hostname.includes('.') || url.hostname.endsWith('.') ||
    /(^|\.)(localhost|local|internal|lan|test|invalid|example|onion)$/i.test(url.hostname)) throw err('Only public HTTP(S) website hostnames on standard ports are supported.')
  url.hash = ''
  return url
}
async function fetchPage(start) {
  let url = parseAuditURL(start)
  const original = url
  for (let hop = 0; hop <= 3; hop++) {
    let timer
    const addresses = await Promise.race([
      dns.resolve4(url.hostname),
      new Promise((_, reject) => { timer = setTimeout(() => reject(err('Website DNS resolution timed out.')), 4000) }),
    ]).catch(() => { throw err('Website DNS lookup failed.') }).finally(() => clearTimeout(timer))
    if (!addresses.length || addresses.some(ip => !isPublicIPv4(ip))) throw err('Website resolves to an unsupported or private network address.')
    const ip = addresses[0]
    const result = await new Promise((resolve, reject) => {
      // Pin the validated DNS result. Never allow the HTTP client to resolve a second time.
      const request = (url.protocol === 'https:' ? https : http).get(url, {
        family: 4, autoSelectFamily: false, agent: false,
        lookup: (_host, options, callback) => options.all ? callback(null, [{ address: ip, family: 4 }]) : callback(null, ip, 4),
        headers: { 'User-Agent': 'RankAI-WebsiteAudit/1.0', Accept: 'text/html,application/xhtml+xml', 'Accept-Encoding': 'identity' },
        signal: AbortSignal.timeout(6500),
      }, response => {
        const status = response.statusCode || 0
        if (status >= 300 && status < 400 && response.headers.location) {
          response.resume(); resolve({ redirect: response.headers.location }); return
        }
        if (status !== 200 || !/^(text\/html|application\/xhtml\+xml)\b/i.test(response.headers['content-type'] || '') ||
          !['identity',''].includes(response.headers['content-encoding'] || '')) {
          response.destroy(); reject(err('Website did not return an accessible HTML page (HTTP ' + status + ').')); return
        }
        const chunks = []; let bytes = 0
        response.on('data', chunk => {
          bytes += chunk.length
          if (bytes > 1024 * 1024) { response.destroy(); reject(err('HTML exceeds the 1 MB audit limit.')); return }
          chunks.push(chunk)
        })
        response.on('end', () => resolve({ html: Buffer.concat(chunks).toString('utf8'), bytes, headers: response.headers, status }))
        response.on('error', reject)
        response.on('aborted', () => reject(err('Website connection ended unexpectedly.')))
      })
      request.on('error', () => reject(err('Website connection failed or timed out.')))
    })
    if (!result.redirect) return { ...result, url: url.href }
    const next = parseAuditURL(new URL(result.redirect, url).href)
    const stripWWW = host => host.replace(/^www\./i, '')
    if (stripWWW(next.hostname) !== stripWWW(original.hostname) || (url.protocol === 'https:' && next.protocol !== 'https:')) throw err('Redirect leaves the business website or downgrades HTTPS. Update the website URL.')
    url = next
  }
  throw err('Website redirected too many times.')
}
const text = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300)
function attr(tag, key) {
  const match = new RegExp('(?:^|\\s)' + key + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag)
  return match?.[1] ?? match?.[2] ?? match?.[3] ?? ''
}
export function inspectHTML(html, headers = {}, url = '') {
  // Static HTML inspection only. Scripts are never executed.
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  const meta = [...markup.matchAll(/<meta\b[^>]*>/gi)].map(x=>x[0])
  const links = [...markup.matchAll(/<link\b[^>]*>/gi)].map(x=>x[0])
  const value = name => attr(meta.find(x=>attr(x,'name').toLowerCase()===name)||'', 'content')
  const title = text(markup.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1])
  const description = text(value('description'))
  const canonical = attr(links.find(x=>attr(x,'rel').toLowerCase().split(/\s+/).includes('canonical'))||'', 'href').slice(0, 500)
  const h1 = [...markup.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi)].map(m=>text(m[1])).slice(0, 20)
  const language = attr(markup.match(/<html\b[^>]*>/i)?.[0]||'', 'lang')
  const robots = [...meta.filter(tag=>['robots','googlebot'].includes(attr(tag,'name').toLowerCase())).map(tag=>attr(tag,'content')),headers['x-robots-tag']].filter(Boolean).join(', ')
  const images=[...markup.matchAll(/<img\b[^>]*>/gi)].map(x=>x[0])
  const missing=images.filter(t=>! /\salt\s*=/i.test(t)).length
  const social=key=>meta.some(t=>attr(t,'property').toLowerCase()===key&&attr(t,'content').trim())
  const titles=markup.match(/<title\b[^>]*>/gi)||[]
  const heads=meta.filter(t=>attr(t,'name').toLowerCase()==='description')
  const canonicals=links.filter(t=>attr(t,'rel').toLowerCase().split(/\s+/).includes('canonical'))
  let validCanonical=false
  try{validCanonical=!!canonical.trim()&&['http:','https:'].includes(new URL(canonical,url||undefined).protocol)}catch{/* invalid */}
  const internal=[...markup.matchAll(/<a\b[^>]*>/gi)].some(([tag])=>{
   const href=attr(tag,'href').trim()
   try{const dest=new URL(href,url),base=new URL(url);return dest.origin===base.origin&&dest.pathname!==base.pathname}catch{return false}
  })
  const jsonLd = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(x=>attr(x[1],'type').toLowerCase()==='application/ld+json')
  let validJsonLd = 0
  for (const block of jsonLd) { try { JSON.parse(block[2]); validJsonLd++ } catch { /* invalid JSON */ } }
  const check = (key, title, passed, observation, action) => ({ key, title, status: passed ? 'passed' : 'needs_attention', observation, action })
  return [
    check('https','HTTPS', url.startsWith('https:'), url.startsWith('https:')?'Final URL uses HTTPS':'Final URL uses HTTP', 'Serve the website securely over HTTPS.'),
    check('title','Page title', !!title&&titles.length===1, titles.length>1?titles.length+' title tags':title||'No title detected', 'Add a descriptive page title.'),
    check('description','Meta description', !!description&&heads.length===1, heads.length>1?heads.length+' description tags':description||'No description detected','Write a factual, relevant description.'),
    check('h1','Main heading', h1.length===1 && !!h1[0], h1.length ? h1.join(' | ') : 'No H1 detected','Use a clear main heading. Review multiple headings for clarity.'),
    check('canonical','Canonical hint', validCanonical&&canonicals.length===1, canonicals.length>1?canonicals.length+' canonical hints':canonical||'No canonical hint detected','Review canonical URL if duplicate URLs exist.'),
    check('viewport','Mobile viewport', !!value('viewport'), text(value('viewport'))||'No viewport meta detected','Check responsive viewport settings.'),
    check('language','Page language', !!language, language||'No lang attribute detected','Declare the primary document language.'),
    check('index','Noindex directive', !/\b(noindex|none)\b/i.test(robots), text(robots)||'No explicit noindex found','If this page should be discoverable, review indexing directives.'),
    ...(images.length?[check('image_alt','Image alternatives',missing===0,missing+' of '+images.length+' images without an alt attribute','Describe informative images. Use an empty alt attribute for decorative images.')]:[]),
    check('internal','Internal navigation',internal,internal?'Link to another path found':'No other same-origin page linked in static HTML','Link to a relevant service or contact page if one exists.'),
    check('og_title','Social share title',social('og:title'),social('og:title')?'og:title present':'No og:title found','Set a clear Open Graph title for shared links.'),
    check('og_image','Social share image',social('og:image'),social('og:image')?'og:image present':'No og:image found','Choose a public image you have permission to share.'),
    check('schema','JSON-LD syntax', jsonLd.length>0 && validJsonLd===jsonLd.length, validJsonLd+' parseable blocks / '+jsonLd.length+' detected','Consider relevant structured data. Syntax alone does not establish rich-result eligibility.'),
  ]
}
export async function auditWebsite(url, business = {}) {
  const start = Date.now()

  const page = await fetchPage(url)

  const basicChecks = inspectHTML(
    page.html,
    page.headers,
    page.url
  )

  const content = analyzeSEOContent(
    page.html,
    business
  )

  const checks = [
    ...basicChecks,
    ...content.checks,
  ]

  const performance = await analyzePageSpeed(page.url)

  return {
    auditVersion: 2,
    url: page.url,
    httpStatus: page.status,
    htmlBytes: page.bytes,
    elapsedMs: Date.now() - start,
    checks,
    scores: calculateSEOScore(checks),
    content,
    performance,
    actionPlan: buildSEOActionPlan(checks),
    auditedAt: new Date(),

    limitations:
      'Single static HTML page. Keyword coverage is literal text matching, not search volume or ranking. GEO readiness is a heuristic, not measured AI visibility. PageSpeed lab and field metrics are separate; missing measurements are unavailable.',
  }
}