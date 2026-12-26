import mongoose from 'mongoose'

import Competitor from '../models/competitor.js'
import Business from '../models/Business.js'

const normalizeName = (value) =>
String(value || '')
.normalize('NFKC')
.toLowerCase()
.replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
.replace(/\s+/g, ' ')
.trim()

const getBusiness = async (businessId, workspaceId) => {
if (!mongoose.isValidObjectId(businessId)) return null

return Business.findOne({
_id: businessId,
workspaceId,
isActive: true,
})
}

export const getCompetitors = async (req, res, next) => {
try {
const business = await getBusiness(
req.params.businessId,
req.workspaceId
)

if (!business) {
return res.status(404).json({
success: false,
message: 'Active business not found.',
})
}

const status = req.query.status

const filter = {
workspaceId: req.workspaceId,
businessId: business._id,
}

if (['pending', 'approved', 'rejected'].includes(status)) {
filter.status = status
}

const competitors = await Competitor.find(filter)
.sort({ lastSeenAt: -1 })
.limit(200)
.lean()

return res.status(200).json({
success: true,
count: competitors.length,
data: competitors,
})
} catch (error) {
next(error)
}
}

export const addCompetitor = async (req, res, next) => {
try {
const { businessId } = req.params
const { name, website, aliases } = req.body

const business = await getBusiness(
businessId,
req.workspaceId
)

if (!business) {
return res.status(404).json({
success: false,
message: 'Active business not found.',
})
}

if (
typeof name !== 'string' ||
name.trim().length < 2 ||
name.trim().length > 200
) {
return res.status(400).json({
success: false,
message: 'Competitor name must contain 2 to 200 characters.',
})
}

if (
website !== undefined &&
(typeof website !== 'string' || website.length > 2048)
) {
return res.status(400).json({
success: false,
message: 'Website must be a valid string.',
})
}

if (
aliases !== undefined &&
(!Array.isArray(aliases) ||
aliases.some((item) => typeof item !== 'string'))
) {
return res.status(400).json({
success: false,
message: 'Aliases must be an array of strings.',
})
}

const normalizedName = normalizeName(name)

const existing = await Competitor.findOne({
workspaceId: req.workspaceId,
businessId: business._id,
normalizedName,
})

if (existing) {
return res.status(409).json({
success: false,
message: 'This competitor already exists.',
data: existing,
})
}

const competitor = await Competitor.create({
workspaceId: req.workspaceId,
businessId: business._id,
name: name.trim(),
normalizedName,
website: website?.trim() || '',
aliases: aliases
? [...new Set(aliases.map((item) => item.trim()).filter(Boolean))]
: [],
city: business.city || '',
category: business.category || '',
status: 'approved',
reviewedBy: req.user?._id || null,
reviewedAt: new Date(),
})

return res.status(201).json({
success: true,
message: 'Competitor added successfully.',
data: competitor,
})
} catch (error) {
if (error.code === 11000) {
return res.status(409).json({
success: false,
message: 'This competitor already exists.',
})
}

next(error)
}
}

export const reviewCompetitor = async (req, res, next) => {
try {
const { competitorId } = req.params
const { status } = req.body

if (!mongoose.isValidObjectId(competitorId)) {
return res.status(400).json({
success: false,
message: 'Invalid competitor ID.',
})
}

if (!['approved', 'rejected', 'pending'].includes(status)) {
return res.status(400).json({
success: false,
message: 'Status must be approved, rejected or pending.',
})
}

const competitor = await Competitor.findOneAndUpdate(
{
_id: competitorId,
workspaceId: req.workspaceId,
},
{
$set: {
status,
reviewedBy: req.user?._id || null,
reviewedAt: new Date(),
},
},
{
returnDocument: 'after',
runValidators: true,
}
)

if (!competitor) {
return res.status(404).json({
success: false,
message: 'Competitor not found.',
})
}

return res.status(200).json({
success: true,
message: `Competitor ${status} successfully.`,
data: competitor,
})
} catch (error) {
next(error)
}
}

export const deleteCompetitor = async (req, res, next) => {
try {
const { competitorId } = req.params

if (!mongoose.isValidObjectId(competitorId)) {
return res.status(400).json({
success: false,
message: 'Invalid competitor ID.',
})
}

const competitor = await Competitor.findOneAndDelete({
_id: competitorId,
workspaceId: req.workspaceId,
})

if (!competitor) {
return res.status(404).json({
success: false,
message: 'Competitor not found.',
})
}

return res.status(200).json({
success: true,
message: 'Competitor deleted successfully.',
})
} catch (error) {
next(error)
}
}
