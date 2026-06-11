import { notFound } from "next/navigation";

import { TransactionForm } from "@/components/features/transactions/transaction-form";
import { createClient } from "@/lib/supabase/server";
import type { Product, TransactionItem } from "@/types/database";
import type {
  CustomerSelectionOption,
  ProductSelectionOption,
  TransactionDetail,
  TransactionFormValues,
} from "@/types/transaction";

interface EditTransactionPageProps {
  params: {
    id: string;
  };
}

function uniqueProductOptions(
  activeProducts: Array<Pick<Product, "id" | "nama" | "harga_base" | "tipe">>,
  items: TransactionItem[],
): ProductSelectionOption[] {
  const options = new Map<string, ProductSelectionOption>();

  activeProducts.forEach((product) => {
    options.set(product.id, {
      id: product.id,
      nama: product.nama,
      tipe: product.tipe,
      hargaBase: product.harga_base,
    });
  });

  items.forEach((item) => {
    if (!item.product_id || options.has(item.product_id)) {
      return;
    }

    options.set(item.product_id, {
      id: item.product_id,
      nama: item.product_nama,
      tipe: item.product_tipe,
      hargaBase: item.harga_base,
    });
  });

  return Array.from(options.values()).sort((a, b) =>
    a.nama.localeCompare(b.nama),
  );
}

function toFormValues(transaction: TransactionDetail): TransactionFormValues {
  return {
    nomorBon: transaction.nomor_bon,
    tanggal: transaction.tanggal,
    customerId: transaction.customer_id,
    ongkir: transaction.ongkir,
    status: transaction.status,
    paymentDate: transaction.payment_date,
    deskripsi: transaction.deskripsi,
    isBonus: transaction.is_bonus,
    lines: transaction.transaction_items.map((item) => ({
      productId: item.product_id ?? "",
      quantity: item.quantity,
    })),
  };
}

export default async function EditTransactionPage({
  params,
}: EditTransactionPageProps) {
  const supabase = createClient();
  const [
    { data: transaction, error: transactionError },
    { data: customers, error: customerError },
    { data: products, error: productError },
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama),transaction_items(id,transaction_id,product_id,product_nama,product_tipe,quantity,harga_base,harga_modal,discount_steps,discounted_unit_price,is_bonus_line,line_omzet,line_laba,created_at)",
      )
      .eq("id", params.id)
      .is("deleted_at", null)
      .single(),
    supabase.from("customers").select("id,nama").order("nama", { ascending: true }),
    supabase
      .from("products")
      .select("id,nama,harga_base,tipe")
      .is("deleted_at", null)
      .order("nama", { ascending: true }),
  ]);

  if (transactionError || !transaction) {
    notFound();
  }

  if (customerError || productError) {
    throw new Error("Data pilihan bon belum bisa dibuka.");
  }

  const detail = transaction as TransactionDetail;
  const customerOptions: CustomerSelectionOption[] = (customers ?? []).map(
    (customer) => ({
      id: customer.id,
      nama: customer.nama,
      lmDiscounts: [],
      brDiscounts: [],
    }),
  );

  const productOptions = uniqueProductOptions(
    (products ?? []) as Array<Pick<Product, "id" | "nama" | "harga_base" | "tipe">>,
    detail.transaction_items,
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Edit Bon
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Perbarui bon {detail.nomor_bon}.
        </p>
      </div>
      <TransactionForm
        mode="edit"
        transactionId={detail.id}
        customers={customerOptions}
        products={productOptions}
        initialValues={toFormValues(detail)}
      />
    </div>
  );
}
