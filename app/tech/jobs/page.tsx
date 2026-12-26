import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { ClipboardList } from "lucide-react";
import { EmptyState, PageHeader, PriorityChip, StatusBadge } from "@/components/ui";
import { Pager } from "@/components/tickets";
import { ticketPage, type TicketView } from "@/lib/api";
import { fmtShort } from "@/lib/data";

export const metadata = { title: "Your jobs" };

// RLS gives a technician only the jobs assigned to them
const FILTERS: { key: TicketView; label: string; empty: string }[] = [
  { key: "active", label: "Active", empty: "New assignments arrive here, with the site and the device." },
  { key: "today", label: "Today", empty: "No visit is booked for today." },
  { key: "hold", label: "On hold", empty: "No job is waiting on parts, the customer or access." },
  { key: "done", label: "Done", empty: "Jobs you resolve show here." },
];

async function Jobs({ searchParams }: PageProps<"/tech/jobs">) {
  const { filter, page } = await searchParams;
  const f = FILTERS.find((x) => x.key === filter) ?? FILTERS[0];
  const list = await ticketPage(f.key, page);
  return (
    <>
      <PageHeader title="Your jobs" />
      <nav className="tabs mb-lg" aria-label="Job filters">
        {FILTERS.map((x) => (
          <Link key={x.key} href={x.key === "active" ? "/tech/jobs" : `/tech/jobs?filter=${x.key}`} aria-current={x.key === f.key ? "page" : undefined}>
            {x.label}{" "}<span className="num text-muted">{list.counts[x.key]}</span><LinkPending />
          </Link>
        ))}
      </nav>
      {list.rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title={`No ${f.label.toLowerCase()} jobs`} body={f.empty} />
      ) : (
        <ul className="grid gap-xs">
          {list.rows.map((t) => (
            <li key={t.id}>
              <Link className="card grid gap-xs" href={`/tech/jobs/${t.id}`}>
                <span className="flex items-center justify-between gap-sm">
                  <span translate="no" className="ref text-muted">{t.ticketNo}</span>
                  <StatusBadge status={t.status} />
                </span>
                <span className="font-semibold">{t.title}</span>
                <span className="text-sm text-ink-2">{t.customer}, {t.showroom}, {t.device}</span>
                <span className="flex flex-wrap items-center gap-sm text-sm">
                  <PriorityChip priority={t.priority} />
                  {t.visitAt && <span className="ml-auto text-muted">Visit <time dateTime={t.visitAt}>{fmtShort(t.visitAt)}</time></span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager list={list} path={f.key === "active" ? "/tech/jobs" : `/tech/jobs?filter=${f.key}`} />
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/tech/jobs">) {
  return <Suspense fallback={<PageSkeleton />}><Jobs {...props} /></Suspense>;
}
