import mongoose from 'mongoose'

import Business from '../models/Business.js'
import WebsiteCrawl from '../models/WebsiteCrawl.js'
import CrawledPage from '../models/CrawledPage.js'

import { getAgenda } from '../config/agenda.js'
import {
  isWebsiteVerified,
} from '../services/websiteVerification.js'

import {
  getCrawlAccess,
  getProcessingLimit,
} from '../config/crawlAccess.js'
import {
  getCrawlerLimits,
  getCrawlPeriod,
} from '../config/crawlerLimits.js'

import { CRAWLER_JOB } from '../jobs/crawler.job.js'

import {
  parseAuditURL,
} from '../services/websiteAudit.js'

const fail = (status, message) =>
  Object.assign(new Error(message), {
    status,
  })

async function getBusiness(req) {
  const { businessId } = req.params

  if (!mongoose.isValidObjectId(businessId)) {
    throw fail(400, 'Invalid business ID.')
  }

  const business = await Business.findOne({
    _id: businessId,

    workspaceId: req.workspaceId,

    isActive: true,
  }).lean()

  if (!business) {
    throw fail(404, 'Business not found.')
  }

  return business
}

export async function startCrawl(req, res) {
  const business = await getBusiness(req)

  if (!business.website) {
    throw fail(
      422,
      'Add a website to your business profile first.'
    )
  }

  const website = parseAuditURL(
    business.website
  ).href

const verified = await isWebsiteVerified(
  req.workspaceId,
  business
)

const limits = getCrawlAccess(
  req.workspace.plan,

  verified,

  getCrawlerLimits(
    req.workspace.plan
  )
)

  const requested = Number(
    req.body?.maxPages ?? limits.pages
  )

  if (
    !Number.isInteger(requested) ||
    requested < 1
  ) {
    throw fail(400, 'Invalid page limit.')
  }

  const maxPages = Math.min(
    requested,
    limits.pages
  )

  const periodKey = getCrawlPeriod()

  // Expire abandoned jobs after their lock window.
  await WebsiteCrawl.updateMany(
    {
      workspaceId: req.workspaceId,
      active: true,
      updatedAt: {
        $lt: new Date(
          Date.now() - 20 * 60 * 1000
        ),
      },
    },

    {
      $set: {
        active: false,
        status: 'failed',
        errorMessage: 'Background crawl expired.',
        completedAt: new Date(),
      },
    }
  )

  const active = await WebsiteCrawl.exists({
    workspaceId: req.workspaceId,
    active: true,
  })

  if (active) {
    throw fail(
      409,
      'A website crawl is already active.'
    )
  }

  let crawl

  // Unique database indexes prevent concurrent quota bypass.
  for (let slot = 1; slot <= limits.crawls; slot++) {
    try {
      crawl = await WebsiteCrawl.create({
        workspaceId: req.workspaceId,

        businessId: business._id,

        website,

        periodKey,

        quotaSlot: slot,

        mode: limits.mode,

limits: {
  maxPages,

  maxDepth: limits.depth,

  maxAttempts:
    getProcessingLimit(maxPages),
},
      })

      break
    } catch (error) {
      if (error.code !== 11000) throw error

      const activeNow = await WebsiteCrawl.exists({
        workspaceId: req.workspaceId,
        active: true,
      })

      if (activeNow) {
        throw fail(
          409,
          'A website crawl is already active.'
        )
      }
    }
  }

  if (!crawl) {
    throw fail(
      429,
      'Monthly website crawl limit reached.'
    )
  }

  try {
    await getAgenda().now(
      CRAWLER_JOB,
      {
        crawlId: String(crawl._id),
      }
    )
  } catch {
    await WebsiteCrawl.deleteOne({
      _id: crawl._id,
      status: 'pending',
      workspaceId: req.workspaceId,
    })

    throw fail(
      503,
      'Crawler scheduler is unavailable.'
    )
  }

  return res.status(202).json({
    success: true,

    data: crawl,
  })
}

export async function getCrawlHistory(req, res) {
  const business = await getBusiness(req)

  const crawls = await WebsiteCrawl.find({
    workspaceId: req.workspaceId,

    businessId: business._id,
  })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean()

  const verified = await isWebsiteVerified(
  req.workspaceId,
  business
)

const limits = getCrawlAccess(
  req.workspace.plan,

  verified,

  getCrawlerLimits(
    req.workspace.plan
  )
)
  const used = await WebsiteCrawl.countDocuments({
    workspaceId: req.workspaceId,
    periodKey: getCrawlPeriod(),
  })

  return res.json({
    success: true,

    data: {
      crawls,

      limits,

      usage: {
        used,
        remaining: Math.max(
          0,
          limits.crawls - used
        ),
      },
    },
  })
}

export async function getCrawlDetails(req, res) {
  if (
    !mongoose.isValidObjectId(
      req.params.crawlId
    )
  ) {
    throw fail(400, 'Invalid crawl ID.')
  }

  const crawl = await WebsiteCrawl.findOne({
    _id: req.params.crawlId,

    workspaceId: req.workspaceId,
  }).lean()

  if (!crawl) {
    throw fail(404, 'Crawl not found.')
  }

  const page = Math.max(
    1,
    Math.min(
      100,
      Number.parseInt(req.query.page, 10) || 1
    )
  )

  const limit = 25

  const scope = {
    crawlId: crawl._id,

    workspaceId: req.workspaceId,
  }

  const [pages, total] = await Promise.all([
    CrawledPage.find(scope)
      .sort({ createdAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    CrawledPage.countDocuments(scope),
  ])

  return res.json({
    success: true,

    data: {
      crawl,

      pages,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
}