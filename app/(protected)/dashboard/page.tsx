export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Beranda</h1>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-lg font-semibold text-slate-800">
          Selamat datang di aplikasi HL.
        </p>
        <p className="mt-2 text-base text-slate-600">
          Ringkasan piutang, omzet, laba, dan bonus akan tampil di sini pada
          fase berikutnya.
        </p>
      </div>
    </div>
  );
}
