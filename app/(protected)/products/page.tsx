import Link from "next/link";
import { Edit, Plus, Search } from "lucide-react";

import { softDeleteProduct } from "@/app/(protected)/products/actions";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { PRODUCT_TYPE_LABELS, PRODUCT_TYPES } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Product, ProductType } from "@/types/database";

interface ProductsPageProps {
  searchParams?: {
    q?: string;
    tipe?: ProductType;
  };
}

type ProductListRow = Pick<
  Product,
  "id" | "nama" | "harga_base" | "tipe" | "deleted_at" | "created_at" | "updated_at"
>;

function normalizeProductType(value: string | undefined): ProductType | null {
  if (value === "LM" || value === "BR") {
    return value;
  }

  return null;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const q = searchParams?.q?.trim() ?? "";
  const selectedType = normalizeProductType(searchParams?.tipe);
  const supabase = createClient();

  let query = supabase
    .from("products")
    .select("id,nama,harga_base,tipe,deleted_at,created_at,updated_at")
    .is("deleted_at", null)
    .order("nama", { ascending: true });

  if (q) {
    query = query.ilike("nama", `%${q}%`);
  }

  if (selectedType) {
    query = query.eq("tipe", selectedType);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error("Daftar produk belum bisa dibuka.");
  }

  const products = (data ?? []) as ProductListRow[];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Produk
          </h1>
          <p className="mt-1 text-base text-slate-600">
            Kelola produk LM dan BR untuk dipakai saat membuat bon.
          </p>
        </div>
        <ButtonLink href="/products/new">
          <Plus aria-hidden="true" size={20} />
          Tambah Produk
        </ButtonLink>
      </div>

      <form className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:grid-cols-[1fr_auto_auto]">
        <label htmlFor="q" className="sr-only">
          Cari produk
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            size={22}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Cari nama produk..."
            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
          />
        </div>
        <label htmlFor="tipe" className="sr-only">
          Filter tipe
        </label>
        <select
          id="tipe"
          name="tipe"
          defaultValue={selectedType ?? ""}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg font-semibold text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        >
          <option value="">Semua Tipe</option>
          {PRODUCT_TYPES.map((type) => (
            <option key={type} value={type}>
              {PRODUCT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
        >
          Tampilkan
        </button>
      </form>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-slate-800">
            Produk tidak ditemukan.
          </p>
          <p className="mt-2 text-base text-slate-600">
            Tambahkan produk agar bisa dipilih saat membuat bon.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {products.map((product) => (
            <article
              key={product.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/products/${product.id}/edit`}
                      className="text-xl font-bold text-slate-900 hover:text-blue-700"
                    >
                      {product.nama}
                    </Link>
                    <span className="rounded-full bg-slate-900 px-3 py-1 text-sm font-bold text-white">
                      {product.tipe}
                    </span>
                  </div>
                  <p className="mt-3 text-base text-slate-700">
                    Harga base:{" "}
                    <span className="font-semibold">
                      {formatRupiah(product.harga_base)}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                  <ButtonLink
                    href={`/products/${product.id}/edit`}
                    variant="secondary"
                  >
                    <Edit aria-hidden="true" size={20} />
                    Edit
                  </ButtonLink>
                  <form action={softDeleteProduct}>
                    <input type="hidden" name="productId" value={product.id} />
                    <ConfirmSubmitButton
                      confirmMessage={`Hapus produk "${product.nama}"? Riwayat bon lama tetap tersimpan.`}
                      idleLabel="Hapus"
                      pendingLabel="Menghapus..."
                    />
                  </form>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
