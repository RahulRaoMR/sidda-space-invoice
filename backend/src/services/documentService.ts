import { Prisma, type SalesDocument } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/httpError.js";
import { calculateTotals, type QuoteInput, type QuoteItem } from "../validation/documentSchemas.js";

function serialize(row: SalesDocument) {
  const { id, sequence, kind, status, customer, address, project, date, notes, sourceId, gstTreatment } = row;
  const prefix = kind === "invoice" ? "INV" : "QT";
  const items = row.items as QuoteItem[];
  const taxRate = Number(row.taxRate);
  return {
    id, number: `${prefix}-${String(sequence).padStart(5, "0")}`, kind, status,
    customer, customerContact: row.customerContact, customerPhone: row.customerPhone, customerGstin: row.customerGstin,
    reference: row.reference, includeStamp: row.includeStamp, address, project, date: date.toISOString().slice(0, 10),
    notes, taxRate, gstTreatment, items, ...calculateTotals(items, taxRate, gstTreatment), sourceId,
  };
}

function quotationData(input: QuoteInput) {
  calculateTotals(input.items, input.taxRate, input.gstTreatment);
  return { ...input, date: new Date(input.date + "T00:00:00Z") };
}

// Lock the source before changing it so conversion always snapshots the final editable version.
async function lockDocument(tx: Prisma.TransactionClient, ownerId: string, id: string) {
  const locked = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM sales_documents WHERE id = ${id}::uuid AND "ownerId" = ${ownerId}::uuid FOR UPDATE
  `;
  if (!locked.length) throw new HttpError(404, "Document not found.");
  return tx.salesDocument.findUniqueOrThrow({ where: { id } });
}

export async function listDocuments(ownerId: string) {
  const rows = await prisma.salesDocument.findMany({ where: { ownerId }, orderBy: { sequence: "desc" } });
  return rows.map(serialize);
}

export async function createQuotation(ownerId: string, input: QuoteInput) {
  const row = await prisma.salesDocument.create({
    data: { ...quotationData(input), ownerId, kind: "quotation", status: "draft" },
  });
  return serialize(row);
}

export async function editQuotation(ownerId: string, id: string, input: QuoteInput) {
  return prisma.$transaction(async tx => {
    const row = await lockDocument(tx, ownerId, id);
    if (row.kind !== "quotation" || row.status === "invoiced") {
      throw new HttpError(409, "Only quotations that have not been invoiced can be edited.");
    }
    const gstTreatment = input.gstTreatment === undefined ? row.gstTreatment : input.gstTreatment;
    const data = quotationData({ ...input, gstTreatment });
    return serialize(await tx.salesDocument.update({ where: { id }, data }));
  });
}

export async function convertQuotation(ownerId: string, id: string) {
  return prisma.$transaction(async tx => {
    const quote = await lockDocument(tx, ownerId, id);
    if (quote.kind !== "quotation") throw new HttpError(409, "Select a quotation to create an invoice.");
    const existing = await tx.salesDocument.findUnique({ where: { sourceId: id } });
    if (existing) return serialize(existing);
    const { customer, customerGstin, customerContact, customerPhone, reference, address, project, notes, taxRate, gstTreatment } = quote;
    const issueDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(new Date());
    const invoice = await tx.salesDocument.create({
      data: {
        ownerId, kind: "invoice", status: "unpaid", sourceId: id, customer, address, project,
        customerGstin, customerContact, customerPhone, reference, notes, taxRate, gstTreatment,
        items: quote.items as Prisma.InputJsonArray, date: new Date(issueDate + "T00:00:00Z"),
      },
    });
    await tx.salesDocument.update({ where: { id }, data: { status: "invoiced" } });
    return serialize(invoice);
  });
}

export async function changeStatus(ownerId: string, id: string, status: string) {
  return prisma.$transaction(async tx => {
    const document = await lockDocument(tx, ownerId, id);
    const valid = document.kind === "invoice"
      ? ["unpaid", "paid"].includes(status)
      : document.status !== "invoiced" && ["draft", "sent", "accepted"].includes(status);
    if (!valid) throw new HttpError(409, "This status is unavailable for this document.");
    return serialize(await tx.salesDocument.update({ where: { id }, data: { status } }));
  });
}

