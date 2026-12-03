BEGIN;

ALTER TABLE "sales_documents"
  ALTER COLUMN "ownerId" DROP NOT NULL,
  DROP CONSTRAINT "sales_documents_ownerId_fkey",
  ADD CONSTRAINT "sales_documents_ownerId_fkey"
    FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "login_events"
  ALTER COLUMN "userId" DROP NOT NULL,
  DROP CONSTRAINT "login_events_userId_fkey",
  ADD CONSTRAINT "login_events_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "workspace_access" (
  "id" INTEGER NOT NULL DEFAULT 1 PRIMARY KEY CHECK ("id" = 1),
  "ownerSetupTokenHash" TEXT,
  "ownerSetupExpiresAt" TIMESTAMPTZ(3)
);

INSERT INTO "workspace_access" ("id") VALUES (1);

COMMIT;
