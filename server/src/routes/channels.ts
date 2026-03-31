import { Router, type Response } from "express";
import { Channel, type ChannelType } from "../models/channel.js";
import {
  authenticate,
  requirePermission,
  type AuthRequest,
} from "../middleware/auth.js";
import { PERMISSIONS } from "../permissions.js";

const router = Router();
const VALID_CHANNEL_TYPES: ChannelType[] = ["text", "voice"];

router.use(authenticate);

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const channels = await Channel.find().sort({ position: 1 }).lean();
    res.json(channels);
  } catch (err) {
    console.error("List channels error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post(
  "/",
  requirePermission(PERMISSIONS.MANAGE_CHANNELS),
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, type, topic, categoryId, position } = req.body;

      if (!name) {
        res.status(400).json({ error: "Channel name is required" });
        return;
      }

      if (type !== undefined && !VALID_CHANNEL_TYPES.includes(type)) {
        res.status(400).json({ error: "Invalid channel type" });
        return;
      }

      const channel = await Channel.create({
        name: name.toLowerCase().replace(/\s+/g, "-"),
        type: type ?? "text",
        topic,
        categoryId: categoryId || undefined,
        position: position ?? 0,
      });

      res.status(201).json(channel);
    } catch (err) {
      console.error("Create channel error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.patch(
  "/:id",
  requirePermission(PERMISSIONS.MANAGE_CHANNELS),
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, type, topic, categoryId, position, permissionOverrides } =
        req.body;

      const update: Record<string, unknown> = {};
      if (name !== undefined)
        update.name = name.toLowerCase().replace(/\s+/g, "-");
      if (type !== undefined) {
        if (!VALID_CHANNEL_TYPES.includes(type)) {
          res.status(400).json({ error: "Invalid channel type" });
          return;
        }
        update.type = type;
      }
      if (topic !== undefined) update.topic = topic;
      if (categoryId !== undefined) update.categoryId = categoryId || null;
      if (position !== undefined) update.position = position;
      if (permissionOverrides !== undefined)
        update.permissionOverrides = permissionOverrides;

      const channel = await Channel.findByIdAndUpdate(
        req.params.id,
        { $set: update },
        { new: true }
      );

      if (!channel) {
        res.status(404).json({ error: "Channel not found" });
        return;
      }

      res.json(channel);
    } catch (err) {
      console.error("Update channel error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.delete(
  "/:id",
  requirePermission(PERMISSIONS.MANAGE_CHANNELS),
  async (req: AuthRequest, res: Response) => {
    try {
      const channel = await Channel.findByIdAndDelete(req.params.id);

      if (!channel) {
        res.status(404).json({ error: "Channel not found" });
        return;
      }

      res.json({ success: true });
    } catch (err) {
      console.error("Delete channel error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
