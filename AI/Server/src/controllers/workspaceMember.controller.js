
import mongoose from 'mongoose'
import User from '../models/user.js'

const VALID_ROLES = [
'admin',
'agency_manager',
'member',
'client_viewer',
]

export const getWorkspaceMembers = async (req, res) => {
try {
const users = await User.find({
memberships: {
$elemMatch: {
workspace: req.workspaceId,
},
},
}).select('name email status memberships createdAt lastLoginAt')

const members = users.map((user) => {
const membership = user.memberships.find(
(item) =>
item.workspace.toString() === req.workspaceId.toString()
)

return {
id: user._id,
name: user.name,
email: user.email,
accountStatus: user.status,
role: membership.role,
membershipStatus: membership.status,
joinedAt: user.createdAt,
lastLoginAt: user.lastLoginAt,
}
})

return res.status(200).json({
success: true,
data: { members },
})
} catch (error) {
console.error('Workspace members error:', error)

return res.status(500).json({
success: false,
message: 'Unable to retrieve workspace members.',
})
}
}

export const updateWorkspaceMemberRole = async (req, res) => {
try {
const { memberId } = req.params
const { role } = req.body || {}

if (memberId === String(req.user._id)) return res.status(403).json({success:false,message:'You cannot manage your own membership.'})
if (!mongoose.isValidObjectId(memberId)) {
return res.status(400).json({
success: false,
message: 'Invalid member ID.',
})
}

if (!VALID_ROLES.includes(role)) {
return res.status(400).json({
success: false,
message: 'Invalid workspace role.',
})
}

const member = await User.findOne({
_id: memberId,
memberships: {
$elemMatch: {
workspace: req.workspaceId,
status: { $in: ['active', 'invited'] },
},
},
})

if (!member) {
return res.status(404).json({
success: false,
message: 'Workspace member not found.',
})
}

if (
memberId === req.workspace.owner?.toString() ||
member.memberships.some(
(item) =>
item.workspace.toString() === req.workspaceId.toString() &&
item.role === 'owner'
)
) {
return res.status(403).json({
success: false,
message: 'Workspace owner role cannot be changed.',
})
}

if (
req.workspaceRole === 'admin' &&
!['member', 'client_viewer'].includes(role)
) {
return res.status(403).json({
success: false,
message: 'Admins cannot assign this role.',
})
}

const membership = member.memberships.find(
(item) =>
item.workspace.toString() === req.workspaceId.toString()
)

if (
req.workspaceRole === 'admin' &&
!['member', 'client_viewer'].includes(membership.role)
) {
return res.status(403).json({
success: false,
message: 'Admins cannot modify this member.',
})
}

const changed=await User.updateOne({_id:member._id,memberships:{$elemMatch:{workspace:req.workspaceId,role:membership.role,status:membership.status}}},{$set:{'memberships.$.role':role}})
if(!changed.matchedCount) return res.status(409).json({success:false,message:'Membership changed. Refresh and retry.'})
membership.role=role

return res.status(200).json({
success: true,
message: 'Member role updated successfully.',
data: {
member: {
id: member._id,
name: member.name,
email: member.email,
role: membership.role,
membershipStatus: membership.status,
},
},
})
} catch (error) {
console.error('Member role update error:', error)

return res.status(500).json({
success: false,
message: 'Unable to update member role.',
})
}
}

export const removeWorkspaceMember = async (req, res) => {
try {
const { memberId } = req.params

if (memberId === String(req.user._id)) return res.status(403).json({success:false,message:'You cannot manage your own membership.'})
if (!mongoose.isValidObjectId(memberId)) {
return res.status(400).json({
success: false,
message: 'Invalid member ID.',
})
}

const member = await User.findOne({
_id: memberId,
memberships: {
$elemMatch: {
workspace: req.workspaceId,
},
},
})

if (!member) {
return res.status(404).json({
success: false,
message: 'Workspace member not found.',
})
}

const membership = member.memberships.find(
(item) =>
item.workspace.toString() === req.workspaceId.toString()
)

if (
memberId === req.workspace.owner?.toString() ||
membership.role === 'owner'
) {
return res.status(403).json({
success: false,
message: 'Workspace owner cannot be removed.',
})
}

if (
req.workspaceRole === 'admin' &&
!['member', 'client_viewer'].includes(membership.role)
) {
return res.status(403).json({
success: false,
message: 'Admins cannot remove this member.',
})
}

const removed=await User.updateOne({_id:member._id,memberships:{$elemMatch:{workspace:req.workspaceId,role:membership.role,status:membership.status}}},{$pull:{memberships:{workspace:req.workspaceId}}})
if(!removed.modifiedCount) return res.status(409).json({success:false,message:'Membership changed. Refresh and retry.'})
return res.status(200).json({
success: true,
message: 'Member removed from workspace successfully.',
})
} catch (error) {
console.error('Member removal error:', error)

return res.status(500).json({
success: false,
message: 'Unable to remove workspace member.',
})
}
}
