import { parse } from 'parse5'

// A bounded static HTML extraction pass. No script execution, resource loading,
// CSS selectors, browser emulation, or user-supplied selector expressions.
export const STATIC_PAGE_LIMITS = Object.freeze({
  bytes: 2 * 1024 * 1024,
  nodes: 100000,
  depth: 256,
})
const ignoredTags = new Set(['script', 'style', 'noscript', 'template'])
const invalidPage = () => Object.assign(
  new Error('Static markup exceeds the safe analysis limit.'),
  { status: 422 }
)
const attr = (node, name) => node.attrs?.find(value => value.name === name)?.value ?? ''

export function extractStaticPage(html, {businessFacts=false}={}) {
  if (typeof html !== 'string' || Buffer.byteLength(html, 'utf8') > STATIC_PAGE_LIMITS.bytes) throw invalidPage()

  const document = parse(html, { scriptingEnabled: true })
  const stack = [{ node: document, depth: 0, body: false, title: false, heading: null, ignored: false }]
  const headings = [], titleParts = [], bodyParts = [], hrefs = []
  const metadata = new Map()
  const structured = []
  let hasTitle = false, hasCanonical = false, canonical = '', count = 0

  while (stack.length) {
    const item = stack.pop()
    const { node, depth } = item
    if (++count > STATIC_PAGE_LIMITS.nodes || depth > STATIC_PAGE_LIMITS.depth) throw invalidPage()
    const tag = node.tagName || ''
    if (businessFacts && !item.ignored && tag === 'script' && structured.length < 5 &&
        attr(node,'type').toLowerCase() === 'application/ld+json') {
      const raw = node.childNodes?.[0]?.value
      if (raw && raw.length <= 32768) {
        try { structured.push(JSON.parse(raw)) } catch { /* Ignore malformed structured data. */ }
      }
    }
    if (businessFacts && !item.ignored && tag === 'meta' && attr(node,'property') === 'og:site_name')
      metadata.set('og:site_name', attr(node,'content'))
    const ignored = item.ignored || ignoredTags.has(tag)
    const body = item.body || tag === 'body'
    let title = item.title
    let heading = item.heading

    if (!ignored) {
      if (tag === 'title' && !hasTitle) {
        hasTitle = true
        title = true
      }
      if (tag === 'meta') {
        const name = attr(node, 'name').trim().toLowerCase()
        if (name && !metadata.has(name)) metadata.set(name, attr(node, 'content'))
      }
      if (tag === 'link' && !hasCanonical && attr(node, 'rel').toLowerCase().split(/\s+/).includes('canonical')) {
        hasCanonical = true
        canonical = attr(node, 'href')
      }
      if (tag === 'a') {
        const href = attr(node, 'href')
        if (href) hrefs.push(href)
      }
      if (/^h[1-6]$/.test(tag)) {
        heading = null
        if (headings.length < 100) {
          heading = { level: Number(tag[1]), parts: [] }
          headings.push(heading)
        }
      }
      if (node.nodeName === '#text') {
        const value = node.value || ''
        if (title) titleParts.push(value)
        if (body) bodyParts.push(value)
        if (heading) heading.parts.push(value)
      }
    }

    // parse5's template contents are separate and intentionally not traversed.
    // Iterative traversal avoids recursive text extraction on deep documents.
    const children = node.childNodes || []
    for (let i = children.length - 1; i >= 0; i--)
      stack.push({ node: children[i], depth: depth + 1, body, title, heading, ignored })
  }

  return {
    ...(businessFacts ? {structured,siteName:metadata.get('og:site_name')} : {}),
    title: titleParts.join('').trim(),
    description: metadata.get('description') || '',
    canonical,
    robots: [metadata.get('robots'), metadata.get('googlebot')].filter(Boolean),
    headings: headings.map(({ level, parts }) => ({ level, text: parts.join('').trim().slice(0, 250) })),
    bodyText: bodyParts.join(''),
    hrefs,
  }
}
