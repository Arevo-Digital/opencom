'use client'

import * as React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowDown01Icon,
  PlusSignIcon,
  Settings01Icon,
  Logout03Icon,
  HashtagIcon,
  FolderLibraryIcon,
} from '@hugeicons/core-free-icons'
import { toast } from 'sonner'

import { cn } from '@/lib/utils'
import { siteConfig } from '@/config'
import { useServers, type ServerChannel, type ServerCategory } from '@/components/providers/server-provider'
import { useSettings } from '@/components/settings'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useSidebar } from './shell-context'

const SIDEBAR_WIDTH = 240

const ShellSidebar = ({ children }: { children?: React.ReactNode }) => {
  const { isPanelOpen, isMobileSidebarOpen, setMobileSidebarOpen } = useSidebar()
  const { activeServer } = useServers()

  if (!activeServer) {
    return (
      <>
        <aside
          className="sticky top-0 z-40 hidden h-dvh transition-[width] duration-300 md:block"
          style={{ width: isPanelOpen ? SIDEBAR_WIDTH : 0 }}
        >
          <div
            className={cn(
              'relative size-full overflow-hidden py-2 transition-all duration-300',
              isPanelOpen
                ? 'scale-100 opacity-100 translate-x-0 blur-none'
                : 'origin-left scale-95 opacity-0 translate-x-6 blur-sm',
            )}
          >
            <div
              className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-l-xl bg-[var(--shell-panel)]"
              style={{ width: SIDEBAR_WIDTH }}
            >
              <p className="px-6 text-center text-sm text-muted-foreground">
                Select a server from the sidebar or add a new one to get started.
              </p>
            </div>
          </div>
        </aside>

        <Sheet open={isMobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
          <SheetContent side="left" className="w-[min(86vw,400px)] gap-0 border-r-0 bg-transparent p-0 shadow-none md:hidden" showCloseButton={false}>
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex h-full items-center justify-center bg-[var(--shell-panel)] rounded-r-[1.7rem] p-6">
              <p className="text-center text-sm text-muted-foreground">
                Select a server to get started.
              </p>
            </div>
          </SheetContent>
        </Sheet>
      </>
    )
  }

  return (
    <>
      <aside
        className="sticky top-0 z-40 hidden h-dvh transition-[width] duration-300 md:block"
        style={{ width: isPanelOpen ? SIDEBAR_WIDTH : 0 }}
        data-panel-state={isPanelOpen ? 'expanded' : 'collapsed'}
      >
        <div
          className={cn(
            'relative size-full overflow-hidden py-2 transition-all duration-300',
            isPanelOpen
              ? 'scale-100 opacity-100 translate-x-0 blur-none'
              : 'origin-left scale-95 opacity-0 translate-x-6 blur-sm',
          )}
        >
          <div
            className="relative flex h-full flex-col overflow-hidden rounded-l-xl bg-[var(--shell-panel)]"
            style={{ width: SIDEBAR_WIDTH }}
          >
            <div className="shrink-0 p-3">
              <ServerDropdown />
            </div>

            <ScrollArea className="min-h-0 flex-1">
              <div className="flex flex-col gap-1 px-3 pb-3">
                <ChannelList />
              </div>
            </ScrollArea>
          </div>
        </div>
      </aside>

      <Sheet open={isMobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent
          side="left"
          className="w-[min(86vw,400px)] gap-0 border-r-0 bg-transparent p-0 shadow-none md:hidden"
          showCloseButton={false}
        >
          <SheetTitle className="sr-only">Server navigation</SheetTitle>
          <div
            className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-r-[1.7rem]"
            style={{
              background: 'color-mix(in oklch, var(--background) 94%, var(--foreground) 4%)',
            }}
          >
            <div className="shrink-0 border-b border-black/5 p-3">
              <ServerDropdown />
            </div>

            <ScrollArea className="min-h-0 flex-1">
              <div className="flex flex-col gap-1 px-3 py-3">
                <ChannelList />
              </div>
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

const ChannelGlyph = ({ type, isActive }: { type: ServerChannel['type']; isActive: boolean }) => {
  return (
    <span
      className={cn(
        'inline-flex w-5 shrink-0 items-center justify-center text-[11px] font-semibold uppercase',
        isActive ? 'text-primary' : 'text-muted-foreground',
      )}
      aria-hidden="true"
    >
      {type === 'voice' ? 'vc' : '#'}
    </span>
  )
}

const ServerDropdown = () => {
  const { activeServer, removeServer } = useServers()
  const { openServer } = useSettings()
  const [showCreateChannel, setShowCreateChannel] = React.useState(false)
  const [showCreateCategory, setShowCreateCategory] = React.useState(false)

  if (!activeServer) return null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button className="flex min-w-0 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-accent" />
          }
        >
          <span className="flex-1 truncate text-sm font-medium text-foreground">
            {activeServer.serverName}
          </span>
          <HugeiconsIcon icon={ArrowDown01Icon} size={16} className="text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => openServer('server-general')}>
              <HugeiconsIcon icon={Settings01Icon} size={16} className="text-muted-foreground" />
              Server Settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setShowCreateChannel(true)}>
            <HugeiconsIcon icon={PlusSignIcon} size={16} className="text-muted-foreground" />
            Create Channel
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setShowCreateCategory(true)}>
            <HugeiconsIcon icon={FolderLibraryIcon} size={16} className="text-muted-foreground" />
            Create Category
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={async () => {
              if (!activeServer) return
              const result = await removeServer(activeServer.id)
              if (result.error) toast.error(result.error)
              else toast.success('Disconnected from server')
            }}
            className="text-destructive"
          >
            <HugeiconsIcon icon={Logout03Icon} size={16} />
            Leave Server
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CreateChannelDialog
        open={showCreateChannel}
        onOpenChange={setShowCreateChannel}
      />
      <CreateCategoryDialog
        open={showCreateCategory}
        onOpenChange={setShowCreateCategory}
      />
    </>
  )
}

const ChannelList = () => {
  const { channels, categories, activeChannel, setActiveChannel } = useServers()

  const uncategorized = channels.filter((c) => !c.categoryId)
  const grouped = categories
    .sort((a, b) => a.position - b.position)
    .map((cat) => ({
      category: cat,
      channels: channels
        .filter((c) => c.categoryId === cat._id)
        .sort((a, b) => a.position - b.position),
    }))

  return (
    <>
      {uncategorized
        .sort((a, b) => a.position - b.position)
        .map((channel) => (
          <ChannelButton
            key={channel._id}
            channel={channel}
            isActive={activeChannel?._id === channel._id}
            onClick={() => setActiveChannel(channel)}
          />
        ))}

      {grouped.map(({ category, channels: catChannels }) => (
        <div key={category._id} className="mt-3">
          <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {category.name}
          </p>
          {catChannels.map((channel) => (
            <ChannelButton
              key={channel._id}
              channel={channel}
              isActive={activeChannel?._id === channel._id}
              onClick={() => setActiveChannel(channel)}
            />
          ))}
          {catChannels.length === 0 && (
            <p className="px-2 py-1 text-xs text-muted-foreground/60">
              No channels
            </p>
          )}
        </div>
      ))}

      {channels.length === 0 && categories.length === 0 && (
        <p className="px-2 py-4 text-center text-sm text-muted-foreground">
          No channels yet
        </p>
      )}
    </>
  )
}

const ChannelButton = ({
  channel,
  isActive,
  onClick,
}: {
  channel: ServerChannel
  isActive: boolean
  onClick: () => void
}) => {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-sm transition-colors duration-75',
        isActive
          ? 'bg-primary/10 font-medium text-primary'
          : 'text-foreground hover:bg-accent active:bg-accent/80',
      )}
    >
      <ChannelGlyph type={channel.type} isActive={isActive} />
      <span className="truncate">{channel.name}</span>
    </button>
  )
}

const CreateChannelDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  const { activeServer, refreshChannels } = useServers()
  const [name, setName] = React.useState('')
  const [type, setType] = React.useState<ServerChannel['type']>('text')
  const [isCreating, setIsCreating] = React.useState(false)

  const handleCreate = async () => {
    if (!name.trim() || !activeServer?.jwt) return

    setIsCreating(true)
    try {
      const response = await fetch(`${activeServer.serverUrl}/api/channels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeServer.jwt}`,
        },
        body: JSON.stringify({ name: name.trim(), type }),
      })

      if (response.ok) {
        toast.success('Channel created')
        await refreshChannels()
        setName('')
        setType('text')
        onOpenChange(false)
      } else {
        const data = await response.json().catch(() => null)
        toast.error(data?.error || 'Failed to create channel')
      }
    } catch {
      toast.error('Failed to create channel')
    }
    setIsCreating(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Channel</DialogTitle>
          <DialogDescription>Create a new text or voice channel.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="channel-type">Channel type</Label>
            <Select value={type} onValueChange={(value) => setType(value as ServerChannel['type'])}>
              <SelectTrigger id="channel-type" className="w-full">
                <SelectValue placeholder="Select a channel type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">Text channel</SelectItem>
                <SelectItem value="voice">Voice channel</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="channel-name">Channel name</Label>
            <Input
              id="channel-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={type === 'voice' ? 'standup' : 'general'}
              disabled={isCreating}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isCreating}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={isCreating || !name.trim()}>
            {isCreating ? 'Creating...' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const CreateCategoryDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  const { activeServer, refreshChannels } = useServers()
  const [name, setName] = React.useState('')
  const [isCreating, setIsCreating] = React.useState(false)

  const handleCreate = async () => {
    if (!name.trim() || !activeServer?.jwt) return

    setIsCreating(true)
    try {
      const response = await fetch(`${activeServer.serverUrl}/api/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeServer.jwt}`,
        },
        body: JSON.stringify({ name: name.trim() }),
      })

      if (response.ok) {
        toast.success('Category created')
        await refreshChannels()
        setName('')
        onOpenChange(false)
      } else {
        const data = await response.json().catch(() => null)
        toast.error(data?.error || 'Failed to create category')
      }
    } catch {
      toast.error('Failed to create category')
    }
    setIsCreating(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Category</DialogTitle>
          <DialogDescription>Create a channel category to organize your channels.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="category-name">Category name</Label>
            <Input
              id="category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="General"
              disabled={isCreating}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isCreating}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={isCreating || !name.trim()}>
            {isCreating ? 'Creating...' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { ShellSidebar }
