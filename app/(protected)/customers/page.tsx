import Link from "next/link";
import { Edit, Eye, Plus, Search } from "lucide-react";

import { softDeleteCustomer } from "@/app/(protected)/customers/actions";
import { ButtonLink } from "@/components/ui/button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/format";
import type { Customer, DiscountStep, ProductType } from "@/types/database";

interface CustomersPageProps {
  searchParams?: {
    q?: string;
  };
}

type CustomerListRow = Customer & {
  discount_steps: DiscountStep[];
};

function formatDiscountSummary(
  steps: DiscountStep[],
  productType: ProductType,
): string {
  const values = steps
    .filter((step) => step.product_type === productType)
    .sort((a, b) => a.step_order - b.step_order)
    .map((step) => `${step.percentage}%`);

  return values.length > 0 ? values.join(" lalu ") : "Tidak ada";
}

export default async function CustomersPage({
  searchParams,
}: CustomersPageProps) {
  const q = searchParams?.q?.trim() ?? "";
  const supabase = createClient();

  let query = supabase
    .from("customers")
    .select(
      "id,nama,bonus_threshold,deleted_at,created_at,updated_at,discount_steps(id,customer_id,product_type,step_order,percentage,created_at,updated_at)",
    )
    .is("deleted_at", null)
    .order("nama", { ascending: true });

  if (q) {
    query = query.ilike("nama", `%${q}%`);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error("Daftar customer belum bisa dibuka.");
  }

  const customers = (data ?? []) as CustomerListRow[];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Customer
          </h1>
          <p className="mt-1 text-base text-slate-600">
            Kelola nama customer, batas bonus, dan diskon LM/BR.
          </p>
        </div>
        <ButtonLink href="/customers/new">
          <Plus aria-hidden="true" size={20} />
          Tambah Customer
        </ButtonLink>
      </div>

      <form className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
        <label htmlFor="q" className="sr-only">
          Cari customer
        </label>
        <div className="relative flex-1">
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
            placeholder="Cari nama customer..."
            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
        >
          Cari
        </button>
      </form>

      {customers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-slate-800">
            {q ? "Customer tidak ditemukan." : "Belum ada customer."}
          </p>
          <p className="mt-2 text-base text-slate-600">
            Tambahkan customer pertama untuk mulai membuat bon.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {customers.map((customer) => (
            <article
              key={customer.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <Link
                    href={`/customers/${customer.id}`}
                    className="text-xl font-bold text-slate-900 hover:text-blue-700"
                  >
                    {customer.nama}
                  </Link>
                  <p className="mt-2 text-base text-slate-700">
                    Batas bonus:{" "}
                    <span className="font-semibold">
                      {formatRupiah(customer.bonus_threshold)}
                    </span>
                  </p>
                  <div className="mt-3 grid gap-2 text-base text-slate-700 sm:grid-cols-2">
                    <p>
                      Diskon LM:{" "}
                      <span className="font-semibold">
                        {formatDiscountSummary(customer.discount_steps, "LM")}
                      </span>
                    </p>
                    <p>
                      Diskon BR:{" "}
                      <span className="font-semibold">
                        {formatDiscountSummary(customer.discount_steps, "BR")}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                  <ButtonLink
                    href={`/customers/${customer.id}`}
                    variant="secondary"
                  >
                    <Eye aria-hidden="true" size={20} />
                    Detail
                  </ButtonLink>
                  <ButtonLink
                    href={`/customers/${customer.id}/edit`}
                    variant="secondary"
                  >
                    <Edit aria-hidden="true" size={20} />
                    Edit
                  </ButtonLink>
                  <form action={softDeleteCustomer}>
                    <input
                      type="hidden"
                      name="customerId"
                      value={customer.id}
                    />
                    <ConfirmSubmitButton
                      confirmMessage={`Hapus customer "${customer.nama}"? Riwayat lama tetap tersimpan.`}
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
