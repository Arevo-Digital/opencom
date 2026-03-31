"use client"

import * as React from "react"
import { io, type Socket } from "socket.io-client"

interface UseServerSocketOptions {
  serverUrl: string | null
  token: string | null
}

interface ChatMessage {
  _id: string
  channelId: string
  authorId: { _id: string; username: string; avatar?: string } | string
  content: string
  editedAt?: string
  createdAt: string
}

interface TypingUser {
  userId: string
  username: string
}

interface PresenceEvent {
  type: "join" | "leave"
  userId: string
  username: string
  onlineCount: number
}

interface VoiceMediaState {
  isMuted: boolean
  isCameraOn: boolean
  isScreenSharing: boolean
}

interface VoiceParticipant extends VoiceMediaState {
  socketId: string
  userId: string
  username: string
}

interface VoiceParticipantsEvent {
  channelId: string
  participants: VoiceParticipant[]
}

interface WebRtcSignalPayload {
  type: "offer" | "answer" | "ice-candidate"
  sdp?: RTCSessionDescriptionInit
  candidate?: RTCIceCandidateInit
}

interface WebRtcSignalEvent {
  channelId: string
  fromSocketId: string
  fromUserId: string
  fromUsername: string
  signal: WebRtcSignalPayload
}

interface JoinVoiceChannelResult {
  ok: boolean
  error?: string
  channelId?: string
  participants?: VoiceParticipant[]
}

const useServerSocket = ({ serverUrl, token }: UseServerSocketOptions) => {
  const socketRef = React.useRef<Socket | null>(null)
  const [isConnected, setIsConnected] = React.useState(false)
  const [socketId, setSocketId] = React.useState<string | null>(null)

  const messageListenersRef = React.useRef<Set<(msg: ChatMessage) => void>>(new Set())
  const typingListenersRef = React.useRef<Set<(data: { userId: string; username: string; typing: boolean }) => void>>(new Set())
  const presenceListenersRef = React.useRef<Set<(event: PresenceEvent) => void>>(new Set())
  const voiceParticipantsListenersRef = React.useRef<Set<(event: VoiceParticipantsEvent) => void>>(new Set())
  const webrtcSignalListenersRef = React.useRef<Set<(event: WebRtcSignalEvent) => void>>(new Set())

  React.useEffect(() => {
    if (!serverUrl || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
        setIsConnected(false)
        setSocketId(null)
      }
      return
    }

    const socket = io(serverUrl, {
      auth: { token },
      transports: ["websocket", "polling"],
    })

    socketRef.current = socket

    socket.on("connect", () => {
      setIsConnected(true)
      setSocketId(socket.id ?? null)
    })
    socket.on("disconnect", () => {
      setIsConnected(false)
      setSocketId(null)
    })

    socket.on("new_message", (msg: ChatMessage) => {
      messageListenersRef.current.forEach((fn) => fn(msg))
    })

    socket.on("typing_start", (data: TypingUser) => {
      typingListenersRef.current.forEach((fn) =>
        fn({ ...data, typing: true })
      )
    })

    socket.on("typing_stop", (data: TypingUser) => {
      typingListenersRef.current.forEach((fn) =>
        fn({ ...data, typing: false })
      )
    })

    socket.on("presence", (event: PresenceEvent) => {
      presenceListenersRef.current.forEach((fn) => fn(event))
    })

    socket.on("voice_participants", (event: VoiceParticipantsEvent) => {
      voiceParticipantsListenersRef.current.forEach((fn) => fn(event))
    })

    socket.on("webrtc_signal", (event: WebRtcSignalEvent) => {
      webrtcSignalListenersRef.current.forEach((fn) => fn(event))
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
      setIsConnected(false)
       setSocketId(null)
    }
  }, [serverUrl, token])

  const joinChannel = React.useCallback((channelId: string) => {
    socketRef.current?.emit("join_channel", channelId)
  }, [])

  const leaveChannel = React.useCallback((channelId: string) => {
    socketRef.current?.emit("leave_channel", channelId)
  }, [])

  const sendMessage = React.useCallback(
    (channelId: string, content: string) => {
      socketRef.current?.emit("send_message", { channelId, content })
    },
    []
  )

  const startTyping = React.useCallback((channelId: string) => {
    socketRef.current?.emit("typing_start", channelId)
  }, [])

  const stopTyping = React.useCallback((channelId: string) => {
    socketRef.current?.emit("typing_stop", channelId)
  }, [])

  const joinVoiceChannel = React.useCallback(
    async (channelId: string, mediaState: VoiceMediaState): Promise<JoinVoiceChannelResult> => {
      const socket = socketRef.current
      if (!socket) {
        return { ok: false, error: "Not connected" }
      }

      return await new Promise<JoinVoiceChannelResult>((resolve) => {
        socket.emit("join_voice_channel", { channelId, mediaState }, (response: JoinVoiceChannelResult) => {
          resolve(response)
        })
      })
    },
    []
  )

  const leaveVoiceChannel = React.useCallback((channelId?: string) => {
    socketRef.current?.emit("leave_voice_channel", channelId)
  }, [])

  const updateVoiceState = React.useCallback(
    (channelId: string, mediaState: Partial<VoiceMediaState>) => {
      socketRef.current?.emit("update_voice_state", { channelId, ...mediaState })
    },
    []
  )

  const sendWebRtcSignal = React.useCallback(
    (channelId: string, targetSocketId: string, signal: WebRtcSignalPayload) => {
      socketRef.current?.emit("webrtc_signal", { channelId, targetSocketId, signal })
    },
    []
  )

  const onMessage = React.useCallback(
    (listener: (msg: ChatMessage) => void) => {
      messageListenersRef.current.add(listener)
      return () => {
        messageListenersRef.current.delete(listener)
      }
    },
    []
  )

  const onTyping = React.useCallback(
    (listener: (data: { userId: string; username: string; typing: boolean }) => void) => {
      typingListenersRef.current.add(listener)
      return () => {
        typingListenersRef.current.delete(listener)
      }
    },
    []
  )

  const onPresence = React.useCallback(
    (listener: (event: PresenceEvent) => void) => {
      presenceListenersRef.current.add(listener)
      return () => {
        presenceListenersRef.current.delete(listener)
      }
    },
    []
  )

  const onVoiceParticipants = React.useCallback(
    (listener: (event: VoiceParticipantsEvent) => void) => {
      voiceParticipantsListenersRef.current.add(listener)
      return () => {
        voiceParticipantsListenersRef.current.delete(listener)
      }
    },
    []
  )

  const onWebRtcSignal = React.useCallback(
    (listener: (event: WebRtcSignalEvent) => void) => {
      webrtcSignalListenersRef.current.add(listener)
      return () => {
        webrtcSignalListenersRef.current.delete(listener)
      }
    },
    []
  )

  return {
    isConnected,
    socketId,
    joinChannel,
    leaveChannel,
    sendMessage,
    startTyping,
    stopTyping,
    joinVoiceChannel,
    leaveVoiceChannel,
    updateVoiceState,
    sendWebRtcSignal,
    onMessage,
    onTyping,
    onPresence,
    onVoiceParticipants,
    onWebRtcSignal,
  }
}

export { useServerSocket }
export type {
  ChatMessage,
  JoinVoiceChannelResult,
  PresenceEvent,
  TypingUser,
  VoiceMediaState,
  VoiceParticipant,
  VoiceParticipantsEvent,
  WebRtcSignalEvent,
  WebRtcSignalPayload,
}
