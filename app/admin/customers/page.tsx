import { Suspense } from "react";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { AccountBadge } from "@/components/customers";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, type CustomerRow } from "@/lib/api";

export const metadata = { title: "Customers" };
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

async function List() {
  const rows = await api<CustomerRow[]>("/customers");
  if (!rows.length) {
    return <EmptyState icon={Building2} title="No customers yet" body="Each customer you add will be listed here, with their showrooms, screens and account." />;
  }
  return (
    <>
      <div className="hidden md:block">
        <table className="table">
          <caption className="visually-hidden">Customers</caption>
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Email</th>
              <th scope="col" className="num">Showrooms</th>
              <th scope="col" className="num">Devices</th>
              <th scope="col">Account</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="max-w-[20rem]">
                  <Link className="cell-link grid gap-3xs" href={`/admin/customers/${c.id}`}>
                    <span className="truncate">{c.companyName}</span>
                    {c.contactName && <span className="truncate font-normal text-muted">{c.contactName}</span>}
                  </Link>
                </td>
                <td className="text-ink-2">{c.email}</td>
                <td className="num">{c.showrooms}</td>
                <td className="num">{c.devices}</td>
                <td><AccountBadge account={c.account} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid gap-xs md:hidden" aria-label="Customers">
        {rows.map((c) => (
          <li key={c.id}>
            <Link className="card grid gap-xs" href={`/admin/customers/${c.id}`}>
              <span className="flex items-start justify-between gap-sm">
                <span className="font-semibold">{c.companyName}</span>
                <AccountBadge account={c.account} />
              </span>
              <span className="text-sm text-ink-2">{count(c.showrooms, "showroom")}, {count(c.devices, "device")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Customers() {
  return (
    <>
      <PageHeader title="Customers">
        <Link className="btn" href="/admin/customers/new">Add customer</Link>
      </PageHeader>
      <Suspense fallback={<TicketListSkeleton />}><List /></Suspense>
    </>
  );
}
