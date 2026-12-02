ALTER TABLE "sales_documents"
    ADD COLUMN "customerGstin" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "customerContact" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "reference" TEXT NOT NULL DEFAULT '',
    ADD COLUMN "includeStamp" BOOLEAN NOT NULL DEFAULT FALSE;
