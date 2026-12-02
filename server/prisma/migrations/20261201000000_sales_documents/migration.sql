CREATE TABLE "sales_documents" (
    "id" UUID PRIMARY KEY,
    "sequence" SERIAL NOT NULL UNIQUE,
    "ownerId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "customer" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "notes" TEXT NOT NULL,
    "taxRate" DECIMAL(5,2) NOT NULL,
    "items" JSONB NOT NULL,
    "sourceId" UUID UNIQUE REFERENCES "sales_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CHECK (("kind" = 'quotation' AND "status" IN ('draft', 'sent', 'accepted', 'invoiced')) OR
           ("kind" = 'invoice' AND "status" IN ('unpaid', 'paid')))
);

CREATE INDEX "sales_documents_ownerId_sequence_idx" ON "sales_documents"("ownerId", "sequence");
