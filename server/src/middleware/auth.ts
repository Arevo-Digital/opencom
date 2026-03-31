import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User, type IUser } from "../models/user.js";
import { ServerConfig } from "../models/server-config.js";
import { Role } from "../models/role.js";
import {
  hasPermission,
  resolvePermissions,
  type Permission,
} from "../permissions.js";
import { Channel } from "../models/channel.js";
import { Ban } from "../models/ban.js";
import { config } from "../config.js";

const JWT_SECRET = config.jwtSecret;

export interface AuthRequest extends Request {
  user?: IUser;
  userId?: string;
  resolvedPermissions?: string[];
  isOwner?: boolean;
}

export const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "30d" });
};

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    const user = await User.findById(decoded.userId);

    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    const ban = await Ban.findOne({ userId: user._id });
    if (ban) {
      res.status(403).json({ error: "You are banned from this server" });
      return;
    }

    const config = await ServerConfig.findOne();
    req.user = user;
    req.userId = user._id.toString();
    req.isOwner = config?.ownerId?.toString() === user._id.toString();

    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
};

export const requirePermission = (
  permission: Permission,
  options?: { channelParam?: string }
) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    if (req.isOwner) {
      next();
      return;
    }

    const roles = await Role.find({ _id: { $in: req.user.roles } });
    const rolePermissions = roles.map((r) => r.permissions);
    const userRoleIds = roles.map((r) => r._id.toString());

    let channelOverrides: { roleId: string; allow: string[]; deny: string[] }[] | undefined;
    const channelId = options?.channelParam
      ? req.params[options.channelParam]
      : undefined;

    if (channelId) {
      const channel = await Channel.findById(channelId);
      if (channel) {
        channelOverrides = channel.permissionOverrides.map((o) => ({
          roleId: o.roleId.toString(),
          allow: o.allow,
          deny: o.deny,
        }));
      }
    }

    const resolved = resolvePermissions(
      rolePermissions,
      channelOverrides,
      userRoleIds
    );
    req.resolvedPermissions = resolved;

    if (!hasPermission(resolved, permission)) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    next();
  };
};
