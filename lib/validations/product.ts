import { z } from "zod";

import { PRODUCT_TYPES } from "../constants";
import type { ProductFormValues } from "@/types/product";

type ProductParseResult =
  | { success: true; data: ProductFormValues }
  | { success: false; error: string };

function parseCurrency(value: unknown): unknown {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  const digitsOnly = trimmed.replace(/[^\d]/g, "");
  if (digitsOnly.length === 0) {
    return 0;
  }

  const parsed = Number(digitsOnly);
  return trimmed.startsWith("-") ? -parsed : parsed;
}

const productTypeSchema = z.enum(PRODUCT_TYPES, {
  message: "Tipe produk harus LM atau BR.",
});

export const productClientFormSchema = z.object({
  nama: z
    .string({ message: "Nama produk wajib diisi." })
    .trim()
    .min(1, "Nama produk wajib diisi."),
  hargaModal: z
    .number({ message: "Harga modal harus berupa angka Rupiah." })
    .int("Harga modal harus berupa Rupiah bulat.")
    .min(0, "Harga modal tidak boleh kurang dari Rp 0."),
  hargaBase: z
    .number({ message: "Harga base harus berupa angka Rupiah." })
    .int("Harga base harus berupa Rupiah bulat.")
    .min(0, "Harga base tidak boleh kurang dari Rp 0."),
  tipe: productTypeSchema,
});

export const productFormSchema = z.object({
  nama: z
    .string({ message: "Nama produk wajib diisi." })
    .trim()
    .min(1, "Nama produk wajib diisi."),
  hargaModal: z.preprocess(
    parseCurrency,
    z
      .number({ message: "Harga modal harus berupa angka Rupiah." })
      .int("Harga modal harus berupa Rupiah bulat.")
      .min(0, "Harga modal tidak boleh kurang dari Rp 0."),
  ),
  hargaBase: z.preprocess(
    parseCurrency,
    z
      .number({ message: "Harga base harus berupa angka Rupiah." })
      .int("Harga base harus berupa Rupiah bulat.")
      .min(0, "Harga base tidak boleh kurang dari Rp 0."),
  ),
  tipe: productTypeSchema,
});

export function parseProductInput(input: unknown): ProductParseResult {
  const result = productFormSchema.safeParse(input);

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
