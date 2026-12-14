import mongoose from "mongoose";

const TelegramUpdateSchema = new mongoose.Schema({
  updateId: { type: Number, required: true, unique: true },
  receivedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 7 },
});

export const TelegramUpdate =
  mongoose.models.TelegramUpdate ||
  mongoose.model("TelegramUpdate", TelegramUpdateSchema);
