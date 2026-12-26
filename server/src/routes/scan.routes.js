import { requireActivePlan } from '../middleware/requireEntitlement.js'
import { Router } from 'express'
import Competitor from '../models/competitor.js'
import requireAuth from '../middleware/requireAuth.js'

import {
createScan,
getScans,
runScan,
getScanById,
} from '../controllers/scan.controller.js'
import requireWorkspaceRole from '../middleware/requireWorkspaceRole.js'

import {
getBusinessAnalytics,
} from '../controllers/analytics.controller.js'

const router = Router()

router.use(requireAuth, requireWorkspaceRole('owner','admin','agency_manager','member'))
router.post(
'/',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager', 'member'),
createScan
)

router.post(
'/:scanid/run',
requireActivePlan,
requireWorkspaceRole('owner', 'admin', 'agency_manager', 'member'),
runScan
)

router.get('/business/:businessId', getScans)
router.get('/:scanid', getScanById)

// router.post('/', createScan)
// router.post('/:scanid/run', runScan)

router.get(
'/business/:businessId/analytics',
getBusinessAnalytics
)

// router.get('/business/:businessId', getScans)
// router.get('/:scanid', getScanById)

export default router
import Scan from '../models/Scan.js'
import Business from '../models/Business.js'
import mongoose from 'mongoose'
import {analyzeMention} from '../services/ai/analyzers/mention.analyzer.js'
router.get('/:scanid/review', async (req, res, next) => {
  try {
    const { scanid } = req.params

    if (!mongoose.isObjectIdOrHexString(scanid)) {
      return res.status(400).json({
        message: 'Invalid scan ID.',
      })
    }

    const workspaceId = req.workspaceId

    const scan = await Scan.findOne({
      _id: scanid,
      workspaceId,
    }).lean()

    const business =
      scan &&
      (await Business.findOne({
        _id: scan.businessId,
        workspaceId,
      }).lean())

    if (!business) {
      return res.status(404).json({
        message: 'Scan or business unavailable.',
      })
    }

    const approvedCompetitors = await Competitor.find({
      workspaceId,
      businessId: business._id,
      status: 'approved',
    })
      .select('name _id')
      .lean()

    const rows = scan.results
      .filter(
        (r) =>
          r.status === 'completed' &&
          r.rawResponse &&
          r.provider !== 'mock'
      )
      .map((r) => {
        const correction = buildAliasCorrection(
          business,
          r,
          req.user._id,
          new Date(),
          approvedCompetitors
        )

        return {
          provider: r.provider,

          prompt: r.prompt,

          original: r.geoAnalysis?.mentionStatus,

          current: correction
            ? correction.geoAnalysis.mentionStatus
            : r.geoAnalysis?.mentionStatus,

          name: correction
            ? correction.matchedName
            : r.matchedName,

          originalPosition: r.position ?? null,

          currentPosition: correction
            ? correction.position
            : r.position ?? null,

          originalCompetitors: r.competitors || [],

          currentCompetitors:
            correction?.competitors ??
            r.competitors ??
            [],

          changed: Boolean(correction),
        }
      })

    res.json({ rows })
  } catch (error) {
    next(error)
  }
})

import { buildAliasCorrection } from '../services/reanalyzeScan.js'

router.post(
  '/:scanid/reanalyze',

  requireWorkspaceRole('owner', 'admin'),

  async (req, res, next) => {
    try {
      const { scanid } = req.params

      if (!mongoose.isObjectIdOrHexString(scanid)) {
        return res.status(400).json({
          message: 'Invalid scan ID.',
        })
      }

      if (req.body?.confirm !== true) {
        return res.status(400).json({
          message: 'Confirmation is required.',
        })
      }

      const workspaceId = req.workspaceId

      const scan = await Scan.findOne({
        _id: scanid,
        workspaceId,
      }).lean()

      if (!scan) {
        return res.status(404).json({
          message: 'Scan not found.',
        })
      }

      if (scan.status !== 'completed') {
        return res.status(409).json({
          message: 'Only completed scans can be corrected.',
        })
      }

      const business = await Business.findOne({
        _id: scan.businessId,
        workspaceId,
      }).lean()

      if (!business) {
        return res.status(404).json({
          message: 'Business not found.',
        })
      }
      const approvedCompetitors = await Competitor.find({
  workspaceId,
  businessId: business._id,
  status: 'approved',
})
  .select('name _id')
  .lean()

      const updates = {}

      let changed = 0

      const reviewedAt = new Date()

      for (const [index, result] of scan.results.entries()) {
const correction = buildAliasCorrection(
  business,
  result,
  req.user._id,
  reviewedAt,
  approvedCompetitors
)
        if (!correction) continue

        changed++

        for (const [key, value] of Object.entries(correction)) {
          updates[`results.${index}.${key}`] = value
        }
      }

      if (!changed) {
        return res.json({
          success: true,
          changed: 0,
          message: 'No changes required.',
        })
      }

      const saved = await Scan.updateOne(
        {
          _id: scan._id,
          workspaceId,
          status: 'completed',
          updatedAt: scan.updatedAt,
        },
        {
          $set: updates,
        },
        {
          runValidators: true,
        }
      )

      if (saved.matchedCount !== 1) {
        return res.status(409).json({
          message: 'Scan changed. Refresh and try again.',
        })
      }

      return res.json({
        success: true,
        changed,
        message:
          `${changed} saved answer(s) corrected. No AI credits used.`,
      })
    } catch (error) {
      next(error)
    }
  }
)