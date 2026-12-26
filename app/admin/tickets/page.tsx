import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { CircleCheck, Search } from "lucide-react";
import { Pager, TicketList } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { ticketPage, type TicketView } from "@/lib/api";

export const metadata = { title: "Tickets" };

const VIEWS: { key: TicketView; label: string; empty: string }[] = [
  { key: "open", label: "All open", empty: "Every ticket is resolved or closed." },
  { key: "new", label: "New", empty: "No complaint is waiting for validation." },
  { key: "unassigned", label: "Unassigned", empty: "Every open ticket has a technician." },
  { key: "reopened", label: "Reopened", empty: "No customer has reopened a ticket." },
  { key: "done", label: "Resolved", empty: "Nothing is resolved yet." },
];

async function TicketsPage({ searchParams }: PageProps<"/admin/tickets">) {
  const { view: v, q: rawQ, page } = await searchParams;
  const view = VIEWS.find((x) => x.key === v) ?? VIEWS[0];
  const q = (typeof rawQ === "string" ? rawQ : "").trim().slice(0, 200);
  const list = await ticketPage(view.key, page, q);
  const here = view.key === "open" ? "/admin/tickets" : `/admin/tickets?view=${view.key}`;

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
            {x.label}{" "}<span className="num text-muted">{list.counts[x.key]}</span>
          </Link>
        ))}
      </nav>

      {list.rows.length ? (
        <>
          <div className="panel"><TicketList tickets={list.rows} href={(t) => `/admin/tickets/${t.id}`} caption={`${view.label} tickets`} /></div>
          <Pager list={list} path={q ? `${here}${here.includes("?") ? "&" : "?"}q=${encodeURIComponent(q)}` : here} />
        </>
      ) : (
        <EmptyState
          icon={CircleCheck}
          title={q ? `No ticket matches “${q}”` : `No ${view.label.toLowerCase()} tickets`}
          body={q ? "Check the ticket number, or search by customer name." : view.empty}
          action={q ? <Link className="btn btn-quiet" href={here}>Clear search</Link> : undefined}
        />
      )}
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/admin/tickets">) {
  return <Suspense fallback={<PageSkeleton />}><TicketsPage {...props} /></Suspense>;
}
