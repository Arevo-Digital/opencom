"use client"

import * as React from "react"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Logout03Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { siteConfig } from "@/config"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useSettings } from "@/components/settings"
import { useUser } from "@/hooks/use-user"
import { useServers } from "@/components/providers/server-provider"
import { AddServerModal } from "@/components/servers/add-server-modal"

const ShellRail = () => {
  const { servers, activeServer, switchServer } = useServers()
  const [showAddServer, setShowAddServer] = React.useState(false)

  return (
    <TooltipProvider>
      <div className="hidden h-full w-16 flex-col items-center justify-between md:flex">
        <div className="flex flex-col items-center gap-3 p-2">
          <div className="pt-2 pb-1">
            <Link
              href="/"
              className="flex items-center justify-center rounded-lg transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex size-8 items-center justify-center rounded-sm bg-primary">
                <img
                  src={siteConfig.logo.icon}
                  alt={siteConfig.name}
                  className="size-5 invert dark:invert-0"
                />
              </div>
            </Link>
          </div>

          {servers.length > 0 && (
            <div className="mx-auto h-px w-8 bg-border" />
          )}

          <div className="flex flex-col items-center gap-2">
            {servers.map((server) => {
              const isActive = activeServer?.id === server.id
              const initials = server.serverName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()

              return (
                <Tooltip key={server.id}>
                  <TooltipTrigger
                    render={
                      <button
                        onClick={() => switchServer(server.id)}
                        className={cn(
                          "relative flex size-11 items-center justify-center transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isActive
                            ? "rounded-2xl bg-primary text-primary-foreground"
                            : "rounded-[1.5rem] bg-background text-foreground hover:rounded-2xl hover:bg-primary/80 hover:text-primary-foreground"
                        )}
                        aria-label={server.serverName}
                      />
                    }
                  >
                    {server.serverIcon ? (
                      <img
                        src={server.serverIcon}
                        alt={server.serverName}
                        className="size-full rounded-[inherit] object-cover"
                      />
                    ) : (
                      <span className="text-xs font-semibold">{initials}</span>
                    )}
                    {isActive && (
                      <span className="absolute -left-1.5 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-foreground" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    {server.serverName}
                  </TooltipContent>
                </Tooltip>
              )
            })}

            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    onClick={() => setShowAddServer(true)}
                    className="flex size-11 items-center justify-center rounded-[1.5rem] border-2 border-dashed border-muted-foreground/30 text-muted-foreground transition-all duration-150 hover:rounded-2xl hover:border-primary/50 hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Add a server"
                  />
                }
              >
                <HugeiconsIcon icon={PlusSignIcon} size={20} />
              </TooltipTrigger>
              <TooltipContent side="right" sideOffset={8}>
                Add a server
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 py-3">
          <RailUserMenu />
        </div>
      </div>

      <AddServerModal
        open={showAddServer}
        onOpenChange={setShowAddServer}
      />
    </TooltipProvider>
  )
}

const RailUserMenu = () => {
  const { open } = useSettings()
  const { name, email, image, initials } = useUser()
  const settingsSections = siteConfig.dashboard.settings
  const topItems = settingsSections[0]?.items.slice(0, 3) ?? []

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            className="flex size-11 items-center justify-center rounded-lg hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:bg-accent/80"
            aria-label="Account"
          />
        }
      >
        <Avatar className="size-7">
          <AvatarImage src={image} alt={name} />
          <AvatarFallback className="text-xs">{initials}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="right" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">{email}</p>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {topItems.map((item) => (
          <DropdownMenuItem
            key={item.id}
            onClick={() => open(item.id)}
          >
            <HugeiconsIcon icon={item.icon} size={16} className="text-muted-foreground" />
            {item.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => signOut({ callbackUrl: "/" })}
          className="text-destructive"
        >
          <HugeiconsIcon icon={Logout03Icon} size={16} />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { ShellRail }
