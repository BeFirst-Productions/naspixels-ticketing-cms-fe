import { Suspense } from "react";
import Link from "next/link";
import { MonitorOff, Search } from "lucide-react";
import { KINDS } from "@/components/customers";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type Product } from "@/lib/api";
import { fmtDate } from "@/lib/data";

export const metadata = { title: "LED devices" };

// every customer's devices in one list; editing stays on the customer's page, which each row opens at that device
const VIEWS: { key: string; label: string; test: (d: Product) => boolean; empty: string }[] = [
  { key: "all", label: "All", test: () => true, empty: "" },
  { key: "open", label: "With open tickets", test: (d) => !!d.openTickets, empty: "No device has an open ticket." },
  { key: "expired", label: "Out of warranty", test: (d) => !d.inWarranty, empty: "Every device is in warranty." },
];

function Warranty({ d }: { d: Product }) {
  if (!d.warrantyUntil) return <span className="text-muted">No date</span>;
  return (
    <span className="grid gap-3xs">
      <span className="badge w-fit" data-tone={d.inWarranty ? "green" : "orange"}>{d.inWarranty ? "In warranty" : "Expired"}</span>
      <span className="text-sm text-muted">{d.inWarranty ? "until" : "on"} {fmtDate(d.warrantyUntil)}</span>
    </span>
  );
}

const href = (d: Product) => `/admin/customers/${d.customer?.id}#device-${d.id}`;
const what = (d: Product) => [d.model, d.name !== KINDS[d.category] && KINDS[d.category]].filter(Boolean).join(", ");

async function List({ searchParams }: PageProps<"/admin/devices">) {
  const { view: v, q: rawQ } = await searchParams;
  const view = VIEWS.find((x) => x.key === v) ?? VIEWS[0];
  const q = (typeof rawQ === "string" ? rawQ : "").trim().toLowerCase();
  const all = await api<Product[]>("/devices");
  const list = all.filter(view.test).filter((d) => !q || `${d.serialNumber} ${d.name} ${d.model ?? ""} ${d.customer?.name ?? ""} ${d.showroom.name}`.toLowerCase().includes(q));
  const here = (key: string) => `/admin/devices${key === "all" ? "" : `?view=${key}`}`;

  if (!all.length) {
    return <EmptyState icon={MonitorOff} title="No LED devices yet" body="Devices are added on each customer's page, during onboarding or later." action={<Link className="btn" href="/admin/customers">Go to customers</Link>} />;
  }
  return (
    <>
      <div className="mb-lg flex flex-wrap items-end justify-between gap-md">
        <nav className="tabs" aria-label="Device views">
          {VIEWS.map((x) => (
            <Link key={x.key} href={here(x.key)} aria-current={x.key === view.key ? "page" : undefined}>
              {x.label}{" "}<span className="num text-muted">{all.filter(x.test).length}</span>
            </Link>
          ))}
        </nav>
        <form role="search" action="/admin/devices" className="relative w-full sm:w-72">
          {view.key !== "all" && <input type="hidden" name="view" value={view.key} />}
          <label htmlFor="q" className="visually-hidden">Search devices</label>
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-sm -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Serial, customer or model…" className="input pl-xl" autoComplete="off" />
        </form>
      </div>

      {!list.length ? (
        <EmptyState
          icon={MonitorOff}
          title={q ? `No device matches “${q}”` : `No devices ${view.label.toLowerCase()}`}
          body={q ? "Check the serial number, or search by customer or model." : view.empty}
          action={q ? <Link className="btn btn-quiet" href={here(view.key)}>Clear search</Link> : undefined}
        />
      ) : (
        <>
          <div className="hidden md:block">
            <table className="table">
              <caption className="visually-hidden">{view.label} LED devices</caption>
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Customer and showroom</th>
                  <th scope="col">Warranty</th>
                  <th scope="col" className="num">Open tickets</th>
                </tr>
              </thead>
              <tbody>
                {list.map((d) => (
                  <tr key={d.id}>
                    <td className="max-w-[22rem]">
                      <Link className="cell-link grid gap-3xs" href={href(d)}>
                        <span className="truncate">{d.name}</span>
                        <span className="truncate font-normal text-muted">
                          {what(d) && `${what(d)}, `}<span translate="no" className="ref">{d.serialNumber}</span>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className="block">{d.customer?.name}</span>
                      <span className="block text-muted">{d.showroom.name}</span>
                    </td>
                    <td><Warranty d={d} /></td>
                    <td className="num">{d.openTickets || <span className="text-muted">0</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="grid gap-xs md:hidden" aria-label={`${view.label} LED devices`}>
            {list.map((d) => (
              <li key={d.id}>
                <Link className="card grid gap-xs" href={href(d)}>
                  <span className="flex items-start justify-between gap-sm">
                    <span className="grid gap-3xs">
                      <span className="font-semibold">{d.name}</span>
                      <span translate="no" className="ref text-sm text-muted">{d.serialNumber}</span>
                    </span>
                    {d.warrantyUntil && <span className="badge" data-tone={d.inWarranty ? "green" : "orange"}>{d.inWarranty ? "In warranty" : "Expired"}</span>}
                  </span>
                  <span className="text-sm text-ink-2">{d.customer?.name}, {d.showroom.name}</span>
                  {!!d.openTickets && <span className="text-sm">{d.openTickets} open {d.openTickets === 1 ? "ticket" : "tickets"}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export default function Devices(props: PageProps<"/admin/devices">) {
  return (
    <>
      <PageHeader title="LED devices" back={BACK.more} />
      <Suspense fallback={<TicketListSkeleton />}><List {...props} /></Suspense>
    </>
  );
}
