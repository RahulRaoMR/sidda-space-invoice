import { calculateGstPaise, hasSplitGst, type GstTreatment } from "../../../backend/src/utils/gst";

export type { GstTreatment };

export type LineItem = {
  description: string;
  dimensions?: string;
  accessories?: string;
  specifications?: string;
  section: string;
  unit: string;
  quantity: number;
  rate: number;
};
export type Suggestion = Omit<LineItem, "quantity">;

export function detailEntries(text = "") {
  return text.split(/\r?\n/).map(entry => entry.trim()).filter(Boolean);
}

export function detailMarker(index: number) {
  let label = "";
  for (let position = index + 1; position > 0; position = Math.floor((position - 1) / 26)) {
    label = String.fromCharCode(97 + (position - 1) % 26) + label;
  }
  return "(" + label + ")";
}

export type DocumentInput = {
  customer: string;
  customerContact?: string;
  customerPhone?: string;
  customerGstin?: string;
  reference?: string;
  includeStamp?: boolean;
  address: string;
  project: string;
  date: string;
  notes: string;
  taxRate: number;
  gstTreatment?: GstTreatment | null;
  items: LineItem[];
};
export type SalesDocument = DocumentInput & {
  id: string;
  number: string;
  kind: "quotation" | "invoice";
  status: "draft" | "sent" | "accepted" | "invoiced" | "unpaid" | "paid";
  subtotal: number;
  tax: number;
  total: number;
  sourceId: string | null;
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});
export const money = (value: number) => currency.format(value);
export function today() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
function linePaise(item: Pick<LineItem, "quantity" | "rate">) {
  const rate = Math.round(item.rate * 100), quantity = Math.round(item.quantity * 1000);
  if (!Number.isFinite(quantity) || !Number.isFinite(rate)) return 0n;
  return (BigInt(quantity) * BigInt(rate) + 500n) / 1000n;
}
export function lineTotal(item: Pick<LineItem, "quantity" | "rate">) {
  return Number(linePaise(item)) / 100;
}
export function totals(items: LineItem[], taxRate: number, gstTreatment?: GstTreatment | null) {
  const subtotalPaise = items.reduce((sum, item) => sum + linePaise(item), 0n);
  const basisPoints = Number.isFinite(taxRate) ? Math.round(Math.min(100, Math.max(0, taxRate)) * 100) : 0;
  const taxPaise = calculateGstPaise(subtotalPaise, basisPoints, gstTreatment);
  return { subtotal: Number(subtotalPaise) / 100, tax: Number(taxPaise) / 100, total: Number(subtotalPaise + taxPaise) / 100 };
}

export function gstBreakdown(taxRate: number, tax: number, gstTreatment?: GstTreatment | null) {
  if (taxRate > 0 && hasSplitGst(gstTreatment)) {
    const component = { rate: taxRate / 2, amount: tax / 2 };
    return [
      { name: "CGST", ...component },
      { name: gstTreatment === "CGST_UTGST" ? "UTGST" : "SGST", ...component },
    ];
  }
  return [{ name: taxRate > 0 && gstTreatment === "IGST" ? "IGST" : "GST", rate: taxRate, amount: tax }];
}
export function dateLabel(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
export async function documentRequest<T>(path = "", method = "GET", data?: unknown): Promise<T> {
  const response = await fetch("/api/documents" + path, {
    method, credentials: "include", headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  if (response.status === 401) {
    window.location.assign("/login");
    throw new Error("Please sign in again.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "The workspace could not complete this request. Please try again.");
  }
  return response.json();
}
