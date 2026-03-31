import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getConnectedServers, addConnectedServer } from "@/lib/servers"

export const GET = async () => {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const servers = await getConnectedServers(session.user.id)
    return NextResponse.json({ servers })
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export const POST = async (req: Request) => {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    const { serverUrl, serverName, serverIcon, serverUsername, jwt } = body ?? {}

    if (!serverUrl || !jwt) {
      return NextResponse.json(
        { error: "serverUrl and jwt are required" },
        { status: 400 }
      )
    }

    const server = await addConnectedServer(session.user.id, {
      serverUrl,
      serverName: serverName || "Unknown Server",
      serverIcon,
      serverUsername: serverUsername || "",
      jwt,
    })

    return NextResponse.json({ server }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
