export default function ProtectedLoading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-9 w-48 animate-pulse rounded-xl bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
      </div>
      <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
    </div>
  );
}
