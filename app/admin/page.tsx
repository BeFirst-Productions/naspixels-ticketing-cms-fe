import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { connection } from "next/server";
import { PageSkeleton } from "@/components/page-skeleton";
import { MonthBars, StackedBar } from "@/components/charts";
import { TicketList } from "@/components/tickets";
import { PageHeader, Section } from "@/components/ui";
import { api, type Report, type TicketRow } from "@/lib/api";
import { fmtDate, type Priority } from "@/lib/data";

export const metadata = { title: "Dashboard" };

const PRIORITY_PARTS: { key: Priority; name: string; color: string }[] = [
  { key: "critical", name: "Critical", color: "var(--color-critical)" },
  { key: "high", name: "High", color: "var(--color-high)" },
  { key: "medium", name: "Medium", color: "var(--color-tone-blue)" },
  { key: "low", name: "Low", color: "var(--color-tone-grey)" },
];

const month = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", ...o });
// 2026-12, the by-month report's key
const ym = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit" });
const toReport = (name: string) => <Link className="text-sm text-link" href={`/admin/reports?report=${name}`}>Full report</Link>;

// every number comes from the report queries (SCAFFOLD §9), so the dashboard and the reports agree
async function Dashboard() {
  // today picks the six months, so it is read per request
  await connection();
  const now = new Date();
  // the last six months, this one included
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 15)));
  const [summary, pending, byMonth, byModel, techs, queue] = await Promise.all([
    api<Report>("/reports/summary"),
    api<Report>("/reports/pending-by-priority"),
    api<Report>(`/reports/by-month?from=${ym.format(months[0])}-01`),
    api<Report>("/reports/by-model"),
    api<Report>("/reports/technicians"),
    api<TicketRow[]>("/tickets/queue?limit=6"),
  ]);
  const s = summary.rows[0] as Record<string, number>;
  const open = Object.fromEntries(pending.rows.map((r) => [String(r.priority).toLowerCase(), Number(r.open)]));
  const filed = Object.fromEntries(byMonth.rows.map((r) => [r.key, Number(r.complaints)]));
  const monthly = months.map((m) => ({ month: month({ month: "short" }).format(m), count: filed[ym.format(m)] ?? 0 }));
  const span = `${month({ month: "long" }).format(months[0])} to ${month({ month: "long", year: "numeric" }).format(months[5])}`;

  return (
    <>
      <PageHeader title="Service desk" meta={<time dateTime={now.toISOString()}>{fmtDate(now.toISOString())}</time>}>
        <Link className="btn" href="/admin/tickets?view=new">Review new tickets</Link>
      </PageHeader>

      {/* the reference's grid: figures, the month and the workload across the top; the queue below with priority and models
          beside it. A phone reads the figures, then the queue, then the rest */}
      <div className="grid gap-md md:grid-cols-12 lg:grid-rows-[auto_auto_1fr]">
        <ul className="tiles md:col-span-12 md:grid-cols-4 lg:col-span-4 lg:col-start-1 lg:row-start-1 lg:grid-cols-2" aria-label="Ticket counts">
          {/* each figure with what it is a part of: the bar draws the share, the line under it says it. The open count leads
              (the one green block on the screen, its bar and arrow white) and names its critical tickets */}
          {([
            { label: "Open tickets", value: s.open, href: "/admin/tickets", part: open.critical ?? 0, of: s.open, note: `${open.critical ?? 0} critical`, lead: true },
            { label: "Unassigned", value: s.unassigned, href: "/admin/tickets?view=unassigned", part: s.unassigned, of: s.open, note: `of ${s.open} open` },
            { label: "Reopened", value: s.reopened, href: "/admin/tickets?view=reopened", part: s.reopened, of: s.open, note: `of ${s.open} open` },
            { label: "Resolved or closed", value: s.done, href: "/admin/tickets?view=done", part: s.done, of: s.open + s.done, note: `of ${s.open + s.done} tickets` },
          ]).map((x) => (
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

        <Section title="Needs attention" className="md:col-span-12 lg:col-span-8 lg:col-start-1 lg:row-span-2 lg:row-start-2" action={<Link className="text-sm text-link" href="/admin/tickets">All tickets</Link>}>
          {queue.length
            ? <TicketList tickets={queue} href={(t) => `/admin/tickets/${t.id}`} caption="Open tickets, most urgent first" />
            : <p className="text-ink-2">No open tickets. New complaints show here first.</p>}
        </Section>

        <Section title="Complaints by month" className="md:col-span-6 lg:col-span-4 lg:col-start-5 lg:row-start-1" action={toReport("by-month")}>
          <MonthBars data={monthly} label={`Complaints per month, ${span}: ${monthly.map((m) => `${m.month} ${m.count}`).join(", ")}`} />
        </Section>

        <Section title="Technician workload" className="md:col-span-6 lg:col-span-4 lg:col-start-9 lg:row-start-1" action={toReport("technicians")}>
          {!techs.rows.length && <p className="text-sm text-ink-2">No ticket is assigned yet.</p>}
          <table className="table" hidden={!techs.rows.length}>
            <caption className="visually-hidden">Tickets per technician</caption>
            <thead><tr><th scope="col">Technician</th><th scope="col" className="num">Open</th><th scope="col" className="num">Done</th></tr></thead>
            <tbody>
              {techs.rows.map((t) => (
                <tr key={t.technician}>
                  <td>{t.technician}</td>
                  <td className="num">{t.open}</td>
                  <td className="num">{t.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="Open by priority" className="md:col-span-6 lg:col-span-4 lg:col-start-9 lg:row-start-2" action={toReport("pending-by-priority")}>
          {Object.values(open).some(Boolean)
            ? <StackedBar label="Open tickets by priority" parts={PRIORITY_PARTS.map((p) => ({ name: p.name, color: p.color, value: open[p.key] ?? 0 }))} />
            : <p className="text-sm text-ink-2">No open tickets.</p>}
        </Section>

        <Section title="Tickets by LED model" className="md:col-span-6 lg:col-span-4 lg:col-start-9 lg:row-start-3" action={toReport("by-model")}>
          {!byModel.rows.length && <p className="text-sm text-ink-2">No tickets yet.</p>}
          <ul className="rows text-sm">
            {byModel.rows.map((m) => (
              <li key={m.model} className="flex justify-between gap-md py-xs"><span className="text-ink-2">{m.model}</span><span className="num font-semibold">{m.tickets}</span></li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Dashboard /></Suspense>;
}
