import { Suspense } from "react";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { LinkPending } from "@/components/link-pending";
import { Pager, TicketList, TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { ticketPage } from "@/lib/api";

export const metadata = { title: "Your tickets" };

// Open first; the finished ones one tab away rather than in a second list below
const FILTERS: { key: "open" | "done"; label: string; title: string; empty: string }[] = [
  { key: "open", label: "Open", title: "Nothing open", empty: "Every issue you reported is resolved." },
  { key: "done", label: "Resolved and closed", title: "Nothing resolved yet", empty: "A ticket moves here once the technician resolves it." },
];

async function List({ searchParams }: PageProps<"/portal/tickets">) {
  const { filter, page } = await searchParams;
  const f = FILTERS.find((x) => x.key === filter) ?? FILTERS[0];
  const list = await ticketPage(f.key, page);
  if (!list.counts.all) {
    return <EmptyState icon={Ticket} title="No tickets yet" body="When an LED product needs service, report it from its page and track the repair here." action={<Link className="btn" href="/portal/products">See your products</Link>} />;
  }
  return (
    <>
      <nav className="tabs mb-lg" aria-label="Ticket filters">
        {FILTERS.map((x) => (
          <Link key={x.key} href={x.key === "open" ? "/portal/tickets" : `/portal/tickets?filter=${x.key}`} aria-current={x.key === f.key ? "page" : undefined}>
            {x.label}{" "}<span className="num text-muted">{list.counts[x.key]}</span><LinkPending />
          </Link>
        ))}
      </nav>
      {list.rows.length ? (
        <>
          <section aria-label={`${f.label} tickets`} className="panel">
            <TicketList tickets={list.rows} href={(t) => `/portal/tickets/${t.id}`} caption={`${f.label} tickets`} />
          </section>
          <Pager list={list} path={f.key === "open" ? "/portal/tickets" : `/portal/tickets?filter=${f.key}`} />
        </>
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
