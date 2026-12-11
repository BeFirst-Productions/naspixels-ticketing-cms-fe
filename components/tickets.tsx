import Link from "next/link";
import type { TicketRow } from "@/lib/api";
import { NOW, isOverdue, slaText } from "@/lib/data";
import { PriorityChip, StatusBadge } from "./ui";

function Sla({ t, now }: { t: TicketRow; now: Date }) {
  const text = slaText(t, now);
  if (!text) return <span className="text-muted">None</span>;
  return <span className={isOverdue(t, now) ? "overdue" : "text-ink-2"}>{text}</span>;
}

// one list, two shapes: a table from 48rem, tappable cards below it
export function TicketList({ tickets, href, caption, who = "technician", now = NOW }: {
  tickets: TicketRow[]; href: (t: TicketRow) => string; caption: string; who?: "technician" | "customer"; now?: Date;
}) {
  return (
    <>
      <div className="hidden md:block">
        <table className="table">
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Ticket</th>
              <th scope="col">Site and device</th>
              <th scope="col">Priority</th>
              <th scope="col">Status</th>
              <th scope="col">{who === "technician" ? "Technician" : "Customer"}</th>
              <th scope="col">SLA</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id}>
                <td className="max-w-[22rem]">
                  <Link className="cell-link grid gap-3xs" href={href(t)}>
                    <span translate="no" className="ref text-muted">{t.ticketNo}</span>
                    <span className="truncate">{t.title}</span>
                  </Link>
                </td>
                <td>
                  <span className="block">{t.showroom}</span>
                  <span className="block text-muted">{t.device}</span>
                </td>
                <td><PriorityChip priority={t.priority} /></td>
                <td><StatusBadge status={t.status} /></td>
                <td>{who === "technician" ? (t.technician ?? <span className="text-muted">Unassigned</span>) : t.customer}</td>
                <td className="whitespace-nowrap"><Sla t={t} now={now} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid gap-xs md:hidden" aria-label={caption}>
        {tickets.map((t) => (
          <li key={t.id}>
            <Link className="card grid gap-xs" href={href(t)}>
              <span className="flex items-center justify-between gap-sm">
                <span translate="no" className="ref text-muted">{t.ticketNo}</span>
                <StatusBadge status={t.status} />
              </span>
              <span className="font-semibold">{t.title}</span>
              <span className="text-sm text-ink-2">{t.showroom}, {t.device}</span>
              <span className="flex flex-wrap items-center gap-sm text-sm">
                <PriorityChip priority={t.priority} />
                <Sla t={t} now={now} />
                {who === "technician" && <span className="ml-auto text-muted">{t.technician ?? "Unassigned"}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function TicketListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading tickets" className="grid gap-sm">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid gap-xs border-b border-rule pb-sm">
          <div className="skeleton h-3.5 w-24" />
          <div className="skeleton h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}
