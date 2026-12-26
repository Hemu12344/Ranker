import Competitor from '../models/competitor.js'

const normalizeName = (value) =>
String(value || '')
.normalize('NFKC')
.toLowerCase()
.replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
.replace(/\s+/g, ' ')
.trim()

const extractListCandidates = (response) => {
const lines = response.split(/\r?\n/)
const candidates = []

for (const line of lines) {
const match = line.match(
/^\s*(?:\d{1,2}[.)]|[-*•])\s+(.+)$/
)

if (!match) continue

let name = match[1]
.split(/\s(?:-|—|:|\|)\s/)[0]
.replace(/\([^)]*\)/g, '')
.trim()

name = name.replace(/[.,;:]+$/, '').trim()

if (
name.length < 2 ||
name.length > 120 ||
name.split(/\s+/).length > 8
) {
continue
}

candidates.push({
name,
context: line.trim().slice(0, 1000),
})
}

return candidates
}

export const discoverCompetitorsFromScan = async ({
scan,
business,
}) => {
const operations = []

const ownNames = new Set(
[business.name, ...(business.aliases || [])]
.map(normalizeName)
.filter(Boolean)
)

for (const result of scan.results || []) {
if (
result.provider === 'mock' || result.status !== 'completed' ||
typeof result.rawResponse !== 'string'
) {
continue
}

const response = result.rawResponse

const comparisonContext =
/\b(competitors?|alternatives?|compared with|compared to|similar businesses|other options|top businesses|best businesses)\b/i.test(
response
)

if (!comparisonContext) continue

const candidates = extractListCandidates(response)
const seen = new Set()

for (const candidate of candidates) {
const normalizedName = normalizeName(candidate.name)

if (
!normalizedName ||
ownNames.has(normalizedName) ||
seen.has(normalizedName)
) {
continue
}

seen.add(normalizedName)

operations.push({
updateOne: {
filter: {
workspaceId: scan.workspaceId,
businessId: business._id,
normalizedName,
},
update: {
$setOnInsert: {
workspaceId: scan.workspaceId,
businessId: business._id,
name: candidate.name,
normalizedName,
city: business.city || '',
category: business.category || '',
status: 'pending',
firstSeenAt: new Date(),
},
$set: {
lastSeenAt: new Date(),
},
$inc: {
occurrenceCount: 1,
},
$addToSet: {
discoverySources: {
scanId: scan._id,
scanResultId: result._id,
provider: result.provider,
prompt: result.prompt || '',
context: candidate.context,
discoveredAt: new Date(),
},
},
},
upsert: true,
},
})
}
}

if (!operations.length) {
return { discovered: 0 }
}

return Competitor.bulkWrite(operations, { ordered: false })
}
