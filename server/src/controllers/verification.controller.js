import mongoose from 'mongoose'

import Business from '../models/Business.js'

import WebsiteVerification from '../models/WebsiteVerification.js'

import {
  createVerification,
  checkVerification,
  verificationResponse,
  getVerificationScope,
} from '../services/websiteVerification.js'

const fail = (status, message) =>
  Object.assign(
    new Error(message),
    { status }
  )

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

  if (!business.website) {
    throw fail(422, 'Website is not configured.')
  }

  return business
}

export async function getVerification(req, res) {
  const business = await getBusiness(req)

  const record =
    await WebsiteVerification.findOne(
      getVerificationScope(
        req.workspaceId,
        business
      )
    ).lean()

  return res.json({
    success: true,

    data: verificationResponse(record),
  })
}

export async function initializeVerification(
  req,
  res
) {
  const business = await getBusiness(req)

  const record = await createVerification(
    req.workspaceId,
    business
  )

  return res.json({
    success: true,

    data: verificationResponse(record),
  })
}

export async function verifyWebsite(req, res) {
  const business = await getBusiness(req)

  const data = await checkVerification(
    req.workspaceId,
    business
  )

  return res.json({
    success: true,
    data,
  })
}

export async function revokeVerification(
  req,
  res
) {
  const business = await getBusiness(req)

  await WebsiteVerification.deleteOne(
    getVerificationScope(
      req.workspaceId,
      business
    )
  )

  return res.json({
    success: true,

    data: {
      status: 'unverified',
      verified: false,
    },
  })
}