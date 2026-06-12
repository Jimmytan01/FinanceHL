import { logout } from "@/app/(protected)/actions";
import {
  DesktopNavigation,
  MobileBottomNavigation,
} from "@/components/app-navigation";

export default function AppShell({
  userEmail,
  children,
}: {
  userEmail: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 flex-col border-r border-slate-200 bg-white px-5 py-5 lg:flex">
        <div className="mb-8">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">HL</span>
            <span className="text-base font-semibold text-slate-500">
              Penjualan &amp; Piutang
            </span>
          </div>
          <p className="mt-2 truncate text-sm text-slate-500">{userEmail}</p>
        </div>

        <DesktopNavigation />

        <form action={logout} className="mt-auto">
          <button
            type="submit"
            className="flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-base font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
          >
            Keluar
          </button>
        </form>
      </aside>

      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white lg:hidden">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">HL</span>
            <span className="hidden text-base text-slate-500 sm:inline">
              Penjualan &amp; Piutang
            </span>
          </div>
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

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:ml-72 lg:px-8 lg:pb-8">
        {children}
      </main>

      <MobileBottomNavigation />
    </div>
  );
}
