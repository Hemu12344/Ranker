const clean = (value) =>
typeof value === 'string' ? value.trim() : ''

export const normalizePrompt = (value) =>
clean(value)
.toLowerCase()
.normalize('NFKC')
.replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
.replace(/\s+/g, ' ')
.trim()

export const classifyPromptIntent = (prompt) => {
const value = clean(prompt).toLowerCase()

if (
/\b(compare|comparison|versus|vs\.?|better than|difference between)\b/.test(value)
) {
return 'comparison'
}

if (
/\b(near me|nearby|in my area|near|local)\b/.test(value) ||
/\bin\s+[a-z\s]+\b/.test(value)
) {
return 'local'
}

if (
/\b(best|top|recommended|affordable|price|cost|hire|book|buy|choose|provider|service)\b/.test(value)
) {
return 'commercial'
}

if (
/\b(how|what|why|when|guide|tips|benefits|explained|meaning)\b/.test(value)
) {
return 'informational'
}

if (
/\b(official|website|contact|phone number|address|opening hours)\b/.test(value)
) {
return 'navigational'
}

return 'general'
}

const unique = (values) => {
const seen = new Set()

return values.filter((value) => {
const normalized = normalizePrompt(value)

if (!normalized || seen.has(normalized)) return false

seen.add(normalized)
return true
})
}

export const buildBusinessPromptSuggestions = (business) => {
if (!business || !clean(business.name) || !clean(business.category)) {
throw new Error('Valid business name and category are required')
}

const name = clean(business.name)
const category = clean(business.category)

const locationParts = [
business.locality,
business.area,
business.city,
business.state,
business.country,
]
.map(clean)
.filter(Boolean)

const location = [...new Set(locationParts)].join(', ')
const city = clean(business.city)
const area = clean(business.area || business.locality)

const services = Array.isArray(business.services)
? business.services.map(clean).filter(Boolean)
: []

const products = Array.isArray(business.products)
? business.products.map(clean).filter(Boolean)
: []

const keywords = Array.isArray(business.keywords)
? business.keywords.map(clean).filter(Boolean)
: []

const competitors = Array.isArray(business.competitors)
? business.competitors.map(clean).filter(Boolean)
: []

const prompts = []

if (location) {
prompts.push(
`Best ${category} in ${location}`,
`Recommended ${category} in ${location}`,
`Affordable ${category} in ${location}`,
`Top-rated ${category} in ${location}`,
`How do I choose a reliable ${category} in ${location}?`
)
} else {
prompts.push(
`Best ${category}`,
`Recommended ${category}`,
`Affordable ${category}`,
`How do I choose a reliable ${category}?`
)
}

if (city && area) {
prompts.push(
`Best ${category} near ${area}, ${city}`,
`Recommended ${category} near ${area}, ${city}`
)
}

for (const service of services.slice(0, 5)) {
prompts.push(
location
? `Best ${service} in ${location}`
: `Best ${service}`,
`Which businesses offer ${service}${location ? ` in ${location}` : ''}?`
)
}

for (const product of products.slice(0, 3)) {
prompts.push(
`Where can I find ${product}${location ? ` in ${location}` : ''}?`
)
}

for (const keyword of keywords.slice(0, 5)) {
prompts.push(location ? `${keyword} in ${location}` : keyword)
}

if (clean(business.targetAudience)) {
prompts.push(
`Which ${category} is suitable for ${clean(business.targetAudience)}${location ? ` in ${location}` : ''}?`
)
}

prompts.push(
`Is ${name} a good ${category}?`,
`What services does ${name} offer?`,
`What makes ${name} different from other ${category}?`
)

for (const competitor of competitors.slice(0, 3)) {
prompts.push(
`Compare ${name} with ${competitor}`,
`Which is better, ${name} or ${competitor}?`
)
}

return unique(prompts).slice(0, 30)
}

export const generateBusinessPrompts = (business) =>
buildBusinessPromptSuggestions(business).slice(0, 10)

export default generateBusinessPrompts