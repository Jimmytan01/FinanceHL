import { logout } from "@/app/(protected)/actions";
import Link from "next/link";

export default function AppShell({
  userEmail,
  children,
}: {
  userEmail: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">HL</span>
            <span className="hidden text-base text-slate-500 sm:inline">
              Penjualan &amp; Piutang
            </span>
          </div>
          <nav className="hidden items-center gap-2 md:flex">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100"
            >
              Beranda
            </Link>
            <Link
              href="/customers"
              className="rounded-lg px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100"
            >
              Customer
            </Link>
            <Link
              href="/products"
              className="rounded-lg px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100"
            >
              Produk
            </Link>
            <Link
              href="/transactions"
              className="rounded-lg px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100"
            >
              Bon
            </Link>
            <Link
              href="/bonuses"
              className="rounded-lg px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100"
            >
              Bonus
            </Link>
            <Link
              href="/reports"
              className="rounded-lg px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100"
            >
              Laporan
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-[180px] truncate text-sm text-slate-600 sm:inline">
              {userEmail}
            </span>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-base font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
