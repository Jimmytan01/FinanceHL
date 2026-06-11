export default function ProductsLoading() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-9 w-40 animate-pulse rounded-xl bg-slate-200" />
      <div className="h-20 animate-pulse rounded-2xl bg-slate-200" />
      <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
      <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
    </div>
  );
}
