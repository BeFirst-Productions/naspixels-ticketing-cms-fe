import { Suspense } from "react";
import Link from "next/link";
import { Building2, ChevronRight } from "lucide-react";
import { AdminOnly } from "@/components/admin-only";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, type CustomerRow } from "@/lib/api";

export const metadata = { title: "Companies" };
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
// the whole row opens the customer; the arrow says so
const arrow = <ChevronRight size={18} strokeWidth={1.75} className="ml-auto block shrink-0 text-muted" aria-hidden="true" />;

async function List() {
  const rows = await api<CustomerRow[]>("/customers");
  if (!rows.length) {
    return <EmptyState icon={Building2} title="No companies yet" body="Each company will be listed here, with its showrooms, screens and logins." />;
  }
  return (
    <div className="panel">
      <div className="hidden md:block">
        <table className="table">
          <caption className="visually-hidden">Companies</caption>
          <thead>
            <tr>
              <th scope="col">Company</th>
              {/* every column left-aligned; the figures in fixed columns, the company takes the rest */}
              <th scope="col" className="w-[7rem]">Showrooms</th>
              <th scope="col" className="w-[7rem]">Devices</th>
              <th scope="col" className="w-[9rem]">Logins</th>
              <th aria-hidden="true" className="w-[3rem]" />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="max-w-[28rem]">
                  <Link className="cell-link grid gap-3xs" href={`/admin/customers/${c.id}`}>
                    <span className="truncate">{c.companyName}</span>
                    {c.address && <span className="truncate font-normal text-muted">{c.address}</span>}
                  </Link>
                </td>
                <td>{c.showrooms}</td>
                <td>{c.devices}</td>
                <td className="text-ink-2">{c.showrooms ? `${c.logins} of ${c.showrooms}` : "None yet"}</td>
                <td>{arrow}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="rows md:hidden" aria-label="Companies">
        {rows.map((c) => (
          <li key={c.id}>
            <Link className="row-link" href={`/admin/customers/${c.id}`}>
              <span className="grid min-w-0 flex-1 gap-xs">
                <span className="font-semibold">{c.companyName}</span>
                <span className="text-sm text-ink-2">{count(c.showrooms, "showroom")}, {count(c.devices, "device")}, {count(c.logins, "login")}</span>
              </span>
              {arrow}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Customers() {
  return (
    <>
      <PageHeader title="Companies">
        <AdminOnly><Link className="btn" href="/admin/customers/new">Add company</Link></AdminOnly>
      </PageHeader>
      <Suspense fallback={<TicketListSkeleton />}><List /></Suspense>
    </>
  );
}
