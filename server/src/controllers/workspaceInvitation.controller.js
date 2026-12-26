import crypto from 'crypto'
import mongoose from 'mongoose'

import WorkspaceInvitation from '../models/Workspaceinvitation.js'
import User from '../models/user.js'
import { sendInvitationEmail } from '../utils/emailService.js'

const ALLOWED_ROLES = [
'admin',
'agency_manager',
'member',
'client_viewer',
]

const createTokenHash = (token) =>
crypto.createHash('sha256').update(token).digest('hex')

const canAssignRole = (actorRole, targetRole) => {
if (!ALLOWED_ROLES.includes(targetRole)) return false

if (actorRole === 'owner') return true

if (actorRole === 'admin') {
return ['member', 'client_viewer'].includes(targetRole)
}

return false
}

const canManageInvitation = (actorRole, invitationRole) => {
if (actorRole === 'owner') return true

if (actorRole === 'admin') {
return ['member', 'client_viewer'].includes(invitationRole)
}

return false
}

// CREATE INVITATION
export const createWorkspaceInvitation = async (req, res) => {
let invitation

try {
const email = String(req.body.email || '').trim().toLowerCase()
const role = String(req.body.role || '').trim()

if (email.length > 254 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
return res.status(400).json({
success: false,
message: 'Please provide a valid email address.',
})
}

if (!canAssignRole(req.workspaceRole, role)) {
return res.status(403).json({
success: false,
message: 'You are not allowed to assign this role.',
})
}

const existingUser = await User.findOne({ email }).select(
'memberships status'
)

if (existingUser?.status === 'suspended') {
return res.status(400).json({
success: false,
message: 'This account is currently suspended.',
})
}

if (existingUser?.memberships?.some(m=>String(m.workspace)===String(req.workspaceId)&&m.status==='suspended')) {
return res.status(403).json({success:false,message:'Membership is suspended.'})
}
if (
existingUser?.memberships?.some(
(membership) =>
membership.workspace.toString() === req.workspaceId.toString() &&
membership.status === 'active'
)
) {
return res.status(409).json({
success: false,
message: 'This user is already a member of this workspace.',
})
}

await WorkspaceInvitation.updateMany({workspace:req.workspaceId,email,status:'pending',expiresAt:{$lte:new Date()}},{$set:{status:'expired'}})
const existingInvitation = await WorkspaceInvitation.findOne({
workspace: req.workspaceId,
email,
status: 'pending',
expiresAt: { $gt: new Date() },
})

if (existingInvitation) {
return res.status(409).json({
success: false,
message: 'A pending invitation already exists for this email.',
})
}

const rawToken = crypto.randomBytes(32).toString('hex')
const tokenHash = createTokenHash(rawToken)

const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

invitation = await WorkspaceInvitation.create({
workspace: req.workspaceId,
email,
role,
invitedBy: req.user._id,
tokenHash,
expiresAt,
status: 'pending',
})

const clientUrl = process.env.CLIENT_URL

if (!clientUrl) {
throw new Error('CLIENT_URL is not configured.')
}

const invitationUrl = `${clientUrl.replace(/\/$/, '')}/accept-invitation?token=${rawToken}`

await sendInvitationEmail({
email,
inviterName: req.user.name,
workspaceName: req.workspace.name,
role,
invitationUrl,
expiresAt,
})

return res.status(201).json({
success: true,
message: 'Invitation email sent successfully.',
data: {
invitation: {
id: invitation._id,
email: invitation.email,
role: invitation.role,
status: invitation.status,
expiresAt: invitation.expiresAt,
},
},
})
} catch (error) {
if (invitation?._id) {
try {
await WorkspaceInvitation.deleteOne({_id:invitation._id,status:'pending'})
} catch (cleanupError) {
console.error('Invitation cleanup error:', cleanupError)
}
}

if (error.code === 11000) return res.status(409).json({success:false,message:'A pending invitation already exists.'})
console.error('Create workspace invitation error:', error.message)

return res.status(500).json({
success: false,
message: 'Unable to send invitation. Check email configuration and try again.',
})
}
}

// LIST WORKSPACE INVITATIONS
export const getWorkspaceInvitations = async (req, res) => {
try {
const invitations = await WorkspaceInvitation.find({
workspace: req.workspaceId,
status: { $in: ['pending', 'accepted', 'revoked', 'expired', 'failed'] },
})
.populate('invitedBy', 'name email')
.sort({ createdAt: -1 })
.limit(200)
.lean()

const now = new Date()

const data = invitations.map((item) => ({
id: item._id,
email: item.email,
role: item.role,
status:
item.status === 'pending' && item.expiresAt <= now
? 'expired'
: item.status,
invitedBy: item.invitedBy
? {
name: item.invitedBy.name,
email: item.invitedBy.email,
}
: null,
expiresAt: item.expiresAt,
createdAt: item.createdAt,
acceptedAt: item.acceptedAt,
}))

return res.status(200).json({
success: true,
data: { invitations: data },
})
} catch (error) {
console.error('Get workspace invitations error:', error)

return res.status(500).json({
success: false,
message: 'Unable to retrieve workspace invitations.',
})
}
}

// REVOKE INVITATION
export const revokeWorkspaceInvitation = async (req, res) => {
try {
const { invitationId } = req.params

if (!mongoose.isValidObjectId(invitationId)) {
return res.status(400).json({
success: false,
message: 'Invalid invitation ID.',
})
}

const invitation = await WorkspaceInvitation.findOne({
_id: invitationId,
workspace: req.workspaceId,
status: 'pending',
})

if (!invitation) {
return res.status(404).json({
success: false,
message: 'Pending invitation not found.',
})
}

if (!canManageInvitation(req.workspaceRole, invitation.role)) {
return res.status(403).json({
success: false,
message: 'You are not allowed to revoke this invitation.',
})
}

const changed = await WorkspaceInvitation.updateOne({_id:invitation._id,workspace:req.workspaceId,status:'pending'},{$set:{status:'revoked'}})
if(!changed.modifiedCount) return res.status(409).json({success:false,message:'Invitation has already changed.'})

return res.status(200).json({
success: true,
message: 'Invitation revoked successfully.',
})
} catch (error) {
console.error('Revoke workspace invitation error:', error)

return res.status(500).json({
success: false,
message: 'Unable to revoke invitation.',
})
}
}