import Link from "next/link";
import { ArrowLeft, Edit } from "lucide-react";
import { notFound } from "next/navigation";

import { ButtonLink } from "@/components/ui/button";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { TransactionStatus } from "@/types/database";
import type { TransactionDetail } from "@/types/transaction";

interface TransactionDetailPageProps {
  params: {
    id: string;
  };
}

function statusBadgeClass(status: TransactionStatus): string {
  return status === "Lunas"
    ? "bg-green-100 text-green-800 border-green-200"
    : "bg-orange-100 text-orange-800 border-orange-200";
}

function formatDiscounts(discounts: number[]): string {
  return discounts.length > 0
    ? discounts.map((discount) => `${discount}%`).join(" lalu ")
    : "Tidak ada";
}

export default async function TransactionDetailPage({
  params,
}: TransactionDetailPageProps) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(
      "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama),transaction_items(id,transaction_id,product_id,product_nama,product_tipe,quantity,harga_base,harga_modal,discount_steps,discounted_unit_price,is_bonus_line,line_omzet,line_laba,created_at)",
    )
    .eq("id", params.id)
    .is("deleted_at", null)
    .single();

  if (error || !data) {
    notFound();
  }

  const transaction = data as TransactionDetail;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-2 text-base font-semibold text-slate-700 hover:text-blue-700"
          >
            <ArrowLeft aria-hidden="true" size={20} />
            Kembali ke daftar bon
          </Link>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {transaction.nomor_bon}
            </h1>
            <span
              className={`rounded-full border px-3 py-1 text-sm font-bold ${statusBadgeClass(transaction.status)}`}
            >
              {transaction.status}
            </span>
            {transaction.is_bonus ? (
              <span className="rounded-full border border-blue-200 bg-blue-100 px-3 py-1 text-sm font-bold text-blue-800">
                Bonus
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-base text-slate-600">
            {transaction.customers?.nama ?? "Customer tidak ditemukan"} |{" "}
            {transaction.tanggal}
          </p>
        </div>
        <ButtonLink href={`/transactions/${transaction.id}/edit`} variant="secondary">
          <Edit aria-hidden="true" size={20} />
          Edit Bon
        </ButtonLink>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-base text-slate-600">Omzet</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatRupiah(transaction.omzet)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-base text-slate-600">Laba HL</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatRupiah(transaction.laba)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-base text-slate-600">Ongkir</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatRupiah(transaction.ongkir)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-base text-slate-600">Total Ditagih</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatRupiah(transaction.amount_owed)}
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Barang</h2>
        <div className="mt-4 grid gap-3">
          {transaction.transaction_items.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {item.product_nama} ({item.product_tipe})
                  </p>
                  <p className="mt-1 text-base text-slate-600">
                    Qty {item.quantity} | Diskon{" "}
                    {formatDiscounts(item.discount_steps)}
                  </p>
                </div>
                <div className="text-left md:text-right">
                  <p className="text-base text-slate-600">
                    Harga setelah diskon
                  </p>
                  <p className="text-lg font-bold text-slate-900">
                    {formatRupiah(item.discounted_unit_price)}
                  </p>
                  <p className="mt-1 text-base font-semibold text-slate-700">
                    Omzet baris {formatRupiah(item.line_omzet)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {transaction.deskripsi ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Catatan</h2>
          <p className="mt-2 text-base text-slate-700">{transaction.deskripsi}</p>
        </section>
      ) : null}
    </div>
  );
}
