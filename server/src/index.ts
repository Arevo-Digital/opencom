import { createServer } from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { config } from "./config.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import { createSocketServer } from "./socket.js";
import { ServerConfig } from "./models/server-config.js";
import { Role } from "./models/role.js";
import { Channel } from "./models/channel.js";
import { DEFAULT_MEMBER_PERMISSIONS } from "./permissions.js";

const app = express();
const httpServer = createServer(app);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use("/api", routes);

app.use(errorHandler);

createSocketServer(httpServer);

const initializeServer = async () => {
  const existing = await ServerConfig.findOne();
  if (!existing) {
    await ServerConfig.create({
      name: "Opencom Server",
      description: "A self-hosted Opencom community server",
      registrationEnabled: true,
      loginEnabled: true,
    });
    console.log("Created default server config");
  }

  const defaultRole = await Role.findOne({ isDefault: true });
  if (!defaultRole) {
    await Role.create({
      name: "Member",
      permissions: DEFAULT_MEMBER_PERMISSIONS,
      isDefault: true,
      position: 0,
    });
    console.log("Created default Member role");
  }

  const channelCount = await Channel.countDocuments();
  if (channelCount === 0) {
    await Channel.create({
      name: "general",
      type: "text",
      topic: "General discussion",
      position: 0,
    });
    console.log("Created default #general channel");
  }
};

const start = async () => {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log("Connected to MongoDB");

    await initializeServer();

    httpServer.listen(config.port, () => {
      console.log(`Server running on: http://localhost:${config.port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

start();
