import { Prisma } from "@prisma/client";
import { z } from "zod";
import { calculateGstPaise, gstTreatments, type GstTreatment } from "../utils/gst.js";
import { HttpError } from "../utils/httpError.js";

function decimalField(name: string, max: number, decimals: number) {
  return z.number().min(0).max(max).refine(
    value => new Prisma.Decimal(value).decimalPlaces() <= decimals,
    { message: `${name} supports up to ${decimals} decimal places.` },
  );
}

const itemSchema = z.object({
  description: z.string().trim().min(1, "Enter an item description.").max(4000),
  dimensions: z.string().trim().max(500).default(""),
  accessories: z.string().trim().max(4000).default(""),
  specifications: z.string().trim().max(4000).default(""),
  section: z.string().trim().max(200).default(""),
  unit: z.string().trim().min(1, "Enter a unit for each item.").max(50),
  quantity: decimalField("Quantity", 1_000_000, 3).positive("Enter a positive quantity."),
  rate: decimalField("Rate", 1_000_000_000, 2),
});

export const quoteSchema = z.object({
  customer: z.string().trim().min(1, "Enter a customer name.").max(300),
  customerPhone: z.string().trim().max(80).default(""),
  customerGstin: z.string().trim().max(50).default(""),
  customerContact: z.string().trim().max(300).default(""),
  reference: z.string().trim().max(100).default(""),
  includeStamp: z.boolean().default(false),
  address: z.string().trim().max(2000).default(""),
  project: z.string().trim().max(500).default(""),
  date: z.iso.date(),
  notes: z.string().trim().max(12000).default(""),
  taxRate: decimalField("Tax rate", 100, 2),
  gstTreatment: z.enum(gstTreatments).nullable().optional(),
  items: z.array(itemSchema).min(1, "Add at least one item.").max(500),
});

export type QuoteItem = z.infer<typeof itemSchema>;
export type QuoteInput = z.infer<typeof quoteSchema>;

export const statusSchema = z.object({
  status: z.enum(["draft", "sent", "accepted", "unpaid", "paid"]),
});

export function calculateTotals(items: QuoteItem[], taxRate: number, gstTreatment?: GstTreatment | null) {
  let subtotalPaise = 0n;
  for (const item of items) {
    const ratePaise = BigInt(Math.round(item.rate * 100));
    const thousandths = BigInt(Math.round(item.quantity * 1000));
    subtotalPaise += (ratePaise * thousandths + 500n) / 1000n;
  }
  const basisPoints = Math.round(taxRate * 100);
  const taxPaise = calculateGstPaise(subtotalPaise, basisPoints, gstTreatment);
  const totalPaise = subtotalPaise + taxPaise;
  if (totalPaise > 1_000_000_000_000_000n) {
    throw new HttpError(400, "The document total is too large. Check the quantities and rates.");
  }
  return { subtotal: Number(subtotalPaise) / 100, tax: Number(taxPaise) / 100, total: Number(totalPaise) / 100 };
}

