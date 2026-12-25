import { Suspense } from "react";
import { Wrench } from "lucide-react";
import { AdminOnly } from "@/components/admin-only";
import { AddPerson, LoginState, PersonLogin, tel } from "@/components/people";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, isAdmin, type TechnicianRow } from "@/lib/api";

export const metadata = { title: "Technicians" };

// workload now (open jobs) and the last month's work; the rating is the average of every rated job
const rating = (x: TechnicianRow) => (x.rating === null ? "No ratings yet" : `${x.rating.toFixed(1)} of 5 from ${x.ratings}`);

async function List() {
  const [rows, admin] = await Promise.all([api<TechnicianRow[]>("/technicians"), isAdmin()]);
  const login = (x: TechnicianRow) => <PersonLogin id={x.id} name={x.name} account={x.account} openJobs={x.openJobs} />;
  if (!rows.length) {
    return <EmptyState icon={Wrench} title="No technicians yet" body="Technician accounts are created by the admin. Each one shows here with their open jobs and ratings." />;
  }
  return (
    <div className="panel">
      <div className="hidden md:block">
        <table className="table">
          <caption className="visually-hidden">Technicians and their workload</caption>
          <thead>
            <tr>
              <th scope="col">Technician</th>
              <th scope="col">Phone</th>
              {/* every column left-aligned; the figures and the rating in fixed columns, name and phone share the rest */}
              <th scope="col" className="w-[7rem]">Open jobs</th>
              <th scope="col" className="w-[10rem]">Resolved, 30 days</th>
              <th scope="col" className="w-[9rem]">Rating</th>
              {admin && <th scope="col" className="w-[5rem]">Login</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <td>
                  <span className="flex items-center gap-xs font-semibold">
                    {x.name}<LoginState account={x.account} />
                  </span>
                  <span className="block text-muted">{x.email}</span>
                </td>
                <td className="text-ink-2">{x.phone ? tel(x.phone) : <span className="text-muted">Not given</span>}</td>
                <td>{x.openJobs}</td>
                <td>{x.resolved30}</td>
                <td className={x.rating === null ? "text-muted" : ""}>{rating(x)}</td>
                {admin && <td>{login(x)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="rows md:hidden" aria-label="Technicians">
        {rows.map((x) => (
          <li key={x.id} className="flex items-start justify-between gap-sm py-sm">
            <span className="grid min-w-0 gap-xs">
              <span className="flex flex-wrap items-center gap-xs font-semibold">{x.name}<LoginState account={x.account} /></span>
              <span className="text-sm text-ink-2">
                {x.openJobs} open {x.openJobs === 1 ? "job" : "jobs"}, {x.resolved30} resolved in 30 days
              </span>
              <span className="text-sm text-muted">{rating(x)}</span>
              {x.phone && <span className="text-sm">{tel(x.phone)}</span>}
            </span>
            {admin && login(x)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Technicians() {
  return (
    <>
      <PageHeader title="Technicians" back={BACK.more}>
        <AdminOnly><AddPerson role="technician" /></AdminOnly>
      </PageHeader>
      <Suspense fallback={<TicketListSkeleton />}><List /></Suspense>
    </>
  );
}
