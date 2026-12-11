import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { EmptyState, PageHeader, PriorityChip } from "@/components/ui";
import { api, type TicketRow } from "@/lib/api";
import { fmtDate, isOpen } from "@/lib/data";

export const metadata = { title: "Schedule" };

const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// shortcut: one list by day on every screen; the week calendar for desktop (§11) waits until technicians ask for it
async function Visits() {
  const visits = (await api<TicketRow[]>("/tickets")).filter((t) => isOpen(t) && t.visitAt).toSorted((a, b) => a.visitAt!.localeCompare(b.visitAt!));
  if (!visits.length) {
    return <EmptyState icon={CalendarDays} title="No visits booked" body="Book a visit when you accept a job, or later from the job; it shows here by day." action={<Link className="btn" href="/tech/jobs">See your jobs</Link>} />;
  }
  const days = Map.groupBy(visits, (t) => fmtDate(t.visitAt!));
  return (
    <div className="grid max-w-[48rem] gap-xl">
      {[...days].map(([day, list]) => (
        <section key={day} aria-label={day} className="grid gap-xs">
          <h2>{day}</h2>
          <ul className="rows border-t border-rule">
            {list.map((t) => (
              <li key={t.id}>
                <Link className="row-link" href={`/tech/jobs/${t.id}`}>
                  <time className="num w-14 shrink-0 font-semibold" dateTime={t.visitAt!}>{time.format(new Date(t.visitAt!))}</time>
                  <span className="grid min-w-0 flex-1 gap-3xs">
                    <span className="font-semibold">{t.customer}, {t.showroom}</span>
                    <span className="text-sm text-ink-2">{t.device}, <span translate="no" className="ref">{t.ticketNo}</span></span>
                  </span>
                  <PriorityChip priority={t.priority} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function Schedule() {
  return (
    <>
      <PageHeader title="Schedule" />
      <Suspense fallback={<PageSkeleton />}><Visits /></Suspense>
    </>
  );
}
