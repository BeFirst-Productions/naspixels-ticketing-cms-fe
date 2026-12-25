import { Suspense } from "react";
import Link from "next/link";
import { LinkPending } from "@/components/link-pending";
import { ChartColumn, ChevronDown, Download, SlidersHorizontal, X } from "lucide-react";
import { Bars, Columns, Legend, type BarRow } from "@/components/charts";
import { PageSkeleton } from "@/components/page-skeleton";
import { EmptyState, PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type Product, type Report, type ReportCol, type TechnicianRow } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/data";

export const metadata = { title: "Reports" };

// the reports of SCAFFOLD §9, as the API names them, with the short name the switcher shows (the API gives the full title)
const REPORTS: [string, string][] = [
  ["by-month", "By month"],
  ["pending-by-priority", "Pending by priority"],
  ["by-customer", "By company"],
  ["by-model", "By device model"],
  ["technicians", "Technicians"],
  ["resolution-time", "Time to fix"],
  ["reopened", "Reopened"],
  ["customer-history", "Company history"],
];
const FILTERS = ["from", "to", "site", "model", "technician", "priority"] as const;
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
  v === null ? "" : c.kind === "date" ? fmtDateTime(String(v)) : c.kind === "hours" ? `${v} h` : String(v);

// customers and their showrooms, and the models, from the device list
type Site = { id: string; name: string; rooms: [string, string][] };
const sitesOf = (devices: Product[]): Site[] => [...Map.groupBy(devices.filter((d) => d.customer), (d) => d.customer!.id)].map(([id, ds]) => ({
  id, name: ds[0].customer!.name, rooms: [...new Map(ds.map((d) => [d.showroom.id, d.showroom.name]))],
}));

// the filters hang from one button at the top right; a phone gets them across the page. It opens by itself only when the report can't run without one
function Filters({ q, sites, models, techs, open }: { q: Query; sites: Site[]; models: string[]; techs: TechnicianRow[]; open: boolean }) {
  const active = FILTERS.filter((k) => q[k]).length;
  return (
    <details className="filters" open={open}>
      <summary className="btn btn-quiet">
        <SlidersHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />Filters
        {active > 0 && <span className="unread" aria-label={`${active} on`}>{active}</span>}
      </summary>
      <form method="get" className="filters-panel panel grid gap-md" aria-label="Report filters">
      <input type="hidden" name="report" value={q.report} />
      <div className="grid gap-md sm:grid-cols-2">
        <div className="field">
          <label className="label" htmlFor="from">Filed from</label>
          <input id="from" name="from" type="date" className="input" defaultValue={q.from} />
        </div>
        <div className="field">
          <label className="label" htmlFor="to">Filed to</label>
          <input id="to" name="to" type="date" className="input" defaultValue={q.to} />
        </div>
        <div className="field sm:col-span-2">
          <label className="label" htmlFor="site">Company or showroom</label>
          <select id="site" name="site" className="input" defaultValue={q.site ?? ""}>
            <option value="">All companies</option>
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
        <Link className="btn btn-quiet" href={`/admin/reports?report=${q.report}`}>Clear filters</Link>
      </div>
      </form>
    </details>
  );
}

// the report's address with its filters, less one (a chip's remove link) or with another report (the switcher)
const href = (q: Query, change: Query) => {
  const next = { ...q, ...change };
  return `/admin/reports?${new URLSearchParams(Object.entries(next).filter((e): e is [string, string] => !!e[1]))}`;
};

// the filters in use, each one removable; with none, nothing is drawn
function Chips({ q, sites, techs }: { q: Query; sites: Site[]; techs: TechnicianRow[] }) {
  const [kind, customerId, showroomId] = (q.site ?? "").split(":");
  const site = sites.find((c) => c.id === customerId);
  const names: Record<(typeof FILTERS)[number], string | undefined> = {
    from: q.from && `From ${fmtDate(q.from)}`,
    to: q.to && `To ${fmtDate(q.to)}`,
    site: site && (kind === "s" ? site.rooms.find(([id]) => id === showroomId)?.[1] ?? site.name : site.name),
    model: q.model,
    technician: q.technician && techs.find((t) => t.id === q.technician)?.name,
    priority: q.priority && PRIORITIES.find(([k]) => k === q.priority)?.[1],
  };
  const on = FILTERS.filter((k) => q[k]);
  if (!on.length) return null;
  return (
    <ul className="chips mb-md" aria-label="Filters in use">
      {on.map((k) => (
        <li key={k}>
          <Link className="chip-link" href={href(q, { [k]: undefined })} aria-label={`Remove the filter ${names[k] ?? k}`}>
            {names[k] ?? q[k]}<X size={16} strokeWidth={2} aria-hidden="true" />
          </Link>
        </li>
      ))}
      <li><Link className="inline-flex min-h-[36px] items-center text-sm text-link" href={`/admin/reports?report=${q.report}`}>Clear filters</Link></li>
    </ul>
  );
}

// ── each report drawn from its own rows: a few figures summed from them, a chart, and the rows behind it ──
const n = (v: unknown) => Number(v ?? 0);
const sum = (rows: Report["rows"], k: string) => rows.reduce((a, r) => a + n(r[k]), 0);
const count = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;
const PRIORITY_COLOR: Record<string, string> = {
  critical: "var(--color-critical)", high: "var(--color-high)", medium: "var(--color-tone-blue)", low: "var(--color-tone-grey)",
};
const word = (v: unknown) => { const t = String(v ?? ""); return t.charAt(0).toUpperCase() + t.slice(1); };
const OPEN_TICKET = (status: unknown) => status !== "resolved" && status !== "closed";

type Figure = [label: string, value: string | number, note?: string];
type Drawn = { figures: Figure[]; chart?: React.ReactNode; legend?: React.ReactNode; rowsFirst?: boolean };

function draw(name: string, r: Report): Drawn {
  const rows = r.rows;
  const split = (rest: string) => <Legend part="Open" rest={rest} />;
  const bars = (list: BarRow[]) => <Bars rows={list} label={r.title} />;
  switch (name) {
    case "by-month": {
      const top = rows.reduce((a, x) => (n(x.complaints) > n(a.complaints) ? x : a), rows[0]);
      return {
        figures: [["Complaints", sum(rows, "complaints")], ["Still open", sum(rows, "open")], ["Busiest month", String(top.month), count(n(top.complaints), "complaint")]],
        legend: <Legend part="Still open" rest="Resolved or closed" />,
        chart: <Columns label={r.title} rows={rows.map((x) => ({
          key: String(x.key ?? x.month), label: String(x.month), value: n(x.complaints), part: n(x.open),
          title: `${x.month}: ${count(n(x.complaints), "complaint")}, ${n(x.open)} still open`,
        }))} />,
      };
    }
    case "pending-by-priority":
      return {
        figures: [["Open", sum(rows, "open")], ["Unassigned", sum(rows, "unassigned")]],
        chart: bars(rows.map((x) => {
          const p = String(x.priority).toLowerCase();
          return { key: p, label: word(p), sub: `${n(x.unassigned)} unassigned`, value: n(x.open), color: PRIORITY_COLOR[p], tip: String(n(x.open)),
            title: `${word(p)}: ${n(x.open)} open, ${n(x.unassigned)} unassigned` };
        })),
      };
    case "by-customer":
      return {
        figures: [["Tickets", sum(rows, "tickets")], ["Open", sum(rows, "open")], ["Showrooms", rows.length]],
        legend: split("Resolved or closed"),
        chart: bars(rows.map((x, i) => ({ key: `${x.customer}-${x.showroom}-${i}`, label: String(x.showroom), sub: String(x.customer), value: n(x.tickets), part: n(x.open),
          tip: String(n(x.tickets)), title: `${x.customer}, ${x.showroom}: ${count(n(x.tickets), "ticket")}, ${n(x.open)} open` }))),
      };
    case "by-model":
      return {
        figures: [["Tickets", sum(rows, "tickets")], ["Open", sum(rows, "open")], ["Reopened", sum(rows, "reopened")]],
        legend: split("Resolved or closed"),
        chart: bars(rows.map((x) => ({ key: String(x.model), label: String(x.model), sub: n(x.reopened) ? `${n(x.reopened)} reopened` : undefined,
          value: n(x.tickets), part: n(x.open), tip: String(n(x.tickets)), title: `${x.model}: ${count(n(x.tickets), "ticket")}, ${n(x.open)} open, ${n(x.reopened)} reopened` }))),
      };
    case "technicians":
      return {
        figures: [["Assigned", sum(rows, "assigned")], ["Open", sum(rows, "open")], ["Completed", sum(rows, "completed")]],
        legend: split("Completed"),
        chart: bars(rows.map((x) => ({ key: String(x.technician), label: String(x.technician),
          sub: x.avgHours === null ? "None completed yet" : `${x.avgHours} h to fix on average`, value: n(x.assigned), part: n(x.open), tip: String(n(x.assigned)),
          title: `${x.technician}: ${n(x.assigned)} assigned, ${n(x.open)} open, ${n(x.completed)} completed` }))),
      };
    case "resolution-time":
      return {
        figures: [["Resolved or closed", sum(rows, "resolved")]],
        chart: bars(rows.map((x) => {
          const p = String(x.priority).toLowerCase();
          return { key: p, label: word(p), sub: `${count(n(x.resolved), "ticket")} resolved or closed`, value: n(x.avgHours), color: PRIORITY_COLOR[p],
            tip: `${n(x.avgHours)} h`, title: `${word(p)}: ${n(x.avgHours)} h on average, ${n(x.resolved)} resolved or closed` };
        })),
      };
    case "reopened":
      return { figures: [["Tickets reopened", rows.length], ["Times reopened", sum(rows, "reopened")]], rowsFirst: true };
    default: {
      // a customer's history: the tickets are the report; the figures sum them
      const rated = rows.filter((x) => x.rating !== null);
      const avg = rated.length ? (sum(rated, "rating") / rated.length).toFixed(1) : null;
      return {
        figures: [["Tickets", rows.length], ["Still open", rows.filter((x) => OPEN_TICKET(x.status)).length],
          ["Average rating", avg ? `${avg} of 5` : "None yet", avg ? `from ${count(rated.length, "rating")}` : undefined]],
        rowsFirst: true,
      };
    }
  }
}

function Result({ name, r }: { name: string; r: Report }) {
  if (!r.rows.length) return <EmptyState icon={ChartColumn} title="Nothing to show" body="No tickets match these filters. Widen the dates or clear a filter." />;
  const d = draw(name, r);
  return (
    <>
      <dl className="figures">
        {d.figures.map(([label, value, note]) => (
          <div key={label}><dt>{label}</dt><dd>{value}{note && <small>{note}</small>}</dd></div>
        ))}
      </dl>
      {d.legend}
      {d.chart}
      {d.rowsFirst ? <Table r={r} /> : (
        <details className="disclosure">
          <summary>Show the rows as a table<ChevronDown size={16} strokeWidth={2} aria-hidden="true" /></summary>
          <div className="mt-sm"><Table r={r} /></div>
        </details>
      )}
    </>
  );
}

function Table({ r }: { r: Report }) {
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
  const sites = sitesOf(devices);
  const models = [...new Set(devices.map((d) => d.model ?? d.name))].sort();
  return (
    <>
      <PageHeader title="Reports" back={BACK.more}>
        <Filters q={q} sites={sites} models={models} techs={techs} open={needsCustomer} />
        {report && (
          <>
            <a className="btn btn-quiet" href={file("xlsx")} download><Download size={18} strokeWidth={1.75} aria-hidden="true" />Excel</a>
            <a className="btn btn-quiet" href={file("pdf")} download><Download size={18} strokeWidth={1.75} aria-hidden="true" />PDF</a>
          </>
        )}
      </PageHeader>
      {/* the report is the page's main choice, so it stays in view; the switch keeps the filters */}
      <nav className="tabs mb-md" aria-label="Reports">
        {REPORTS.map(([k, label]) => (
          <Link key={k} href={href(q, { report: k })} aria-current={k === name ? "page" : undefined}>{label}<LinkPending /></Link>
        ))}
      </nav>
      <Chips q={q} sites={sites} techs={techs} />
      <section aria-labelledby="result" className="panel grid gap-lg">
        <h2 id="result">{report?.title ?? "Company history"}</h2>
        {report ? <Result name={name} r={report} /> : <p className="text-ink-2">Pick a company or one of its showrooms under Filters, then show the report.</p>}
      </section>
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/admin/reports">) {
  return <Suspense fallback={<PageSkeleton />}><Reports {...props} /></Suspense>;
}
