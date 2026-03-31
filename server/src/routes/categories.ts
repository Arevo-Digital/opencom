import { Router, type Response } from "express";
import { Category } from "../models/category.js";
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
    const categories = await Category.find().sort({ position: 1 }).lean();
    res.json(categories);
  } catch (err) {
    console.error("List categories error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post(
  "/",
  requirePermission(PERMISSIONS.MANAGE_CHANNELS),
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, position } = req.body;

      if (!name) {
        res.status(400).json({ error: "Category name is required" });
        return;
      }

      const category = await Category.create({
        name,
        position: position ?? 0,
      });

      res.status(201).json(category);
    } catch (err) {
      console.error("Create category error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.patch(
  "/:id",
  requirePermission(PERMISSIONS.MANAGE_CHANNELS),
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, position } = req.body;

      const update: Record<string, unknown> = {};
      if (name !== undefined) update.name = name;
      if (position !== undefined) update.position = position;

      const category = await Category.findByIdAndUpdate(
        req.params.id,
        { $set: update },
        { new: true }
      );

      if (!category) {
        res.status(404).json({ error: "Category not found" });
        return;
      }

      res.json(category);
    } catch (err) {
      console.error("Update category error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.delete(
  "/:id",
  requirePermission(PERMISSIONS.MANAGE_CHANNELS),
  async (req: AuthRequest, res: Response) => {
    try {
      const category = await Category.findByIdAndDelete(req.params.id);

      if (!category) {
        res.status(404).json({ error: "Category not found" });
        return;
      }

      res.json({ success: true });
    } catch (err) {
      console.error("Delete category error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
