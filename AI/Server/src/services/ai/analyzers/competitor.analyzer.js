const normalizeText = (value) => {
return String(value || '')
.normalize('NFKC')
.replace(/[\u0300-\u036f]/g, '')
.toLowerCase()
.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
.trim()
.replace(/\s+/g, ' ')
}

export const analyzeCompetitors = (
business,
response,
knownBusinesses = []
) => {
if (!business || typeof response !== 'string') {
throw new Error('Valid business and response are required')
}

const ownNames = [
business.name,
...(Array.isArray(business.aliases) ? business.aliases : []),
]
.map(normalizeText)
.filter(Boolean)

const normalizedResponse = ` ${normalizeText(response)} `
const competitors = []
const seen = new Set()

for (const candidate of knownBusinesses) {
if (!candidate || typeof candidate.name !== 'string') {
continue
}

const competitorName = candidate.name.trim()
const normalizedCompetitor = normalizeText(competitorName)

if (!normalizedCompetitor || normalizedCompetitor.length < 2) {
continue
}

// Exclude the tracked business and its aliases.
if (ownNames.includes(normalizedCompetitor)) {
continue
}

// Match complete normalized names, not partial words.
if (
normalizedResponse.includes(` ${normalizedCompetitor} `) &&
!seen.has(normalizedCompetitor)
) {
seen.add(normalizedCompetitor)

competitors.push({
name: competitorName,
businessId: candidate._id || candidate.id || null,
verified: true,
matchType: 'registered_business_name',
})
}
}

return {
competitors: competitors.map((item) => item.name),
competitorCount: competitors.length,
competitorDetails: competitors,
unverifiedCandidates: [],
}
}

export default analyzeCompetitors
