import Link from "next/link";
import type { TicketRow } from "@/lib/api";
import { fmtShort } from "@/lib/data";
import { PriorityChip, StatusBadge } from "./ui";

const Reported = ({ t }: { t: TicketRow }) => <time className="text-ink-2" dateTime={t.createdAt}>{fmtShort(t.createdAt)}</time>;

// one list, two shapes: a table from 48rem, rows below it; the caller puts it in a panel
export function TicketList({ tickets, href, caption, who = "technician" }: {
  tickets: TicketRow[]; href: (t: TicketRow) => string; caption: string; who?: "technician" | "customer";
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
              <th scope="col">Reported</th>
              <th scope="col">{who === "technician" ? "Technician" : "Company"}</th>
              <th scope="col">Status</th>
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
                <td className="whitespace-nowrap"><Reported t={t} /></td>
                <td>{who === "technician" ? (t.technician ?? <span className="text-muted">Unassigned</span>) : t.customer}</td>
                <td><StatusBadge status={t.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="rows md:hidden" aria-label={caption}>
        {tickets.map((t) => (
          <li key={t.id}>
            <Link className="row-link grid gap-xs" href={href(t)}>
              <span className="flex items-center justify-between gap-sm">
                <span translate="no" className="ref text-muted">{t.ticketNo}</span>
                <StatusBadge status={t.status} />
              </span>
              <span className="font-semibold">{t.title}</span>
              <span className="text-sm text-ink-2">{t.showroom}, {t.device}</span>
              <span className="flex flex-wrap items-center gap-sm text-sm">
                <PriorityChip priority={t.priority} />
                <Reported t={t} />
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
