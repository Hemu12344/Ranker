import mongoose from 'mongoose'

import Business from '../models/Business.js'
import SEOAudit from '../models/SEOAudit.js'
import { runSEOProfileAudit } from '../services/seoIntelligence.services.js'

export const runBusinessSEOAudit = async (req, res, next) => {
try {
const { businessId } = req.params

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Valid business ID is required.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
isActive: true,
}).lean()

if (!business) {
return res.status(404).json({
success: false,
message: 'Active business not found.',
})
}

const auditResult = runSEOProfileAudit(business)

const audit = await SEOAudit.create({
workspaceId: req.workspaceId,
businessId: business._id,
...auditResult,
auditedAt: new Date(),
})

return res.status(201).json({
success: true,
message: 'SEO profile audit completed.',
data: audit,
})
} catch (error) {
next(error)
}
}

export const getBusinessSEOAudits = async (req, res, next) => {
try {
const { businessId } = req.params
const page = Math.max(1, Number(req.query.page) || 1)
const limit = Math.min(
50,
Math.max(1, Number(req.query.limit) || 10)
)

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Valid business ID is required.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
}).select('_id name')

if (!business) {
return res.status(404).json({
success: false,
message: 'Business not found.',
})
}

const filter = {
workspaceId: req.workspaceId,
businessId: business._id,
}

const [audits, total] = await Promise.all([
SEOAudit.find(filter)
.sort({ auditedAt: -1 })
.skip((page - 1) * limit)
.limit(limit)
.lean(),

SEOAudit.countDocuments(filter),
])

return res.status(200).json({
success: true,
data: {
business,
audits,
pagination: {
page,
limit,
total,
pages: Math.ceil(total / limit),
},
},
})
} catch (error) {
next(error)
}
}
