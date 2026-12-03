ALTER TYPE "UserRole" ADD VALUE 'MEMBER';

ALTER TABLE "users"
  ALTER COLUMN "role" DROP DEFAULT,
  ALTER COLUMN "isActive" SET DEFAULT false,
  ADD COLUMN "approvedAt" TIMESTAMP(3),
  ADD COLUMN "authVersion" INTEGER NOT NULL DEFAULT 0;

UPDATE "users" SET "approvedAt" = "createdAt" WHERE "isActive" = true;

CREATE TABLE "password_reset_requests" (
  "userId" UUID NOT NULL PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "tokenHash" TEXT,
  "expiresAt" TIMESTAMP(3),
  "usedAt" TIMESTAMP(3)
);
