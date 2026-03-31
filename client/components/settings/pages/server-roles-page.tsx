"use client"

import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Delete02Icon, Edit02Icon, PlusSignIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { useServers } from "@/components/providers/server-provider"

interface RoleData {
  _id: string
  name: string
  color?: string
  position: number
  permissions: string[]
  isDefault: boolean
}

const ALL_PERMISSIONS = [
  { id: "ADMINISTRATOR", label: "Administrator" },
  { id: "MANAGE_SERVER", label: "Manage Server" },
  { id: "MANAGE_CHANNELS", label: "Manage Channels" },
  { id: "MANAGE_ROLES", label: "Manage Roles" },
  { id: "MANAGE_MEMBERS", label: "Manage Members" },
  { id: "KICK_MEMBERS", label: "Kick Members" },
  { id: "BAN_MEMBERS", label: "Ban Members" },
  { id: "SEND_MESSAGES", label: "Send Messages" },
  { id: "READ_MESSAGES", label: "Read Messages" },
  { id: "MANAGE_MESSAGES", label: "Manage Messages" },
  { id: "VIEW_CHANNELS", label: "View Channels" },
]

const ServerRolesPage = () => {
  const { activeServer } = useServers()
  const [roles, setRoles] = React.useState<RoleData[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [editingRole, setEditingRole] = React.useState<RoleData | null>(null)
  const [newRoleName, setNewRoleName] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  const load = React.useCallback(async () => {
    if (!activeServer?.jwt || !activeServer?.serverUrl) return

    try {
      const response = await fetch(
        `${activeServer.serverUrl}/api/roles`,
        { headers: { Authorization: `Bearer ${activeServer.jwt}` } }
      )
      if (response.ok) {
        const data = await response.json()
        setRoles(data)
      }
    } catch {
      toast.error("Failed to load roles")
    }
    setIsLoading(false)
  }, [activeServer?.jwt, activeServer?.serverUrl])

  React.useEffect(() => {
    void load()
  }, [load])

  const handleCreate = async () => {
    if (!newRoleName.trim() || !activeServer?.jwt) return

    setIsCreating(true)
    const response = await fetch(
      `${activeServer.serverUrl}/api/roles`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeServer.jwt}`,
        },
        body: JSON.stringify({ name: newRoleName.trim() }),
      }
    )

    if (response.ok) {
      toast.success("Role created")
      setNewRoleName("")
      await load()
    } else {
      const data = await response.json().catch(() => null)
      toast.error(data?.error || "Failed to create role")
    }
    setIsCreating(false)
  }

  const handleDelete = async (roleId: string) => {
    if (!activeServer?.jwt) return

    const response = await fetch(
      `${activeServer.serverUrl}/api/roles/${roleId}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${activeServer.jwt}` },
      }
    )

    if (response.ok) {
      toast.success("Role deleted")
      if (editingRole?._id === roleId) setEditingRole(null)
      await load()
    } else {
      const data = await response.json().catch(() => null)
      toast.error(data?.error || "Failed to delete role")
    }
  }

  const handleTogglePermission = async (permissionId: string) => {
    if (!editingRole || !activeServer?.jwt) return

    const current = editingRole.permissions
    const next = current.includes(permissionId)
      ? current.filter((p) => p !== permissionId)
      : [...current, permissionId]

    const response = await fetch(
      `${activeServer.serverUrl}/api/roles/${editingRole._id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeServer.jwt}`,
        },
        body: JSON.stringify({ permissions: next }),
      }
    )

    if (response.ok) {
      setEditingRole({ ...editingRole, permissions: next })
      await load()
    } else {
      toast.error("Failed to update permission")
    }
  }

  if (isLoading) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Loading roles...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Input
          value={newRoleName}
          onChange={(e) => setNewRoleName(e.target.value)}
          placeholder="New role name"
          disabled={isCreating}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          className="flex-1"
        />
        <Button size="sm" onClick={handleCreate} disabled={isCreating || !newRoleName.trim()}>
          <HugeiconsIcon icon={PlusSignIcon} size={14} className="mr-1" />
          Create
        </Button>
      </div>

      <Separator />

      <div className="grid gap-2">
        {roles.map((role) => (
          <div
            key={role._id}
            className="flex items-center justify-between rounded-lg border px-3 py-2"
          >
            <button
              className="flex items-center gap-2 text-left"
              onClick={() => setEditingRole(editingRole?._id === role._id ? null : role)}
            >
              {role.color && (
                <span
                  className="size-3 rounded-full"
                  style={{ backgroundColor: role.color }}
                />
              )}
              <span className="text-sm font-medium">{role.name}</span>
              {role.isDefault && (
                <span className="text-[10px] text-muted-foreground">(default)</span>
              )}
            </button>
            {!role.isDefault && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => handleDelete(role._id)}
                className="text-destructive hover:text-destructive"
              >
                <HugeiconsIcon icon={Delete02Icon} size={14} />
              </Button>
            )}
          </div>
        ))}
      </div>

      {editingRole && (
        <>
          <Separator />
          <h3 className="text-xs font-medium text-muted-foreground">
            Permissions for {editingRole.name}
          </h3>
          <div className="grid gap-2">
            {ALL_PERMISSIONS.map((perm) => (
              <label
                key={perm.id}
                className="flex items-center justify-between rounded-lg border px-3 py-2"
              >
                <span className="text-sm">{perm.label}</span>
                <input
                  type="checkbox"
                  checked={editingRole.permissions.includes(perm.id)}
                  onChange={() => handleTogglePermission(perm.id)}
                  className="size-4 accent-primary"
                />
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export { ServerRolesPage }
