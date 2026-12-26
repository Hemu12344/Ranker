import mongoose from 'mongoose'

import Prompt from '../models/Prompt.js'
import Business from '../models/Business.js'

import {
buildBusinessPromptSuggestions,
classifyPromptIntent,
normalizePrompt,
} from '../services/ai/prompt.generator.js'

const getBusiness = async (businessId, workspaceId) => {
if (!mongoose.isValidObjectId(businessId)) return null

return Business.findOne({
_id: businessId,
workspaceId,
isActive: true,
})
}

const validPromptText = (text) =>
typeof text === 'string' &&
text.trim().length >= 5 &&
text.trim().length <= 500

export const getBusinessPrompts = async (req, res, next) => {
try {
const { businessId } = req.params

const business = await getBusiness(businessId, req.workspaceId)

if (!business) {
return res.status(404).json({
success: false,
message: 'Active business not found.',
})
}

const filter = {
workspaceId: req.workspaceId,
businessId: business._id,
}

if (req.query.active === 'true') filter.isActive = true
if (req.query.active === 'false') filter.isActive = false

if (
req.query.intent &&
[
'local',
'commercial',
'informational',
'comparison',
'navigational',
'general',
].includes(req.query.intent)
) {
filter.intent = req.query.intent
}

const prompts = await Prompt.find(filter)
.sort({ createdAt: -1 })
.limit(200)
.lean()

return res.status(200).json({
success: true,
count: prompts.length,
data: prompts,
})
} catch (error) {
next(error)
}
}

export const generatePrompts = async (req, res, next) => {
try {
const { businessId } = req.params

const business = await getBusiness(businessId, req.workspaceId)

if (!business) {
return res.status(404).json({
success: false,
message: 'Active business not found.',
})
}

const suggestions = buildBusinessPromptSuggestions(business)

const operations = suggestions.map((text) => {
const normalizedText = normalizePrompt(text)

return {
updateOne: {
filter: {
workspaceId: req.workspaceId,
businessId: business._id,
normalizedText,
},
update: {
$setOnInsert: {
workspaceId: req.workspaceId,
businessId: business._id,
text,
normalizedText,
intent: classifyPromptIntent(text),
source: 'ai_generated',
isActive: true,
createdBy: req.user?._id || null,
},
},
upsert: true,
},
}
})

if (operations.length) {
await Prompt.bulkWrite(operations, { ordered: false })
}

const prompts = await Prompt.find({
workspaceId: req.workspaceId,
businessId: business._id,
})
.sort({ createdAt: -1 })
.limit(200)
.lean()

return res.status(200).json({
success: true,
message: 'Business prompt suggestions generated successfully.',
generatedCount: suggestions.length,
data: prompts,
})
} catch (error) {
next(error)
}
}

export const createPrompt = async (req, res, next) => {
try {
const { businessId, text } = req.body

if (!validPromptText(text)) {
return res.status(400).json({
success: false,
message: 'Prompt must contain between 5 and 500 characters.',
})
}

const business = await getBusiness(businessId, req.workspaceId)

if (!business) {
return res.status(404).json({
success: false,
message: 'Active business not found.',
})
}

const normalizedText = normalizePrompt(text)

const prompt = await Prompt.create({
workspaceId: req.workspaceId,
businessId: business._id,
text: text.trim(),
normalizedText,
intent: classifyPromptIntent(text),
source: 'user_created',
createdBy: req.user?._id || null,
})

return res.status(201).json({
success: true,
message: 'Prompt created successfully.',
data: prompt,
})
} catch (error) {
if (error.code === 11000) {
return res.status(409).json({
success: false,
message: 'This prompt already exists for this business.',
})
}

next(error)
}
}

export const updatePrompt = async (req, res, next) => {
try {
const { promptId } = req.params
const { text, isActive } = req.body

if (!mongoose.isValidObjectId(promptId)) {
return res.status(400).json({
success: false,
message: 'Invalid prompt ID.',
})
}

if (text === undefined && isActive === undefined) {
return res.status(400).json({
success: false,
message: 'Provide text or isActive to update.',
})
}

if (text !== undefined && !validPromptText(text)) {
return res.status(400).json({
success: false,
message: 'Prompt must contain between 5 and 500 characters.',
})
}

if (isActive !== undefined && typeof isActive !== 'boolean') {
return res.status(400).json({
success: false,
message: 'isActive must be a boolean.',
})
}

const prompt = await Prompt.findOne({
_id: promptId,
workspaceId: req.workspaceId,
})

if (!prompt) {
return res.status(404).json({
success: false,
message: 'Prompt not found.',
})
}

if (text !== undefined) {
prompt.text = text.trim()
prompt.normalizedText = normalizePrompt(text)
prompt.intent = classifyPromptIntent(text)
}

if (isActive !== undefined) {
prompt.isActive = isActive
}

await prompt.save()

return res.status(200).json({
success: true,
message: 'Prompt updated successfully.',
data: prompt,
})
} catch (error) {
if (error.code === 11000) {
return res.status(409).json({
success: false,
message: 'Another prompt with this text already exists.',
})
}

next(error)
}
}

export const deletePrompt = async (req, res, next) => {
try {
const { promptId } = req.params

if (!mongoose.isValidObjectId(promptId)) {
return res.status(400).json({
success: false,
message: 'Invalid prompt ID.',
})
}

const prompt = await Prompt.findOneAndDelete({
_id: promptId,
workspaceId: req.workspaceId,
})

if (!prompt) {
return res.status(404).json({
success: false,
message: 'Prompt not found.',
})
}

return res.status(200).json({
success: true,
message: 'Prompt deleted successfully.',
})
} catch (error) {
next(error)
}
}
