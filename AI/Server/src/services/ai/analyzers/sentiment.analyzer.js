
const POSITIVE_WORDS = [
'excellent',
'best',
'great',
'good',
'amazing',
'helpful',
'reliable',
'trusted',
'recommended',
'recommend',
'quality',
'professional',
'affordable',
'friendly',
'outstanding',
'satisfied',
]

const NEGATIVE_WORDS = [
'bad',
'poor',
'worst',
'avoid',
'unreliable',
'expensive',
'disappointing',
'complaint',
'problem',
'issue',
'fraud',
'unprofessional',
'terrible',
'unsatisfied',
]

const normalizeText = (value) =>
String(value || '')
.toLowerCase()
.replace(/[^a-z0-9\s]/g, ' ')
.replace(/\s+/g, ' ')
.trim()

export const analyzeSentiment = (response, mentionContext = null) => {
if (typeof response !== 'string') {
throw new Error('Valid response is required')
}

if (!mentionContext) {
return {
sentiment: 'unknown',
confidence: 0,
positiveSignals: [],
negativeSignals: [],
method: 'rule_based',
}
}

const normalized = normalizeText(mentionContext)
const words = normalized.split(' ')

const positiveSignals = POSITIVE_WORDS.filter((word) =>
words.includes(word)
)

const negativeSignals = NEGATIVE_WORDS.filter((word) =>
words.includes(word)
)

const positiveCount = positiveSignals.length
const negativeCount = negativeSignals.length

let sentiment = 'neutral'
let confidence = 0.4

if (positiveCount > 0 && negativeCount > 0) {
sentiment = 'mixed'
confidence = 0.65
} else if (positiveCount > negativeCount) {
sentiment = 'positive'
confidence = Math.min(0.95, 0.6 + positiveCount * 0.1)
} else if (negativeCount > positiveCount) {
sentiment = 'negative'
confidence = Math.min(0.95, 0.6 + negativeCount * 0.1)
}

return {
sentiment,
confidence,
positiveSignals,
negativeSignals,
method: 'rule_based',
}
}

export default analyzeSentiment
