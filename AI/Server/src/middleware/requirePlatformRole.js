const requirePlatformRole = (...allowedRoles) => {
return (req, res, next) => {
if (!req.user) {
return res.status(401).json({
success: false,
message: 'Authentication is required.',
})
}

if (!allowedRoles.includes(req.user.platformRole)) {
return res.status(403).json({
success: false,
message: 'Platform administrator permission is required.',
})
}

next()
}
}

export default requirePlatformRole