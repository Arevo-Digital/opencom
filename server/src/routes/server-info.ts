import { Router, type Request, type Response } from "express";
import { ServerConfig } from "../models/server-config.js";

const router = Router();

router.get("/info", async (_req: Request, res: Response) => {
  try {
    const config = await ServerConfig.findOne();

    if (!config) {
      res.status(503).json({ error: "Server not configured" });
      return;
    }

    res.json({
      name: config.name,
      description: config.description,
      iconUrl: config.iconUrl,
      registrationEnabled: config.registrationEnabled,
      loginEnabled: config.loginEnabled,
    });
  } catch (err) {
    console.error("Server info error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
