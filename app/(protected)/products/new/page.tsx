import { ProductForm } from "@/components/features/products/product-form";

export default function NewProductPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Tambah Produk
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Isi nama, tipe, harga modal, dan harga base produk.
        </p>
      </div>
      <ProductForm mode="create" />
    </div>
  );
}
