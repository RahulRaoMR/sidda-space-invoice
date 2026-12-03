CREATE TYPE "GstTreatment" AS ENUM ('CGST_SGST', 'CGST_UTGST', 'IGST');

ALTER TABLE "sales_documents" ADD COLUMN "gstTreatment" "GstTreatment";
