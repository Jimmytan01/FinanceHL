"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { parseProductInput } from "@/lib/validations/product";
import type { ProductMutationResult } from "@/types/product";

export async function createProduct(
  input: unknown,
): Promise<ProductMutationResult> {
  const parsed = parseProductInput(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const supabase = createClient();
  const { error } = await supabase.from("products").insert({
    nama: parsed.data.nama,
    harga_modal: parsed.data.hargaModal,
    harga_base: parsed.data.hargaBase,
    tipe: parsed.data.tipe,
  });

  if (error) {
    return {
      success: false,
      error: "Produk belum bisa disimpan. Periksa data lalu coba lagi.",
    };
  }

  revalidatePath("/products");
  return { success: true, message: "Produk berhasil ditambahkan." };
}

export async function updateProduct(
  productId: string,
  input: unknown,
): Promise<ProductMutationResult> {
  const parsed = parseProductInput(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error };
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("products")
    .update({
      nama: parsed.data.nama,
      harga_modal: parsed.data.hargaModal,
      harga_base: parsed.data.hargaBase,
      tipe: parsed.data.tipe,
    })
    .eq("id", productId)
    .is("deleted_at", null);

  if (error) {
    return {
      success: false,
      error: "Produk belum bisa diperbarui. Silakan coba lagi.",
    };
  }

  revalidatePath("/products");
  revalidatePath(`/products/${productId}/edit`);
  return { success: true, message: "Produk berhasil diperbarui." };
}

export async function softDeleteProduct(formData: FormData): Promise<void> {
  const productId = String(formData.get("productId") ?? "");
  if (!productId) {
    return;
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("products")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", productId)
    .is("deleted_at", null);

  if (!error) {
    revalidatePath("/products");
  }
}
