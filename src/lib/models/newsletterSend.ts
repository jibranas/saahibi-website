import mongoose from "mongoose";

const NewsletterSendSchema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
  },
  status: {
    type: String,
    enum: ["sending", "sent"],
    default: "sending",
  },
  broadcastId: String,
  // Set when the send came from the capture bot.
  captureId: String,
  sentAt: {
    type: Date,
    default: Date.now,
  },
});

export const NewsletterSend =
  mongoose.models.NewsletterSend ||
  mongoose.model("NewsletterSend", NewsletterSendSchema);
