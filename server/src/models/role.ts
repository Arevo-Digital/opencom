import mongoose, { Schema, type Document } from "mongoose";

export interface IRole extends Document {
  name: string;
  color?: string;
  position: number;
  permissions: string[];
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    name: { type: String, required: true },
    color: { type: String },
    position: { type: Number, default: 0 },
    permissions: [{ type: String }],
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

roleSchema.index({ position: 1 });

export const Role = mongoose.model<IRole>("Role", roleSchema);
