"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";

import {
  createCustomer,
  updateCustomer,
} from "@/app/(protected)/customers/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { PRODUCT_TYPE_LABELS } from "@/lib/constants";
import { customerClientFormSchema } from "@/lib/validations/customer";
import type { CustomerFormValues } from "@/types/customer";
import type { ProductType } from "@/types/database";

interface CustomerFormProps {
  mode: "create" | "edit";
  customerId?: string;
  initialValues?: CustomerFormValues;
}

const emptyValues: CustomerFormValues = {
  nama: "",
  bonusThreshold: 0,
  lmDiscounts: [],
  brDiscounts: [],
};

export function CustomerForm({
  mode,
  customerId,
  initialValues = emptyValues,
}: CustomerFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerClientFormSchema),
    defaultValues: initialValues,
  });

  const lmFields = useFieldArray({
    control,
    name: "lmDiscounts",
  });
  const brFields = useFieldArray({
    control,
    name: "brDiscounts",
  });

  function submit(values: CustomerFormValues) {
    setFormError(null);
    startTransition(() => {
      const action =
        mode === "create"
          ? createCustomer(values)
          : updateCustomer(customerId ?? "", values);

      void action.then((result) => {
        if (!result.success) {
          setFormError(result.error);
          return;
        }

        router.push("/customers");
        router.refresh();
      });
    });
  }

  function renderDiscountRows(type: ProductType) {
    const fields = type === "LM" ? lmFields : brFields;
    const fieldName = type === "LM" ? "lmDiscounts" : "brDiscounts";
    const fieldErrors =
      type === "LM" ? errors.lmDiscounts : errors.brDiscounts;

    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Diskon {PRODUCT_TYPE_LABELS[type]}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Urutan diskon dipakai berantai dari atas ke bawah.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => fields.append({ percentage: 0 })}
            disabled={isPending}
          >
            <Plus aria-hidden="true" size={20} />
            Tambah Diskon
          </Button>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {fields.fields.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-base text-slate-600">
              Belum ada diskon {PRODUCT_TYPE_LABELS[type]}.
            </p>
          ) : null}

          {fields.fields.map((field, index) => (
            <div
              key={field.id}
              className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-[1fr_auto]"
            >
              <div className="flex flex-col gap-2">
                <label
                  htmlFor={`${fieldName}.${index}.percentage`}
                  className="text-base font-semibold text-slate-700"
                >
                  Diskon ke-{index + 1} (%)
                </label>
                <input
                  id={`${fieldName}.${index}.percentage`}
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  disabled={isPending}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
                  {...register(`${fieldName}.${index}.percentage`, {
                    valueAsNumber: true,
                  })}
                />
                {fieldErrors?.[index]?.percentage?.message ? (
                  <p className="text-base font-medium text-red-700">
                    {fieldErrors[index]?.percentage?.message}
                  </p>
                ) : null}
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  aria-label="Pindah diskon ke atas"
                  title="Pindah ke atas"
                  disabled={isPending || index === 0}
                  onClick={() => fields.swap(index, index - 1)}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp aria-hidden="true" size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Pindah diskon ke bawah"
                  title="Pindah ke bawah"
                  disabled={isPending || index === fields.fields.length - 1}
                  onClick={() => fields.swap(index, index + 1)}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-sm hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowDown aria-hidden="true" size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Hapus diskon"
                  title="Hapus diskon"
                  disabled={isPending}
                  onClick={() => {
                    if (window.confirm("Hapus baris diskon ini?")) {
                      fields.remove(index);
                    }
                  }}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-red-300 bg-white text-red-700 shadow-sm hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 aria-hidden="true" size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-6">
      {formError ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-semibold text-red-700"
        >
          {formError}
        </p>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="nama" className="text-base font-semibold text-slate-700">
              Nama Customer
            </label>
            <input
              id="nama"
              type="text"
              disabled={isPending}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              placeholder="Contoh: Toko Sumber Rejeki"
              {...register("nama")}
            />
            {errors.nama?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.nama.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="bonusThreshold"
              className="text-base font-semibold text-slate-700"
            >
              Batas Bonus
            </label>
            <Controller
              control={control}
              name="bonusThreshold"
              render={({ field }) => (
                <CurrencyInput
                  id="bonusThreshold"
                  name={field.name}
                  value={field.value}
                  disabled={isPending}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.bonusThreshold?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.bonusThreshold.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {renderDiscountRows("LM")}
      {renderDiscountRows("BR")}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <ButtonLink href="/customers" variant="secondary">
          <ArrowLeft aria-hidden="true" size={20} />
          Kembali
        </ButtonLink>
        <Button type="submit" disabled={isPending}>
          <Save aria-hidden="true" size={20} />
          {isPending ? "Menyimpan..." : "Simpan Customer"}
        </Button>
      </div>
    </form>
  );
}
