import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export const POST = async (req: Request) => {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    const { serverUrl, action, username, email, password, login } = body ?? {}

    if (!serverUrl || !action) {
      return NextResponse.json(
        { error: "serverUrl and action are required" },
        { status: 400 }
      )
    }

    const normalizedUrl = serverUrl.replace(/\/+$/, "")

    if (action === "register") {
      if (!username || !email || !password) {
        return NextResponse.json(
          { error: "username, email, and password are required" },
          { status: 400 }
        )
      }

      const response = await fetch(`${normalizedUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        return NextResponse.json(
          { error: data?.error || "Registration failed" },
          { status: response.status }
        )
      }

      return NextResponse.json(data)
    }

    if (action === "login") {
      if (!login || !password) {
        return NextResponse.json(
          { error: "login and password are required" },
          { status: 400 }
        )
      }

      const response = await fetch(`${normalizedUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        return NextResponse.json(
          { error: data?.error || "Login failed" },
          { status: response.status }
        )
      }

      return NextResponse.json(data)
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
