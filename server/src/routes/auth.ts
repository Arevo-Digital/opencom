import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/user.js";
import { Role } from "../models/role.js";
import { ServerConfig } from "../models/server-config.js";
import { generateToken } from "../middleware/auth.js";
import { DEFAULT_MEMBER_PERMISSIONS } from "../permissions.js";

const router = Router();

router.post("/register", async (req: Request, res: Response) => {
  try {
    const config = await ServerConfig.findOne();
    if (!config?.registrationEnabled) {
      res.status(403).json({ error: "Registration is disabled" });
      return;
    }

    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      res
        .status(400)
        .json({ error: "Username, email, and password are required" });
      return;
    }

    if (password.length < 6) {
      res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
      return;
    }

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username }],
    });

    if (existingUser) {
      res.status(409).json({ error: "Username or email already taken" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let defaultRole = await Role.findOne({ isDefault: true });
    if (!defaultRole) {
      defaultRole = await Role.create({
        name: "Member",
        permissions: DEFAULT_MEMBER_PERMISSIONS,
        isDefault: true,
        position: 0,
      });
    }

    const user = await User.create({
      username,
      email: email.toLowerCase(),
      password: hashedPassword,
      roles: [defaultRole._id],
    });

    const isFirstUser = (await User.countDocuments()) === 1;
    if (isFirstUser && config) {
      config.ownerId = user._id as any;
      await config.save();
    }

    const token = generateToken(user._id.toString());
    res.status(201).json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const config = await ServerConfig.findOne();
    if (!config?.loginEnabled) {
      res.status(403).json({ error: "Login is disabled" });
      return;
    }

    const { login, password } = req.body;

    if (!login || !password) {
      res.status(400).json({ error: "Login and password are required" });
      return;
    }

    const user = await User.findOne({
      $or: [{ email: login.toLowerCase() }, { username: login }],
    }).select("+password");

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const token = generateToken(user._id.toString());
    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
