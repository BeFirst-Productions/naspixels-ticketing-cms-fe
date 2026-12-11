import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, MonitorOff } from "lucide-react";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, place, type Product } from "@/lib/api";

export const metadata = { title: "Your LED products" };

async function List() {
  const products = await api<Product[]>("/devices");
  if (!products.length) {
    return <EmptyState icon={MonitorOff} title="No products yet" body="NAS Pixels adds your LED screens here once they are registered to your account." />;
  }
  // the API sorts by showroom, then name
  const groups = Map.groupBy(products, (p) => p.showroom.id);
  return (
    <div className="grid max-w-[48rem] gap-xl">
      {[...groups.values()].map((list) => {
        const s = list[0].showroom;
        return (
          <section key={s.id} aria-labelledby={`s-${s.id}`} className="grid gap-xs">
            <div className="flex flex-wrap items-baseline justify-between gap-x-md">
              <h2 id={`s-${s.id}`}>{s.name}</h2>
              <span className="text-sm text-muted">{place(s)}</span>
            </div>
            <ul className="rows border-t border-rule">
              {list.map((d) => (
                <li key={d.id}>
                  <Link className="row-link" href={`/portal/products/${d.id}`}>
                    <span className="grid min-w-0 flex-1 gap-3xs">
                      <span className="font-semibold">{d.name}</span>
                      <span className="text-sm text-ink-2">{d.model && `${d.model}, `}<span translate="no" className="ref">{d.serialNumber}</span></span>
                    </span>
                    <span className="flex flex-col items-end gap-2xs text-sm">
                      {!!d.openTickets && <span className="badge" data-tone="amber">{d.openTickets} open {d.openTickets === 1 ? "ticket" : "tickets"}</span>}
                      {d.warrantyUntil && <span className={d.inWarranty ? "text-muted" : "text-warning"}>{d.inWarranty ? "In warranty" : "Out of warranty"}</span>}
                    </span>
                    <ChevronRight size={18} strokeWidth={1.75} className="text-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export default function Products() {
  return (
    <>
      <PageHeader title="Your LED products" />
      <Suspense fallback={<TicketListSkeleton rows={4} />}><List /></Suspense>
    </>
  );
}
