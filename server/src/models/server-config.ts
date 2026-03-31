import mongoose, { Schema, type Document } from "mongoose";

export interface IServerConfig extends Document {
  name: string;
  description: string;
  iconUrl?: string;
  ownerId: mongoose.Types.ObjectId;
  registrationEnabled: boolean;
  loginEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serverConfigSchema = new Schema<IServerConfig>(
  {
    name: { type: String, required: true, default: "Opencom Server" },
    description: { type: String, default: "" },
    iconUrl: { type: String },
    ownerId: { type: Schema.Types.ObjectId, ref: "User" },
    registrationEnabled: { type: Boolean, default: true },
    loginEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ServerConfig = mongoose.model<IServerConfig>(
  "ServerConfig",
  serverConfigSchema
);
