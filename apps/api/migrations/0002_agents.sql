CREATE TABLE IF NOT EXISTS "agentGrants" ("id" TEXT PRIMARY KEY NOT NULL, "userId" TEXT NOT NULL, "name" TEXT NOT NULL, "createdAt" DOUBLE PRECISION NOT NULL, "code" TEXT UNIQUE);
CREATE INDEX IF NOT EXISTS "agentGrants_userId" ON "agentGrants" ("userId");
