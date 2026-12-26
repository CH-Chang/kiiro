ALTER TABLE "memberships" ADD COLUMN "accepted" INTEGER NOT NULL DEFAULT 1;
UPDATE "memberships" SET "accepted" = 0 WHERE "role" <> 'owner' AND "userId" IN (SELECT "id" FROM "users" WHERE "googleSubject" IS NULL);
CREATE TABLE IF NOT EXISTS "accountSecurity" ("userId" TEXT PRIMARY KEY NOT NULL, "signedOutAt" DOUBLE PRECISION NOT NULL DEFAULT 0, "totpSecret" TEXT, "totpStep" DOUBLE PRECISION NOT NULL DEFAULT 0, "attempts" DOUBLE PRECISION NOT NULL DEFAULT 0, "attemptsSince" DOUBLE PRECISION NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS "recoveryCodes" ("id" TEXT PRIMARY KEY NOT NULL, "userId" TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS "recoveryCodes_userId" ON "recoveryCodes" ("userId");
CREATE TABLE IF NOT EXISTS "passkeys" ("id" TEXT PRIMARY KEY NOT NULL, "userId" TEXT NOT NULL, "rpId" TEXT NOT NULL, "publicKey" TEXT NOT NULL, "counter" DOUBLE PRECISION NOT NULL, "name" TEXT NOT NULL, "createdAt" DOUBLE PRECISION NOT NULL);
CREATE INDEX IF NOT EXISTS "passkeys_userId" ON "passkeys" ("userId");
