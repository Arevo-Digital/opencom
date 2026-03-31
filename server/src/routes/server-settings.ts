import { Router, type Response } from "express";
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
  "/settings",
  requirePermission(PERMISSIONS.MANAGE_SERVER),
  async (_req: AuthRequest, res: Response) => {
    try {
      const config = await ServerConfig.findOne();
      if (!config) {
        res.status(404).json({ error: "Server config not found" });
        return;
      }
      res.json(config);
    } catch (err) {
      console.error("Get server settings error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.patch(
  "/settings",
  requirePermission(PERMISSIONS.MANAGE_SERVER),
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, description, iconUrl, registrationEnabled, loginEnabled } =
        req.body;

      const update: Record<string, unknown> = {};
      if (name !== undefined) update.name = name;
      if (description !== undefined) update.description = description;
      if (iconUrl !== undefined) update.iconUrl = iconUrl;
      if (registrationEnabled !== undefined)
        update.registrationEnabled = registrationEnabled;
      if (loginEnabled !== undefined) update.loginEnabled = loginEnabled;

      const config = await ServerConfig.findOneAndUpdate(
        {},
        { $set: update },
        { new: true }
      );

      if (!config) {
        res.status(404).json({ error: "Server config not found" });
        return;
      }

      res.json(config);
    } catch (err) {
      console.error("Update server settings error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
