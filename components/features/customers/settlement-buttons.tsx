"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";

function SubmitButton({
  label,
  pendingLabel,
}: {
  label: string;
  pendingLabel: string;
}) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending}>
      <CheckCircle2 aria-hidden="true" size={20} />
      {pending ? pendingLabel : label}
    </Button>
  );
}

export function SettleSingleBonFields({
  confirmMessage,
}: {
  confirmMessage: string;
}) {
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10),
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-2">
        <label className="text-base font-semibold text-slate-700">
          Tanggal Bayar
        </label>
        <input
          name="paymentDate"
          type="date"
          value={paymentDate}
          onChange={(event) => setPaymentDate(event.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        />
      </div>
      <div
        onClick={(event) => {
          if (!window.confirm(confirmMessage)) {
            event.preventDefault();
          }
        }}
      >
        <SubmitButton label="Lunas" pendingLabel="Memproses..." />
      </div>
    </div>
  );
}

export function SettleMonthFields({ confirmMessage }: { confirmMessage: string }) {
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10),
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-2">
        <label className="text-base font-semibold text-slate-700">
          Tanggal Bayar
        </label>
        <input
          name="paymentDate"
          type="date"
          value={paymentDate}
          onChange={(event) => setPaymentDate(event.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
        />
      </div>
      <div
        onClick={(event) => {
          if (!window.confirm(confirmMessage)) {
            event.preventDefault();
          }
        }}
      >
        <SubmitButton label="Lunaskan Bulan Ini" pendingLabel="Memproses..." />
      </div>
    </div>
  );
}
