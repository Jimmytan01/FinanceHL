import { z } from "zod";

import { TRANSACTION_STATUSES } from "../constants";
import type { TransactionFormValues } from "@/types/transaction";

type TransactionParseResult =
  | { success: true; data: TransactionFormValues }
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

function parseQuantity(value: unknown): unknown {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  return value.trim().length > 0 ? Number(value) : value;
}

function blankToNull(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const dateSchema = z
  .string({ message: "Tanggal bon wajib diisi." })
  .trim()
  .min(1, "Tanggal bon wajib diisi.");

const lineInputSchema = z.object({
  productId: z
    .string({ message: "Produk wajib dipilih." })
    .trim()
    .min(1, "Produk wajib dipilih."),
  quantity: z.preprocess(
    parseQuantity,
    z
      .number({ message: "Jumlah harus berupa angka." })
      .int("Jumlah harus berupa angka bulat.")
      .min(1, "Jumlah minimal 1."),
  ),
});

export const transactionClientFormSchema = z
  .object({
    nomorBon: z
      .string({ message: "Nomor bon wajib diisi." })
      .trim()
      .min(1, "Nomor bon wajib diisi."),
    tanggal: dateSchema,
    customerId: z
      .string({ message: "Customer wajib dipilih." })
      .trim()
      .min(1, "Customer wajib dipilih."),
    ongkir: z
      .number({ message: "Ongkir harus berupa angka Rupiah." })
      .int("Ongkir harus berupa Rupiah bulat.")
      .min(0, "Ongkir tidak boleh kurang dari Rp 0."),
    status: z.enum(TRANSACTION_STATUSES, {
      message: "Status bon harus Piutang atau Lunas.",
    }),
    paymentDate: z.string().nullable(),
    deskripsi: z.string().nullable(),
    isBonus: z.boolean(),
    lines: z.array(
      z.object({
        productId: z.string().trim().min(1, "Produk wajib dipilih."),
        quantity: z.number().int().min(1, "Jumlah minimal 1."),
      }),
    ),
  })
  .refine((value) => value.lines.length > 0, {
    message: "Minimal tambah 1 barang.",
    path: ["lines"],
  })
  .refine((value) => value.status !== "Lunas" || Boolean(value.paymentDate), {
    message: "Tanggal bayar wajib diisi jika status Lunas.",
    path: ["paymentDate"],
  });

export const transactionFormSchema = z
  .object({
    nomorBon: z
      .string({ message: "Nomor bon wajib diisi." })
      .trim()
      .min(1, "Nomor bon wajib diisi."),
    tanggal: dateSchema,
    customerId: z
      .string({ message: "Customer wajib dipilih." })
      .trim()
      .min(1, "Customer wajib dipilih."),
    ongkir: z.preprocess(
      parseCurrency,
      z
        .number({ message: "Ongkir harus berupa angka Rupiah." })
        .int("Ongkir harus berupa Rupiah bulat.")
        .min(0, "Ongkir tidak boleh kurang dari Rp 0."),
    ),
    status: z.enum(TRANSACTION_STATUSES, {
      message: "Status bon harus Piutang atau Lunas.",
    }),
    paymentDate: z.preprocess(blankToNull, z.string().nullable()),
    deskripsi: z.preprocess(blankToNull, z.string().nullable()),
    isBonus: z.boolean().default(false),
    lines: z.array(lineInputSchema),
  })
  .refine((value) => value.lines.length > 0, {
    message: "Minimal tambah 1 barang.",
    path: ["lines"],
  })
  .refine((value) => value.status !== "Lunas" || Boolean(value.paymentDate), {
    message: "Tanggal bayar wajib diisi jika status Lunas.",
    path: ["paymentDate"],
  });

export function parseTransactionInput(input: unknown): TransactionParseResult {
  const result = transactionFormSchema.safeParse(input);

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
