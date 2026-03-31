import { Router, type Response } from "express";
import { Message } from "../models/message.js";
import { Channel } from "../models/channel.js";
import {
  authenticate,
  type AuthRequest,
} from "../middleware/auth.js";

const router = Router();

router.use(authenticate);

const ensureTextChannel = async (
  channelId: string,
  res: Response
): Promise<boolean> => {
  const channel = await Channel.findById(channelId).lean();

  if (!channel) {
    res.status(404).json({ error: "Channel not found" });
    return false;
  }

  if (channel.type !== "text") {
    res.status(400).json({ error: "Voice channels do not support messages" });
    return false;
  }

  return true;
};

router.get("/:channelId/messages", async (req: AuthRequest, res: Response) => {
  try {
    const { channelId } = req.params;
    const { before, limit: limitStr } = req.query;
    const limit = Math.min(parseInt(limitStr as string) || 50, 100);

    if (!(await ensureTextChannel(channelId, res))) {
      return;
    }

    const query: Record<string, unknown> = { channelId };
    if (before) {
      query.createdAt = { $lt: new Date(before as string) };
    }

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("authorId", "username avatar")
      .lean();

    res.json(messages.reverse());
  } catch (err) {
    console.error("List messages error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post(
  "/:channelId/messages",
  async (req: AuthRequest, res: Response) => {
    try {
      const { channelId } = req.params;
      const { content } = req.body;

      if (!(await ensureTextChannel(channelId, res))) {
        return;
      }

      if (!content?.trim()) {
        res.status(400).json({ error: "Message content is required" });
        return;
      }

      const message = await Message.create({
        channelId,
        authorId: req.userId,
        content: content.trim(),
      });

      const populated = await Message.findById(message._id)
        .populate("authorId", "username avatar")
        .lean();

      res.status(201).json(populated);
    } catch (err) {
      console.error("Create message error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.patch("/:channelId/messages/:id", async (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body;
    const message = await Message.findById(req.params.id);

    if (!message) {
      res.status(404).json({ error: "Message not found" });
      return;
    }

    if (message.authorId.toString() !== req.userId) {
      res.status(403).json({ error: "You can only edit your own messages" });
      return;
    }

    message.content = content.trim();
    message.editedAt = new Date();
    await message.save();

    const populated = await Message.findById(message._id)
      .populate("authorId", "username avatar")
      .lean();

    res.json(populated);
  } catch (err) {
    console.error("Edit message error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete(
  "/:channelId/messages/:id",
  async (req: AuthRequest, res: Response) => {
    try {
      const message = await Message.findById(req.params.id);

      if (!message) {
        res.status(404).json({ error: "Message not found" });
        return;
      }

      const isAuthor = message.authorId.toString() === req.userId;
      if (!isAuthor && !req.isOwner) {
        res
          .status(403)
          .json({
            error: "You can only delete your own messages or need moderation rights",
          });
        return;
      }

      await message.deleteOne();
      res.json({ success: true });
    } catch (err) {
      console.error("Delete message error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

export default router;
