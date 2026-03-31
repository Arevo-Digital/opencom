'use client'

import * as React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { HashtagIcon } from '@hugeicons/core-free-icons'

import { useServers } from '@/components/providers/server-provider'
import { useServerSocket, type ChatMessage } from '@/hooks/use-server-socket'
import { MessageItem } from './message'
import { MessageInput } from './message-input'

const ChatArea = () => {
  const { activeServer, activeChannel } = useServers()
  const {
    isConnected,
    joinChannel,
    leaveChannel,
    sendMessage,
    startTyping,
    stopTyping,
    onMessage,
    onTyping,
  } = useServerSocket({
    serverUrl: activeServer?.serverUrl ?? null,
    token: activeServer?.jwt ?? null,
  })

  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [typingUsers, setTypingUsers] = React.useState<Map<string, string>>(new Map())
  const [isLoadingHistory, setIsLoadingHistory] = React.useState(false)
  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const scrollContainerRef = React.useRef<HTMLDivElement>(null)
  const prevChannelRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (!activeChannel?._id) return

    if (prevChannelRef.current && prevChannelRef.current !== activeChannel._id) {
      leaveChannel(prevChannelRef.current)
    }

    joinChannel(activeChannel._id)
    prevChannelRef.current = activeChannel._id

    setMessages([])
    setTypingUsers(new Map())
    setIsLoadingHistory(true)

    const loadHistory = async () => {
      if (!activeServer?.jwt || !activeServer?.serverUrl) return

      try {
        const response = await fetch(
          `${activeServer.serverUrl}/api/channels/${activeChannel._id}/messages?limit=50`,
          {
            headers: { Authorization: `Bearer ${activeServer.jwt}` },
          },
        )

        if (response.ok) {
          const data = await response.json()
          setMessages(data)
        }
      } catch {
        console.error('Failed to load message history')
      }
      setIsLoadingHistory(false)
    }

    void loadHistory()

    return () => {
      if (activeChannel._id) {
        leaveChannel(activeChannel._id)
      }
    }
  }, [activeChannel?._id, activeServer?.jwt, activeServer?.serverUrl, joinChannel, leaveChannel])

  React.useEffect(() => {
    const cleanup = onMessage((msg) => {
      if (msg.channelId === activeChannel?._id) {
        setMessages((prev) => [...prev, msg])
      }
    })
    return cleanup
  }, [onMessage, activeChannel?._id])

  React.useEffect(() => {
    const cleanup = onTyping((data) => {
      setTypingUsers((prev) => {
        const next = new Map(prev)
        if (data.typing) {
          next.set(data.userId, data.username)
        } else {
          next.delete(data.userId)
        }
        return next
      })
    })
    return cleanup
  }, [onTyping])

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = (content: string) => {
    if (activeChannel?._id) {
      sendMessage(activeChannel._id, content)
    }
  }

  const handleTypingStart = () => {
    if (activeChannel?._id) startTyping(activeChannel._id)
  }

  const handleTypingStop = () => {
    if (activeChannel?._id) stopTyping(activeChannel._id)
  }

  if (!activeServer) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-foreground">Welcome to Opencom</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a server or add a new one to get started.
          </p>
        </div>
      </div>
    )
  }

  if (!activeChannel) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-foreground">{activeServer.serverName}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Select a channel to start chatting.</p>
        </div>
      </div>
    )
  }

  const typingNames = Array.from(typingUsers.values())
  const typingText =
    typingNames.length === 1
      ? `${typingNames[0]} is typing...`
      : typingNames.length === 2
        ? `${typingNames[0]} and ${typingNames[1]} are typing...`
        : typingNames.length > 2
          ? `${typingNames[0]} and ${typingNames.length - 1} others are typing...`
          : null

  const shouldShowHeader = (msg: ChatMessage, index: number) => {
    if (index === 0) return true
    const prev = messages[index - 1]

    const prevAuthorId = typeof prev.authorId === 'object' ? prev.authorId._id : prev.authorId
    const currAuthorId = typeof msg.authorId === 'object' ? msg.authorId._id : msg.authorId

    if (prevAuthorId !== currAuthorId) return true

    const prevTime = new Date(prev.createdAt).getTime()
    const currTime = new Date(msg.createdAt).getTime()
    return currTime - prevTime > 5 * 60 * 1000
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
        <HugeiconsIcon icon={HashtagIcon} size={18} className="text-muted-foreground" />
        <h2 className="text-sm font-semibold">{activeChannel.name}</h2>
        {activeChannel.topic && (
          <>
            <span className="text-muted-foreground/40">|</span>
            <p className="truncate text-xs text-muted-foreground">{activeChannel.topic}</p>
          </>
        )}
        {!isConnected && <span className="ml-auto text-xs text-amber-500">Reconnecting...</span>}
      </div>

      <div ref={scrollContainerRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="mt-auto" />

        {isLoadingHistory && (
          <div className="py-8 text-center text-sm text-muted-foreground">Loading messages...</div>
        )}

        {!isLoadingHistory && messages.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-sm font-medium text-foreground">Welcome to #{activeChannel.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              This is the beginning of the channel. Say something!
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageItem key={msg._id} message={msg} showHeader={shouldShowHeader(msg, i)} />
        ))}

        <div ref={messagesEndRef} />
      </div>

      {typingText && <div className="px-4 py-1 text-xs text-muted-foreground">{typingText}</div>}

      <MessageInput
        onSend={handleSend}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
        disabled={!isConnected}
      />
    </div>
  )
}

export { ChatArea }
