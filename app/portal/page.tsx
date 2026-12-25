import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { TicketList, TicketListSkeleton } from "@/components/tickets";
import { PageHeader, Section } from "@/components/ui";
import { api, type Me, type Product, type TicketRow } from "@/lib/api";
import { isOpen } from "@/lib/data";

export const metadata = { title: "Home" };

// the customer's figures, then what is still open; the one filled button on the page opens a ticket
async function Overview() {
  const [products, tickets] = await Promise.all([api<Product[]>("/devices"), api<TicketRow[]>("/tickets")]);
  const open = tickets.filter(isOpen);
  const withTech = open.filter((t) => t.technician).length;
  const toConfirm = tickets.filter((t) => t.status === "resolved").length;
  const closed = tickets.filter((t) => t.status === "closed").length;
  const covered = products.filter((p) => p.inWarranty).length;
  const tiles = [
    { label: "Open tickets", value: open.length, href: "/portal/tickets", part: withTech, of: open.length, note: `${withTech} with a technician`, lead: true },
    { label: "To confirm", value: toConfirm, href: "/portal/tickets?filter=done", part: toConfirm, of: toConfirm + closed, note: `of ${toConfirm + closed} repaired` },
    { label: "Closed", value: closed, href: "/portal/tickets?filter=done", part: closed, of: tickets.length, note: `of ${tickets.length} tickets` },
    { label: "Products", value: products.length, href: "/portal/products", part: covered, of: products.length, note: `${covered} in warranty` },
  ];

  return (
    <div className="grid gap-md">
      <ul className="tiles md:grid-cols-4" aria-label="Your tickets and products">
        {tiles.map((x) => (
          <li key={x.label} className="grid">
            <Link className="tile" href={x.href} data-tone={x.lead ? "accent" : undefined}>
              <span className="tile-head">
                <span className="tile-label">{x.label}</span>
                <span className="tile-go" aria-hidden="true"><ArrowUpRight size={16} strokeWidth={2} /></span>
              </span>
              <span className="tile-figure">{x.value}</span>
              <span className="tile-foot">
                <span className="tile-bar" aria-hidden="true"><span style={{ "--share": x.of ? x.part / x.of : 0 } as React.CSSProperties} /></span>
                <span className="tile-note">{x.note}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <Section title="Open tickets" action={<Link className="text-sm text-link" href="/portal/tickets">All tickets</Link>}>
        {open.length
          ? <TicketList tickets={open.slice(0, 5)} href={(t) => `/portal/tickets/${t.id}`} caption="Your open tickets, newest first" />
          : <p className="text-ink-2">{tickets.length ? "Nothing open. Every issue you reported is resolved." : "No tickets yet. When a screen needs service, open a ticket and track the repair here."}</p>}
      </Section>
    </div>
  );
}

// a login is one showroom's, so the portal says which
async function Where() {
  const me = await api<Me>("/me");
  return <>{[me.showroom, me.company].filter(Boolean).join(", ")}</>;
}

export default function Home() {
  return (
    <>
      <PageHeader title="Your service portal" meta={<Suspense fallback={null}><Where /></Suspense>}>
        <Link className="btn btn-accent" href="/portal/tickets/new"><Plus size={18} strokeWidth={2} aria-hidden="true" />Open a ticket</Link>
      </PageHeader>
      <Suspense fallback={<TicketListSkeleton rows={4} />}><Overview /></Suspense>
    </>
  );
}
