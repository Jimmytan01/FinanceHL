"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, Plus, Save, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";

import {
  createTransaction,
  previewTransactionTotals,
  updateTransaction,
  type TransactionPreviewResult,
} from "@/app/(protected)/transactions/actions";
import { Button, ButtonLink } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import {
  PRODUCT_TYPE_LABELS,
  TRANSACTION_STATUS_LABELS,
  TRANSACTION_STATUSES,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { transactionClientFormSchema } from "@/lib/validations/transaction";
import type {
  CustomerSelectionOption,
  ProductSelectionOption,
  TransactionFormValues,
} from "@/types/transaction";

interface TransactionFormProps {
  mode: "create" | "edit";
  transactionId?: string;
  customers: CustomerSelectionOption[];
  products: ProductSelectionOption[];
  initialValues: TransactionFormValues;
}

export function TransactionForm({
  mode,
  transactionId,
  customers,
  products,
  initialValues,
}: TransactionFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [preview, setPreview] = useState<TransactionPreviewResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isPreviewPending, startPreviewTransition] = useTransition();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionClientFormSchema),
    defaultValues: initialValues,
  });

  const fields = useFieldArray({ control, name: "lines" });
  const watchedValues = useWatch({ control });
  const selectedStatus = watch("status");
  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  useEffect(() => {
    const hasEnoughInput =
      Boolean(watchedValues?.customerId) &&
      Boolean(watchedValues?.tanggal) &&
      Boolean(watchedValues?.nomorBon) &&
      (watchedValues?.lines?.length ?? 0) > 0 &&
      watchedValues?.lines?.every(
        (line) =>
          Boolean(line.productId) &&
          typeof line.quantity === "number" &&
          line.quantity > 0,
      );

    if (!hasEnoughInput) {
      setPreview(null);
      return;
    }

    const timeout = window.setTimeout(() => {
      startPreviewTransition(() => {
        void previewTransactionTotals(watchedValues).then(setPreview);
      });
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [watchedValues]);

  function submit(values: TransactionFormValues) {
    setFormError(null);
    startTransition(() => {
      const action =
        mode === "create"
          ? createTransaction(values)
          : updateTransaction(transactionId ?? "", values);

      void action.then((result) => {
        if (!result.success) {
          setFormError(result.error);
          return;
        }

        router.push(`/transactions/${result.transactionId}`);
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
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="nomorBon"
              className="text-base font-semibold text-slate-700"
            >
              Nomor Bon
            </label>
            <input
              id="nomorBon"
              type="text"
              disabled={isPending}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              placeholder="Contoh: BON-001"
              {...register("nomorBon")}
            />
            {errors.nomorBon?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.nomorBon.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="tanggal"
              className="text-base font-semibold text-slate-700"
            >
              Tanggal
            </label>
            <input
              id="tanggal"
              type="date"
              disabled={isPending}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              {...register("tanggal")}
            />
            {errors.tanggal?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.tanggal.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="customerId"
              className="text-base font-semibold text-slate-700"
            >
              Customer
            </label>
            <select
              id="customerId"
              disabled={isPending}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              {...register("customerId")}
            >
              <option value="">Pilih customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.nama}
                </option>
              ))}
            </select>
            {errors.customerId?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.customerId.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="ongkir"
              className="text-base font-semibold text-slate-700"
            >
              Ongkir
            </label>
            <Controller
              control={control}
              name="ongkir"
              render={({ field }) => (
                <CurrencyInput
                  id="ongkir"
                  name={field.name}
                  value={field.value}
                  disabled={isPending}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.ongkir?.message ? (
              <p className="text-base font-medium text-red-700">
                {errors.ongkir.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Barang</h2>
            <p className="mt-1 text-base text-slate-600">
              Diskon customer dihitung otomatis dari tipe produk.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={isPending}
            onClick={() => fields.append({ productId: "", quantity: 1 })}
          >
            <Plus aria-hidden="true" size={20} />
            Tambah Barang
          </Button>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {fields.fields.map((field, index) => {
            const selectedProduct = productById.get(
              watchedValues.lines?.[index]?.productId ?? "",
            );
            const previewItem =
              preview?.success === true ? preview.data.items[index] : null;

            return (
              <div
                key={field.id}
                className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-[1fr_140px_auto]"
              >
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor={`lines.${index}.productId`}
                    className="text-base font-semibold text-slate-700"
                  >
                    Produk ke-{index + 1}
                  </label>
                  <select
                    id={`lines.${index}.productId`}
                    disabled={isPending}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
                    {...register(`lines.${index}.productId`)}
                  >
                    <option value="">Pilih produk</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.nama} ({PRODUCT_TYPE_LABELS[product.tipe]}) -{" "}
                        {formatRupiah(product.hargaBase)}
                      </option>
                    ))}
                  </select>
                  {selectedProduct ? (
                    <p className="text-base text-slate-600">
                      Tipe {selectedProduct.tipe}, harga base{" "}
                      {formatRupiah(selectedProduct.hargaBase)}
                    </p>
                  ) : null}
                  {errors.lines?.[index]?.productId?.message ? (
                    <p className="text-base font-medium text-red-700">
                      {errors.lines[index]?.productId?.message}
                    </p>
                  ) : null}
                  {previewItem ? (
                    <p className="text-base text-slate-700">
                      Harga setelah diskon:{" "}
                      <span className="font-semibold">
                        {formatRupiah(previewItem.discountedUnitPrice)}
                      </span>{" "}
                      | Omzet baris:{" "}
                      <span className="font-semibold">
                        {formatRupiah(previewItem.lineOmzet)}
                      </span>
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor={`lines.${index}.quantity`}
                    className="text-base font-semibold text-slate-700"
                  >
                    Qty
                  </label>
                  <input
                    id={`lines.${index}.quantity`}
                    type="number"
                    min="1"
                    step="1"
                    disabled={isPending}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
                    {...register(`lines.${index}.quantity`, {
                      valueAsNumber: true,
                    })}
                  />
                  {errors.lines?.[index]?.quantity?.message ? (
                    <p className="text-base font-medium text-red-700">
                      {errors.lines[index]?.quantity?.message}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    aria-label="Hapus barang"
                    title="Hapus barang"
                    disabled={isPending || fields.fields.length === 1}
                    onClick={() => {
                      if (window.confirm("Hapus barang ini dari bon?")) {
                        fields.remove(index);
                      }
                    }}
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-red-300 bg-white text-red-700 shadow-sm hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 aria-hidden="true" size={20} />
                  </button>
                </div>
              </div>
            );
          })}
          {errors.lines?.root?.message ? (
            <p className="text-base font-medium text-red-700">
              {errors.lines.root.message}
            </p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-base font-semibold text-slate-700">
              Status
            </span>
            <div className="grid grid-cols-2 gap-3">
              {TRANSACTION_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setValue("status", status, { shouldValidate: true });
                    if (status === "Piutang") {
                      setValue("paymentDate", null, { shouldValidate: true });
                    }
                  }}
                  className={`min-h-14 rounded-xl border px-4 py-3 text-lg font-bold shadow-sm transition focus:outline-none focus:ring-4 ${
                    selectedStatus === status
                      ? "border-blue-700 bg-blue-700 text-white focus:ring-blue-200"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100 focus:ring-slate-200"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  {TRANSACTION_STATUS_LABELS[status]}
                </button>
              ))}
            </div>
            <input type="hidden" {...register("status")} />
          </div>

          {selectedStatus === "Lunas" ? (
            <div className="flex flex-col gap-2">
              <label
                htmlFor="paymentDate"
                className="text-base font-semibold text-slate-700"
              >
                Tanggal Bayar
              </label>
              <Controller
                control={control}
                name="paymentDate"
                render={({ field }) => (
                  <input
                    id="paymentDate"
                    type="date"
                    value={field.value ?? ""}
                    disabled={isPending}
                    onChange={(event) => field.onChange(event.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
                  />
                )}
              />
              {errors.paymentDate?.message ? (
                <p className="text-base font-medium text-red-700">
                  {errors.paymentDate.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <label className="flex min-h-14 items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg font-semibold text-slate-800">
            <input
              type="checkbox"
              className="h-5 w-5"
              disabled={isPending}
              {...register("isBonus")}
            />
            Bon Bonus
          </label>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="deskripsi"
              className="text-base font-semibold text-slate-700"
            >
              Catatan
            </label>
            <textarea
              id="deskripsi"
              rows={3}
              disabled={isPending}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
              {...register("deskripsi")}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
        <div className="flex items-center gap-2 text-blue-900">
          <Eye aria-hidden="true" size={22} />
          <h2 className="text-xl font-bold">Total Bon</h2>
        </div>
        {isPreviewPending ? (
          <p className="mt-3 text-base text-blue-800">Menghitung total...</p>
        ) : preview?.success === false ? (
          <p className="mt-3 text-base font-semibold text-red-700">
            {preview.error}
          </p>
        ) : preview?.success === true ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-white p-4">
              <p className="text-base text-slate-600">Omzet</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatRupiah(preview.data.omzet)}
              </p>
            </div>
            <div className="rounded-xl bg-white p-4">
              <p className="text-base text-slate-600">Total Ditagih</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatRupiah(preview.data.amountOwed)}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-base text-blue-800">
            Pilih customer dan barang untuk melihat total otomatis.
          </p>
        )}
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <ButtonLink href="/transactions" variant="secondary">
          <ArrowLeft aria-hidden="true" size={20} />
          Kembali
        </ButtonLink>
        <Button type="submit" disabled={isPending}>
          <Save aria-hidden="true" size={20} />
          {isPending ? "Menyimpan..." : "Simpan Bon"}
        </Button>
      </div>
    </form>
  );
}
