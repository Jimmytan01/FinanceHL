"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { parseCustomerInput } from "@/lib/validations/customer";
import type {
  CustomerFormValues,
  CustomerMutationResult,
  OrderedDiscountStep,
} from "@/types/customer";

function buildDiscountRows(
  customerId: string,
  values: CustomerFormValues,
): Array<OrderedDiscountStep & { customer_id: string }> {
  const lmRows = values.lmDiscounts.map((step, index) => ({
    customer_id: customerId,
    product_type: "LM" as const,
    step_order: index,
    percentage: step.percentage,
  }));

  const brRows = values.brDiscounts.map((step, index) => ({
    customer_id: customerId,
    product_type: "BR" as const,
    step_order: index,
    percentage: step.percentage,
  }));

  return [...lmRows, ...brRows];
}

async function replaceDiscountSteps(
  customerId: string,
  values: CustomerFormValues,
): Promise<string | null> {
  const supabase = createClient();

  const { error: deleteError } = await supabase
    .from("discount_steps")
    .delete()
    .eq("customer_id", customerId);

  if (deleteError) {
    return "Diskon lama belum bisa diperbarui. Silakan coba lagi.";
  }

  const rows = buildDiscountRows(customerId, values);
  if (rows.length === 0) {
    return null;
  }

  const { error: insertError } = await supabase
    .from("discount_steps")
    .insert(rows);

  if (insertError) {
    return "Diskon baru belum bisa disimpan. Silakan coba lagi.";
  }

  return null;
}

export async function createCustomer(
  input: unknown,
): Promise<CustomerMutationResult> {
  const parsed = parseCustomerInput(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("customers")
    .insert({
      nama: parsed.data.nama,
      bonus_threshold: parsed.data.bonusThreshold,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: "Customer belum bisa disimpan. Periksa data lalu coba lagi.",
    };
  }

  const discountError = await replaceDiscountSteps(data.id, parsed.data);
  if (discountError) {
    const deletedAt = new Date().toISOString();
    await supabase
      .from("customers")
      .update({ deleted_at: deletedAt })
      .eq("id", data.id);

    return { success: false, error: discountError };
  }

  revalidatePath("/customers");
  return { success: true, message: "Customer berhasil ditambahkan." };
}

export async function updateCustomer(
  customerId: string,
  input: unknown,
): Promise<CustomerMutationResult> {
  const parsed = parseCustomerInput(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("customers")
    .update({
      nama: parsed.data.nama,
      bonus_threshold: parsed.data.bonusThreshold,
    })
    .eq("id", customerId)
    .is("deleted_at", null);

  if (error) {
    return {
      success: false,
      error: "Customer belum bisa diperbarui. Silakan coba lagi.",
    };
  }

  const discountError = await replaceDiscountSteps(customerId, parsed.data);
  if (discountError) {
    return { success: false, error: discountError };
  }

  revalidatePath("/customers");
  revalidatePath(`/customers/${customerId}/edit`);
  return { success: true, message: "Customer berhasil diperbarui." };
}

export async function softDeleteCustomer(formData: FormData): Promise<void> {
  const customerId = String(formData.get("customerId") ?? "");
  if (!customerId) {
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("customers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", customerId)
    .is("deleted_at", null);

  if (!error) {
    revalidatePath("/customers");
  }
}
