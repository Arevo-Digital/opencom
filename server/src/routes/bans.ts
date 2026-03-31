import { Router, type Response } from "express";
import { Ban } from "../models/ban.js";
import { User } from "../models/user.js";
import { ServerConfig } from "../models/server-config.js";
import {
  authenticate,
  requirePermission,
  type AuthRequest,
} from "../middleware/auth.js";
import { PERMISSIONS } from "../permissions.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  requirePermission(PERMISSIONS.BAN_MEMBERS),
  async (_req: AuthRequest, res: Response) => {
    try {
      const bans = await Ban.find()
        .populate("userId", "username email avatar")
        .populate("bannedBy", "username")
        .sort({ createdAt: -1 })
        .lean();

      res.json(bans);
    } catch (err) {
      console.error("List bans error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.post(
  "/",
  requirePermission(PERMISSIONS.BAN_MEMBERS),
  async (req: AuthRequest, res: Response) => {
    try {
      const { userId, reason } = req.body;

      if (!userId) {
        res.status(400).json({ error: "User ID is required" });
        return;
      }

      const config = await ServerConfig.findOne();
      if (config?.ownerId?.toString() === userId) {
        res.status(400).json({ error: "Cannot ban the server owner" });
        return;
      }

      const existingBan = await Ban.findOne({ userId });
      if (existingBan) {
        res.status(409).json({ error: "User is already banned" });
        return;
      }

      const user = await User.findById(userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      const ban = await Ban.create({
        userId,
        reason,
        bannedBy: req.userId,
      });

      const populated = await Ban.findById(ban._id)
        .populate("userId", "username email avatar")
        .populate("bannedBy", "username")
        .lean();

      res.status(201).json(populated);
    } catch (err) {
      console.error("Ban user error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.delete(
  "/:id",
  requirePermission(PERMISSIONS.BAN_MEMBERS),
  async (req: AuthRequest, res: Response) => {
    try {
      const ban = await Ban.findByIdAndDelete(req.params.id);

      if (!ban) {
        res.status(404).json({ error: "Ban not found" });
        return;
      }

      res.json({ success: true });
    } catch (err) {
      console.error("Unban user error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
