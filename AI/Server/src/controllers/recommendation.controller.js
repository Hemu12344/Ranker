import mongoose from 'mongoose'

import Business from '../models/Business.js'
import Recommendation from '../models/recommendation.js'

export const getRecommendations = async (req, res, next) => {
try {
const { businessId } = req.params
const {
status,
category,
priority,
page = 1,
limit = 20,
} = req.query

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

const allowedStatuses = ['pending', 'completed', 'dismissed']
const allowedCategories = [
'visibility',
'content',
'reputation',
'competitor',
'profile',
'evidence',
]
const allowedPriorities = ['low', 'medium', 'high', 'critical']

if (status && !allowedStatuses.includes(status)) {
return res.status(400).json({
success: false,
message: 'Invalid recommendation status.',
})
}

if (category && !allowedCategories.includes(category)) {
return res.status(400).json({
success: false,
message: 'Invalid recommendation category.',
})
}

if (priority && !allowedPriorities.includes(priority)) {
return res.status(400).json({
success: false,
message: 'Invalid recommendation priority.',
})
}

const currentPage = Math.max(1, Number(page) || 1)
const pageSize = Math.min(100, Math.max(1, Number(limit) || 20))

const filter = {
workspaceId: req.workspaceId,
businessId: business._id,
}

if (status) filter.status = status
if (category) filter.category = category
if (priority) filter.priority = priority

const [recommendations, total] = await Promise.all([
Recommendation.find(filter)
.sort({ lastSeenAt: -1 })
.skip((currentPage - 1) * pageSize)
.limit(pageSize)
.lean(),

Recommendation.countDocuments(filter),
])

return res.status(200).json({
success: true,
data: {
business,
recommendations,
pagination: {
page: currentPage,
limit: pageSize,
total,
pages: Math.ceil(total / pageSize),
},
},
})
} catch (error) {
next(error)
}
}

export const updateRecommendationStatus = async (
req,
res,
next
) => {
try {
const { recommendationId } = req.params
const { status } = req.body

if (!mongoose.isValidObjectId(recommendationId)) {
return res.status(400).json({
success: false,
message: 'Valid recommendation ID is required.',
})
}

if (!['pending', 'completed', 'dismissed'].includes(status)) {
return res.status(400).json({
success: false,
message: 'Status must be pending, completed or dismissed.',
})
}

const existing = await Recommendation.findOne({_id:recommendationId,workspaceId:req.workspaceId}).select('status completedAt').lean()
if(!existing)return res.status(404).json({success:false,message:'Recommendation not found.'})
const recommendation = await Recommendation.findOneAndUpdate(
{
_id: recommendationId,
workspaceId: req.workspaceId,
},
{
$set: {
status,
completedAt: status === 'completed' ? (existing.status==='completed'&&existing.completedAt||new Date()) : null,
},
},
{
returnDocument: 'after',
runValidators: true,
}
)

if (!recommendation) {
return res.status(404).json({
success: false,
message: 'Recommendation not found.',
})
}

return res.status(200).json({
success: true,
message: 'Recommendation status updated.',
data: recommendation,
})
} catch (error) {
next(error)
}
}
