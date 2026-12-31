import { pilotStaging } from '../config/pilotStaging.js'
import { Router } from 'express'
import mongoose from 'mongoose'

export function createHealthRouter(databaseState = () => mongoose.connection.readyState) {
  const router = Router()
  const revision = process.env.RENDER_GIT_COMMIT || process.env.GITHUB_SHA
  const build = /^[0-9a-f]{40}$/i.test(revision || '') ? { revision } : {}
  if (pilotStaging()) build.pilotStaging = true
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  // Liveness is independent of upstream services.
  router.get('/live', (_req, res) => res.json({ success: true, service: 'Growbhaya API', status: 'alive', ...build }))
  // Render uses /api/health. A disconnected Mongo connection must not be
  // reported as ready. Optional AI, payments and messaging are not dependencies
  // of this health check. This checks the driver's connection state, not a DB ping.
  const readiness = (_req, res) => {
    const ready = databaseState() === 1
    res.status(ready ? 200 : 503).json({
      ...build,
      success: ready,
      message: ready ? 'Growbhaya backend is running successfully!' : 'Service temporarily unavailable.',
      service: 'Growbhaya API',
      status: ready ? 'ready' : 'not_ready',
      timestamp: new Date().toISOString(),
    })
  }
  router.get('/', readiness)
  router.get('/ready', readiness)
  return router
}

export default createHealthRouter()
