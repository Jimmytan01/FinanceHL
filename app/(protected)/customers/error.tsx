"use client";

import { Button } from "@/components/ui/button";

export default function CustomersError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
      <h2 className="text-xl font-bold text-red-800">
        Data customer belum bisa dibuka.
      </h2>
      <p className="mt-2 text-base text-red-700">
        Silakan coba lagi. Jika masih gagal, periksa koneksi Supabase.
      </p>
      <Button type="button" variant="danger" className="mt-4" onClick={reset}>
        Coba Lagi
      </Button>
    </div>
  );
}
