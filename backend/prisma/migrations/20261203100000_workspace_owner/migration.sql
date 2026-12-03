ALTER TABLE "users"
  ADD COLUMN "is_owner" BOOLEAN NOT NULL DEFAULT false,
  ADD CONSTRAINT "users_owner_must_be_admin" CHECK (NOT "is_owner" OR "role" = 'ADMIN');

UPDATE "users"
SET "is_owner" = true
WHERE "id" = (
  SELECT "id" FROM "users"
  WHERE "role" = 'ADMIN' AND "isActive" AND "approvedAt" IS NOT NULL
  ORDER BY "approvedAt", "createdAt", "id"
  LIMIT 1
);

CREATE UNIQUE INDEX "users_one_owner" ON "users" ("is_owner") WHERE "is_owner";
