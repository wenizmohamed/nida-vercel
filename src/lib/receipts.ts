import { z } from "zod";

/**
 * POS e-receipts must be HTTPS URLs without embedded credentials.
 * Relative URLs are accepted only for the clearly labelled built-in demo receipt.
 */
export const receiptUrlSchema = z.string().trim().max(1000).refine((value) => {
  if (value.startsWith("/receipt/demo-")) {
    return (process.env.NEXT_PUBLIC_DEMO_MODE || "true") === "true";
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Receipt URL must be an HTTPS POS invoice URL");

export const optionalReceiptUrlSchema = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  receiptUrlSchema.optional()
);
