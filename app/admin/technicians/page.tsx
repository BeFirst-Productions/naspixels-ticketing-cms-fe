import { Suspense } from "react";
import { Wrench } from "lucide-react";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type TechnicianRow } from "@/lib/api";

export const metadata = { title: "Technicians" };

// workload now (open jobs, past SLA) and the last month's work; the rating is the average of every rated job
const rating = (x: TechnicianRow) => (x.rating === null ? "No ratings yet" : `${x.rating.toFixed(1)} of 5 from ${x.ratings}`);
const tel = (phone: string) => <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>;

async function List() {
  const rows = await api<TechnicianRow[]>("/technicians");
  if (!rows.length) {
    return <EmptyState icon={Wrench} title="No technicians yet" body="Technician accounts are created by the super admin. Each one shows here with their open jobs and ratings." />;
  }
  return (
    <>
      <div className="hidden md:block">
        <table className="table">
          <caption className="visually-hidden">Technicians and their workload</caption>
          <thead>
            <tr>
              <th scope="col">Technician</th>
              <th scope="col">Phone</th>
              <th scope="col" className="num">Open jobs</th>
              <th scope="col" className="num">Past SLA</th>
              <th scope="col" className="num">Resolved, 30 days</th>
              <th scope="col">Rating</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <td>
                  <span className="flex items-center gap-xs font-semibold">
                    {x.name}{!x.isActive && <span className="badge">Deactivated</span>}
                  </span>
                  <span className="block text-muted">{x.email}</span>
                </td>
                <td className="text-ink-2">{x.phone ? tel(x.phone) : <span className="text-muted">Not given</span>}</td>
                <td className="num">{x.openJobs}</td>
                <td className="num">{x.overdue ? <span className="overdue">{x.overdue}</span> : <span className="text-muted">0</span>}</td>
                <td className="num">{x.resolved30}</td>
                <td className={x.rating === null ? "text-muted" : ""}>{rating(x)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="grid gap-xs md:hidden" aria-label="Technicians">
        {rows.map((x) => (
          <li key={x.id} className="card grid gap-xs">
            <span className="flex items-start justify-between gap-sm">
              <span className="font-semibold">{x.name}</span>
              {!x.isActive && <span className="badge">Deactivated</span>}
            </span>
            <span className="text-sm text-ink-2">
              {x.openJobs} open {x.openJobs === 1 ? "job" : "jobs"}
              {!!x.overdue && <span className="overdue">, {x.overdue} past SLA</span>}, {x.resolved30} resolved in 30 days
            </span>
            <span className="text-sm text-muted">{rating(x)}</span>
            {x.phone && <span className="text-sm">{tel(x.phone)}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Technicians() {
  return (
    <>
      <PageHeader title="Technicians" back={BACK.more} />
      <Suspense fallback={<TicketListSkeleton />}><List /></Suspense>
    </>
  );
}
