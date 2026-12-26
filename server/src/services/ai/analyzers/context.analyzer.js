export const analyzeContext = (business, response, mentionAnalysis) => {
if (!business || typeof response !== 'string') {
throw new Error('Valid business and response are required')
}

const mentionContext = mentionAnalysis?.mentionContext || null

if (!mentionContext) {
return {
contextType: 'unknown',
contextText: null,
isRecommended: false,
isCompared: false,
}
}

const text = mentionContext.toLowerCase()

const warning = /\b(not recommended|avoid|poor|complaint|bad experience|problem)\b/i.test(text)
const isRecommended = !warning &&
/\b(recommend|recommended|best|top choice|great choice|ideal|suggest)\b/i.test(text)

const isCompared =
/\b(vs\.?|versus|compared with|comparison|alternative|instead of)\b/i.test(text)

let contextType = 'description'

if (warning) {
contextType = 'warning'
} else if (isRecommended && isCompared) {
contextType = 'comparison'
} else if (isRecommended) {
contextType = 'recommendation'
} else if (isCompared) {
contextType = 'comparison'
} else if (
/\b(not recommended|avoid|poor|complaint|bad experience|problem)\b/i.test(text)
) {
contextType = 'warning'
}

return {
contextType,
contextText: mentionContext,
isRecommended,
isCompared,
}
}

export default analyzeContext
