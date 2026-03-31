import { ObjectId, type WithId, type Document } from "mongodb"
import { getDb } from "@/lib/mongodb"

export interface ConnectedServerDocument {
  userId: ObjectId
  serverUrl: string
  serverName: string
  serverIcon?: string
  serverUsername: string
  jwt: string
  joinedAt: Date
}

export interface ConnectedServer {
  id: string
  serverUrl: string
  serverName: string
  serverIcon?: string
  serverUsername: string
  joinedAt: Date
}

const getCollection = async () => {
  const db = await getDb()
  return db.collection<ConnectedServerDocument>("connected_servers")
}

export const ensureServerIndexes = async () => {
  const collection = await getCollection()
  await collection.createIndex({ userId: 1 })
}

export const getConnectedServers = async (
  userId: string
): Promise<ConnectedServer[]> => {
  const collection = await getCollection()
  const docs = await collection
    .find({ userId: new ObjectId(userId) })
    .sort({ joinedAt: 1 })
    .toArray()

  return docs.map(serializeServer)
}

export const getConnectedServerWithToken = async (
  userId: string,
  serverId: string
) => {
  const collection = await getCollection()
  const doc = await collection.findOne({
    _id: new ObjectId(serverId),
    userId: new ObjectId(userId),
  })

  if (!doc) return null

  return {
    ...serializeServer(doc),
    jwt: doc.jwt,
  }
}

export const addConnectedServer = async (
  userId: string,
  data: {
    serverUrl: string
    serverName: string
    serverIcon?: string
    serverUsername: string
    jwt: string
  }
): Promise<ConnectedServer> => {
  const collection = await getCollection()

  const result = await collection.insertOne({
    userId: new ObjectId(userId),
    serverUrl: data.serverUrl,
    serverName: data.serverName,
    serverIcon: data.serverIcon,
    serverUsername: data.serverUsername,
    jwt: data.jwt,
    joinedAt: new Date(),
  })

  return {
    id: result.insertedId.toString(),
    serverUrl: data.serverUrl,
    serverName: data.serverName,
    serverIcon: data.serverIcon,
    serverUsername: data.serverUsername,
    joinedAt: new Date(),
  }
}

export const removeConnectedServer = async (
  userId: string,
  serverId: string
): Promise<boolean> => {
  const collection = await getCollection()
  const result = await collection.deleteOne({
    _id: new ObjectId(serverId),
    userId: new ObjectId(userId),
  })
  return result.deletedCount > 0
}

const serializeServer = (
  doc: WithId<ConnectedServerDocument>
): ConnectedServer => ({
  id: doc._id.toString(),
  serverUrl: doc.serverUrl,
  serverName: doc.serverName,
  serverIcon: doc.serverIcon,
  serverUsername: doc.serverUsername ?? "",
  joinedAt: doc.joinedAt,
})
