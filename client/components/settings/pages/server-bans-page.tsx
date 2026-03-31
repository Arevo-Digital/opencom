"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Delete02Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useServers } from "@/components/providers/server-provider"

interface BanData {
  _id: string
  userId: { _id: string; username: string; email: string; avatar?: string }
  reason?: string
  bannedBy: { _id: string; username: string }
  createdAt: string
}

const ServerBansPage = () => {
  const { activeServer } = useServers()
  const [bans, setBans] = React.useState<BanData[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  const load = React.useCallback(async () => {
    if (!activeServer?.jwt || !activeServer?.serverUrl) return

    try {
      const response = await fetch(
        `${activeServer.serverUrl}/api/bans`,
        { headers: { Authorization: `Bearer ${activeServer.jwt}` } }
      )
      if (response.ok) {
        const data = await response.json()
        setBans(data)
      }
    } catch {
      toast.error("Failed to load bans")
    }
    setIsLoading(false)
  }, [activeServer?.jwt, activeServer?.serverUrl])

  React.useEffect(() => {
    void load()
  }, [load])

  const handleUnban = async (banId: string) => {
    if (!activeServer?.jwt) return

    const response = await fetch(
      `${activeServer.serverUrl}/api/bans/${banId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${activeServer.jwt}` },
      }
    )

    if (response.ok) {
      toast.success("User unbanned")
      await load()
    } else {
      toast.error("Failed to unban user")
    }
  }

  if (isLoading) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Loading bans...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-muted-foreground">
        {bans.length} banned user{bans.length !== 1 ? "s" : ""}
      </p>

      {bans.length === 0 && (
        <p className="py-4 text-center text-sm text-muted-foreground">
          No banned users.
        </p>
      )}

      <div className="grid gap-2">
        {bans.map((ban) => {
          const initials = ban.userId.username.slice(0, 2).toUpperCase()

          return (
            <div
              key={ban._id}
              className="flex items-center justify-between rounded-lg border px-3 py-2"
            >
              <div className="flex items-center gap-3">
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{ban.userId.username}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {ban.reason || "No reason provided"}
                    {" -- banned by "}
                    {ban.bannedBy.username}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUnban(ban._id)}
              >
                Unban
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { ServerBansPage }
