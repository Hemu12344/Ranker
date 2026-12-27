import crypto from 'node:crypto'
import dns from 'node:dns/promises'

import WebsiteVerification from '../models/WebsiteVerification.js'

import {
  parseAuditURL,
} from './websiteAudit.js'

const VERIFICATION_VALIDITY =
  30 * 24 * 60 * 60 * 1000

export function getVerificationHostname(website) {
  return parseAuditURL(website).hostname.toLowerCase()
}

export function getVerificationScope(
  workspaceId,
  business
) {
  return {
    workspaceId,
    businessId: business._id,
    hostname: getVerificationHostname(
      business.website
    ),
  }
}

export async function createVerification(
  workspaceId,
  business
) {
  const scope = getVerificationScope(
    workspaceId,
    business
  )

  const verification =
    await WebsiteVerification.findOneAndUpdate(
      scope,
      {
        $setOnInsert: {
          ...scope,

          token: crypto
            .randomBytes(32)
            .toString('hex'),

          method: 'dns_txt',

          status: 'pending',
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    )

  return verification
}

export function verificationResponse(record) {
  if (!record) {
    return {
      status: 'unverified',
      verified: false,
    }
  }

  const verified =
    record.status === 'verified' &&
    record.expiresAt &&
    new Date(record.expiresAt) > new Date()

  return {
    hostname: record.hostname,

    status: verified
      ? 'verified'
      : record.status === 'verified'
        ? 'expired'
        : record.status,

    verified: Boolean(verified),

    method: record.method,

    recordType: 'TXT',

    recordName:
      `_rankai-verification.${record.hostname}`,

    recordValue:
      `rankai-verification=${record.token}`,

    verifiedAt: record.verifiedAt,

    expiresAt: record.expiresAt,

    lastCheckedAt: record.lastCheckedAt,
  }
}

export async function checkVerification(
  workspaceId,
  business
) {
  const scope = getVerificationScope(
    workspaceId,
    business
  )

  const record =
    await WebsiteVerification.findOne(scope)

  if (!record) {
    throw Object.assign(
      new Error('Create a verification record first.'),
      { status: 404 }
    )
  }

  if (record.status === 'revoked') {
    throw Object.assign(
      new Error('Verification has been revoked.'),
      { status: 409 }
    )
  }

  const recordName =
    `_rankai-verification.${record.hostname}`

  const expected =
    `rankai-verification=${record.token}`

  let timer

  let records

  try {
    records = await Promise.race([
      dns.resolveTxt(recordName),

      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('DNS timeout')),
          6000
        )
      }),
    ])
  } catch (error) {
    if (
      ['ENODATA', 'ENOTFOUND'].includes(
        error.code
      )
    ) {
      records = []
    } else {
      throw Object.assign(
        new Error(
          'DNS verification is temporarily unavailable.'
        ),
        { status: 503 }
      )
    }
  } finally {
    clearTimeout(timer)
  }

  const matched = records.some(
    parts => parts.join('') === expected
  )

  const now = new Date()

  const updated =
    await WebsiteVerification.findOneAndUpdate(
      {
        ...scope,
        token: record.token,
        status: { $ne: 'revoked' },
      },
      {
        $set: {
          status: matched
            ? 'verified'
            : 'pending',

          lastCheckedAt: now,

          verifiedAt: matched
            ? now
            : null,

          expiresAt: matched
            ? new Date(
                now.getTime() +
                VERIFICATION_VALIDITY
              )
            : null,
        },
      },
      { new: true }
    )

  return verificationResponse(updated)
}

export async function isWebsiteVerified(
  workspaceId,
  business
) {
  if (!business.website) return false

  const record =
    await WebsiteVerification.exists({
      ...getVerificationScope(
        workspaceId,
        business
      ),

      status: 'verified',

      expiresAt: {
        $gt: new Date(),
      },
    })

  return Boolean(record)
}