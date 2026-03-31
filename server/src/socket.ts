import { Server as HttpServer } from "http";
import { Server, type Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { Message } from "./models/message.js";
import { User } from "./models/user.js";
import { Ban } from "./models/ban.js";
import { config } from "./config.js";
import { Channel } from "./models/channel.js";

const JWT_SECRET = config.jwtSecret;
const VOICE_ROOM_PREFIX = "voice:";

interface VoiceMediaState {
  isMuted: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
}

interface VoiceParticipant extends VoiceMediaState {
  socketId: string;
  userId: string;
  username: string;
}

interface WebRtcSignalPayload {
  type: "offer" | "answer" | "ice-candidate";
  sdp?: {
    type: "offer" | "answer" | "pranswer" | "rollback";
    sdp?: string;
  };
  candidate?: {
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
    usernameFragment?: string | null;
  };
}

interface JoinVoiceChannelAck {
  ok: boolean;
  error?: string;
  channelId?: string;
  participants?: VoiceParticipant[];
}

interface AuthenticatedSocket extends Socket {
  userId?: string;
  username?: string;
  activeVoiceChannelId?: string | null;
}

const onlineUsers = new Map<string, { userId: string; username: string }>();
const voiceParticipants = new Map<string, Map<string, VoiceParticipant>>();

const buildParticipant = (
  socket: AuthenticatedSocket,
  state?: Partial<VoiceMediaState>
): VoiceParticipant => ({
  socketId: socket.id,
  userId: socket.userId!,
  username: socket.username!,
  isMuted: state?.isMuted ?? false,
  isCameraOn: state?.isCameraOn ?? false,
  isScreenSharing: state?.isScreenSharing ?? false,
});

const getVoiceRoomName = (channelId: string) => `${VOICE_ROOM_PREFIX}${channelId}`;

export const createSocketServer = (httpServer: HttpServer): Server => {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.use(async (socket: AuthenticatedSocket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication required"));
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      const user = await User.findById(decoded.userId);
      if (!user) {
        return next(new Error("User not found"));
      }

      const ban = await Ban.findOne({ userId: user._id });
      if (ban) {
        return next(new Error("You are banned from this server"));
      }

      socket.userId = user._id.toString();
      socket.username = user.username;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket: AuthenticatedSocket) => {
    const userId = socket.userId!;
    const username = socket.username!;
    socket.activeVoiceChannelId = null;

    onlineUsers.set(socket.id, { userId, username });
    io.emit("presence", {
      type: "join",
      userId,
      username,
      onlineCount: onlineUsers.size,
    });

    socket.on("join_channel", (channelId: string) => {
      socket.join(`channel:${channelId}`);
    });

    socket.on("leave_channel", (channelId: string) => {
      socket.leave(`channel:${channelId}`);
    });

    socket.on(
      "send_message",
      async (data: { channelId: string; content: string }) => {
        try {
          const { channelId, content } = data;
          if (!content?.trim()) return;

          const message = await Message.create({
            channelId,
            authorId: userId,
            content: content.trim(),
          });

          const populated = await Message.findById(message._id)
            .populate("authorId", "username avatar")
            .lean();

          io.to(`channel:${channelId}`).emit("new_message", populated);
        } catch (err) {
          console.error("Socket send_message error:", err);
          socket.emit("error", { message: "Failed to send message" });
        }
      }
    );

    socket.on("typing_start", (channelId: string) => {
      socket
        .to(`channel:${channelId}`)
        .emit("typing_start", { userId, username });
    });

    socket.on("typing_stop", (channelId: string) => {
      socket
        .to(`channel:${channelId}`)
        .emit("typing_stop", { userId, username });
    });

    const leaveVoiceChannel = (channelId?: string | null) => {
      const currentChannelId = channelId ?? socket.activeVoiceChannelId;
      if (!currentChannelId) {
        return;
      }

      const participants = voiceParticipants.get(currentChannelId);
      if (participants?.has(socket.id)) {
        participants.delete(socket.id);

        if (participants.size === 0) {
          voiceParticipants.delete(currentChannelId);
        } else {
          io.to(getVoiceRoomName(currentChannelId)).emit(
            "voice_participants",
            {
              channelId: currentChannelId,
              participants: Array.from(participants.values()),
            }
          );
        }
      }

      socket.leave(getVoiceRoomName(currentChannelId));
      if (socket.activeVoiceChannelId === currentChannelId) {
        socket.activeVoiceChannelId = null;
      }
    };

    socket.on(
      "join_voice_channel",
      async (
        data: { channelId: string; mediaState?: Partial<VoiceMediaState> },
        ack?: (response: JoinVoiceChannelAck) => void
      ) => {
        try {
          const channel = await Channel.findById(data.channelId).lean();
          if (!channel) {
            ack?.({ ok: false, error: "Channel not found" });
            return;
          }

          if (channel.type !== "voice") {
            ack?.({ ok: false, error: "Only voice channels can be joined" });
            return;
          }

          if (
            socket.activeVoiceChannelId &&
            socket.activeVoiceChannelId !== data.channelId
          ) {
            leaveVoiceChannel(socket.activeVoiceChannelId);
          }

          socket.join(getVoiceRoomName(data.channelId));

          const participants =
            voiceParticipants.get(data.channelId) ??
            new Map<string, VoiceParticipant>();
          const participant = buildParticipant(socket, data.mediaState);
          participants.set(socket.id, participant);
          voiceParticipants.set(data.channelId, participants);
          socket.activeVoiceChannelId = data.channelId;

          const snapshot = Array.from(participants.values());

          io.to(getVoiceRoomName(data.channelId)).emit("voice_participants", {
            channelId: data.channelId,
            participants: snapshot,
          });

          ack?.({
            ok: true,
            channelId: data.channelId,
            participants: snapshot,
          });
        } catch (err) {
          console.error("Socket join_voice_channel error:", err);
          ack?.({ ok: false, error: "Failed to join voice channel" });
        }
      }
    );

    socket.on("leave_voice_channel", (channelId?: string) => {
      leaveVoiceChannel(channelId);
    });

    socket.on(
      "update_voice_state",
      (data: { channelId: string } & Partial<VoiceMediaState>) => {
        const currentChannelId = socket.activeVoiceChannelId;
        if (!currentChannelId || currentChannelId !== data.channelId) {
          return;
        }

        const participants = voiceParticipants.get(currentChannelId);
        const participant = participants?.get(socket.id);
        if (!participants || !participant) {
          return;
        }

        if (data.isMuted !== undefined) participant.isMuted = data.isMuted;
        if (data.isCameraOn !== undefined)
          participant.isCameraOn = data.isCameraOn;
        if (data.isScreenSharing !== undefined)
          participant.isScreenSharing = data.isScreenSharing;

        io.to(getVoiceRoomName(currentChannelId)).emit("voice_participants", {
          channelId: currentChannelId,
          participants: Array.from(participants.values()),
        });
      }
    );

    socket.on(
      "webrtc_signal",
      (data: {
        channelId: string;
        targetSocketId: string;
        signal: WebRtcSignalPayload;
      }) => {
        const currentChannelId = socket.activeVoiceChannelId;
        if (!currentChannelId || currentChannelId !== data.channelId) {
          return;
        }

        const participants = voiceParticipants.get(currentChannelId);
        if (!participants?.has(data.targetSocketId)) {
          return;
        }

        io.to(data.targetSocketId).emit("webrtc_signal", {
          channelId: currentChannelId,
          fromSocketId: socket.id,
          fromUserId: userId,
          fromUsername: username,
          signal: data.signal,
        });
      }
    );

    socket.on("disconnect", () => {
      leaveVoiceChannel();
      onlineUsers.delete(socket.id);
      io.emit("presence", {
        type: "leave",
        userId,
        username,
        onlineCount: onlineUsers.size,
      });
    });
  });

  return io;
};
