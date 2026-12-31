// A denied reservation never made a network request.
class BaseAIProvider {
constructor(providerName) {
if (new.target === BaseAIProvider) {
throw new Error('BaseAIProvider cannot be instantiated directly')
}

this.providerName = providerName
this.maxRetries = Math.max(0,Math.min(3,Number(process.env.AI_MAX_RETRIES ?? 2)||0))
this.timeoutMs = Math.max(5000,Math.min(120000,Number(process.env.AI_TIMEOUT_MS ?? 30000)||30000))
}

async withTimeout(operation) {
let timeout
const controller=new AbortController()

try {
return await Promise.race([
operation(controller.signal),
new Promise((_, reject) => {
timeout = setTimeout(() => {
const error = new Error(
`${this.providerName} request timed out`
)
error.code = 'AI_TIMEOUT'
controller.abort()
reject(error)
}, this.timeoutMs)
}),
])
} finally {
clearTimeout(timeout)
}
}

isRetryable(error) {
if (['credit_balance_exhausted','insufficient_quota','AI_BUDGET'].includes(error.code)) return false
const status = Number(error.status || error.statusCode || 0)
const code = String(error.code || '').toLowerCase()

return (
status === 408 ||
status === 409 ||
status === 429 ||
status >= 500 ||
[
'ai_timeout',
'etimedout',
'econnreset',
'econnrefused',
'enotfound',
'eai_again',
'internal',
'unavailable',
].includes(code)
)
}

getErrorDetails(error) {
const status = Number(error.status || error.statusCode || 0)

let category = 'provider_error'

if (['credit_balance_exhausted','insufficient_quota','AI_BUDGET'].includes(error.code)) category='quota_exhausted'
else
if (status === 401 || status === 403) {
category = 'authentication_error'
} else if (status === 429) {
category = 'rate_limit'
} else if (status === 408 || error.code === 'AI_TIMEOUT') {
category = 'timeout'
} else if (status >= 500) {
category = 'provider_unavailable'
} else if (
error.code === 'insufficient_quota' ||
/quota|billing|credit balance/i.test(error.message || '')
) {
category = 'quota_exhausted'
} else if (status === 400) {
category = 'invalid_request'
}

return {
category,
status: status || null,
code: error.code || null,
message: error.message || 'Unknown provider error',
}
}

async executeWithRetry(operation) {
let lastError

for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
try {
return await this.withTimeout(operation)
} catch (error) {
lastError = error

if (
attempt >= this.maxRetries ||
!this.isRetryable(error)
) {
break
}

const delay = Math.min(1000 * (2 ** attempt), 8000)

await new Promise((resolve) => setTimeout(resolve, delay))
}
}

const details = this.getErrorDetails(lastError)

const finalError = new Error(
`${this.providerName} ${details.category}`
)

finalError.provider = this.providerName
finalError.category = details.category
finalError.status = details.status
finalError.code = details.code

throw finalError
}

async generateResponse() {
throw new Error(
`${this.providerName} must implement generateResponse()`
)
}
}

export default BaseAIProvider