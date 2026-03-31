import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

export const POST = async (req: Request) => {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    let { serverUrl } = body ?? {}

    if (!serverUrl) {
      return NextResponse.json(
        { error: "serverUrl is required" },
        { status: 400 }
      )
    }

    if (!serverUrl.startsWith("http://") && !serverUrl.startsWith("https://")) {
      serverUrl = `https://${serverUrl}`
    }

    serverUrl = serverUrl.replace(/\/+$/, "")

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)

    try {
      const response = await fetch(`${serverUrl}/api/server/info`, {
        signal: controller.signal,
      })

      clearTimeout(timeout)

      if (!response.ok) {
        return NextResponse.json(
          { error: "Server returned an error" },
          { status: 502 }
        )
      }

      const data = await response.json()

      return NextResponse.json({
        serverUrl,
        name: data.name,
        description: data.description,
        iconUrl: data.iconUrl,
        registrationEnabled: data.registrationEnabled,
        loginEnabled: data.loginEnabled,
      })
    } catch {
      clearTimeout(timeout)
      return NextResponse.json(
        { error: "Could not reach server. Check the URL and try again." },
        { status: 502 }
      )
    }
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
