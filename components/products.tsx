import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { place, type Product } from "@/lib/api";

// a customer's screens by showroom; `href` says where a row leads (its page, or straight to reporting a fault on it)
export function ProductGroups({ products, href }: { products: Product[]; href: (p: Product) => string }) {
  // the API sorts by showroom, then name
  const groups = Map.groupBy(products, (p) => p.showroom.id);
  return (
    <div className="grid gap-md">
      {[...groups.values()].map((list) => {
        const s = list[0].showroom;
        return (
          <section key={s.id} aria-labelledby={`s-${s.id}`} className="panel grid gap-xs">
            <div className="flex flex-wrap items-baseline justify-between gap-x-md">
              <h2 id={`s-${s.id}`}>{s.name}</h2>
              <span className="text-sm text-muted">{place(s)}</span>
            </div>
            <ul className="rows">
              {list.map((d) => (
                <li key={d.id}>
                  <Link className="row-link" href={href(d)}>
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
