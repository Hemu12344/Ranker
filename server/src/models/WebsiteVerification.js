import mongoose from 'mongoose'

const { Schema } = mongoose

const websiteVerificationSchema = new Schema(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },

    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
    },

    hostname: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    token: {
      type: String,
      required: true,
    },

    method: {
      type: String,
      enum: ['dns_txt'],
      default: 'dns_txt',
    },

    status: {
      type: String,
      enum: [
        'pending',
        'verified',
        'revoked',
      ],
      default: 'pending',
    },

    verifiedAt: Date,

    expiresAt: Date,

    lastCheckedAt: Date,
  },

  {
    timestamps: true,
  }
)

websiteVerificationSchema.index(
  {
    workspaceId: 1,
    businessId: 1,
    hostname: 1,
  },
  {
    unique: true,
  }
)

export default mongoose.model(
  'WebsiteVerification',
  websiteVerificationSchema
)