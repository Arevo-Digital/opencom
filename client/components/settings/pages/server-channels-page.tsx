"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Delete02Icon, Edit02Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  useServers,
  type ServerChannel,
} from "@/components/providers/server-provider"

type ChannelData = ServerChannel

const ServerChannelsPage = () => {
  const { activeServer, refreshChannels } = useServers()
  const [channels, setChannels] = React.useState<ChannelData[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editName, setEditName] = React.useState("")
  const [editTopic, setEditTopic] = React.useState("")
  const [editType, setEditType] = React.useState<ChannelData["type"]>("text")

  const load = React.useCallback(async () => {
    if (!activeServer?.jwt || !activeServer?.serverUrl) return

    try {
      const response = await fetch(
        `${activeServer.serverUrl}/api/channels`,
        { headers: { Authorization: `Bearer ${activeServer.jwt}` } }
      )
      if (response.ok) {
        const data = await response.json()
        setChannels(data)
      }
    } catch {
      toast.error("Failed to load channels")
    }
    setIsLoading(false)
  }, [activeServer?.jwt, activeServer?.serverUrl])

  React.useEffect(() => {
    void load()
  }, [load])

  const handleDelete = async (channelId: string) => {
    if (!activeServer?.jwt) return

    const response = await fetch(
      `${activeServer.serverUrl}/api/channels/${channelId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${activeServer.jwt}` },
      }
    )

    if (response.ok) {
      toast.success("Channel deleted")
      await load()
      await refreshChannels()
    } else {
      toast.error("Failed to delete channel")
    }
  }

  const handleSaveEdit = async () => {
    if (!editingId || !activeServer?.jwt) return

    const response = await fetch(
      `${activeServer.serverUrl}/api/channels/${editingId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeServer.jwt}`,
        },
        body: JSON.stringify({ name: editName, topic: editTopic, type: editType }),
      }
    )

    if (response.ok) {
      toast.success("Channel updated")
      setEditingId(null)
      await load()
      await refreshChannels()
    } else {
      toast.error("Failed to update channel")
    }
  }

  if (isLoading) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Loading channels...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-xs font-medium text-muted-foreground">
        Channels ({channels.length})
      </h3>

      {channels.map((channel) => (
        <div key={channel._id}>
          {editingId === channel._id ? (
            <div className="flex flex-col gap-2 rounded-lg border p-3">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Channel name"
              />
              <Input
                value={editTopic}
                onChange={(e) => setEditTopic(e.target.value)}
                placeholder="Channel topic (optional)"
              />
              <Select value={editType} onValueChange={(value) => setEditType(value as ChannelData["type"])}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Channel type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Text channel</SelectItem>
                  <SelectItem value="voice">Voice channel</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSaveEdit}>Save</Button>
                <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex w-5 items-center justify-center text-[11px] font-semibold uppercase text-muted-foreground">
                  {channel.type === "voice" ? "vc" : "#"}
                </span>
                <span className="text-sm font-medium">{channel.name}</span>
                <Badge variant="outline">
                  {channel.type === "voice" ? "Voice" : "Text"}
                </Badge>
                {channel.topic && (
                  <span className="text-xs text-muted-foreground">- {channel.topic}</span>
                )}
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    setEditingId(channel._id)
                    setEditName(channel.name)
                    setEditTopic(channel.topic || "")
                    setEditType(channel.type)
                  }}
                >
                  <HugeiconsIcon icon={Edit02Icon} size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => handleDelete(channel._id)}
                  className="text-destructive hover:text-destructive"
                >
                  <HugeiconsIcon icon={Delete02Icon} size={14} />
                </Button>
              </div>
            </div>
          )}
        </div>
      ))}

      {channels.length === 0 && (
        <p className="py-4 text-center text-sm text-muted-foreground">
          No channels yet. Create one from the server dropdown.
        </p>
      )}
    </div>
  )
}

export { ServerChannelsPage }
