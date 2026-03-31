"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Delete02Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useServers } from "@/components/providers/server-provider"

interface MemberData {
  _id: string
  username: string
  email: string
  avatar?: string
  roles: { _id: string; name: string; color?: string }[]
  isOwner: boolean
  joinedAt: string
}

const ServerMembersPage = () => {
  const { activeServer } = useServers()
  const [members, setMembers] = React.useState<MemberData[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)

  const load = React.useCallback(async () => {
    if (!activeServer?.jwt || !activeServer?.serverUrl) return

    try {
      const response = await fetch(
        `${activeServer.serverUrl}/api/members`,
        { headers: { Authorization: `Bearer ${activeServer.jwt}` } }
      )
      if (response.ok) {
        const data = await response.json()
        setMembers(data)
      }
    } catch {
      toast.error("Failed to load members")
    }
    setIsLoading(false)
  }, [activeServer?.jwt, activeServer?.serverUrl])

  React.useEffect(() => {
    void load()
  }, [load])

  const handleKick = async (memberId: string) => {
    if (!activeServer?.jwt) return

    const response = await fetch(
      `${activeServer.serverUrl}/api/members/${memberId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${activeServer.jwt}` },
      }
    )

    if (response.ok) {
      toast.success("Member kicked")
      await load()
    } else {
      const data = await response.json().catch(() => null)
      toast.error(data?.error || "Failed to kick member")
    }
  }

  const filtered = members.filter(
    (m) =>
      m.username.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase())
  )

  if (isLoading) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Loading members...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search members..."
      />

      <p className="text-xs text-muted-foreground">
        {members.length} member{members.length !== 1 ? "s" : ""}
      </p>

      <div className="grid gap-2">
        {filtered.map((member) => {
          const initials = member.username.slice(0, 2).toUpperCase()

          return (
            <div
              key={member._id}
              className="flex items-center justify-between rounded-lg border px-3 py-2"
            >
              <div className="flex items-center gap-3">
                <Avatar className="size-8">
                  <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">
                    {member.username}
                    {member.isOwner && (
                      <span className="ml-2 text-[10px] text-muted-foreground">(Owner)</span>
                    )}
                  </p>
                  <div className="flex gap-1">
                    {member.roles.map((role) => (
                      <span
                        key={role._id}
                        className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: role.color
                            ? `${role.color}20`
                            : "var(--muted)",
                          color: role.color || "var(--muted-foreground)",
                        }}
                      >
                        {role.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              {!member.isOwner && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => handleKick(member._id)}
                  className="text-destructive hover:text-destructive"
                >
                  <HugeiconsIcon icon={Delete02Icon} size={14} />
                </Button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { ServerMembersPage }
