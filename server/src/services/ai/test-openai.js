import 'dotenv/config'
import OpenAIProvider from './providers/openai.provider.js'

const testPrompt =
'Explain three factors customers should consider when choosing a gym. Keep the answer concise.'

const testOpenAI = async () => {
try {
const provider = new OpenAIProvider()

console.log('Testing OpenAI connection...')
console.log('Selected model:', process.env.OPENAI_MODEL)

const result = await provider.generateResponse(testPrompt)

console.log('nOPENAI TEST SUCCESSFUL')
console.log('Provider:', result.provider)
console.log('Model:', result.model)
console.log('Response:', result.text)
console.log('Usage:', result.usage)
} catch (error) {
console.error('nOPENAI TEST FAILED')
console.error('Category:', error.category || 'initialization_error')
console.error('Error:', error.message)
process.exitCode = 1
}
}

testOpenAI()
