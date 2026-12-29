import { extractStaticPage } from './staticPage.js'

const normalize = value =>
  String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

export function analyzeSEOContent(html, business = {}) {
  const page = extractStaticPage(html)
  const { title, description, headings } = page
  const body = normalize(page.bodyText)

  const keywords = [
    ...new Set(
      (business.keywords || [])
        .map(normalize)
        .filter(Boolean)
    ),
  ].slice(0, 30)

  const keywordCoverage = keywords.map(keyword => ({
    keyword,
    inTitle: normalize(title).includes(keyword),
    inDescription: normalize(description).includes(keyword),
    inHeadings: headings.some(
      h => normalize(h.text).includes(keyword)
    ),
    inContent: body.includes(keyword),
  }))

  const services = [...new Set([
    ...(business.services || []),
    ...(business.products || []),
  ].map(normalize).filter(Boolean))].slice(0, 30)

  const serviceCoverage = services.map(service => ({
    service,
    found: body.includes(service),
  }))

  const names = [
    business.name,
    ...(business.aliases || []),
  ].map(normalize).filter(Boolean)

  const entityFound = names.some(name =>
    body.includes(name)
  )

  const city = normalize(business.city)

  const check = (key, title, passed, observation, action) => ({
    key,
    title,
    status: passed === null
      ? 'not_measured'
      : passed ? 'passed' : 'needs_attention',
    observation,
    action,
  })

  const checks = [
    check(
      'headings',
      'Content heading structure',
      headings.length > 0 &&
        headings[0].level === 1 &&
        headings.every((h, i) =>
          i === 0 || h.level <= headings[i - 1].level + 1
        ),
      `${headings.length} headings detected (up to 100 inspected).`,
      'Organise content with descriptive, logically nested headings.'
    ),
    check(
      'entity_name',
      'Business identity',
      names.length ? entityFound : null,
      entityFound
        ? 'Business name detected in static content.'
        : 'Business name not detected.',
      'Clearly identify your business on relevant pages.'
    ),
    check(
      'service_coverage',
      'Service information',
      services.length
        ? serviceCoverage.every(s => s.found)
        : null,
      `${serviceCoverage.filter(s => s.found).length}/${services.length} configured offerings detected.`,
      'Review missing offerings and add useful information where relevant.'
    ),
    check(
      'location_coverage',
      'Location information',
      city ? body.includes(city) : null,
      city && body.includes(city)
        ? 'Configured city detected.'
        : 'Configured city not detected.',
      'Describe your genuine business location or service area.'
    ),
  ]

  return {
    title,
    description,
    wordCount: body.split(/\s+/).filter(Boolean).length,
    headings,
    keywordCoverage,
    serviceCoverage,
    checks,
  }
}