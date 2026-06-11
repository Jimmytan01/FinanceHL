import { CustomerForm } from "@/components/features/customers/customer-form";

export default function NewCustomerPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Tambah Customer
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Isi data customer dan diskon untuk LM serta BR.
        </p>
      </div>
      <CustomerForm mode="create" />
    </div>
  );
}
