import mongoose from 'mongoose'

const { Schema } = mongoose

const crawledPageSchema = new Schema(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    businessId: {
      type: Schema.Types.ObjectId,
      required: true,
    },

    crawlId: {
      type: Schema.Types.ObjectId,
      ref: 'WebsiteCrawl',
      required: true,
      index: true,
    },

    url: {
      type: String,
      required: true,
    },

    finalUrl: String,

    depth: {
      type: Number,
      default: 0,
    },

    statusCode: {
      type: Number,
      default: null,
    },

    status: {
      type: String,
      enum: [
        'success',
        'failed',
        'blocked',
        'skipped',
      ],
      required: true,
    },

    title: String,

    description: String,

    canonical: String,

    indexable: {
      type: Boolean,
      default: null,
    },

    seoScore: {
      type: Number,
      default: null,
    },

    wordCount: Number,

    responseTime: Number,

    internalLinks: {
      type: [String],
      default: [],
    },

    checks: {
      type: [Schema.Types.Mixed],
      default: [],
    },

    issues: {
      type: [Schema.Types.Mixed],
      default: [],
    },
blockReason: {
  type: String,

  default: '',
},

excludedLinks: {
  type: [String],

  default: [],
},
    errorMessage: String,
  },

  {
    timestamps: true,
  }
)

crawledPageSchema.index(
  {
    crawlId: 1,
    url: 1,
  },
  {
    unique: true,
  }
)

export default mongoose.model(
  'CrawledPage',
  crawledPageSchema
)