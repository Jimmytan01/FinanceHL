import { Download } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import {
  calculateReportSummary,
  type ReportTransactionInput,
} from "@/lib/finance/report-summary";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { TransactionDetail } from "@/types/transaction";

interface ReportsPageProps {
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

function toReportInput(
  transactions: TransactionDetail[],
): ReportTransactionInput[] {
  return transactions.map((transaction) => ({
    id: transaction.id,
    customerId: transaction.customer_id,
    customerName: transaction.customers?.nama ?? "Customer tidak ditemukan",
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

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const current = currentJakartaParts();
  const month = normalizeMonth(searchParams?.month, current.month);
  const year = normalizeYear(searchParams?.year, current.year);
  const { start, end } = monthRange(year, month);
  const selectedMonthLabel =
    MONTHS.find((item) => item.value === month)?.label ?? "";
  const supabase = createClient();

  const { data, error } = await supabase
    .from("transactions")
    .select(
      "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama),transaction_items(id,transaction_id,product_id,product_nama,product_tipe,quantity,harga_base,harga_modal,discount_steps,discounted_unit_price,is_bonus_line,line_omzet,line_laba,created_at)",
    )
    .gte("tanggal", start)
    .lte("tanggal", end)
    .is("deleted_at", null)
    .order("tanggal", { ascending: true });

  if (error) {
    throw new Error("Data laporan belum bisa dibuka.");
  }

  const transactions = (data ?? []) as TransactionDetail[];
  const summary = calculateReportSummary(toReportInput(transactions));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Laporan
          </h1>
          <p className="mt-1 text-base text-slate-600">
            Rekap bulan {selectedMonthLabel} {year}.
          </p>
        </div>
        <ButtonLink
          href={`/reports/pdf?month=${month}&year=${year}`}
          variant="secondary"
        >
          <Download aria-hidden="true" size={20} />
          Download PDF
        </ButtonLink>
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
        <SummaryCard label="Total Omzet" value={formatRupiah(summary.overall.totalOmzet)} />
        <SummaryCard label="Total Laba" value={formatRupiah(summary.overall.totalLaba)} />
        <SummaryCard
          label="Total Piutang"
          value={formatRupiah(summary.overall.totalPiutang)}
        />
        <SummaryCard
          label="Sudah Dibayar"
          value={formatRupiah(summary.overall.totalSudahDibayar)}
        />
        <SummaryCard label="Omzet LM" value={formatRupiah(summary.overall.omzetLm)} />
        <SummaryCard label="Omzet BR" value={formatRupiah(summary.overall.omzetBr)} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Per Customer</h2>
        <div className="mt-4 grid gap-3">
          {summary.byCustomer.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-base text-slate-600">
              Belum ada bon pada bulan ini.
            </p>
          ) : (
            summary.byCustomer.map((customer) => (
              <article
                key={customer.customerId}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <h3 className="text-lg font-bold text-slate-900">
                  {customer.customerName}
                </h3>
                <div className="mt-3 grid gap-2 text-base text-slate-700 md:grid-cols-3">
                  <p>Omzet {formatRupiah(customer.totalOmzet)}</p>
                  <p>Laba {formatRupiah(customer.totalLaba)}</p>
                  <p>Piutang {formatRupiah(customer.totalPiutang)}</p>
                  <p>Dibayar {formatRupiah(customer.totalSudahDibayar)}</p>
                  <p>LM {formatRupiah(customer.omzetLm)}</p>
                  <p>BR {formatRupiah(customer.omzetBr)}</p>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Per Tipe Produk</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {summary.byProductType.map((item) => (
            <div
              key={item.productType}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <p className="text-base text-slate-600">Omzet {item.productType}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatRupiah(item.omzet)}
              </p>
            </div>
          ))}
        </div>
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
