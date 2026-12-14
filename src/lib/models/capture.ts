import mongoose, { type InferSchemaType } from "mongoose";

export const DRAFT_STATUSES = ["collecting", "drafted"] as const;
export const SITE_STATUSES = ["unpublished", "publishing", "live", "publish_failed"] as const;
export const EMAIL_STATUSES = ["untested", "test_sent", "sending", "sent", "send_failed"] as const;

const ItemSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      enum: ["text", "voice", "audio", "photo", "image"],
      required: true,
    },
    messageId: Number,
    text: String,
    fileId: String,
    fileUniqueId: String,
    fileName: String,
    mimeType: String,
    fileSize: Number,
    // Transcript for audio, description for images.
    result: String,
    error: String,
  },
  { _id: false }
);

const DraftSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    coverScene: { type: String, required: true },
    body: { type: String, required: true },
    newsletterSubject: { type: String, required: true },
    newsletterPreview: { type: String, required: true },
    date: { type: String, required: true },
  },
  { _id: false }
);

const RevisionSchema = new mongoose.Schema(
  {
    instruction: { type: String, required: true },
    contentHash: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const CaptureSchema = new mongoose.Schema(
  {
    chatId: { type: Number, required: true },
    items: { type: [ItemSchema], default: [] },
    intent: String,
    draft: DraftSchema,
    coverJpg: { type: Buffer, select: false },
    // The coverScene the stored cover was generated from.
    coverForScene: String,

    draftStatus: { type: String, enum: DRAFT_STATUSES, default: "collecting" },
    closed: { type: Boolean, default: false },
    siteStatus: { type: String, enum: SITE_STATUSES, default: "unpublished" },
    emailStatus: { type: String, enum: EMAIL_STATUSES, default: "untested" },

    contentHash: String,
    publishingHash: String,
    publishedHash: String,
    testedHash: String,
    commitSha: String,
    broadcastId: String,
    sendingAt: Date,
    sentAt: Date,

    revisions: { type: [RevisionSchema], default: [] },
    lastError: String,
    archived: { type: Boolean, default: false },

    // Job lock so overlapping taps or webhook retries can't run the same step twice.
    busy: { type: String, default: null },
    busyAt: Date,
  },
  { timestamps: true }
);

// At most one open bundle per chat.
CaptureSchema.index(
  { chatId: 1 },
  { unique: true, partialFilterExpression: { draftStatus: "collecting", closed: false } }
);
CaptureSchema.index({ chatId: 1, createdAt: -1 });

export type CaptureDoc = InferSchemaType<typeof CaptureSchema> & {
  _id: mongoose.Types.ObjectId;
};
export type CaptureItem = InferSchemaType<typeof ItemSchema>;
export type CaptureDraft = InferSchemaType<typeof DraftSchema>;

export const Capture: mongoose.Model<CaptureDoc> =
  mongoose.models.Capture || mongoose.model("Capture", CaptureSchema);
