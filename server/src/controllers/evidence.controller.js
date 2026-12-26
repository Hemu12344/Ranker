import mongoose from 'mongoose'

import Evidence from '../models/evidence.js'
import Scan from '../models/Scan.js'
import Business from '../models/Business.js'

export const getScanEvidence = async (req, res, next) => {
try {
const { scanId } = req.params

if (!mongoose.isValidObjectId(scanId)) {
return res.status(400).json({
success: false,
message: 'Invalid scan ID.',
})
}

const scan = await Scan.findOne({
_id: scanId,
workspaceId: req.workspaceId,
}).select('_id')

if (!scan) {
return res.status(404).json({
success: false,
message: 'Scan not found.',
})
}

const evidence = await Evidence.find({
scanId: scan._id,
workspaceId: req.workspaceId,
})
.sort({ createdAt: -1 })
.limit(500)
.lean()

return res.status(200).json({
success: true,
count: evidence.length,
data: evidence,
})
} catch (error) {
next(error)
}
}

export const getBusinessEvidence = async (req, res, next) => {
try {
const { businessId } = req.params

if (!mongoose.isValidObjectId(businessId)) {
return res.status(400).json({
success: false,
message: 'Invalid business ID.',
})
}

const business = await Business.findOne({
_id: businessId,
workspaceId: req.workspaceId,
}).select('_id')

if (!business) {
return res.status(404).json({
success: false,
message: 'Business not found.',
})
}

const evidence = await Evidence.find({
businessId: business._id,
workspaceId: req.workspaceId,
})
.sort({ createdAt: -1 })
.limit(500)
.lean()

return res.status(200).json({
success: true,
count: evidence.length,
data: evidence,
})
} catch (error) {
next(error)
}
}

