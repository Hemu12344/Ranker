const validUrl=raw=>{
try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}
}
export const normalizeResponse = ({
provider,
prompt,
response,
model = null,
usage = null,
sources = [],
evidenceType = 'ai_generated',
}) => {
if (
typeof provider !== 'string' ||
!provider.trim() ||
typeof prompt !== 'string' ||
!prompt.trim() ||
typeof response !== 'string' ||
!response.trim()
) {
throw new Error('Invalid AI response data')
}

const normalizedSources = Array.isArray(sources)
? sources
.filter(
(source) =>
source &&
typeof source.url === 'string' &&
validUrl(source.url)
)
.map((source) => ({
url: source.url.trim(),
title: source.title || null,
sourceType: source.sourceType || 'provider_citation',
citationType: source.citationType || null,
startIndex: source.startIndex ?? null,
endIndex: source.endIndex ?? null,
}))
: []

return {
provider: provider.toLowerCase(),
prompt: prompt.trim(),
rawResponse: response.trim(),
model,
usage,
mentioned: false,
position: null,
competitors: [],
sources: normalizedSources,
evidenceType:
normalizedSources.length > 0 &&
evidenceType === 'search_grounded'
? 'search_grounded'
: 'ai_generated',
analyzedAt: new Date(),
}
}
