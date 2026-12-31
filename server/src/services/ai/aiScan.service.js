import { estimateTokenCost } from '../usageCost.js'
import MockAIProvider from './providers/mock.provider.js'
import OpenAIProvider from './providers/openai.provider.js'
import GeminiProvider from './providers/gemini.provider.js'

import { normalizeResponse } from './normalizers/response.normalizer.js'

import ExtendedProvider from './providers/extended.provider.js'
import {extendedScanProviders,spendWorkspace} from '../aiSpend.js'

const providers = {
claude:()=>new ExtendedProvider('claude'),
perplexity:()=>new ExtendedProvider('perplexity'),
mock: () => new MockAIProvider(),
openai: () => new OpenAIProvider(),
gemini: () => new GeminiProvider(),
}

export const getAvailableProviders = () => [
  'openai','gemini',...extendedScanProviders(spendWorkspace()),
  ...(process.env.NODE_ENV!=='production'&&process.env.ALLOW_MOCK_PROVIDER==='true'?['mock']:[])
]

const getConcurrency = () => {
const value = Number(process.env.AI_CONCURRENCY || 2)

if (!Number.isInteger(value) || value < 1 || value > 5) {
return 2
}

return value
}

const runWithConcurrency = async (items, limit, worker) => {
const results = new Array(items.length)
let nextIndex = 0

const workers = Array.from(
{ length: Math.min(limit, items.length) },
async () => {
while (true) {
const index = nextIndex++

if (index >= items.length) return

results[index] = await worker(items[index], index)
}
}
)

await Promise.all(workers)

return results
}

const failedResult = (provider, prompt, error) => ({
provider,
prompt,
status: 'failed',
model: null,
rawResponse: null,
usage: null,
sources: [],
evidenceType: 'unknown',
errorCategory: error.category || 'provider_error',
errorMessage: error.category ? 'Provider request failed: '+error.category : 'Provider request failed. Check model configuration.',
analyzedAt: null,
})

export const runAIScan = async (
prompts,
providerNames = ['gemini']
) => {
if (!Array.isArray(prompts) || prompts.length === 0) {
throw new Error('At least one prompt is required')
}

if (
prompts.some(
(prompt) =>
typeof prompt !== 'string' ||
!prompt.trim() ||
prompt.trim().length > 500
)
) {
throw new Error('All prompts must be valid strings under 500 characters')
}

const selectedProviders = Array.isArray(providerNames)
? [...new Set(providerNames)]
: [providerNames]

if (!selectedProviders.length) {
throw new Error('At least one AI provider must be selected')
}

for (const providerName of selectedProviders) {
if (!Object.hasOwn(providers,providerName) || (['claude','perplexity'].includes(providerName)&&
    !extendedScanProviders(spendWorkspace()).includes(providerName))) {
throw new Error(`Unsupported AI provider: ${providerName}`)
}

if (
providerName === 'mock' &&
(process.env.NODE_ENV === 'production' || process.env.ALLOW_MOCK_PROVIDER !== 'true')
) {
throw new Error('Mock provider is disabled in production')
}
}

const results = []

for (const providerName of selectedProviders) {
let provider

try {
provider = providers[providerName]()
} catch (error) {
console.error(`${providerName} initialization failed:`, error.message)

for (const prompt of prompts) {
results.push(
failedResult(providerName, prompt.trim(), error)
)
}

continue
}

let terminalFailure
const providerResults = await runWithConcurrency(
prompts,
getConcurrency(),
async (prompt) => {
const cleanPrompt = prompt.trim()
if(terminalFailure)return failedResult(providerName,cleanPrompt,terminalFailure)

try {
const response = await provider.generateResponse(cleanPrompt)

const normalized = normalizeResponse({
provider: response.provider,
prompt: cleanPrompt,
response: response.text,
model: response.model,
usage: estimateTokenCost(response.usage,response.provider,response.model),
sources: response.sources,
evidenceType: response.evidenceType,
})

return {
...normalized,
status: 'completed',
errorCategory: null,
errorMessage: null,
}
} catch (error) {
if(['quota_exhausted','authentication_error'].includes(error.category))terminalFailure=error
console.error(`${providerName} prompt failed:`, {
message: error.message,
category: error.category || null,
status: error.status || null,
})

return failedResult(providerName, cleanPrompt, error)
}
}
)

results.push(...providerResults)
}

return results
}