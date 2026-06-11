"use client";

import { useEffect, useState } from "react";

import { formatRupiah, parseRupiahInput } from "@/lib/format";

interface CurrencyInputProps {
  id: string;
  name: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function CurrencyInput({
  id,
  name,
  value,
  onChange,
  disabled = false,
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState(formatRupiah(value));

  useEffect(() => {
    setDisplayValue(formatRupiah(value));
  }, [value]);

  return (
    <input
      id={id}
      name={name}
      type="text"
      inputMode="numeric"
      value={displayValue}
      disabled={disabled}
      onChange={(event) => {
        const parsed = parseRupiahInput(event.target.value);
        onChange(parsed);
        setDisplayValue(formatRupiah(parsed));
      }}
      className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
    />
  );
}
