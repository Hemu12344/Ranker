import BaseAIProvider from './base.provider.js'

class MockAIProvider extends BaseAIProvider {
constructor() {
super('mock')

if (process.env.NODE_ENV === 'production') {
throw new Error('Mock provider is disabled in production')
}
}

async generateResponse(prompt) {
if (typeof prompt !== 'string' || !prompt.trim()) {
throw new Error('A valid prompt is required')
}

return {
provider: this.providerName,
text: [
`Simulated AI response for: ${prompt.trim()}`,
'',
'This is development-only mock data.',
'It does not represent live search results or verified business rankings.',
].join('\n'),
model: 'mock-v1',
usage: null,
}
}
}

export default MockAIProvider