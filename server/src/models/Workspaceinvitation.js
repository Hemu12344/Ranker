import mongoose from 'mongoose'

const workspaceInvitationSchema = new mongoose.Schema(
{
workspace: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Workspace',
required: true,
index: true,
},

email: {
type: String,
required: true,
lowercase: true,
trim: true,
maxlength: 254,
},

role: {
type: String,
enum: ['admin', 'agency_manager', 'member', 'client_viewer'],
required: true,
},

invitedBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
required: true,
},

tokenHash: {
type: String,
required: true,
unique: true,
select: false,
},

expiresAt: {
type: Date,
required: true,
},

status: {
type: String,
enum: ['pending', 'accepted', 'revoked', 'expired', 'failed'],
default: 'pending',
index: true,
},

acceptedBy: {
type: mongoose.Schema.Types.ObjectId,
ref: 'User',
default: null,
},

acceptedAt: {
type: Date,
default: null,
},
},
{
timestamps: true,
}
)

workspaceInvitationSchema.index({
workspace: 1,
email: 1,
status: 1,
})

workspaceInvitationSchema.index({
expiresAt: 1,
})

workspaceInvitationSchema.index({workspace:1,email:1},{unique:true,partialFilterExpression:{status:'pending'}})

const WorkspaceInvitation = mongoose.model(
'WorkspaceInvitation',
workspaceInvitationSchema
)

export default WorkspaceInvitation
 	 