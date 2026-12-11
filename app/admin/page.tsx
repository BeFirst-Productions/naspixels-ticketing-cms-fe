import { Suspense } from "react";
import Link from "next/link";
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
    api<TicketRow[]>("/tickets?queue=6"),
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

      <dl className="stats mb-xl">
        {[
          ["Open tickets", s.open, "/admin/tickets"],
          ["Unassigned", s.unassigned, "/admin/tickets?view=unassigned"],
          ["Past SLA", s.overdue, "/admin/tickets?view=overdue"],
          ["Resolved or closed", s.done, "/admin/tickets?view=done"],
        ].map(([label, value, href]) => (
          <div key={label} className="grid gap-2xs">
            <dt className="text-sm text-muted">{label}</dt>
            <dd><Link href={href as string} className="num text-2xl font-semibold no-underline hover:underline">{value}</Link></dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-x-xl gap-y-2xl md:grid-cols-12">
        <Section title="Needs attention" className="md:col-span-12" action={<Link className="text-sm text-link" href="/admin/tickets">All tickets</Link>}>
          {queue.length
            ? <TicketList tickets={queue} now={now} href={(t) => `/admin/tickets/${t.id}`} caption="Open tickets, overdue first" />
            : <p className="text-ink-2">No open tickets. New complaints show here first.</p>}
        </Section>

        <div className="grid content-start gap-2xl md:col-span-6 lg:col-span-4">
          <Section title="Open by priority" action={toReport("pending-by-priority")}>
            <StackedBar label="Open tickets by priority" parts={PRIORITY_PARTS.map((p) => ({ name: p.name, color: p.color, value: open[p.key] ?? 0 }))} />
          </Section>
          <Section title="Tickets by LED model" action={toReport("by-model")}>
            {!byModel.rows.length && <p className="text-sm text-ink-2">No tickets yet.</p>}
            <ul className="rows text-sm">
              {byModel.rows.map((m) => (
                <li key={m.model} className="flex justify-between gap-md py-xs"><span className="text-ink-2">{m.model}</span><span className="num font-semibold">{m.tickets}</span></li>
              ))}
            </ul>
          </Section>
        </div>

        <Section title="Complaints by month" className="md:col-span-6 lg:col-span-4" action={toReport("by-month")}>
          <MonthBars data={monthly} label={`Complaints per month, ${span}: ${monthly.map((m) => `${m.month} ${m.count}`).join(", ")}`} />
        </Section>

        <Section title="Technician workload" className="md:col-span-12 lg:col-span-4" action={toReport("technicians")}>
          {!techs.rows.length && <p className="text-sm text-ink-2">No ticket is assigned yet.</p>}
          <table className="table" hidden={!techs.rows.length}>
            <caption className="visually-hidden">Tickets per technician</caption>
            <thead><tr><th scope="col">Technician</th><th scope="col" className="num">Open</th><th scope="col" className="num">Completed</th><th scope="col" className="num">Within SLA</th></tr></thead>
            <tbody>
              {techs.rows.map((t) => (
                <tr key={t.technician}>
                  <td>{t.technician}</td>
                  <td className="num">{t.open}</td>
                  <td className="num">{t.completed}</td>
                  <td className="num">{t.withinSla === null ? "" : `${t.withinSla}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<PageSkeleton />}><Dashboard /></Suspense>;
}
