import { Router, type Response } from "express";
import { Role } from "../models/role.js";
import { User } from "../models/user.js";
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
    const roles = await Role.find().sort({ position: -1 }).lean();
    res.json(roles);
  } catch (err) {
    console.error("List roles error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post(
  "/",
  requirePermission(PERMISSIONS.MANAGE_ROLES),
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, color, position, permissions } = req.body;

      if (!name) {
        res.status(400).json({ error: "Role name is required" });
        return;
      }

      const role = await Role.create({
        name,
        color,
        position: position ?? 0,
        permissions: permissions ?? [],
      });

      res.status(201).json(role);
    } catch (err) {
      console.error("Create role error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.patch(
  "/:id",
  requirePermission(PERMISSIONS.MANAGE_ROLES),
  async (req: AuthRequest, res: Response) => {
    try {
      const { name, color, position, permissions, isDefault } = req.body;

      const update: Record<string, unknown> = {};
      if (name !== undefined) update.name = name;
      if (color !== undefined) update.color = color;
      if (position !== undefined) update.position = position;
      if (permissions !== undefined) update.permissions = permissions;
      if (isDefault !== undefined) update.isDefault = isDefault;

      if (isDefault === true) {
        await Role.updateMany(
          { _id: { $ne: req.params.id } },
          { $set: { isDefault: false } }
        );
      }

      const role = await Role.findByIdAndUpdate(
        req.params.id,
        { $set: update },
        { new: true }
      );

      if (!role) {
        res.status(404).json({ error: "Role not found" });
        return;
      }

      res.json(role);
    } catch (err) {
      console.error("Update role error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.delete(
  "/:id",
  requirePermission(PERMISSIONS.MANAGE_ROLES),
  async (req: AuthRequest, res: Response) => {
    try {
      const role = await Role.findById(req.params.id);

      if (!role) {
        res.status(404).json({ error: "Role not found" });
        return;
      }

      if (role.isDefault) {
        res.status(400).json({ error: "Cannot delete the default role" });
        return;
      }

      await User.updateMany(
        { roles: role._id },
        { $pull: { roles: role._id } }
      );

      await role.deleteOne();
      res.json({ success: true });
    } catch (err) {
      console.error("Delete role error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
