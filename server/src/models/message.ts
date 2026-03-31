import mongoose, { Schema, type Document } from "mongoose";

export interface IMessage extends Document {
  channelId: mongoose.Types.ObjectId;
  authorId: mongoose.Types.ObjectId;
  content: string;
  editedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    channelId: {
      type: Schema.Types.ObjectId,
      ref: "Channel",
      required: true,
    },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    editedAt: { type: Date },
  },
  { timestamps: true }
);

messageSchema.index({ channelId: 1, createdAt: -1 });
messageSchema.index({ authorId: 1 });

export const Message = mongoose.model<IMessage>("Message", messageSchema);
