CREATE TABLE "login_events" (
  "id" SERIAL PRIMARY KEY,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "signedInAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "login_events_signedInAt_id_idx" ON "login_events" ("signedInAt", "id");
CREATE INDEX "login_events_userId_idx" ON "login_events" ("userId");
