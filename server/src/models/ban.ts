import mongoose, { Schema, type Document } from "mongoose";

export interface IBan extends Document {
  userId: mongoose.Types.ObjectId;
  reason?: string;
  bannedBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const banSchema = new Schema<IBan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String },
    bannedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

banSchema.index({ userId: 1 }, { unique: true });

export const Ban = mongoose.model<IBan>("Ban", banSchema);
