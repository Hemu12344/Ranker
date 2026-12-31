import {budgeted,metering} from '../../aiSpend.js'
import { GoogleGenAI } from '@google/genai'
import BaseAIProvider from './base.provider.js'

class GeminiProvider extends BaseAIProvider {
constructor() {
super('gemini')

if (!process.env.GEMINI_API_KEY) {
throw new Error('GEMINI_API_KEY is missing')
}

this.model = process.env.GEMINI_MODEL
if (!this.model) throw new Error('GEMINI_MODEL must be configured')

this.client = new GoogleGenAI({
apiKey: process.env.GEMINI_API_KEY,
...(metering()?{httpOptions:{retryOptions:{attempts:1}}}:{}),
})
}

async generateResponse(prompt) {
if (typeof prompt !== 'string' || !prompt.trim()) {
throw new Error('A valid prompt is required')
}

return this.executeWithRetry(async (signal) => {
const groundingEnabled =
process.env.AI_WEB_GROUNDING === 'true'

const response = await budgeted({provider:this.providerName,model:this.model,prompt,
  maxOutput:2000,action:'scan',grounded:groundingEnabled},()=>this.client.models.generateContent({
model: this.model,
contents: prompt.trim(),
config: { maxOutputTokens: 2000, abortSignal: signal, ...(groundingEnabled ? {tools:[{googleSearch:{}}]} : {}) },
}))

const text = response.text

if (typeof text !== 'string' || !text.trim()) {
throw new Error('Gemini returned an empty response')
}

const candidate = response.candidates?.[0]
const groundingChunks =
candidate?.groundingMetadata?.groundingChunks || []

const sources = groundingChunks
.map((chunk) => {
const web = chunk?.web

if (!web?.uri || typeof web.uri !== 'string') {
return null
}

return {
url: web.uri,
title: web.title || null,
sourceType: 'provider_grounding',
citationType: 'gemini_grounding',
}
})
.filter(Boolean)

const usage = response.usageMetadata

return {
provider: this.providerName,
text: text.trim(),
model: this.model,
sources,
evidenceType: sources.length
? 'search_grounded'
: 'ai_generated',
usage: usage
? {
inputTokens: usage.promptTokenCount ?? null,
outputTokens: usage.candidatesTokenCount ?? null,
totalTokens: usage.totalTokenCount ?? null,
raw: usage,
estimatedCost: null,
currency: 'USD',
}
: null,
}
})
}
}

export default GeminiProvider
