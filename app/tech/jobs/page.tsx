import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { EmptyState, PageHeader, PriorityChip, StatusBadge } from "@/components/ui";
import { api, type TicketRow } from "@/lib/api";
import { fmtDate, fmtShort, isOpen, isOverdue, slaText } from "@/lib/data";

export const metadata = { title: "Your jobs" };

// RLS gives a technician only the jobs assigned to them
const FILTERS: { key: string; label: string; test: (t: TicketRow, now: Date) => boolean; empty: string }[] = [
  { key: "active", label: "Active", test: (t) => isOpen(t) && t.status !== "on_hold", empty: "New assignments arrive here, with the site and the device." },
  { key: "today", label: "Today", test: (t, now) => !!t.visitAt && fmtDate(t.visitAt) === fmtDate(now.toISOString()), empty: "No visit is booked for today." },
  { key: "hold", label: "On hold", test: (t) => t.status === "on_hold", empty: "No job is waiting on parts, the customer or access." },
  { key: "done", label: "Done", test: (t) => !isOpen(t), empty: "Jobs you resolve show here." },
];

async function Jobs({ searchParams }: PageProps<"/tech/jobs">) {
  const { filter } = await searchParams;
  const f = FILTERS.find((x) => x.key === filter) ?? FILTERS[0];
  const mine = await api<TicketRow[]>("/tickets");
  const now = new Date();
  const list = mine.filter((t) => f.test(t, now));
  return (
    <>
      <PageHeader title="Your jobs" />
      <nav className="tabs mb-lg" aria-label="Job filters">
        {FILTERS.map((x) => (
          <Link key={x.key} href={x.key === "active" ? "/tech/jobs" : `/tech/jobs?filter=${x.key}`} aria-current={x.key === f.key ? "page" : undefined}>
            {x.label}{" "}<span className="num text-muted">{mine.filter((t) => x.test(t, now)).length}</span>
          </Link>
        ))}
      </nav>
      {list.length === 0 ? (
        <EmptyState icon={ClipboardList} title={`No ${f.label.toLowerCase()} jobs`} body={f.empty} />
      ) : (
        <ul className="grid max-w-[48rem] gap-xs">
          {list.map((t) => (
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
                  {slaText(t, now) && <span className={isOverdue(t, now) ? "overdue" : "text-ink-2"}>{slaText(t, now)}</span>}
                  {t.visitAt && <span className="ml-auto text-muted">Visit <time dateTime={t.visitAt}>{fmtShort(t.visitAt)}</time></span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/tech/jobs">) {
  return <Suspense fallback={<PageSkeleton />}><Jobs {...props} /></Suspense>;
}
