import { z } from "zod";

import type { CustomerFormValues } from "@/types/customer";

type CustomerParseResult =
  | { success: true; data: CustomerFormValues }
  | { success: false; error: string };

function parseCurrency(value: unknown): unknown {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  const digitsOnly = value.replace(/[^\d]/g, "");
  return digitsOnly.length > 0 ? Number(digitsOnly) : 0;
}

function parsePercentage(value: unknown): unknown {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  const normalized = value.trim().replace(",", ".").replace("%", "");
  return normalized.length > 0 ? Number(normalized) : value;
}

const percentageSchema = z
  .number({ message: "Diskon harus berupa angka." })
  .min(0, "Diskon tidak boleh kurang dari 0%.")
  .max(100, "Diskon tidak boleh lebih dari 100%.");

const clientDiscountStepSchema = z.object({
  percentage: percentageSchema,
});

const inputDiscountStepSchema = z.object({
  percentage: z.preprocess(
    parsePercentage,
    percentageSchema,
  ),
});

export const customerClientFormSchema = z.object({
  nama: z
    .string({ message: "Nama customer wajib diisi." })
    .trim()
    .min(1, "Nama customer wajib diisi."),
  bonusThreshold: z
    .number({ message: "Batas bonus harus berupa angka Rupiah." })
    .int("Batas bonus harus berupa Rupiah bulat.")
    .min(0, "Batas bonus tidak boleh kurang dari Rp 0."),
  lmDiscounts: z.array(clientDiscountStepSchema),
  brDiscounts: z.array(clientDiscountStepSchema),
});

export const customerFormSchema = z
  .object({
    nama: z
      .string({ message: "Nama customer wajib diisi." })
      .trim()
      .min(1, "Nama customer wajib diisi."),
    bonusThreshold: z.preprocess(
      parseCurrency,
      z
        .number({ message: "Batas bonus harus berupa angka Rupiah." })
        .int("Batas bonus harus berupa Rupiah bulat.")
        .min(0, "Batas bonus tidak boleh kurang dari Rp 0."),
    ),
    lmDiscounts: z.array(inputDiscountStepSchema).default([]),
    brDiscounts: z.array(inputDiscountStepSchema).default([]),
  })
  .transform((value) => ({
    nama: value.nama,
    bonusThreshold: value.bonusThreshold,
    lmDiscounts: value.lmDiscounts.map((step) => ({
      percentage: step.percentage,
    })),
    brDiscounts: value.brDiscounts.map((step) => ({
      percentage: step.percentage,
    })),
  }));

export function parseCustomerInput(input: unknown): CustomerParseResult {
  const result = customerFormSchema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const messages = Array.from(
    new Set(result.error.issues.map((issue) => issue.message)),
  );

  return {
    success: false,
    error: messages.join(" "),
  };
}
