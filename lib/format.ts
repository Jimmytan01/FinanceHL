export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function parseRupiahInput(value: string): number {
  const digitsOnly = value.replace(/[^\d]/g, "");
  return digitsOnly.length > 0 ? Number(digitsOnly) : 0;
}
