import mongoose from 'mongoose'
import NotificationPreference from '../models/NotificationPreference.js'

const DEFAULT_PREFERENCES = {
emailNotifications: true,
inAppNotifications: true,
scanCompleted: true,
scanFailed: true,
weeklyReports: true,
competitorActivity: false,
rankingChanges: true,
monitoringAlerts: true,
recommendations: true,
productUpdates: false,
securityAlerts: true,
}

const ALLOWED_PREFERENCE_KEYS = Object.keys(DEFAULT_PREFERENCES)

export const getNotificationPreferences = async (req, res) => {
try {
const userId = req.user?._id
const workspaceId = req.workspaceId

if (!userId || !workspaceId) {
return res.status(401).json({
success: false,
message: 'Authenticated workspace is required.',
})
}

const record = await NotificationPreference.findOne({
user: userId,
workspace: workspaceId,
}).lean()

return res.status(200).json({
success: true,
preferences: {
...DEFAULT_PREFERENCES,
...(record?.preferences || {}),
},
})
} catch (error) {
console.error('Get notification preferences error:', error)

return res.status(500).json({
success: false,
message: 'Unable to load notification preferences.',
})
}
}

export const updateNotificationPreferences = async (req, res) => {
try {
const userId = req.user?._id
const workspaceId = req.workspaceId

if (!userId || !workspaceId) {
return res.status(401).json({
success: false,
message: 'Authenticated workspace is required.',
})
}

const submittedPreferences = req.body?.preferences

if (
!submittedPreferences ||
typeof submittedPreferences !== 'object' ||
Array.isArray(submittedPreferences)
) {
return res.status(400).json({
success: false,
message: 'Valid preferences object is required.',
})
}

const submittedKeys = Object.keys(submittedPreferences)

const invalidKeys = submittedKeys.filter(
(key) => !ALLOWED_PREFERENCE_KEYS.includes(key)
)

if (invalidKeys.length) {
return res.status(400).json({
success: false,
message: 'Unknown notification preference provided.',
})
}

for (const key of submittedKeys) {
if (typeof submittedPreferences[key] !== 'boolean') {
return res.status(400).json({
success: false,
message: `Preference "${key}" must be true or false.`,
})
}
}

if (!submittedKeys.length) {
return res.status(400).json({
success: false,
message: 'At least one preference must be provided.',
})
}

const record = await NotificationPreference.findOneAndUpdate(
{
user: userId,
workspace: workspaceId,
},
{
$set: Object.fromEntries(
submittedKeys.map((key) => [
`preferences.${key}`,
submittedPreferences[key],
])
),
$setOnInsert: {
user: userId,
workspace: workspaceId,
},
},
{
returnDocument: 'after',
upsert: true,
runValidators: true,
setDefaultsOnInsert: true,
}
).lean()

return res.status(200).json({
success: true,
message: 'Notification preferences saved successfully.',
preferences: {
...DEFAULT_PREFERENCES,
...(record?.preferences || {}),
},
})
} catch (error) {
console.error('Update notification preferences error:', error)

if (error instanceof mongoose.Error.ValidationError) {
return res.status(400).json({
success: false,
message: 'Invalid notification preferences.',
})
}

return res.status(500).json({
success: false,
message: 'Unable to save notification preferences.',
})
}
}


