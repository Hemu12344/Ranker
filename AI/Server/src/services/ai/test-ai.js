import 'dotenv/config'
import { runAIScan } from './aiScan.service.js'

const testPrompts = [
'What should customers look for when choosing a gym?',
'How can beginners select a suitable fitness centre?',
]

try {
const provider = process.argv[2] || 'mock'

console.log('Testing AI provider:', provider)

const results = await runAIScan(testPrompts, [provider])

console.log('nAI SCAN RESULTS')
console.log(JSON.stringify(results, null, 2))

const failed = results.filter(
(result) => result.status === 'failed'
)

if (failed.length === results.length) {
throw new Error('All provider requests failed')
}
} catch (error) {
console.error('AI SCAN TEST FAILED:', error.message)
process.exitCode = 1
}