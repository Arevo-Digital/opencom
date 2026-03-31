import { Router, type Response } from "express";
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

router.get("/", async (_req: AuthRequest, res: Response) => {
  try {
    const members = await User.find()
      .populate("roles", "name color position")
      .sort({ joinedAt: 1 })
      .lean();

    const config = await ServerConfig.findOne();

    const result = members.map((m) => ({
      ...m,
      isOwner: config?.ownerId?.toString() === m._id.toString(),
    }));

    res.json(result);
  } catch (err) {
    console.error("List members error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch(
  "/:id/roles",
  requirePermission(PERMISSIONS.MANAGE_MEMBERS),
  async (req: AuthRequest, res: Response) => {
    try {
      const { roles } = req.body;

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { $set: { roles } },
        { new: true }
      ).populate("roles", "name color position");

      if (!user) {
        res.status(404).json({ error: "Member not found" });
        return;
      }

      res.json(user);
    } catch (err) {
      console.error("Update member roles error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.delete(
  "/:id",
  requirePermission(PERMISSIONS.KICK_MEMBERS),
  async (req: AuthRequest, res: Response) => {
    try {
      const config = await ServerConfig.findOne();
      if (config?.ownerId?.toString() === req.params.id) {
        res.status(400).json({ error: "Cannot kick the server owner" });
        return;
      }

      const user = await User.findByIdAndDelete(req.params.id);

      if (!user) {
        res.status(404).json({ error: "Member not found" });
        return;
      }

      res.json({ success: true });
    } catch (err) {
      console.error("Kick member error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
