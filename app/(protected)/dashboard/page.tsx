import { AlertCircle, BarChart3, Gift, Users } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { calculateBonusEligibility } from "@/lib/finance/bonus";
import {
  calculateReportSummary,
  type ReportTransactionInput,
} from "@/lib/finance/report-summary";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { CustomerBonusSummary } from "@/types/bonus";
import type { TransactionDetail } from "@/types/transaction";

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

function sumByCustomer<T extends { customer_id: string }>(
  rows: T[],
  getValue: (row: T) => number,
): Map<string, number> {
  const totals = new Map<string, number>();

  rows.forEach((row) => {
    totals.set(row.customer_id, (totals.get(row.customer_id) ?? 0) + getValue(row));
  });

  return totals;
}

export default async function DashboardPage() {
  const { month, year } = currentJakartaParts();
  const { start, end } = monthRange(year, month);
  const supabase = createClient();

  const [
    { data: monthlyTransactions, error: monthlyError },
    { data: allUnpaidTransactions, error: unpaidError },
    { data: customers, error: customerError },
    { data: paidTransactions, error: paidError },
    { data: grants, error: grantError },
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "id,nomor_bon,tanggal,customer_id,ongkir,deskripsi,is_bonus,status,payment_date,omzet,laba,amount_owed,deleted_at,created_at,updated_at,customers(id,nama),transaction_items(id,transaction_id,product_id,product_nama,product_tipe,quantity,harga_base,harga_modal,discount_steps,discounted_unit_price,is_bonus_line,line_omzet,line_laba,created_at)",
      )
      .gte("tanggal", start)
      .lte("tanggal", end)
      .is("deleted_at", null),
    supabase
      .from("transactions")
      .select("amount_owed")
      .eq("status", "Piutang")
      .is("deleted_at", null),
    supabase
      .from("customers")
      .select("id,nama,bonus_threshold")
      .is("deleted_at", null)
      .order("nama", { ascending: true }),
    supabase
      .from("transactions")
      .select("customer_id,omzet")
      .eq("status", "Lunas")
      .eq("is_bonus", false)
      .is("deleted_at", null),
    supabase.from("bonus_grants").select("customer_id,bonuses_count"),
  ]);

  if (monthlyError || unpaidError || customerError || paidError || grantError) {
    throw new Error("Ringkasan dashboard belum bisa dibuka.");
  }

  const reportSummary = calculateReportSummary(
    toReportInput((monthlyTransactions ?? []) as TransactionDetail[]),
  );
  const totalPiutang = (allUnpaidTransactions ?? []).reduce(
    (sum, transaction) => sum + transaction.amount_owed,
    0,
  );

  const omzetByCustomer = sumByCustomer(paidTransactions ?? [], (row) => row.omzet);
  const grantsByCustomer = sumByCustomer(grants ?? [], (row) => row.bonuses_count);
  const pendingBonuses: CustomerBonusSummary[] = (customers ?? [])
    .map((customer) => ({
      customerId: customer.id,
      customerName: customer.nama,
      ...calculateBonusEligibility({
        bonusAccumulator: omzetByCustomer.get(customer.id) ?? 0,
        bonusThreshold: customer.bonus_threshold,
        bonusesGranted: grantsByCustomer.get(customer.id) ?? 0,
      }),
    }))
    .filter((summary) => summary.availableBonuses > 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Beranda</h1>
        <p className="mt-1 text-base text-slate-600">
          Ringkasan cepat kondisi piutang, omzet, laba, dan bonus.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          label="Total Piutang"
          value={formatRupiah(totalPiutang)}
          tone="orange"
          icon={<AlertCircle aria-hidden="true" size={24} />}
        />
        <DashboardCard
          label="Omzet Bulan Ini"
          value={formatRupiah(reportSummary.overall.totalOmzet)}
          tone="blue"
          icon={<BarChart3 aria-hidden="true" size={24} />}
        />
        <DashboardCard
          label="Laba Bulan Ini"
          value={formatRupiah(reportSummary.overall.totalLaba)}
          tone="green"
          icon={<BarChart3 aria-hidden="true" size={24} />}
        />
        <DashboardCard
          label="Customer Bonus"
          value={`${pendingBonuses.length} customer`}
          tone="purple"
          icon={<Gift aria-hidden="true" size={24} />}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Rekap Bulan Ini
              </h2>
              <p className="mt-1 text-base text-slate-600">
                Berdasarkan bon tanggal {start} sampai {end}.
              </p>
            </div>
            <ButtonLink href={`/reports?month=${month}&year=${year}`} variant="secondary">
              Laporan
            </ButtonLink>
          </div>
          <div className="mt-5 grid gap-3 text-base text-slate-700">
            <SummaryLine label="Omzet LM" value={formatRupiah(reportSummary.overall.omzetLm)} />
            <SummaryLine label="Omzet BR" value={formatRupiah(reportSummary.overall.omzetBr)} />
            <SummaryLine
              label="Sudah Dibayar"
              value={formatRupiah(reportSummary.overall.totalSudahDibayar)}
            />
            <SummaryLine
              label="Jumlah Bon"
              value={`${reportSummary.overall.transactionCount} bon`}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Bonus Perlu Diproses
              </h2>
              <p className="mt-1 text-base text-slate-600">
                Customer yang sudah mencapai batas bonus.
              </p>
            </div>
            <ButtonLink href="/bonuses" variant="secondary">
              Bonus
            </ButtonLink>
          </div>

          {pendingBonuses.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-base text-slate-600">
              Belum ada bonus yang perlu diberikan.
            </p>
          ) : (
            <div className="mt-5 grid gap-3">
              {pendingBonuses.slice(0, 5).map((summary) => (
                <div
                  key={summary.customerId}
                  className="rounded-xl border border-blue-100 bg-blue-50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <Users
                      aria-hidden="true"
                      size={22}
                      className="mt-1 text-blue-700"
                    />
                    <div>
                      <p className="text-base font-bold text-slate-900">
                        {summary.customerName}
                      </p>
                      <p className="mt-1 text-base text-slate-700">
                        Tersedia {summary.availableBonuses} bonus
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function DashboardCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: "orange" | "blue" | "green" | "purple";
}) {
  const toneClasses = {
    orange: "border-orange-200 bg-orange-50 text-orange-800",
    blue: "border-blue-200 bg-blue-50 text-blue-800",
    green: "border-green-200 bg-green-50 text-green-800",
    purple: "border-violet-200 bg-violet-50 text-violet-800",
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`inline-flex rounded-xl border p-3 ${toneClasses}`}>
        {icon}
      </div>
      <p className="mt-4 text-base font-semibold text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
      <span>{label}</span>
      <span className="font-bold text-slate-900">{value}</span>
    </div>
  );
}
