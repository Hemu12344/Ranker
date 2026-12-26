import {configureDNS} from './config/dns.js'

import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const currentDirectory = dirname(fileURLToPath(import.meta.url))

dotenv.config({
path: resolve(currentDirectory, '../.env'),
})

configureDNS()
const { default: app } = await import('./app.js')
const { default: connectDB } = await import('./config/database.js')

const { initializeAgenda, stopAgenda } = await import('./config/agenda.js')
const { registerScanJob } = await import('./jobs/scan.job.js')

const PORT = Number(process.env.PORT) || 5000

let httpServer
let isShuttingDown = false

const shutdown = async (signal) => {
if (isShuttingDown) return
isShuttingDown = true

console.log(`n${signal} received. Shutting down RankAI...`)

try {
if (httpServer) {
await new Promise((resolve, reject) => {
httpServer.close((error) => {
if (error) reject(error)
else resolve()
})
})
}

await stopAgenda()
console.log('RankAI shutdown completed.')
process.exit(0)
} catch (error) {
console.error('Shutdown error:', error.message)
process.exit(1)
}
}

const startServer = async () => {
try {
await connectDB()

await initializeAgenda()
registerScanJob()

httpServer = app.listen(PORT, () => {
console.log(`RankAI API running on port ${PORT}`)
console.log(`Environment: ${process.env.NODE_ENV}`)
console.log('Background scan worker: ready')
})
} catch (error) {
console.error('Application startup failed:', error.message)
await stopAgenda().catch(() => {})
process.exit(1)
}
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))

startServer()