import mongoose, { Schema, type Document } from "mongoose";

export type ChannelType = "text" | "voice";

export interface IPermissionOverride {
  roleId: mongoose.Types.ObjectId;
  allow: string[];
  deny: string[];
}

export interface IChannel extends Document {
  name: string;
  type: ChannelType;
  topic?: string;
  categoryId?: mongoose.Types.ObjectId;
  position: number;
  permissionOverrides: IPermissionOverride[];
  createdAt: Date;
  updatedAt: Date;
}

const permissionOverrideSchema = new Schema<IPermissionOverride>(
  {
    roleId: { type: Schema.Types.ObjectId, ref: "Role", required: true },
    allow: [{ type: String }],
    deny: [{ type: String }],
  },
  { _id: false }
);

const channelSchema = new Schema<IChannel>(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["text", "voice"],
      default: "text",
      required: true,
    },
    topic: { type: String, default: "" },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category" },
    position: { type: Number, default: 0 },
    permissionOverrides: [permissionOverrideSchema],
  },
  { timestamps: true }
);

channelSchema.index({ categoryId: 1, position: 1 });

export const Channel = mongoose.model<IChannel>("Channel", channelSchema);
