import { Gift, Plus } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { calculateBonusEligibility } from "@/lib/finance/bonus";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { CustomerBonusSummary } from "@/types/bonus";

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

export default async function BonusesPage() {
  const supabase = createClient();
  const [
    { data: customers, error: customerError },
    { data: paidTransactions, error: transactionError },
    { data: grants, error: grantError },
  ] = await Promise.all([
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

  if (customerError || transactionError || grantError) {
    throw new Error("Data bonus belum bisa dibuka.");
  }

  const omzetByCustomer = sumByCustomer(paidTransactions ?? [], (row) => row.omzet);
  const grantsByCustomer = sumByCustomer(grants ?? [], (row) => row.bonuses_count);

  const summaries: CustomerBonusSummary[] = (customers ?? []).map((customer) => ({
    customerId: customer.id,
    customerName: customer.nama,
    ...calculateBonusEligibility({
      bonusAccumulator: omzetByCustomer.get(customer.id) ?? 0,
      bonusThreshold: customer.bonus_threshold,
      bonusesGranted: grantsByCustomer.get(customer.id) ?? 0,
    }),
  }));

  const eligibleSummaries = summaries.filter(
    (summary) => summary.availableBonuses > 0,
  );
  const otherSummaries = summaries.filter(
    (summary) => summary.availableBonuses === 0,
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Bonus</h1>
        <p className="mt-1 text-base text-slate-600">
          Bonus dihitung dari omzet bon yang sudah Lunas.
        </p>
      </div>

      <section className="rounded-2xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
        <div className="flex items-center gap-2 text-blue-900">
          <Gift aria-hidden="true" size={24} />
          <h2 className="text-xl font-bold">Customer Bisa Diberi Bonus</h2>
        </div>

        {eligibleSummaries.length === 0 ? (
          <p className="mt-4 rounded-xl bg-white p-4 text-base text-slate-700">
            Belum ada customer yang mencapai batas bonus.
          </p>
        ) : (
          <div className="mt-4 grid gap-4">
            {eligibleSummaries.map((summary) => (
              <article
                key={summary.customerId}
                className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">
                      {summary.customerName}
                    </h3>
                    <p className="mt-2 text-base text-slate-700">
                      Omzet lunas:{" "}
                      <span className="font-semibold">
                        {formatRupiah(summary.bonusAccumulator)}
                      </span>
                    </p>
                    <p className="mt-1 text-base text-slate-700">
                      Bonus tersedia:{" "}
                      <span className="font-bold text-blue-800">
                        {summary.availableBonuses}
                      </span>{" "}
                      dari {summary.earnedBonuses} bonus
                    </p>
                  </div>
                  <ButtonLink
                    href={`/transactions/new?bonus=1&customerId=${summary.customerId}`}
                  >
                    <Plus aria-hidden="true" size={20} />
                    Buat Bon Bonus
                  </ButtonLink>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">Ringkasan Customer</h2>
        <div className="mt-4 grid gap-3">
          {otherSummaries.map((summary) => (
            <article
              key={summary.customerId}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {summary.customerName}
                  </h3>
                  <p className="mt-1 text-base text-slate-600">
                    Omzet lunas {formatRupiah(summary.bonusAccumulator)}
                  </p>
                </div>
                <div className="text-left md:text-right">
                  <p className="text-base font-semibold text-slate-700">
                    Bonus tersedia: {summary.availableBonuses}
                  </p>
                  {summary.bonusThreshold > 0 ? (
                    <p className="mt-1 text-base text-slate-600">
                      Kurang {formatRupiah(summary.amountUntilNextBonus)}
                    </p>
                  ) : (
                    <p className="mt-1 text-base text-slate-600">
                      Batas bonus belum diisi
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
