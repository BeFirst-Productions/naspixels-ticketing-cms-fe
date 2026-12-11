import { Suspense } from "react";
import Link from "next/link";
import { ChartColumn, Download } from "lucide-react";
import { PageSkeleton } from "@/components/page-skeleton";
import { EmptyState, PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type Product, type Report, type ReportCol, type TechnicianRow } from "@/lib/api";
import { fmtDateTime } from "@/lib/data";

export const metadata = { title: "Reports" };

// the reports of SCAFFOLD §9, as the API names them
const REPORTS: [string, string][] = [
  ["by-month", "Complaints by month"],
  ["pending-by-priority", "Pending by priority"],
  ["by-customer", "Tickets by customer and showroom"],
  ["by-model", "Tickets by device model"],
  ["technicians", "Technicians: assigned, completed, within SLA"],
  ["resolution-time", "Average resolution time"],
  ["overdue", "Overdue tickets"],
  ["reopened-escalated", "Reopened and escalated tickets"],
  ["customer-history", "Customer history"],
];
const PRIORITIES = [["critical", "Critical"], ["high", "High"], ["medium", "Medium"], ["low", "Low"]];

type Query = Record<string, string | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

// the page's own filters, in the API's words; "site" is c:<customer> or s:<customer>:<showroom>
function toApi(q: Query) {
  const [kind, customerId, showroomId] = (q.site ?? "").split(":");
  const out = { from: q.from, to: q.to, customerId: kind ? customerId : undefined, showroomId: kind === "s" ? showroomId : undefined,
    model: q.model, technicianId: q.technician, priority: q.priority };
  return new URLSearchParams(Object.entries(out).filter((e): e is [string, string] => !!e[1]));
}

const cell = (c: ReportCol, v: string | number | null) =>
  v === null ? "" : c.kind === "date" ? fmtDateTime(String(v)) : c.kind === "pct" ? `${v}%` : c.kind === "hours" ? `${v} h` : String(v);

function Filters({ q, devices, techs }: { q: Query; devices: Product[]; techs: TechnicianRow[] }) {
  // customers and their showrooms, and the models, from the device list
  const sites = [...Map.groupBy(devices.filter((d) => d.customer), (d) => d.customer!.id)].map(([id, ds]) => ({
    id, name: ds[0].customer!.name, rooms: [...new Map(ds.map((d) => [d.showroom.id, d.showroom.name]))],
  }));
  const models = [...new Set(devices.map((d) => d.model ?? d.name))].sort();
  return (
    <form method="get" className="panel mb-xl grid gap-md" aria-label="Report filters">
      <div className="grid gap-md sm:grid-cols-2 lg:grid-cols-4">
        <div className="field sm:col-span-2">
          <label className="label" htmlFor="report">Report</label>
          <select id="report" name="report" className="input" defaultValue={q.report}>
            {REPORTS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="from">Filed from</label>
          <input id="from" name="from" type="date" className="input" defaultValue={q.from} />
        </div>
        <div className="field">
          <label className="label" htmlFor="to">Filed to</label>
          <input id="to" name="to" type="date" className="input" defaultValue={q.to} />
        </div>
        <div className="field sm:col-span-2">
          <label className="label" htmlFor="site">Customer or showroom</label>
          <select id="site" name="site" className="input" defaultValue={q.site ?? ""}>
            <option value="">All customers</option>
            {sites.map((c) => (
              <optgroup key={c.id} label={c.name}>
                <option value={`c:${c.id}`}>{c.name}, all showrooms</option>
                {c.rooms.map(([id, name]) => <option key={id} value={`s:${c.id}:${id}`}>{name}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="model">Device model</label>
          <select id="model" name="model" className="input" defaultValue={q.model ?? ""}>
            <option value="">All models</option>
            {models.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="technician">Technician</label>
          <select id="technician" name="technician" className="input" defaultValue={q.technician ?? ""}>
            <option value="">All technicians</option>
            {techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="priority">Priority</label>
          <select id="priority" name="priority" className="input" defaultValue={q.priority ?? ""}>
            <option value="">All priorities</option>
            {PRIORITIES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap gap-xs">
        <button type="submit" className="btn">Show report</button>
        <Link className="btn btn-quiet" href="/admin/reports">Clear filters</Link>
      </div>
    </form>
  );
}

function Table({ r }: { r: Report }) {
  if (!r.rows.length) return <EmptyState icon={ChartColumn} title="Nothing to show" body="No tickets match these filters. Widen the dates or clear a filter." />;
  const right = (c: ReportCol) => (c.kind && c.kind !== "date" ? "num" : undefined);
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <caption className="visually-hidden">{r.title}</caption>
        <thead><tr>{r.columns.map((c) => <th key={c.key} scope="col" className={right(c)}>{c.label}</th>)}</tr></thead>
        <tbody>
          {r.rows.map((row, i) => (
            <tr key={String(row.id ?? i)}>
              {r.columns.map((c) => (
                <td key={c.key} className={right(c)}>
                  {c.key === "ticketNo" && row.id
                    ? <Link translate="no" className="ref" href={`/admin/tickets/${row.id}`}>{row.ticketNo}</Link>
                    : cell(c, row[c.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Reports({ searchParams }: PageProps<"/admin/reports">) {
  const sp = await searchParams;
  const q: Query = Object.fromEntries(["report", "from", "to", "site", "model", "technician", "priority"].map((k) => [k, one(sp[k])]));
  const name = REPORTS.some(([k]) => k === q.report) ? q.report! : REPORTS[0][0];
  q.report = name;
  const filters = toApi(q);
  // a customer's history needs the customer
  const needsCustomer = name === "customer-history" && !filters.get("customerId");
  const [devices, techs, report] = await Promise.all([
    api<Product[]>("/devices"),
    api<TechnicianRow[]>("/technicians"),
    needsCustomer ? null : api<Report>(`/reports/${name}?${filters}`),
  ]);
  const file = (format: string) => `/api/reports/${name}?${new URLSearchParams([...filters, ["format", format]])}`;
  return (
    <>
      <PageHeader title="Reports" back={BACK.more}>
        {report && (
          <>
            <a className="btn btn-quiet" href={file("xlsx")} download><Download size={18} strokeWidth={1.75} aria-hidden="true" />Excel</a>
            <a className="btn btn-quiet" href={file("pdf")} download><Download size={18} strokeWidth={1.75} aria-hidden="true" />PDF</a>
          </>
        )}
      </PageHeader>
      <Filters q={q} devices={devices} techs={techs} />
      <section aria-labelledby="result" className="grid gap-md">
        <h2 id="result">{report?.title ?? "Customer history"}</h2>
        {report ? <Table r={report} /> : <p className="text-ink-2">Pick a customer or one of its showrooms, then show the report.</p>}
      </section>
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/admin/reports">) {
  return <Suspense fallback={<PageSkeleton />}><Reports {...props} /></Suspense>;
}
