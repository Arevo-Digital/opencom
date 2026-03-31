"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { SentIcon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"

const MessageInput = ({
  onSend,
  onTypingStart,
  onTypingStop,
  disabled,
}: {
  onSend: (content: string) => void
  onTypingStart?: () => void
  onTypingStop?: () => void
  disabled?: boolean
}) => {
  const [value, setValue] = React.useState("")
  const typingRef = React.useRef(false)
  const typingTimeoutRef = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  const handleTyping = React.useCallback(() => {
    if (!typingRef.current) {
      typingRef.current = true
      onTypingStart?.()
    }

    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      typingRef.current = false
      onTypingStop?.()
    }, 2000)
  }, [onTypingStart, onTypingStop])

  const handleSend = () => {
    const trimmed = value.trim()
    if (!trimmed) return

    onSend(trimmed)
    setValue("")
    typingRef.current = false
    clearTimeout(typingTimeoutRef.current)
    onTypingStop?.()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="border-t bg-background p-4">
      <div className="flex items-end gap-2 rounded-xl border bg-muted/30 px-3 py-2">
        <textarea
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            handleTyping()
          }}
          onKeyDown={handleKeyDown}
          placeholder="Send a message..."
          disabled={disabled}
          rows={1}
          className="min-h-[1.5rem] max-h-32 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
        />
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <HugeiconsIcon icon={SentIcon} size={18} />
        </Button>
      </div>
    </div>
  )
}

export { MessageInput }
