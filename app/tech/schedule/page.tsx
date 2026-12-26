import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { EmptyState, PageHeader, PriorityChip } from "@/components/ui";
import { Pager } from "@/components/tickets";
import { ticketPage } from "@/lib/api";
import { fmtDate } from "@/lib/data";

export const metadata = { title: "Schedule" };

const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

// shortcut: one list by day on every screen; the week calendar for desktop (§11) waits until technicians ask for it
async function Visits({ searchParams }: PageProps<"/tech/schedule">) {
  const list = await ticketPage("visits", (await searchParams).page);
  const visits = list.rows;
  if (!visits.length) {
    return <EmptyState icon={CalendarDays} title="No visits booked" body="Book a visit when you accept a job, or later from the job; it shows here by day." action={<Link className="btn" href="/tech/jobs">See your jobs</Link>} />;
  }
  const days = Map.groupBy(visits, (t) => fmtDate(t.visitAt!));
  return (
    <div className="grid gap-md">
      {[...days].map(([day, onDay]) => (
        <section key={day} aria-label={day} className="panel grid gap-xs">
          <h2>{day}</h2>
          <ul className="rows">
            {onDay.map((t) => (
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
      <Pager list={list} path="/tech/schedule" />
    </div>
  );
}

export default function Schedule(props: PageProps<"/tech/schedule">) {
  return (
    <>
      <PageHeader title="Schedule" />
      <Suspense fallback={<PageSkeleton />}><Visits {...props} /></Suspense>
    </>
  );
}
