
import { getAgenda } from '../config/agenda.js'
import { exponential } from 'agenda'

import Scan from '../models/Scan.js'

import { executeScan } from '../services/scanExecution.services.js'
import { updateUsageEventStatus } from '../services/usage.services.js'

const SCAN_JOB = 'rankai:execute-scan'

export const registerScanJob = () => {
const agenda = getAgenda()

agenda.define(
SCAN_JOB,
async (job) => {
const { scanId, workspaceId } = job.attrs.data || {}

if (!scanId || !workspaceId) {
throw new Error('Scan job is missing scanId or workspaceId.')
}

console.log(`[Scan Worker] Starting scan ${scanId}`)

const result = await executeScan({ scanId, workspaceId })
if(result.terminal||result.skipped)return

if (result.status !== 'completed' && !result.skipped) {
throw new Error('Scan execution did not complete successfully.')
}

console.log(`[Scan Worker] Scan ${scanId} completed.`)
},
{
concurrency: 2,
lockLifetime: 15 * 60 * 1000,
backoff: exponential({
delay: 5000,
factor: 2,
maxDelay: 60000,
maxRetries: 3,
jitter: 0.1,
}),
}
)

agenda.on(`fail:${SCAN_JOB}`, (error, job) => {
console.error(
`[Scan Worker] Attempt failed for ${job?.attrs?.data?.scanId}:`,
error.message
)
})

agenda.on(`retry:${SCAN_JOB}`, (job, details) => {
console.log(
`[Scan Worker] Retry ${details.attempt} scheduled for scan ${job.attrs.data.scanId}.`
)
})

agenda.on(`retry exhausted:${SCAN_JOB}`, (error, job) => {
const { scanId, workspaceId } = job.attrs.data || {}

console.error(
`[Scan Worker] Retries exhausted for scan ${scanId}:`,
error.message
)

void (async () => {
await Scan.updateOne(
{
_id: scanId,
workspaceId,
status: 'running',
},
{
$set: {
status: 'failed',
errorMessage: 'AI scan failed after all retry attempts.',
completedAt: new Date(),
},
}
)

await updateUsageEventStatus({
workspaceId,
scanId,
status: 'failed',
})
})().catch((failureError) => {
console.error(
'[Scan Worker] Final failure update failed:',
failureError.message
)
})
})

console.log('[Scan Worker] Scan job registered.')
}

export const enqueueScan = async ({ scanId, workspaceId }) => {
const agenda = getAgenda()

const job = agenda.create(SCAN_JOB, {
scanId: String(scanId),
workspaceId: String(workspaceId),
})

job.unique({
name: SCAN_JOB,
'data.scanId': String(scanId),
'data.workspaceId': String(workspaceId),
})

job.schedule(new Date())

await job.save()

return job
}