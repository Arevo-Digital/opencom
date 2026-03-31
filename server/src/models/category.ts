import mongoose, { Schema, type Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true },
    position: { type: Number, default: 0 },
  },
  { timestamps: true }
);

categorySchema.index({ position: 1 });

export const Category = mongoose.model<ICategory>("Category", categorySchema);
