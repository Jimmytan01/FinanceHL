import { TransactionForm } from "@/components/features/transactions/transaction-form";
import { createClient } from "@/lib/supabase/server";
import type {
  CustomerSelectionOption,
  ProductSelectionOption,
  TransactionFormValues,
} from "@/types/transaction";
import type { DiscountStep } from "@/types/database";

function todayInJakarta(): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

interface NewTransactionPageProps {
  searchParams?: {
    bonus?: string;
    customerId?: string;
  };
}

export default async function NewTransactionPage({
  searchParams,
}: NewTransactionPageProps) {
  const isBonusFlow = searchParams?.bonus === "1";
  const selectedCustomerId = searchParams?.customerId ?? "";
  const supabase = createClient();
  const [{ data: customers, error: customerError }, { data: products, error: productError }] =
    await Promise.all([
      supabase
        .from("customers")
        .select(
          "id,nama,discount_steps(id,customer_id,product_type,step_order,percentage,created_at,updated_at)",
        )
        .is("deleted_at", null)
        .order("nama", { ascending: true }),
      supabase
        .from("products")
        .select("id,nama,harga_base,tipe")
        .is("deleted_at", null)
        .order("nama", { ascending: true }),
    ]);

  if (customerError || productError) {
    throw new Error("Data pilihan bon belum bisa dibuka.");
  }

  const customerOptions: CustomerSelectionOption[] = (customers ?? []).map(
    (customer) => {
      const steps = [...(customer.discount_steps as DiscountStep[])].sort(
        (a, b) => a.step_order - b.step_order,
      );

      return {
        id: customer.id,
        nama: customer.nama,
        lmDiscounts: steps
          .filter((step) => step.product_type === "LM")
          .map((step) => step.percentage),
        brDiscounts: steps
          .filter((step) => step.product_type === "BR")
          .map((step) => step.percentage),
      };
    },
  );

  const productOptions: ProductSelectionOption[] = (products ?? []).map(
    (product) => ({
      id: product.id,
      nama: product.nama,
      tipe: product.tipe,
      hargaBase: product.harga_base,
    }),
  );

  const initialValues: TransactionFormValues = {
    nomorBon: "",
    tanggal: todayInJakarta(),
    customerId: selectedCustomerId,
    ongkir: 0,
    status: "Piutang",
    paymentDate: null,
    deskripsi: null,
    isBonus: isBonusFlow,
    lines: [{ productId: "", quantity: 1 }],
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          {isBonusFlow ? "Tambah Bon Bonus" : "Tambah Bon"}
        </h1>
        <p className="mt-1 text-base text-slate-600">
          {isBonusFlow
            ? "Barang bonus gratis. Ongkir tetap ditagihkan jika diisi."
            : "Pilih customer, barang, ongkir, dan status pembayaran."}
        </p>
      </div>
      <TransactionForm
        mode="create"
        customers={customerOptions}
        products={productOptions}
        initialValues={initialValues}
      />
    </div>
  );
}
