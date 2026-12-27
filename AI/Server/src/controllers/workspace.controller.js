import Workspace from '../models/workspace.js'

const allowedTimezones = [
'Asia/Kolkata',
'Asia/Dubai',
'Asia/Singapore',
'Europe/London',
'Europe/Paris',
'America/New_York',
'America/Los_Angeles',
'UTC',
]

const allowedCurrencies = [
'INR',
'USD',
'GBP',
'EUR',
'AED',
'SGD',
]

const allowedCountries = [
'IN',
'US',
'GB',
'AE',
'SG',
'DE',
'FR',
]

export const getWorkspaceSettings = async (req, res) => {
try {
return res.status(200).json({
success: true,
data: {
workspace: {
id: req.workspace._id,
name: req.workspace.name,
plan: req.workspace.plan,
status: req.workspace.status,
settings: req.workspace.settings,
},
role: req.workspaceRole,
},
})
} catch (error) {
console.error('Workspace settings error:', error)

return res.status(500).json({
success: false,
message: 'Unable to retrieve workspace settings.',
})
}
}

export const updateWorkspaceSettings = async (req, res) => {
try {
const { name, timezone, currency, country } = req.body || {}

const updates = {}

if (name !== undefined) {
if (
typeof name !== 'string' ||
name.trim().length < 2 ||
name.trim().length > 100
) {
return res.status(400).json({
success: false,
message: 'Workspace name must contain 2 to 100 characters.',
})
}

updates.name = name.trim()
}

if (timezone !== undefined) {
if (
typeof timezone !== 'string' ||
!allowedTimezones.includes(timezone)
) {
return res.status(400).json({
success: false,
message: 'Unsupported timezone.',
})
}

updates['settings.timezone'] = timezone
}

if (currency !== undefined) {
if (
typeof currency !== 'string' ||
!allowedCurrencies.includes(currency)
) {
return res.status(400).json({
success: false,
message: 'Unsupported currency.',
})
}

updates['settings.currency'] = currency
}

if (country !== undefined) {
if (
typeof country !== 'string' ||
!allowedCountries.includes(country)
) {
return res.status(400).json({
success: false,
message: 'Unsupported country.',
})
}

updates['settings.country'] = country
}

if (!Object.keys(updates).length) {
return res.status(400).json({
success: false,
message: 'At least one valid setting is required.',
})
}

const workspace = await Workspace.findOneAndUpdate(
{
_id: req.workspaceId,
status: 'active',
},
{
$set: updates,
},
{
returnDocument: 'after',
runValidators: true,
}
)

if (!workspace) {
return res.status(404).json({
success: false,
message: 'Workspace not found.',
})
}

req.workspace = workspace

return res.status(200).json({
success: true,
message: 'Workspace settings updated successfully.',
data: {
workspace: {
id: workspace._id,
name: workspace.name,
plan: workspace.plan,
status: workspace.status,
settings: workspace.settings,
},
},
})
} catch (error) {
console.error('Workspace update error:', error)

return res.status(500).json({
success: false,
message: 'Workspace settings update failed.',
})
}
}