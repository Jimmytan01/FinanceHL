import { notFound } from "next/navigation";

import { ProductForm } from "@/components/features/products/product-form";
import { createClient } from "@/lib/supabase/server";
import type { ProductFormValues } from "@/types/product";
import type { Product } from "@/types/database";

interface EditProductPageProps {
  params: {
    id: string;
  };
}

function toFormValues(product: Product): ProductFormValues {
  return {
    nama: product.nama,
    hargaModal: product.harga_modal,
    hargaBase: product.harga_base,
    tipe: product.tipe,
  };
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      "id,nama,harga_modal,harga_base,tipe,deleted_at,created_at,updated_at",
    )
    .eq("id", params.id)
    .is("deleted_at", null)
    .single();

  if (error || !data) {
    notFound();
  }

  const product = data as Product;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Edit Produk
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Perbarui data untuk {product.nama}.
        </p>
      </div>
      <ProductForm
        mode="edit"
        productId={product.id}
        initialValues={toFormValues(product)}
      />
    </div>
  );
}
