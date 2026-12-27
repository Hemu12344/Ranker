const isValidHttpUrl = (value) => {
if (!value || typeof value !== 'string') return false

try {
const url = new URL(value.trim())
return ['http:', 'https:'].includes(url.protocol)
} catch {
return false
}
}

const hasSocialProfiles = (profiles) => {
if (!profiles || typeof profiles !== 'object') return false

return Object.values(profiles).some(
(value) =>
typeof value === 'string' &&
value.trim().length > 0 &&
isValidHttpUrl(value)
)
}

const createFinding = ({
key,
category,
priority,
passed,
title,
issue,
recommendation,
points,
}) => ({
key,
category,
priority,
status: passed ? 'passed' : 'needs_attention',
title,
description: passed
? `Check passed: ${title}.`
: issue,
recommendation: passed
? 'No immediate action required.'
: recommendation,
points: passed ? points : 0,
})

export const runSEOProfileAudit = (business) => {
const findings = []

const checks = [
{
key: 'business_description',
category: 'profile',
priority: 'high',
passed: Boolean(business.description?.trim()),
title: 'Business description',
issue: 'Your business profile does not have a description.',
recommendation:
'Add a clear description explaining your business, services, location and differentiators.',
points: 15,
},
{
key: 'website_url',
category: 'website',
priority: 'high',
passed: isValidHttpUrl(business.website),
title: 'Website URL',
issue: 'A valid HTTP or HTTPS website URL is not available in your profile.',
recommendation:
'Add your official website URL using a valid https:// or http:// address.',
points: 15,
},
{
key: 'google_business_profile',
category: 'local_seo',
priority: 'high',
passed: isValidHttpUrl(business.googleBusinessUrl),
title: 'Google Business Profile link',
issue: 'A valid Google Business Profile URL is not available.',
recommendation:
'Add the public URL of your Google Business Profile, if your business is eligible.',
points: 15,
},
{
key: 'location_details',
category: 'local_seo',
priority: 'high',
passed: Boolean(
business.city?.trim() &&
business.country?.trim() &&
business.state?.trim()
),
title: 'Location information',
issue: 'One or more key location fields are missing.',
recommendation:
'Complete your city, state and country details so your service location is clear.',
points: 15,
},
{
key: 'offerings',
category: 'content',
priority: 'high',
passed: Boolean(
business.products?.length || business.services?.length
),
title: 'Products and services',
issue: 'No products or services are listed in the business profile.',
recommendation:
'Add the main products and services customers can find or enquire about.',
points: 15,
},
{
key: 'keywords',
category: 'content',
priority: 'medium',
passed: Boolean(business.keywords?.length),
title: 'Target keywords',
issue: 'No target keywords have been added.',
recommendation:
'Add relevant service, product and location-related search phrases.',
points: 10,
},
{
key: 'service_areas',
category: 'local_seo',
priority: 'medium',
passed: Boolean(
business.serviceAreas?.length ||
business.area?.trim() ||
business.locality?.trim()
),
title: 'Service areas',
issue: 'No area, locality or service area has been specified.',
recommendation:
'Add the localities and areas your business genuinely serves.',
points: 5,
},
{
key: 'social_profiles',
category: 'trust',
priority: 'low',
passed: hasSocialProfiles(business.socialProfiles),
title: 'Social profile links',
issue: 'No valid social profile URL was found.',
recommendation:
'Add links to active official social profiles where customers can learn about your business.',
points: 5,
},
{
key: 'business_aliases',
category: 'trust',
priority: 'low',
passed: Boolean(business.aliases?.length),
title: 'Business name variations',
issue: 'No alternate business names or commonly used aliases are listed.',
recommendation:
'Add genuine alternate spellings or known business name variations, if applicable.',
points: 5,
},
]

for (const check of checks) {
findings.push(createFinding(check))
}

const passed = findings.filter(
(item) => item.status === 'passed'
).length

const needsAttention = findings.length - passed

const profileCompletenessScore = Math.round(
findings.reduce((sum, item) => sum + item.points, 0)
)

return {
profileCompletenessScore,
summary: {
totalChecks: findings.length,
passed,
needsAttention,
highPriority: findings.filter(
(item) =>
item.status === 'needs_attention' &&
['high', 'critical'].includes(item.priority)
).length,
},
findings,
}
}