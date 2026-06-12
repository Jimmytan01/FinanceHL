"use server";

import { revalidatePath } from "next/cache";

import { calculateBonusEligibility } from "@/lib/finance/bonus";
import {
  calculateTransactionTotals,
  type CalculatedTransactionTotals,
} from "@/lib/finance/calculations";
import { createClient } from "@/lib/supabase/server";
import { parseTransactionInput } from "@/lib/validations/transaction";
import type { Database, ProductType } from "@/types/database";
import type {
  TransactionFormValues,
  TransactionMutationResult,
} from "@/types/transaction";

type SupabaseServerClient = ReturnType<typeof createClient>;
type ProductRow = Database["public"]["Tables"]["products"]["Row"];
type DiscountStepRow = Database["public"]["Tables"]["discount_steps"]["Row"];
type BonusGrantRow = Database["public"]["Tables"]["bonus_grants"]["Row"];

export type TransactionPreviewResult =
  | {
      success: true;
      data: {
        omzet: number;
        amountOwed: number;
        items: Array<{
          productId: string;
          productNama: string;
          productTipe: ProductType;
          quantity: number;
          discountSteps: number[];
          discountedUnitPrice: number;
          lineOmzet: number;
        }>;
      };
    }
  | { success: false; error: string };

async function buildCalculationInput(
  supabase: SupabaseServerClient,
  values: TransactionFormValues,
): Promise<
  | {
      success: true;
      data: CalculatedTransactionTotals;
    }
  | { success: false; error: string }
> {
  const productIds = Array.from(new Set(values.lines.map((line) => line.productId)));

  const { data: products, error: productError } = await supabase
    .from("products")
    .select("id,nama,harga_modal,harga_base,tipe,deleted_at,created_at,updated_at")
    .in("id", productIds)
    .is("deleted_at", null);

  if (productError || !products || products.length !== productIds.length) {
    return {
      success: false,
      error: "Ada produk yang belum bisa dibaca. Pilih produk lagi.",
    };
  }

  const { data: discountSteps, error: discountError } = await supabase
    .from("discount_steps")
    .select("id,customer_id,product_type,step_order,percentage,created_at,updated_at")
    .eq("customer_id", values.customerId)
    .order("step_order", { ascending: true });

  if (discountError || !discountSteps) {
    return {
      success: false,
      error: "Diskon customer belum bisa dibaca. Silakan coba lagi.",
    };
  }

  const productsById = new Map(
    (products as ProductRow[]).map((product) => [product.id, product]),
  );

  const discountByType = new Map<ProductType, number[]>([
    ["LM", []],
    ["BR", []],
  ]);

  (discountSteps as DiscountStepRow[]).forEach((step) => {
    const current = discountByType.get(step.product_type) ?? [];
    current.push(step.percentage);
    discountByType.set(step.product_type, current);
  });

  const calculation = calculateTransactionTotals({
    ongkir: values.ongkir,
    isBonus: values.isBonus,
    lines: values.lines.map((line) => {
      const product = productsById.get(line.productId);
      if (!product) {
        throw new Error("Produk tidak ditemukan.");
      }

      return {
        productId: product.id,
        productNama: product.nama,
        productTipe: product.tipe,
        quantity: line.quantity,
        hargaBase: product.harga_base,
        hargaModal: product.harga_modal,
        discountSteps: discountByType.get(product.tipe) ?? [],
      };
    }),
  });

  return { success: true, data: calculation };
}

function mapPostgresError(errorMessage: string): string {
  if (errorMessage.toLowerCase().includes("transactions_nomor_bon_unique")) {
    return "Nomor bon sudah dipakai. Gunakan nomor bon lain.";
  }

  return "Bon belum bisa disimpan. Periksa data lalu coba lagi.";
}

async function validateBonusAvailability(
  supabase: SupabaseServerClient,
  customerId: string,
  excludeTransactionId?: string,
): Promise<
  | { success: true; threshold: number }
  | {
      success: false;
      error: string;
    }
> {
  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .select("id,bonus_threshold")
    .eq("id", customerId)
    .single();

  if (customerError || !customer) {
    return {
      success: false,
      error: "Customer bonus belum bisa dibaca. Silakan coba lagi.",
    };
  }

  if (customer.bonus_threshold <= 0) {
    return {
      success: false,
      error: "Customer ini belum punya batas bonus.",
    };
  }

  const { data: paidTransactions, error: transactionError } = await supabase
    .from("transactions")
    .select("omzet")
    .eq("customer_id", customerId)
    .eq("status", "Lunas")
    .eq("is_bonus", false)
    .is("deleted_at", null);

  if (transactionError || !paidTransactions) {
    return {
      success: false,
      error: "Omzet lunas customer belum bisa dihitung.",
    };
  }

  let grantQuery = supabase
    .from("bonus_grants")
    .select("id,customer_id,transaction_id,bonuses_count,threshold_snapshot,amount_consumed,granted_at,created_at")
    .eq("customer_id", customerId);

  if (excludeTransactionId) {
    grantQuery = grantQuery.neq("transaction_id", excludeTransactionId);
  }

  const { data: grants, error: grantError } = await grantQuery;
  if (grantError || !grants) {
    return {
      success: false,
      error: "Bonus yang sudah diberikan belum bisa dihitung.",
    };
  }

  const bonusAccumulator = paidTransactions.reduce(
    (sum, transaction) => sum + transaction.omzet,
    0,
  );
  const bonusesGranted = (grants as BonusGrantRow[]).reduce(
    (sum, grant) => sum + grant.bonuses_count,
    0,
  );
  const eligibility = calculateBonusEligibility({
    bonusAccumulator,
    bonusThreshold: customer.bonus_threshold,
    bonusesGranted,
  });

  if (eligibility.availableBonuses < 1) {
    return {
      success: false,
      error: "Customer ini belum punya bonus yang bisa diberikan.",
    };
  }

  return { success: true, threshold: customer.bonus_threshold };
}

async function syncBonusGrant(
  supabase: SupabaseServerClient,
  transactionId: string,
  values: TransactionFormValues,
): Promise<string | null> {
  const { data: existingGrants, error: readError } = await supabase
    .from("bonus_grants")
    .select("id,customer_id,transaction_id,bonuses_count,threshold_snapshot,amount_consumed,granted_at,created_at")
    .eq("transaction_id", transactionId);

  if (readError || !existingGrants) {
    return "Catatan bonus belum bisa dibaca.";
  }

  if (!values.isBonus) {
    if (existingGrants.length === 0) {
      return null;
    }

    const { error } = await supabase
      .from("bonus_grants")
      .delete()
      .eq("transaction_id", transactionId);

    return error ? "Catatan bonus belum bisa dihapus." : null;
  }

  const availability = await validateBonusAvailability(
    supabase,
    values.customerId,
    transactionId,
  );

  if (!availability.success) {
    return availability.error;
  }

  const payload = {
    customer_id: values.customerId,
    transaction_id: transactionId,
    bonuses_count: 1,
    threshold_snapshot: availability.threshold,
    amount_consumed: availability.threshold,
  };

  if (existingGrants.length > 0) {
    const { error } = await supabase
      .from("bonus_grants")
      .update(payload)
      .eq("transaction_id", transactionId);

    return error ? "Catatan bonus belum bisa diperbarui." : null;
  }

  const { error } = await supabase.from("bonus_grants").insert(payload);
  return error ? "Catatan bonus belum bisa disimpan." : null;
}

export async function previewTransactionTotals(
  input: unknown,
): Promise<TransactionPreviewResult> {
  const parsed = parseTransactionInput(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const supabase = createClient();
  const calculated = await buildCalculationInput(supabase, parsed.data);
  if (!calculated.success) {
    return calculated;
  }

  return {
    success: true,
    data: {
      omzet: calculated.data.omzet,
      amountOwed: calculated.data.amountOwed,
      items: calculated.data.items.map((item) => ({
        productId: item.productId,
        productNama: item.productNama,
        productTipe: item.productTipe,
        quantity: item.quantity,
        discountSteps: item.discountSteps,
        discountedUnitPrice: item.discountedUnitPrice,
        lineOmzet: item.lineOmzet,
      })),
    },
  };
}

async function replaceTransactionItems(
  supabase: SupabaseServerClient,
  transactionId: string,
  calculation: CalculatedTransactionTotals,
): Promise<string | null> {
  const { error: deleteError } = await supabase
    .from("transaction_items")
    .delete()
    .eq("transaction_id", transactionId);

  if (deleteError) {
    return "Barang lama pada bon belum bisa diperbarui.";
  }

  const { error: insertError } = await supabase.from("transaction_items").insert(
    calculation.items.map((item) => ({
      transaction_id: transactionId,
      product_id: item.productId,
      product_nama: item.productNama,
      product_tipe: item.productTipe,
      quantity: item.quantity,
      harga_base: item.hargaBase,
      harga_modal: item.hargaModal,
      discount_steps: item.discountSteps,
      discounted_unit_price: item.discountedUnitPrice,
      is_bonus_line: item.isBonusLine,
      line_omzet: item.lineOmzet,
      line_laba: item.lineLaba,
    })),
  );

  if (insertError) {
    return "Barang pada bon belum bisa disimpan.";
  }

  return null;
}

export async function createTransaction(
  input: unknown,
): Promise<TransactionMutationResult> {
  const parsed = parseTransactionInput(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const supabase = createClient();
  const calculated = await buildCalculationInput(supabase, parsed.data);
  if (!calculated.success) {
    return { success: false, error: calculated.error };
  }

  if (parsed.data.isBonus) {
    const availability = await validateBonusAvailability(
      supabase,
      parsed.data.customerId,
    );
    if (!availability.success) {
      return { success: false, error: availability.error };
    }
  }

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      nomor_bon: parsed.data.nomorBon,
      tanggal: parsed.data.tanggal,
      customer_id: parsed.data.customerId,
      ongkir: parsed.data.ongkir,
      deskripsi: parsed.data.deskripsi,
      is_bonus: parsed.data.isBonus,
      status: parsed.data.status,
      payment_date: parsed.data.paymentDate,
      omzet: calculated.data.omzet,
      laba: calculated.data.laba,
      amount_owed: calculated.data.amountOwed,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: mapPostgresError(error?.message ?? ""),
    };
  }

  const itemError = await replaceTransactionItems(supabase, data.id, calculated.data);
  if (itemError) {
    await supabase
      .from("transactions")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    return { success: false, error: itemError };
  }

  const bonusGrantError = await syncBonusGrant(supabase, data.id, parsed.data);
  if (bonusGrantError) {
    await supabase
      .from("transactions")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id);
    return { success: false, error: bonusGrantError };
  }

  revalidatePath("/transactions");
  revalidatePath("/bonuses");
  return {
    success: true,
    message: "Bon berhasil ditambahkan.",
    transactionId: data.id,
  };
}

export async function updateTransaction(
  transactionId: string,
  input: unknown,
): Promise<TransactionMutationResult> {
  const parsed = parseTransactionInput(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const supabase = createClient();
  const calculated = await buildCalculationInput(supabase, parsed.data);
  if (!calculated.success) {
    return { success: false, error: calculated.error };
  }

  if (parsed.data.isBonus) {
    const availability = await validateBonusAvailability(
      supabase,
      parsed.data.customerId,
      transactionId,
    );
    if (!availability.success) {
      return { success: false, error: availability.error };
    }
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      nomor_bon: parsed.data.nomorBon,
      tanggal: parsed.data.tanggal,
      customer_id: parsed.data.customerId,
      ongkir: parsed.data.ongkir,
      deskripsi: parsed.data.deskripsi,
      is_bonus: parsed.data.isBonus,
      status: parsed.data.status,
      payment_date: parsed.data.paymentDate,
      omzet: calculated.data.omzet,
      laba: calculated.data.laba,
      amount_owed: calculated.data.amountOwed,
    })
    .eq("id", transactionId)
    .is("deleted_at", null);

  if (error) {
    return {
      success: false,
      error: mapPostgresError(error.message),
    };
  }

  const itemError = await replaceTransactionItems(
    supabase,
    transactionId,
    calculated.data,
  );
  if (itemError) {
    return { success: false, error: itemError };
  }

  const bonusGrantError = await syncBonusGrant(
    supabase,
    transactionId,
    parsed.data,
  );
  if (bonusGrantError) {
    return { success: false, error: bonusGrantError };
  }

  revalidatePath("/transactions");
  revalidatePath("/bonuses");
  revalidatePath(`/transactions/${transactionId}`);
  revalidatePath(`/transactions/${transactionId}/edit`);
  return {
    success: true,
    message: "Bon berhasil diperbarui.",
    transactionId,
  };
}
