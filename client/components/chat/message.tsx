"use client"

import * as React from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { ChatMessage } from "@/hooks/use-server-socket"

const formatTime = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })

  if (diffDays === 0) return `Today at ${time}`
  if (diffDays === 1) return `Yesterday at ${time}`
  return `${date.toLocaleDateString()} ${time}`
}

const MessageItem = ({
  message,
  showHeader,
}: {
  message: ChatMessage
  showHeader: boolean
}) => {
  const author =
    typeof message.authorId === "object"
      ? message.authorId
      : { _id: message.authorId, username: "Unknown" }

  const initials = author.username.slice(0, 2).toUpperCase()

  if (!showHeader) {
    return (
      <div className="group flex gap-3 px-4 py-0.5 hover:bg-muted/30">
        <div className="w-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm whitespace-pre-wrap break-words">
            {message.content}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="group flex gap-3 px-4 pt-3 pb-0.5 hover:bg-muted/30">
      <Avatar className="mt-0.5 size-9 shrink-0">
        <AvatarFallback className="text-xs">{initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold">{author.username}</span>
          <span className="text-[11px] text-muted-foreground">
            {formatTime(message.createdAt)}
            {message.editedAt && " (edited)"}
          </span>
        </div>
        <p className="text-sm whitespace-pre-wrap break-words">
          {message.content}
        </p>
      </div>
    </div>
  )
}

export { MessageItem }
