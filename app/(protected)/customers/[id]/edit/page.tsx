import { notFound } from "next/navigation";

import { CustomerForm } from "@/components/features/customers/customer-form";
import { createClient } from "@/lib/supabase/server";
import type { CustomerFormValues } from "@/types/customer";
import type { Customer, DiscountStep } from "@/types/database";

interface EditCustomerPageProps {
  params: {
    id: string;
  };
}

type CustomerEditRow = Customer & {
  discount_steps: DiscountStep[];
};

function toFormValues(customer: CustomerEditRow): CustomerFormValues {
  const sortedSteps = [...customer.discount_steps].sort(
    (a, b) => a.step_order - b.step_order,
  );

  return {
    nama: customer.nama,
    bonusThreshold: customer.bonus_threshold,
    lmDiscounts: sortedSteps
      .filter((step) => step.product_type === "LM")
      .map((step) => ({ percentage: step.percentage })),
    brDiscounts: sortedSteps
      .filter((step) => step.product_type === "BR")
      .map((step) => ({ percentage: step.percentage })),
  };
}

export default async function EditCustomerPage({
  params,
}: EditCustomerPageProps) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("customers")
    .select(
      "id,nama,bonus_threshold,deleted_at,created_at,updated_at,discount_steps(id,customer_id,product_type,step_order,percentage,created_at,updated_at)",
    )
    .eq("id", params.id)
    .is("deleted_at", null)
    .single();

  if (error || !data) {
    notFound();
  }

  const customer = data as CustomerEditRow;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Edit Customer
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Perbarui data untuk {customer.nama}.
        </p>
      </div>
      <CustomerForm
        mode="edit"
        customerId={customer.id}
        initialValues={toFormValues(customer)}
      />
    </div>
  );
}
