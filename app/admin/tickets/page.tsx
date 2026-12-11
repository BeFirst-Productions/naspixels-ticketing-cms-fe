import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { CircleCheck, Search } from "lucide-react";
import { TicketList } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, type TicketRow } from "@/lib/api";
import { isOpen, isOverdue } from "@/lib/data";

export const metadata = { title: "Tickets" };

const VIEWS: { key: string; label: string; test: (t: TicketRow, now: Date) => boolean; empty: string }[] = [
  { key: "open", label: "All open", test: isOpen, empty: "Every ticket is resolved or closed." },
  { key: "new", label: "New", test: (t) => t.status === "new" || t.status === "under_review", empty: "No complaint is waiting for validation." },
  { key: "unassigned", label: "Unassigned", test: (t) => isOpen(t) && !t.technician, empty: "Every open ticket has a technician." },
  { key: "overdue", label: "Past SLA", test: isOverdue, empty: "No open ticket is past its SLA." },
  { key: "escalated", label: "Escalated", test: (t) => isOpen(t) && t.isEscalated, empty: "No ticket is escalated." },
  { key: "reopened", label: "Reopened", test: (t) => t.status === "reopened", empty: "No customer has reopened a ticket." },
  { key: "done", label: "Resolved", test: (t) => t.status === "resolved" || t.status === "closed", empty: "Nothing is resolved yet." },
];

async function TicketsPage({ searchParams }: PageProps<"/admin/tickets">) {
  const { view: v, q: rawQ } = await searchParams;
  const view = VIEWS.find((x) => x.key === v) ?? VIEWS[0];
  const q = (typeof rawQ === "string" ? rawQ : "").trim().toLowerCase();
  const all = await api<TicketRow[]>("/tickets");
  const now = new Date();
  const list = all.filter((t) => view.test(t, now)).filter((t) => !q || `${t.ticketNo} ${t.title} ${t.customer}`.toLowerCase().includes(q));

  return (
    <>
      <PageHeader title="Tickets">
        <form role="search" action="/admin/tickets" className="relative w-full sm:w-72">
          {view.key !== "open" && <input type="hidden" name="view" value={view.key} />}
          <label htmlFor="q" className="visually-hidden">Search tickets</label>
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-sm -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Search tickets…" className="input pl-xl" autoComplete="off" />
        </form>
      </PageHeader>

      <nav className="tabs mb-lg" aria-label="Ticket views">
        {VIEWS.map((x) => (
          <Link key={x.key} href={x.key === "open" ? "/admin/tickets" : `/admin/tickets?view=${x.key}`} aria-current={x.key === view.key ? "page" : undefined}>
            {x.label}{" "}<span className="num text-muted">{all.filter((t) => x.test(t, now)).length}</span>
          </Link>
        ))}
      </nav>

      {list.length ? (
        <TicketList tickets={list} now={now} href={(t) => `/admin/tickets/${t.id}`} caption={`${view.label} tickets`} />
      ) : (
        <EmptyState
          icon={CircleCheck}
          title={q ? `No ticket matches “${q}”` : `No ${view.label.toLowerCase()} tickets`}
          body={q ? "Check the ticket number, or search by customer name." : view.empty}
          action={q ? <Link className="btn btn-quiet" href={view.key === "open" ? "/admin/tickets" : `/admin/tickets?view=${view.key}`}>Clear search</Link> : undefined}
        />
      )}
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/admin/tickets">) {
  return <Suspense fallback={<PageSkeleton />}><TicketsPage {...props} /></Suspense>;
}
