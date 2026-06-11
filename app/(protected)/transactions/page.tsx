import Link from "next/link";
import { Edit, Eye, Plus, Search } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { TRANSACTION_STATUSES } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { TransactionStatus } from "@/types/database";
import type { TransactionWithCustomer } from "@/types/transaction";

interface TransactionsPageProps {
  searchParams?: {
    customerId?: string;
    status?: TransactionStatus;
    from?: string;
    to?: string;
  };
}

function normalizeStatus(value: string | undefined): TransactionStatus | null {
  return value === "Piutang" || value === "Lunas" ? value : null;
}

function statusBadgeClass(status: TransactionStatus): string {
  return status === "Lunas"
    ? "bg-green-100 text-green-800 border-green-200"
    : "bg-orange-100 text-orange-800 border-orange-200";
}

export default async function TransactionsPage({
  searchParams,
}: TransactionsPageProps) {
  const selectedStatus = normalizeStatus(searchParams?.status);
  const selectedCustomerId = searchParams?.customerId?.trim() ?? "";
  const from = searchParams?.from?.trim() ?? "";
  const to = searchParams?.to?.trim() ?? "";
  const supabase = createClient();

  const { data: customers, error: customerError } = await supabase
    .from("customers")
    .select("id,nama")
    .is("deleted_at", null)
    .order("nama", { ascending: true });

  if (customerError) {
    throw new Error("Daftar customer belum bisa dibuka.");
  }

  let query = supabase
    .from("transactions")
    .select(
      "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama)",
    )
    .is("deleted_at", null)
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false });

  if (selectedCustomerId) {
    query = query.eq("customer_id", selectedCustomerId);
  }

  if (selectedStatus) {
    query = query.eq("status", selectedStatus);
  }

  if (from) {
    query = query.gte("tanggal", from);
  }

  if (to) {
    query = query.lte("tanggal", to);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error("Daftar bon belum bisa dibuka.");
  }

  const transactions = (data ?? []) as TransactionWithCustomer[];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Bon</h1>
          <p className="mt-1 text-base text-slate-600">
            Buat, lihat, dan ubah bon penjualan.
          </p>
        </div>
        <ButtonLink href="/transactions/new">
          <Plus aria-hidden="true" size={20} />
          Tambah Bon
        </ButtonLink>
      </div>

      <form className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:grid-cols-[1fr_auto_auto_auto_auto]">
        <label htmlFor="customerId" className="sr-only">
          Customer
        </label>
        <select
          id="customerId"
          name="customerId"
          defaultValue={selectedCustomerId}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        >
          <option value="">Semua Customer</option>
          {(customers ?? []).map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.nama}
            </option>
          ))}
        </select>

        <label htmlFor="status" className="sr-only">
          Status
        </label>
        <select
          id="status"
          name="status"
          defaultValue={selectedStatus ?? ""}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        >
          <option value="">Semua Status</option>
          {TRANSACTION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <input
          name="from"
          type="date"
          defaultValue={from}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        />
        <input
          name="to"
          type="date"
          defaultValue={to}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        />
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
        >
          <Search aria-hidden="true" size={20} />
          Tampilkan
        </button>
      </form>

      {transactions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-slate-800">
            Bon tidak ditemukan.
          </p>
          <p className="mt-2 text-base text-slate-600">
            Tambahkan bon pertama untuk mulai mencatat penjualan.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {transactions.map((transaction) => (
            <article
              key={transaction.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/transactions/${transaction.id}`}
                      className="text-xl font-bold text-slate-900 hover:text-blue-700"
                    >
                      {transaction.nomor_bon}
                    </Link>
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
                  <p className="mt-2 text-base text-slate-700">
                    {transaction.customers?.nama ?? "Customer tidak ditemukan"} |{" "}
                    {transaction.tanggal}
                  </p>
                  <div className="mt-3 grid gap-2 text-base text-slate-700 sm:grid-cols-2">
                    <p>
                      Omzet:{" "}
                      <span className="font-semibold">
                        {formatRupiah(transaction.omzet)}
                      </span>
                    </p>
                    <p>
                      Total ditagih:{" "}
                      <span className="font-semibold">
                        {formatRupiah(transaction.amount_owed)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                  <ButtonLink
                    href={`/transactions/${transaction.id}`}
                    variant="secondary"
                  >
                    <Eye aria-hidden="true" size={20} />
                    Detail
                  </ButtonLink>
                  <ButtonLink
                    href={`/transactions/${transaction.id}/edit`}
                    variant="secondary"
                  >
                    <Edit aria-hidden="true" size={20} />
                    Edit
                  </ButtonLink>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
