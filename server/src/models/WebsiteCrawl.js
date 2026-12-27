import mongoose from 'mongoose'

const { Schema } = mongoose

const websiteCrawlSchema = new Schema(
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
      index: true,
    },

    website: {
      type: String,
      required: true,
    },
    mode: {
  type: String,

  enum: [
    'public',
    'verified',
  ],

  default: 'public',
},

    status: {
      type: String,
      enum: [
        'pending',
        'running',
        'completed',
        'partial',
        'failed',
      ],
      default: 'pending',
    },

    active: {
      type: Boolean,
      default: true,
    },

    periodKey: {
      type: String,
      required: true,
    },

    quotaSlot: {
      type: Number,
      required: true,
    },

   limits: {
  maxPages: Number,

  maxDepth: Number,

  maxAttempts: Number,
},

    progress: {
      discovered: {
        type: Number,
        default: 0,
      },

      processed: {
        type: Number,
        default: 0,
      },

      successful: {
        type: Number,
        default: 0,
      },
    },

    robots: {
      type: Schema.Types.Mixed,
      default: null,
    },

    sitemap: {
      type: Schema.Types.Mixed,
      default: null,
    },

    summary: {
      type: Schema.Types.Mixed,
      default: null,
    },

    errorMessage: {
      type: String,
      default: '',
    },

    startedAt: Date,

    completedAt: Date,
  },

  {
    timestamps: true,
  }
)

websiteCrawlSchema.index({
  workspaceId: 1,
  businessId: 1,
  createdAt: -1,
})

// Atomic monthly quota slots
websiteCrawlSchema.index(
  {
    workspaceId: 1,
    periodKey: 1,
    quotaSlot: 1,
  },
  {
    unique: true,
  }
)

// Only one active crawl per workspace
websiteCrawlSchema.index(
  {
    workspaceId: 1,
    active: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      active: true,
    },
  }
)

export default mongoose.model(
  'WebsiteCrawl',
  websiteCrawlSchema
)