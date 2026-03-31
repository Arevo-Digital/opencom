"use client"

import * as React from "react"

export interface ConnectedServer {
  id: string
  serverUrl: string
  serverName: string
  serverIcon?: string
  serverUsername: string
  jwt?: string
  joinedAt: Date
}

export type ServerChannelType = "text" | "voice"

export interface ServerChannel {
  _id: string
  name: string
  type: ServerChannelType
  topic?: string
  categoryId?: string
  position: number
}

export interface ServerCategory {
  _id: string
  name: string
  position: number
}

interface ServerContextValue {
  servers: ConnectedServer[]
  activeServer: ConnectedServer | null
  activeChannel: ServerChannel | null
  channels: ServerChannel[]
  categories: ServerCategory[]
  isLoading: boolean
  isMutating: boolean
  switchServer: (serverId: string) => Promise<void>
  addServer: (data: {
    serverUrl: string
    serverName: string
    serverIcon?: string
    serverUsername: string
    jwt: string
  }) => Promise<{ error?: string }>
  removeServer: (serverId: string) => Promise<{ error?: string }>
  setActiveChannel: (channel: ServerChannel | null) => void
  refreshChannels: () => Promise<void>
  refreshServers: () => Promise<void>
}

const ServerContext = React.createContext<ServerContextValue | null>(null)

const useServers = () => {
  const context = React.useContext(ServerContext)
  if (!context) {
    throw new Error("useServers must be used within ServerProvider")
  }
  return context
}

const ServerProvider = ({ children }: { children: React.ReactNode }) => {
  const [servers, setServers] = React.useState<ConnectedServer[]>([])
  const [activeServer, setActiveServer] = React.useState<ConnectedServer | null>(null)
  const [activeChannel, setActiveChannel] = React.useState<ServerChannel | null>(null)
  const [channels, setChannels] = React.useState<ServerChannel[]>([])
  const [categories, setCategories] = React.useState<ServerCategory[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isMutating, setIsMutating] = React.useState(false)

  const refreshServers = React.useCallback(async () => {
    try {
      const response = await fetch("/api/servers", { cache: "no-store" })
      if (response.ok) {
        const data = await response.json()
        setServers(data.servers ?? [])
      }
    } catch {
      console.error("Failed to refresh servers")
    }
  }, [])

  const fetchServerToken = React.useCallback(async (serverId: string) => {
    const response = await fetch(`/api/servers/${serverId}`, { cache: "no-store" })
    if (!response.ok) return null
    const data = await response.json()
    return data.server as ConnectedServer & { jwt: string }
  }, [])

  const refreshChannels = React.useCallback(async () => {
    if (!activeServer?.jwt || !activeServer?.serverUrl) return

    try {
      const [channelsRes, categoriesRes] = await Promise.all([
        fetch(`${activeServer.serverUrl}/api/channels`, {
          headers: { Authorization: `Bearer ${activeServer.jwt}` },
        }),
        fetch(`${activeServer.serverUrl}/api/categories`, {
          headers: { Authorization: `Bearer ${activeServer.jwt}` },
        }),
      ])

      if (channelsRes.ok) {
        const channelsData = await channelsRes.json()
        setChannels(channelsData)
      }

      if (categoriesRes.ok) {
        const categoriesData = await categoriesRes.json()
        setCategories(categoriesData)
      }
    } catch {
      console.error("Failed to fetch channels")
    }
  }, [activeServer?.jwt, activeServer?.serverUrl])

  React.useEffect(() => {
    const load = async () => {
      setIsLoading(true)
      await refreshServers()
      setIsLoading(false)
    }
    void load()
  }, [refreshServers])

  React.useEffect(() => {
    if (activeServer?.jwt) {
      void refreshChannels()
    } else {
      setChannels([])
      setCategories([])
    }
  }, [activeServer?.jwt, activeServer?.serverUrl, refreshChannels])

  const switchServer = React.useCallback(
    async (serverId: string) => {
      const server = servers.find((s) => s.id === serverId)
      if (!server) return

      const full = await fetchServerToken(serverId)
      if (full) {
        setActiveServer(full)
        setActiveChannel(null)
      }
    },
    [servers, fetchServerToken]
  )

  const addServer = React.useCallback(
    async (data: {
      serverUrl: string
      serverName: string
      serverIcon?: string
      serverUsername: string
      jwt: string
    }) => {
      setIsMutating(true)
      try {
        const response = await fetch("/api/servers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })

        if (!response.ok) {
          const err = await response.json().catch(() => null)
          setIsMutating(false)
          return { error: err?.error || "Failed to add server" }
        }

        const result = await response.json()
        await refreshServers()

        const full = await fetchServerToken(result.server.id)
        if (full) {
          setActiveServer(full)
          setActiveChannel(null)
        }

        setIsMutating(false)
        return {}
      } catch {
        setIsMutating(false)
        return { error: "Failed to add server" }
      }
    },
    [refreshServers, fetchServerToken]
  )

  const removeServer = React.useCallback(
    async (serverId: string) => {
      setIsMutating(true)
      try {
        const response = await fetch(`/api/servers/${serverId}`, {
          method: "DELETE",
        })

        if (!response.ok) {
          setIsMutating(false)
          return { error: "Failed to remove server" }
        }

        if (activeServer?.id === serverId) {
          setActiveServer(null)
          setActiveChannel(null)
          setChannels([])
          setCategories([])
        }

        await refreshServers()
        setIsMutating(false)
        return {}
      } catch {
        setIsMutating(false)
        return { error: "Failed to remove server" }
      }
    },
    [activeServer?.id, refreshServers]
  )

  const value = React.useMemo<ServerContextValue>(
    () => ({
      servers,
      activeServer,
      activeChannel,
      channels,
      categories,
      isLoading,
      isMutating,
      switchServer,
      addServer,
      removeServer,
      setActiveChannel,
      refreshChannels,
      refreshServers,
    }),
    [
      servers,
      activeServer,
      activeChannel,
      channels,
      categories,
      isLoading,
      isMutating,
      switchServer,
      addServer,
      removeServer,
      refreshChannels,
      refreshServers,
    ]
  )

  return (
    <ServerContext.Provider value={value}>{children}</ServerContext.Provider>
  )
}

export { ServerProvider, useServers }
