import "dotenv/config";

export const config = {
  port: parseInt(process.env.PORT || "4000", 10),
  mongodbUri:
    process.env.MONGODB_URI || "mongodb://localhost:27017/opencom-server",
  jwtSecret: process.env.JWT_SECRET || "opencom-dev-secret",
  meilisearchUrl: process.env.MEILISEARCH_URL || "http://localhost:7700",
  meilisearchApiKey: process.env.MEILISEARCH_API_KEY || "",
} as const;
