import mongoose from 'mongoose'

const businessSchema = new mongoose.Schema(
{
workspaceId: {
type: mongoose.Schema.Types.ObjectId,
ref: 'Workspace',
required: true,
index: true,
},

name: {
type: String,
required: true,
trim: true,
maxlength: 200,
},

aliases: {
type: [String],
default: [],
},

category: {
type: String,
required: true,
trim: true,
},

description: {
type: String,
trim: true,
default: '',
},

products: {
type: [String],
default: [],
},

services: {
type: [String],
default: [],
},

keywords: {
type: [String],
default: [],
},

targetAudience: {
type: String,
default: '',
trim: true,
},

country: {
type: String,
default: 'India',
trim: true,
},

state: {
type: String,
default: '',
trim: true,
},

city: {
type: String,
required: true,
trim: true,
},

area: {
type: String,
default: '',
trim: true,
},

locality: {
type: String,
default: '',
trim: true,
},

serviceAreas: {
type: [String],
default: [],
},

website: {
type: String,
default: '',
trim: true,
},

googleBusinessUrl: {
type: String,
default: '',
trim: true,
},

socialProfiles: {
type: mongoose.Schema.Types.Mixed,
default: {},
},

competitors: {
type: [String],
default: [],
},

isActive: {
type: Boolean,
default: true,
},
},
{
timestamps: true,
}
)

businessSchema.index({ workspaceId: 1, createdAt: -1 })
businessSchema.index({ workspaceId: 1, city: 1, category: 1 })

const Business = mongoose.model('Business', businessSchema)

export default Business
