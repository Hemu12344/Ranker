import Evidence from '../models/evidence.js'

const normalizeSourceUrl = (value) => {
try {
const parsed = new URL(value)

if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
return null
}

parsed.hash = ''

return {
url: parsed.toString(),
normalizedUrl: parsed.toString(),
domain: parsed.hostname.toLowerCase(),
}
} catch {
return null
}
}

export const persistScanEvidence = async (scan) => {
const operations = []

for (const result of scan.results || []) {
if (
result.provider === 'mock' || result.status !== 'completed' ||
result.evidenceType !== 'search_grounded' ||
!Array.isArray(result.sources)
) {
continue
}

for (const source of result.sources) {
if (!source || typeof source.url !== 'string') {
continue
}

const parsed = normalizeSourceUrl(source.url)

if (!parsed) continue

const sourceType =
source.sourceType === 'provider_grounding'
? 'provider_grounding'
: source.sourceType === 'provider_citation'
? 'provider_citation'
: null

if (!sourceType) continue

const filter = {
workspaceId: scan.workspaceId,
scanResultId: result._id,
normalizedUrl: parsed.normalizedUrl,
}

operations.push({
updateOne: {
filter,
update: {
$setOnInsert: {
workspaceId: scan.workspaceId,
businessId: scan.businessId,
scanId: scan._id,
scanResultId: result._id,
provider: result.provider,
prompt: result.prompt || '',
url: parsed.url,
normalizedUrl: parsed.normalizedUrl,
domain: parsed.domain,
title: source.title || null,
sourceType,
citationType: source.citationType || null,
startIndex: source.startIndex ?? null,
endIndex: source.endIndex ?? null,
evidenceType: 'search_grounded',
verificationStatus: 'unverified',
},
},
upsert: true,
},
})
}
}

if (!operations.length) {
return { insertedOrUpdated: 0 }
}

return Evidence.bulkWrite(operations, { ordered: false })
}