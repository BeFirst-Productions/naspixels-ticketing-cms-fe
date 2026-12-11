import { Suspense } from "react";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { TicketList, TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, type TicketRow } from "@/lib/api";
import { isOpen } from "@/lib/data";

export const metadata = { title: "Your tickets" };

async function List() {
  const mine = await api<TicketRow[]>("/tickets");
  const now = new Date();
  const open = mine.filter(isOpen);
  const done = mine.filter((t) => !isOpen(t));
  if (!mine.length) {
    return <EmptyState icon={Ticket} title="No tickets yet" body="When an LED product needs service, report it from its page and track the repair here." action={<Link className="btn" href="/portal/products">See your products</Link>} />;
  }
  return (
    <div className="grid gap-2xl">
      <section aria-labelledby="open" className="grid gap-md">
        <h2 id="open">Open <span className="num text-muted">{open.length}</span></h2>
        {open.length ? (
          <TicketList tickets={open} now={now} href={(t) => `/portal/tickets/${t.id}`} caption="Open tickets" />
        ) : (
          <p className="text-ink-2">Nothing open. Every reported issue is resolved.</p>
        )}
      </section>
      {done.length > 0 && (
        <section aria-labelledby="done" className="grid gap-md">
          <h2 id="done">Resolved and closed <span className="num text-muted">{done.length}</span></h2>
          <TicketList tickets={done} now={now} href={(t) => `/portal/tickets/${t.id}`} caption="Resolved and closed tickets" />
        </section>
      )}
    </div>
  );
}

export default function Tickets() {
  return (
    <>
      <PageHeader title="Your tickets" />
      <Suspense fallback={<TicketListSkeleton />}><List /></Suspense>
    </>
  );
}
