"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Save } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import {
  createProduct,
  updateProduct,
} from "@/app/(protected)/products/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { PRODUCT_TYPE_LABELS, PRODUCT_TYPES } from "@/lib/constants";
import { productClientFormSchema } from "@/lib/validations/product";
import type { ProductFormValues } from "@/types/product";

interface ProductFormProps {
  mode: "create" | "edit";
  productId?: string;
  initialValues?: ProductFormValues;
}

const emptyValues: ProductFormValues = {
  nama: "",
  hargaModal: 0,
  hargaBase: 0,
  tipe: "LM",
};

export function ProductForm({
  mode,
  productId,
  initialValues = emptyValues,
}: ProductFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productClientFormSchema),
    defaultValues: initialValues,
  });

  const selectedType = watch("tipe");

  function submit(values: ProductFormValues) {
    setFormError(null);
    startTransition(() => {
      const action =
        mode === "create"
          ? createProduct(values)
          : updateProduct(productId ?? "", values);

      void action.then((result) => {
        if (!result.success) {
          setFormError(result.error);
          return;
        }

        router.push("/products");
        router.refresh();
      });
    });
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
              Nama Produk
            </label>
            <input
              id="nama"
              type="text"
              disabled={isPending}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              placeholder="Contoh: LM Premium"
              {...register("nama")}
            />
            {errors.nama?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.nama.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-base font-semibold text-slate-700">
              Tipe Produk
            </span>
            <div className="grid grid-cols-2 gap-3">
              {PRODUCT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  disabled={isPending}
                  onClick={() => setValue("tipe", type, { shouldValidate: true })}
                  className={`min-h-14 rounded-xl border px-4 py-3 text-lg font-bold shadow-sm transition focus:outline-none focus:ring-4 ${
                    selectedType === type
                      ? "border-blue-700 bg-blue-700 text-white focus:ring-blue-200"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100 focus:ring-slate-200"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {PRODUCT_TYPE_LABELS[type]}
                </button>
              ))}
            </div>
            <input type="hidden" {...register("tipe")} />
            {errors.tipe?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.tipe.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="hargaModal"
                className="text-base font-semibold text-slate-700"
              >
                Harga Modal
              </label>
              <Controller
                control={control}
                name="hargaModal"
                render={({ field }) => (
                  <CurrencyInput
                    id="hargaModal"
                    name={field.name}
                    value={field.value}
                    disabled={isPending}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.hargaModal?.message ? (
                <p className="text-base font-medium text-red-700">
                  {errors.hargaModal.message}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="hargaBase"
                className="text-base font-semibold text-slate-700"
              >
                Harga Base
              </label>
              <Controller
                control={control}
                name="hargaBase"
                render={({ field }) => (
                  <CurrencyInput
                    id="hargaBase"
                    name={field.name}
                    value={field.value}
                    disabled={isPending}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.hargaBase?.message ? (
                <p className="text-base font-medium text-red-700">
                  {errors.hargaBase.message}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <ButtonLink href="/products" variant="secondary">
          <ArrowLeft aria-hidden="true" size={20} />
          Kembali
        </ButtonLink>
        <Button type="submit" disabled={isPending}>
          <Save aria-hidden="true" size={20} />
          {isPending ? "Menyimpan..." : "Simpan Produk"}
        </Button>
      </div>
    </form>
  );
}
