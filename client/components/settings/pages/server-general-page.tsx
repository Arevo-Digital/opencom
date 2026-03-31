"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { useServers } from "@/components/providers/server-provider"

const ServerGeneralPage = () => {
  const { activeServer, refreshServers } = useServers()
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [registrationEnabled, setRegistrationEnabled] = React.useState(true)
  const [loginEnabled, setLoginEnabled] = React.useState(true)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    if (!activeServer?.jwt || !activeServer?.serverUrl) return

    const load = async () => {
      setIsLoading(true)
      try {
        const response = await fetch(
          `${activeServer.serverUrl}/api/server/settings`,
          { headers: { Authorization: `Bearer ${activeServer.jwt}` } }
        )
        if (response.ok) {
          const data = await response.json()
          setName(data.name || "")
          setDescription(data.description || "")
          setRegistrationEnabled(data.registrationEnabled ?? true)
          setLoginEnabled(data.loginEnabled ?? true)
        }
      } catch {
        toast.error("Failed to load server settings")
      }
      setIsLoading(false)
    }

    void load()
  }, [activeServer?.jwt, activeServer?.serverUrl])

  const handleSave = async () => {
    if (!activeServer?.jwt || !activeServer?.serverUrl) return

    setIsSaving(true)
    try {
      const response = await fetch(
        `${activeServer.serverUrl}/api/server/settings`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeServer.jwt}`,
          },
          body: JSON.stringify({
            name,
            description,
            registrationEnabled,
            loginEnabled,
          }),
        }
      )

      if (response.ok) {
        toast.success("Server settings updated")
        await refreshServers()
      } else {
        const data = await response.json().catch(() => null)
        toast.error(data?.error || "Failed to update settings")
      }
    } catch {
      toast.error("Failed to update settings")
    }
    setIsSaving(false)
  }

  if (isLoading) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        Loading server settings...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4">
        <h3 className="text-xs font-medium text-muted-foreground">Server Info</h3>

        <div className="grid gap-2">
          <Label htmlFor="server-name">Server Name</Label>
          <Input
            id="server-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSaving}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="server-description">Description</Label>
          <Input
            id="server-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={isSaving}
          />
        </div>
      </div>

      <Separator />

      <div className="grid gap-4">
        <h3 className="text-xs font-medium text-muted-foreground">Access</h3>

        <label className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Enable Registration</p>
            <p className="text-xs text-muted-foreground">Allow new users to register</p>
          </div>
          <input
            type="checkbox"
            checked={registrationEnabled}
            onChange={(e) => setRegistrationEnabled(e.target.checked)}
            disabled={isSaving}
            className="size-4 accent-primary"
          />
        </label>

        <label className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Enable Login</p>
            <p className="text-xs text-muted-foreground">Allow users to log in</p>
          </div>
          <input
            type="checkbox"
            checked={loginEnabled}
            onChange={(e) => setLoginEnabled(e.target.checked)}
            disabled={isSaving}
            className="size-4 accent-primary"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  )
}

export { ServerGeneralPage }
