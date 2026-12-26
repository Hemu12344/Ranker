const VALID_ROLES = [
'owner',
'admin',
'agency_manager',
'member',
'client_viewer',
]

const requireWorkspaceRole = (...allowedRoles) => {
const invalidRoles = allowedRoles.filter(
(role) => !VALID_ROLES.includes(role)
)

if (invalidRoles.length) {
throw new Error(
`Invalid workspace role configuration: ${invalidRoles.join(', ')}`
)
}

return (req, res, next) => {
if (!req.user || !req.workspaceId || !req.workspaceRole) {
return res.status(401).json({
success: false,
message: 'Workspace authentication is required.',
})
}

if (!VALID_ROLES.includes(req.workspaceRole)) {
return res.status(403).json({
success: false,
message: 'Invalid workspace role.',
})
}

if (!allowedRoles.includes(req.workspaceRole)) {
return res.status(403).json({
success: false,
message: 'You do not have permission to perform this action.',
})
}

next()
}
}

export default requireWorkspaceRole
