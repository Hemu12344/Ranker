
import crypto from 'node:crypto'

import Recommendation from '../models/recommendation.js'

const createFingerprint = (businessId, category, key) => {
return crypto
.createHash('sha256')
.update(`${businessId}:${category}:${key}`)
.digest('hex')
}

const buildCandidates = (scan, business) => {
const candidates = []

const add = (item) => {
candidates.push({
workspaceId: scan.workspaceId,
businessId: business._id,
scanId: scan._id,
...item,
})
}

// Business profile recommendations
if (!business.description?.trim()) {
add({
category: 'profile',
priority: 'high',
title: 'Complete your business description',
description:
'Your business profile does not contain a description. A clear description helps AI systems understand what your business offers.',
actionItems: [
'Write a clear description of your business.',
'Mention your main services and target customers.',
'Include your location and key differentiators.',
],
source: { finding: 'Business description is missing.' },
fingerprint: createFingerprint(
business._id,
'profile',
'missing-description'
),
})
}

if (
(!business.products || business.products.length === 0) &&
(!business.services || business.services.length === 0)
) {
add({
category: 'content',
priority: 'high',
title: 'Add your products and services',
description:
'Your profile has no products or services. Add the offerings customers might use when searching for a business like yours.',
actionItems: [
'Add your main products or services.',
'Use clear names that customers actually search for.',
'Keep the list updated when your offerings change.',
],
source: { finding: 'Products and services are both missing.' },
fingerprint: createFingerprint(
business._id,
'content',
'missing-offerings'
),
})
}

if (!business.website?.trim()) {
add({
category: 'profile',
priority: 'medium',
title: 'Add your business website',
description:
'No website is currently listed in your business profile. A website gives customers and AI systems another source of information about your business.',
actionItems: [
'Add your official website URL.',
'Ensure your business name, address and services are consistent.',
],
source: { finding: 'Business website is missing.' },
fingerprint: createFingerprint(
business._id,
'profile',
'missing-website'
),
})
}

// Scan-based recommendations
for (const result of scan.results || []) {
if (result.provider === 'mock' || result.status !== 'completed') continue

const geo = result.geoAnalysis || {}
const provider = result.provider || 'unknown'
const prompt = result.prompt || ''
const mentioned =
geo.mentionStatus === 'mentioned' || result.mentioned === true

const source = {
provider,
prompt,
}

if (geo.mentionStatus === 'uncertain') continue
if (!mentioned) {
add({
category: 'visibility',
priority: /^(how|why|what|when)\b/i.test(prompt.trim())?'low':'medium',
title: 'Review a possible visibility gap',
description:
`Your business was not detected in a completed ${provider} response for this prompt: "${prompt}". One response is a signal only. Check aliases and repeat the question before changing content.`,
actionItems: [
'Review the original answer for alternate spellings and confirm the business identity.',
'If the gap persists, improve a page that answers the question.',
'Clearly describe your services and service location.',
'Add relevant, accurate business information to trusted profiles.',
],
source: {
...source,
finding: 'Tracked business was not detected in the response.',
},
fingerprint: createFingerprint(
business._id,
'visibility',
`not-mentioned:${provider}:${prompt.toLowerCase()}`
),
})
} else if (
geo.isRecommended === false &&
geo.contextType !== 'unknown'
) {
add({
category: 'content',
priority: 'medium',
title: 'Strengthen recommendation signals',
description:
`Your business was mentioned by ${provider}, but the response did not classify the mention as a recommendation. Improve the clarity of your offering and the evidence supporting your expertise.`,
actionItems: [
'Make your core services and specialities easy to understand.',
'Publish useful information that answers customer questions.',
'Build credible reviews and relevant third-party references.',
],
source: {
...source,
finding: 'Business mentioned without recommendation classification.',
},
fingerprint: createFingerprint(
business._id,
'content',
`not-recommended:${provider}:${prompt.toLowerCase()}`
),
})
}

if (
mentioned &&
geo.sentiment === 'negative'
) {
add({
category: 'reputation',
priority: 'high',
title: 'Review negative AI response context',
description:
`A ${provider} response contained a negative sentiment classification around your business mention. Review the underlying response before deciding what action to take.`,
actionItems: [
'Read the complete AI response and identify the concern.',
'Check whether the concern reflects an actual customer issue.',
'Address verified issues and update inaccurate public information.',
],
source: {
...source,
finding: geo.mentionContext || 'Negative mention context detected.',
},
fingerprint: createFingerprint(
business._id,
'reputation',
`negative:${provider}:${prompt.toLowerCase()}`
),
})
}

const competitorNames = [
...new Set([
...(Array.isArray(result.competitors) ? result.competitors : []),
...(Array.isArray(result.competitorDetails)
? result.competitorDetails.map((item) => item.name)
: []),
]),
].filter((name) => typeof name === 'string' && name.trim())

if (competitorNames.length > 0) {
const names = competitorNames.slice(0, 5)

add({
category: 'competitor',
priority: 'medium',
title: 'Review competitors appearing in AI answers',
description:
`These competitor names appeared in a ${provider} response: ${names.join(', ')}. Review the full response to understand how they are being positioned.`,
actionItems: [
'Review the competitor comparison in the original response.',
'Compare their publicly stated services with your own.',
'Identify factual gaps in your business profile and content.',
],
source: {
...source,
finding: names.join(', '),
},
fingerprint: createFingerprint(
business._id,
'competitor',
`competitors:${provider}:${prompt.toLowerCase()}`
),
})
}

if (
mentioned &&
result.evidenceType !== 'search_grounded'
) {
add({
category: 'evidence',
priority: 'low',
title: 'Review independent sources for this result',
description:
`This ${provider} result does not contain structured search-grounded evidence. Treat it as an AI-generated response, not independently verified web evidence.`,
actionItems: [
'Check the claims against your official website.',
'Review trusted third-party business listings.',
'Look for consistent and accurate business information online.',
],
source: {
...source,
finding: `Evidence type: ${result.evidenceType || 'unknown'}`,
},
fingerprint: createFingerprint(
business._id,
'evidence',
`ungrounded:${provider}:${prompt.toLowerCase()}`
),
})
}
}

return candidates
}

export const generateRecommendationsFromScan = async ({
scan,
business,
}) => {
if (!scan || !business || scan.status !== 'completed') {
return { generated: 0 }
}

const candidates = buildCandidates(scan, business)

let generated = 0

for (const candidate of candidates) {
const result = await Recommendation.updateOne(
{
workspaceId: candidate.workspaceId,
businessId: candidate.businessId,
fingerprint: candidate.fingerprint,
},
{
$setOnInsert: {
...candidate,
status: 'pending',
firstSeenAt: new Date(),
},
$set: {
lastSeenAt: new Date(),
},
$inc: {
occurrenceCount: 1,
},
},
{ upsert: true }
)

if (result.upsertedCount > 0) {
generated++
}
}

return {
generated,
checked: candidates.length,
}
}
