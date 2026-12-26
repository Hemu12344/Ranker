import assert from 'node:assert/strict'
import { getAvailableProviders, runAIScan } from './aiScan.service.js'

const providers = getAvailableProviders()

console.log('Available providers:', providers)

assert.ok(providers.includes('mock'), 'Mock provider missing')
assert.ok(providers.includes('openai'), 'OpenAI provider missing')
assert.ok(providers.includes('gemini'), 'Gemini provider missing')

const results = await runAIScan(
['Test prompt for RankAI'],
'mock'
)

assert.equal(results.length, 1)
assert.equal(results[0].provider, 'mock')
assert.equal(results[0].model, 'mock-v1')

await assert.rejects(
() => runAIScan(['Test prompt'], 'unknown'),
/Unsupported AI provider/
)

console.log('All provider registration tests passed!')