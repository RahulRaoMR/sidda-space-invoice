export const gstTreatments = ["CGST_SGST", "CGST_UTGST", "IGST"] as const;
export type GstTreatment = typeof gstTreatments[number];

export function hasSplitGst(treatment?: GstTreatment | null) {
  return treatment === "CGST_SGST" || treatment === "CGST_UTGST";
}

export function calculateGstPaise(subtotalPaise: bigint, basisPoints: number, treatment?: GstTreatment | null) {
  const scaledTax = subtotalPaise * BigInt(basisPoints);
  if (hasSplitGst(treatment)) {
    // Round each equal component to the nearest paise before adding them together.
    const component = (scaledTax + 10000n) / 20000n;
    return component * 2n;
  }
  return (scaledTax + 5000n) / 10000n;
}
