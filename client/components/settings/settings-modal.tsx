'use client'

import * as React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Cancel01Icon,
  Edit02Icon,
  InformationCircleIcon,
  UserGroupIcon,
  HashtagIcon,
  SecurityCheckIcon,
  UserAccountIcon,
} from '@hugeicons/core-free-icons'

import { cn } from '@/lib/utils'
import { siteConfig } from '@/config'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from '@/components/ui/dialog'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { useUser } from '@/hooks/use-user'
import { useServers } from '@/components/providers/server-provider'
import { useSettings } from './settings-context'
import { AccountPage } from './pages/account-page'
import { AppearancePage } from './pages/appearance-page'
import { ConnectionsPage } from './pages/connections-page'
import { NotificationsPage } from './pages/notifications-page'
import { ServerGeneralPage } from './pages/server-general-page'
import { ServerChannelsPage } from './pages/server-channels-page'
import { ServerRolesPage } from './pages/server-roles-page'
import { ServerMembersPage } from './pages/server-members-page'
import { ServerBansPage } from './pages/server-bans-page'
import { PlaceholderPage } from './pages/placeholder-page'

const pageComponents: Record<string, React.ReactNode> = {
  account: <AccountPage />,
  appearance: <AppearancePage />,
  connections: <ConnectionsPage />,
  notifications: <NotificationsPage />,
  'server-general': <ServerGeneralPage />,
  'server-channels': <ServerChannelsPage />,
  'server-roles': <ServerRolesPage />,
  'server-members': <ServerMembersPage />,
  'server-bans': <ServerBansPage />,
}

const serverSections = [
  {
    label: 'Server',
    items: [
      { id: 'server-general', label: 'General', icon: InformationCircleIcon },
      { id: 'server-channels', label: 'Channels', icon: HashtagIcon },
      { id: 'server-roles', label: 'Roles', icon: SecurityCheckIcon },
      { id: 'server-members', label: 'Members', icon: UserGroupIcon },
      { id: 'server-bans', label: 'Bans', icon: UserAccountIcon },
    ],
  },
]

const getPageTitle = ({
  pageId,
  scope,
}: {
  pageId: string
  scope: 'account' | 'server'
}): string => {
  const sections = scope === 'server' ? serverSections : siteConfig.dashboard.settings

  for (const section of sections) {
    const item = section.items.find((i) => i.id === pageId)
    if (item) return item.label
  }
  return pageId
}

const SettingsModal = () => {
  const { isOpen, close, activePage, setActivePage, scope } = useSettings()
  const { name, email, image, initials } = useUser()
  const { activeServer } = useServers()
  const sections = scope === 'server' ? serverSections : siteConfig.dashboard.settings
  const mobileItems = React.useMemo(
    () => sections.flatMap((section) => section.items),
    [sections]
  )
  const title = getPageTitle({ pageId: activePage, scope })

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogPortal>
        <DialogOverlay className="data-closed:animate-none" />
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className="fixed top-1/2 left-1/2 z-50 w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[var(--settings-shell-radius)] text-sm ring-1 ring-foreground/10 outline-none sm:max-w-3xl md:max-w-4xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
          style={
            {
              '--settings-chrome': 'color-mix(in oklch, var(--background) 95%, var(--foreground))',
              '--settings-shell-radius': '1.5rem',
              '--settings-shell-pad': '0.5rem',
              '--settings-inner-radius': 'calc(var(--settings-shell-radius) - var(--settings-shell-pad))',
            } as React.CSSProperties
          }
        >
          <div
            className="grid h-[min(80vh,680px)] min-h-0 grid-cols-1 sm:grid-cols-[240px_1fr]"
            style={{ background: 'var(--settings-chrome)' }}
          >
            <aside className="hidden min-h-0 flex-col sm:flex">
              <div className="flex items-center gap-2.5 p-4">
                {scope === 'account' ? (
                  <>
                    <Avatar className="size-9">
                      <AvatarImage src={image} alt={name} />
                      <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{name}</p>
                      <p className="truncate text-xs text-muted-foreground">{email}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-xs font-semibold">
                      {activeServer?.serverName?.slice(0, 2).toUpperCase() || 'SV'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {activeServer?.serverName ?? 'Server'}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Server settings
                      </p>
                    </div>
                  </>
                )}
                <Button
                  variant="outline"
                  size="icon-xs"
                  aria-label={scope === 'account' ? 'Edit profile' : 'Edit server'}
                  onClick={() =>
                    setActivePage(scope === 'account' ? 'account' : 'server-general')
                  }
                >
                  <HugeiconsIcon icon={Edit02Icon} size={12} />
                </Button>
              </div>

              <ScrollArea className="min-h-0 flex-1">
                <nav className="flex flex-col gap-4 p-3">
                  {sections.map((section) => (
                    <div key={section.label ?? 'default'} className="flex flex-col gap-0.5">
                      {section.label && (
                        <p className="mb-1 px-2 text-[11px] font-medium text-muted-foreground">
                          {section.label}
                        </p>
                      )}
                      {section.items.map((item) => {
                        const isActive = activePage === item.id
                        return (
                          <button
                            key={item.id}
                            onClick={() => setActivePage(item.id)}
                            className={cn(
                              'flex h-8 items-center gap-2.5 rounded-lg px-2 text-left text-sm transition-colors duration-75',
                              isActive
                                ? 'bg-primary/10 font-medium text-primary'
                                : 'text-foreground hover:bg-accent active:bg-accent/80',
                            )}
                          >
                            <HugeiconsIcon
                              icon={item.icon}
                              size={16}
                              className={cn(
                                'shrink-0',
                                isActive ? 'text-primary' : 'text-muted-foreground',
                              )}
                            />
                            <span className="truncate">{item.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </nav>
              </ScrollArea>
            </aside>

            <div className="flex min-h-0 flex-col p-[var(--settings-shell-pad)] sm:pl-0">
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[var(--settings-inner-radius)] border bg-background">
                <div className="flex shrink-0 items-center justify-between border-b px-5 py-3">
                  <DialogTitle className="text-base font-medium">{title}</DialogTitle>
                  <DialogPrimitive.Close
                    render={<Button variant="ghost" size="icon-sm" aria-label="Close" />}
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} />
                  </DialogPrimitive.Close>
                </div>

                <div className="border-b p-3 sm:hidden">
                  <div className="flex gap-1 overflow-x-auto">
                    {mobileItems.map((item) => {
                      const isActive = activePage === item.id
                      return (
                        <button
                          key={item.id}
                          onClick={() => setActivePage(item.id)}
                          className={cn(
                            'shrink-0 rounded-md px-2.5 py-1.5 text-xs transition-colors',
                            isActive
                              ? 'bg-primary/10 font-medium text-primary'
                              : 'text-muted-foreground hover:bg-muted',
                          )}
                        >
                          {item.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <ScrollArea className="min-h-0 flex-1">
                  <div className="p-5">
                    {pageComponents[activePage] ?? <PlaceholderPage title={title} />}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  )
}

export { SettingsModal }
