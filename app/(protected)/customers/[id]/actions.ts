"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

function monthRange(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(Date.UTC(year, month, 0));
  const end = `${year}-${String(month).padStart(2, "0")}-${String(
    endDate.getUTCDate(),
  ).padStart(2, "0")}`;

  return { start, end };
}

function parseRequiredString(formData: FormData, key: string): string | null {
  const value = String(formData.get(key) ?? "").trim();
  return value.length > 0 ? value : null;
}

export async function settleSingleBon(formData: FormData): Promise<void> {
  const customerId = parseRequiredString(formData, "customerId");
  const transactionId = parseRequiredString(formData, "transactionId");
  const paymentDate = parseRequiredString(formData, "paymentDate");

  if (!customerId || !transactionId || !paymentDate) {
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("transactions")
    .update({ status: "Lunas", payment_date: paymentDate })
    .eq("id", transactionId)
    .eq("customer_id", customerId)
    .is("deleted_at", null);

  if (error) {
    return;
  }

  await supabase.from("settlements").insert({
    transaction_id: transactionId,
    payment_date: paymentDate,
    scope: "single",
  });

  revalidatePath(`/customers/${customerId}`);
  revalidatePath(`/transactions/${transactionId}`);
  revalidatePath("/transactions");
  revalidatePath("/bonuses");
}

export async function settleCustomerMonth(formData: FormData): Promise<void> {
  const customerId = parseRequiredString(formData, "customerId");
  const paymentDate = parseRequiredString(formData, "paymentDate");
  const yearValue = Number(formData.get("year"));
  const monthValue = Number(formData.get("month"));

  if (
    !customerId ||
    !paymentDate ||
    !Number.isInteger(yearValue) ||
    !Number.isInteger(monthValue) ||
    monthValue < 1 ||
    monthValue > 12
  ) {
    return;
  }

  const { start, end } = monthRange(yearValue, monthValue);
  const supabase = createClient();
  const { data: transactions, error: readError } = await supabase
    .from("transactions")
    .select("id")
    .eq("customer_id", customerId)
    .eq("status", "Piutang")
    .gte("tanggal", start)
    .lte("tanggal", end)
    .is("deleted_at", null);

  if (readError || !transactions || transactions.length === 0) {
    return;
  }

  const ids = transactions.map((transaction) => transaction.id);
  const { error: updateError } = await supabase
    .from("transactions")
    .update({ status: "Lunas", payment_date: paymentDate })
    .in("id", ids);

  if (updateError) {
    return;
  }

  await supabase.from("settlements").insert(
    ids.map((transactionId) => ({
      transaction_id: transactionId,
      payment_date: paymentDate,
      scope: "month" as const,
    })),
  );

  revalidatePath(`/customers/${customerId}`);
  revalidatePath("/transactions");
  revalidatePath("/bonuses");
}
