import Link from "next/link";
import { ArrowLeft, Download, Edit, Eye } from "lucide-react";
import { notFound } from "next/navigation";

import {
  settleCustomerMonth,
  settleSingleBon,
} from "@/app/(protected)/customers/[id]/actions";
import {
  SettleMonthFields,
  SettleSingleBonFields,
} from "@/components/features/customers/settlement-buttons";
import { ButtonLink } from "@/components/ui/button";
import {
  calculateCustomerMonthlySummary,
  type CustomerMonthlyTransactionInput,
} from "@/lib/finance/customer-monthly";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { TransactionStatus } from "@/types/database";
import type { TransactionDetail } from "@/types/transaction";

interface CustomerDetailPageProps {
  params: {
    id: string;
  };
  searchParams?: {
    month?: string;
    year?: string;
  };
}

const MONTHS = [
  { value: 1, label: "Januari" },
  { value: 2, label: "Februari" },
  { value: 3, label: "Maret" },
  { value: 4, label: "April" },
  { value: 5, label: "Mei" },
  { value: 6, label: "Juni" },
  { value: 7, label: "Juli" },
  { value: 8, label: "Agustus" },
  { value: 9, label: "September" },
  { value: 10, label: "Oktober" },
  { value: 11, label: "November" },
  { value: 12, label: "Desember" },
];

function currentJakartaParts(): { month: number; year: number } {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
  }).formatToParts(new Date());

  return {
    month: Number(parts.find((part) => part.type === "month")?.value ?? "1"),
    year: Number(parts.find((part) => part.type === "year")?.value ?? "2026"),
  };
}

function normalizeMonth(value: string | undefined, fallback: number): number {
  const month = Number(value);
  return Number.isInteger(month) && month >= 1 && month <= 12 ? month : fallback;
}

function normalizeYear(value: string | undefined, fallback: number): number {
  const year = Number(value);
  return Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : fallback;
}

function monthRange(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endDate = new Date(Date.UTC(year, month, 0));
  const end = `${year}-${String(month).padStart(2, "0")}-${String(
    endDate.getUTCDate(),
  ).padStart(2, "0")}`;

  return { start, end };
}

function statusBadgeClass(status: TransactionStatus): string {
  return status === "Lunas"
    ? "bg-green-100 text-green-800 border-green-200"
    : "bg-orange-100 text-orange-800 border-orange-200";
}

function toMonthlyInput(
  transactions: TransactionDetail[],
): CustomerMonthlyTransactionInput[] {
  return transactions.map((transaction) => ({
    id: transaction.id,
    status: transaction.status,
    isBonus: transaction.is_bonus,
    amountOwed: transaction.amount_owed,
    omzet: transaction.omzet,
    laba: transaction.laba,
    items: transaction.transaction_items.map((item) => ({
      productTipe: item.product_tipe,
      lineOmzet: item.line_omzet,
    })),
  }));
}

export default async function CustomerDetailPage({
  params,
  searchParams,
}: CustomerDetailPageProps) {
  const current = currentJakartaParts();
  const month = normalizeMonth(searchParams?.month, current.month);
  const year = normalizeYear(searchParams?.year, current.year);
  const { start, end } = monthRange(year, month);
  const supabase = createClient();

  const [{ data: customer, error: customerError }, { data, error }] =
    await Promise.all([
      supabase
        .from("customers")
        .select("id,nama,bonus_threshold,deleted_at,created_at,updated_at")
        .eq("id", params.id)
        .is("deleted_at", null)
        .single(),
      supabase
        .from("transactions")
        .select(
          "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama),transaction_items(id,transaction_id,product_id,product_nama,product_tipe,quantity,harga_base,harga_modal,discount_steps,discounted_unit_price,is_bonus_line,line_omzet,line_laba,created_at)",
        )
        .eq("customer_id", params.id)
        .gte("tanggal", start)
        .lte("tanggal", end)
        .is("deleted_at", null)
        .order("tanggal", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

  if (customerError || !customer) {
    notFound();
  }

  if (error) {
    throw new Error("Daftar bon customer belum bisa dibuka.");
  }

  const transactions = (data ?? []) as TransactionDetail[];
  const summary = calculateCustomerMonthlySummary(toMonthlyInput(transactions));
  const selectedMonthLabel =
    MONTHS.find((item) => item.value === month)?.label ?? "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {customer.nama}
          </h1>
          <p className="mt-1 text-base text-slate-600">
            Ringkasan bon bulan {selectedMonthLabel} {year}.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/customers" variant="secondary">
            <ArrowLeft aria-hidden="true" size={20} />
            Kembali
          </ButtonLink>
          <ButtonLink href={`/customers/${params.id}/edit`} variant="secondary">
            <Edit aria-hidden="true" size={20} />
            Edit Customer
          </ButtonLink>
        </div>
      </div>

      <form className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto]">
        <select
          name="month"
          defaultValue={month}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        >
          {MONTHS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <input
          name="year"
          type="number"
          min="2000"
          max="2100"
          defaultValue={year}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        />
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
        >
          Tampilkan
        </button>
      </form>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard label="Piutang" value={formatRupiah(summary.totalPiutang)} />
        <SummaryCard
          label="Sudah Dibayar"
          value={formatRupiah(summary.totalSudahDibayar)}
        />
        <SummaryCard label="Omzet Lunas" value={formatRupiah(summary.totalOmzet)} />
        <SummaryCard label="Omzet LM" value={formatRupiah(summary.omzetLm)} />
        <SummaryCard label="Omzet BR" value={formatRupiah(summary.omzetBr)} />
        <SummaryCard label="Laba HL" value={formatRupiah(summary.totalLaba)} />
      </section>

      <section className="rounded-2xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-blue-950">
              Pelunasan Bulan Ini
            </h2>
            <p className="mt-1 text-base text-blue-800">
              Melunaskan semua bon Piutang pada {selectedMonthLabel} {year}.
            </p>
          </div>
          <form action={settleCustomerMonth}>
            <input type="hidden" name="customerId" value={params.id} />
            <input type="hidden" name="month" value={month} />
            <input type="hidden" name="year" value={year} />
            <SettleMonthFields
              confirmMessage={`Lunaskan semua piutang ${customer.nama} untuk ${selectedMonthLabel} ${year}?`}
            />
          </form>
        </div>
      </section>

      <section className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink
          href={`/customers/${params.id}/pdf?month=${month}&year=${year}&type=piutang`}
          variant="secondary"
        >
          <Download aria-hidden="true" size={20} />
          PDF Piutang
        </ButtonLink>
        <ButtonLink
          href={`/customers/${params.id}/pdf?month=${month}&year=${year}&type=transactions`}
          variant="secondary"
        >
          <Download aria-hidden="true" size={20} />
          PDF Daftar Bon
        </ButtonLink>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Daftar Bon</h2>
        {transactions.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-base text-slate-600">
            Tidak ada bon pada bulan ini.
          </p>
        ) : (
          <div className="mt-4 grid gap-4">
            {transactions.map((transaction) => (
              <article
                key={transaction.id}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href={`/transactions/${transaction.id}`}
                        className="text-lg font-bold text-slate-900 hover:text-blue-700"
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
                    <p className="mt-2 text-base text-slate-600">
                      {transaction.tanggal} | Total{" "}
                      <span className="font-semibold text-slate-800">
                        {formatRupiah(transaction.amount_owed)}
                      </span>
                    </p>
                    <p className="mt-1 text-base text-slate-600">
                      Omzet {formatRupiah(transaction.omzet)} | Ongkir{" "}
                      {formatRupiah(transaction.ongkir)}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <ButtonLink
                      href={`/transactions/${transaction.id}`}
                      variant="secondary"
                    >
                      <Eye aria-hidden="true" size={20} />
                      Detail
                    </ButtonLink>
                    {transaction.status === "Piutang" ? (
                      <form action={settleSingleBon}>
                        <input type="hidden" name="customerId" value={params.id} />
                        <input
                          type="hidden"
                          name="transactionId"
                          value={transaction.id}
                        />
                        <SettleSingleBonFields
                          confirmMessage={`Lunaskan bon ${transaction.nomor_bon}?`}
                        />
                      </form>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-base text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
