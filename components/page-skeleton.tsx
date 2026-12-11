// the shared loading state while a page reads its URL and data
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="grid gap-lg">
      <div className="grid gap-xs"><div className="skeleton h-4 w-24" /><div className="skeleton h-7 w-64 max-w-full" /></div>
      <div className="grid gap-sm">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-12 w-full" />)}
      </div>
    </div>
  );
}
