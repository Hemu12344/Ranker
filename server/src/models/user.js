import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const dashboardSchema = new mongoose.Schema({
 status:{type:String,enum:['locked','pending','approved','declined','revoked'],required:true},
 revision:{type:Number,min:0,required:true},
 changedAt:{type:Date,required:true},
},{_id:false})

const membershipSchema = new mongoose.Schema(
{
advancedDashboard:{type:dashboardSchema,default:undefined},
workspace: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Workspace',
required: true,
},

role: {
type: String,
enum: [
'owner',
'admin',
'member',
'agency_manager',
'client_viewer',
],
required: true,
default: 'member',
},

status: {
type: String,
enum: ['active', 'invited', 'suspended'],
default: 'active',
},
},
{ _id: false }
)

const userSchema = new mongoose.Schema(
{
name: {
type: String,
required: true,
trim: true,
minlength: 2,
maxlength: 100,
},

email: {
  type: String,
  required: true,
  lowercase: true,
  trim: true,
  maxlength: 254,
},


password: {
type: String,
required: true,
minlength: 8,
select: false,
},

mfaEnabled: {type:Boolean,default:false},
mfaSecret: {type:String,select:false},
mfaLastStep: {type:Number,select:false},
mfaRecovery: {type:[String],select:false,default:undefined},
mfaSetup: {type:new mongoose.Schema({id:String,secret:String,expires:Date},{_id:false}),select:false},
avatar: {type:String,default:''},
googleSubject: {type:String,select:false,unique:true,sparse:true},
platformRole: {
type: String,
enum: ['user', 'super_admin'],
default: 'user',
},

tokenVersion:{
    type:Number,
    default:0,
    min:0,
},
memberships: {
type: [membershipSchema],
default: [],
},

status: {
type: String,
enum: ['active', 'suspended'],
default: 'active',
index: true,
},

otp:{type:new mongoose.Schema({id:String,digest:String,tries:Number,sent:Date,until:Date},{_id:false}),select:false},
signupEmailRequired:Boolean,
dualVerification:Boolean,
signupEmailAt:Date,
signupMobileAt:Date,
phoneVerifiedAt:{type:Date,immutable:true},
emailVerified: {
type: Boolean,
default: false,
},

lastLoginAt: {
type: Date,
default: null,
},
},
{
timestamps: true,
}
)

userSchema.pre('save', async function () {
if (!this.isModified('password')) return

this.password = await bcrypt.hash(this.password, 12)
})

userSchema.methods.comparePassword = async function (candidatePassword) {
return bcrypt.compare(candidatePassword, this.password)
}

userSchema.index({'memberships.advancedDashboard.status':1},{sparse:true})
userSchema.index({ 'memberships.workspace': 1 })
userSchema.index({ email: 1 }, { unique: true })

const User = mongoose.model('User', userSchema)

export default User
