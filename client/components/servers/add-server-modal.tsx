"use client"

import * as React from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useServers } from "@/components/providers/server-provider"

type Step = "domain" | "auth"
type AuthMode = "login" | "register"

interface ServerInfo {
  serverUrl: string
  name: string
  description: string
  iconUrl?: string
  registrationEnabled: boolean
  loginEnabled: boolean
}

const AddServerModal = ({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) => {
  const { addServer } = useServers()
  const [step, setStep] = React.useState<Step>("domain")
  const [serverUrl, setServerUrl] = React.useState("")
  const [serverInfo, setServerInfo] = React.useState<ServerInfo | null>(null)
  const [authMode, setAuthMode] = React.useState<AuthMode>("login")
  const [isProbing, setIsProbing] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState("")

  const [loginField, setLoginField] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [username, setUsername] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [registerPassword, setRegisterPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")

  const reset = () => {
    setStep("domain")
    setServerUrl("")
    setServerInfo(null)
    setAuthMode("login")
    setError("")
    setLoginField("")
    setPassword("")
    setUsername("")
    setEmail("")
    setRegisterPassword("")
    setConfirmPassword("")
    setIsProbing(false)
    setIsSubmitting(false)
  }

  const handleClose = (open: boolean) => {
    if (!open) reset()
    onOpenChange(open)
  }

  const handleProbe = async () => {
    if (!serverUrl.trim()) {
      setError("Please enter a server URL")
      return
    }

    setIsProbing(true)
    setError("")

    try {
      const response = await fetch("/api/servers/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serverUrl: serverUrl.trim() }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Could not reach server")
        setIsProbing(false)
        return
      }

      setServerInfo(data)
      setStep("auth")
    } catch {
      setError("Failed to connect to server")
    }

    setIsProbing(false)
  }

  const handleLogin = async () => {
    if (!loginField.trim() || !password) {
      setError("All fields are required")
      return
    }

    setIsSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/servers/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serverUrl: serverInfo!.serverUrl,
          action: "login",
          login: loginField.trim(),
          password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Login failed")
        setIsSubmitting(false)
        return
      }

      const result = await addServer({
        serverUrl: serverInfo!.serverUrl,
        serverName: serverInfo!.name,
        serverIcon: serverInfo!.iconUrl,
        serverUsername: data.user?.username ?? loginField.trim(),
        jwt: data.token,
      })

      if (result.error) {
        setError(result.error)
        setIsSubmitting(false)
        return
      }

      toast.success(`Connected to ${serverInfo!.name}`)
      handleClose(false)
    } catch {
      setError("Login failed")
    }

    setIsSubmitting(false)
  }

  const handleRegister = async () => {
    if (!username.trim() || !email.trim() || !registerPassword) {
      setError("All fields are required")
      return
    }

    if (registerPassword !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    if (registerPassword.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    setIsSubmitting(true)
    setError("")

    try {
      const response = await fetch("/api/servers/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serverUrl: serverInfo!.serverUrl,
          action: "register",
          username: username.trim(),
          email: email.trim(),
          password: registerPassword,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || "Registration failed")
        setIsSubmitting(false)
        return
      }

      const result = await addServer({
        serverUrl: serverInfo!.serverUrl,
        serverName: serverInfo!.name,
        serverIcon: serverInfo!.iconUrl,
        serverUsername: data.user?.username ?? username.trim(),
        jwt: data.token,
      })

      if (result.error) {
        setError(result.error)
        setIsSubmitting(false)
        return
      }

      toast.success(`Registered and connected to ${serverInfo!.name}`)
      handleClose(false)
    } catch {
      setError("Registration failed")
    }

    setIsSubmitting(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {step === "domain" && (
          <>
            <DialogHeader>
              <DialogTitle>Add a server</DialogTitle>
              <DialogDescription>
                Enter the URL of an Opencom server to connect to it.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3">
              <div className="grid gap-2">
                <Label htmlFor="server-url">Server URL</Label>
                <Input
                  id="server-url"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="opencomserver.skxv.dev"
                  disabled={isProbing}
                  onKeyDown={(e) => e.key === "Enter" && handleProbe()}
                />
              </div>
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={isProbing}
              >
                Cancel
              </Button>
              <Button
                onClick={handleProbe}
                disabled={isProbing || !serverUrl.trim()}
              >
                {isProbing ? "Connecting..." : "Connect"}
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "auth" && serverInfo && (
          <>
            <DialogHeader>
              <DialogTitle>{serverInfo.name}</DialogTitle>
              <DialogDescription>
                {serverInfo.description || "Log in or create an account to join this server."}
              </DialogDescription>
            </DialogHeader>

            {serverInfo.registrationEnabled && serverInfo.loginEnabled && (
              <div className="flex gap-1 rounded-lg bg-muted p-1">
                <button
                  className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    authMode === "login"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => {
                    setAuthMode("login")
                    setError("")
                  }}
                >
                  Log in
                </button>
                <button
                  className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    authMode === "register"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  onClick={() => {
                    setAuthMode("register")
                    setError("")
                  }}
                >
                  Register
                </button>
              </div>
            )}

            {authMode === "login" && (
              <div className="grid gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="login-field">Username or email</Label>
                  <Input
                    id="login-field"
                    value={loginField}
                    onChange={(e) => setLoginField(e.target.value)}
                    placeholder="username or email"
                    disabled={isSubmitting}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    disabled={isSubmitting}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  />
                </div>
              </div>
            )}

            {authMode === "register" && (
              <div className="grid gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="reg-username">Username</Label>
                  <Input
                    id="reg-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="username"
                    disabled={isSubmitting}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={isSubmitting}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    disabled={isSubmitting}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="reg-confirm">Confirm password</Label>
                  <Input
                    id="reg-confirm"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    disabled={isSubmitting}
                    onKeyDown={(e) => e.key === "Enter" && handleRegister()}
                  />
                </div>
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setStep("domain")
                  setError("")
                }}
                disabled={isSubmitting}
              >
                Back
              </Button>
              <Button
                onClick={authMode === "login" ? handleLogin : handleRegister}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Please wait..."
                  : authMode === "login"
                    ? "Log in"
                    : "Register"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export { AddServerModal }
