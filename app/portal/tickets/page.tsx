import { Suspense } from "react";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { LinkPending } from "@/components/link-pending";
import { TicketList, TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, type TicketRow } from "@/lib/api";
import { isOpen } from "@/lib/data";

export const metadata = { title: "Your tickets" };

// Open first; the finished ones one tab away rather than in a second list below
const FILTERS: { key: string; label: string; test: (t: TicketRow) => boolean; title: string; empty: string }[] = [
  { key: "open", label: "Open", test: isOpen, title: "Nothing open", empty: "Every issue you reported is resolved." },
  { key: "done", label: "Resolved and closed", test: (t) => !isOpen(t), title: "Nothing resolved yet", empty: "A ticket moves here once the technician resolves it." },
];

async function List({ searchParams }: PageProps<"/portal/tickets">) {
  const { filter } = await searchParams;
  const f = FILTERS.find((x) => x.key === filter) ?? FILTERS[0];
  const mine = await api<TicketRow[]>("/tickets");
  if (!mine.length) {
    return <EmptyState icon={Ticket} title="No tickets yet" body="When an LED product needs service, report it from its page and track the repair here." action={<Link className="btn" href="/portal/products">See your products</Link>} />;
  }
  const list = mine.filter(f.test);
  return (
    <>
      <nav className="tabs mb-lg" aria-label="Ticket filters">
        {FILTERS.map((x) => (
          <Link key={x.key} href={x.key === "open" ? "/portal/tickets" : `/portal/tickets?filter=${x.key}`} aria-current={x.key === f.key ? "page" : undefined}>
            {x.label}{" "}<span className="num text-muted">{mine.filter(x.test).length}</span><LinkPending />
          </Link>
        ))}
      </nav>
      {list.length ? (
        <section aria-label={`${f.label} tickets`} className="panel">
          <TicketList tickets={list} href={(t) => `/portal/tickets/${t.id}`} caption={`${f.label} tickets`} />
        </section>
      ) : (
        <EmptyState icon={Ticket} title={f.title} body={f.empty} />
      )}
    </>
  );
}

export default function Tickets(props: PageProps<"/portal/tickets">) {
  return (
    <>
      <PageHeader title="Your tickets" />
      <Suspense fallback={<TicketListSkeleton />}><List {...props} /></Suspense>
    </>
  );
}
