import { Suspense } from "react";
import { UserCog } from "lucide-react";
import { AddPerson, LoginState, PersonLogin, tel } from "@/components/people";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type SupervisorRow } from "@/lib/api";
import { fmtDateTime } from "@/lib/data";

export const metadata = { title: "Supervisors" };

// admins only: proxy.ts sends a supervisor away, and the API refuses the list too
const lastSeen = (x: SupervisorRow) => (x.account.lastLoginAt ? fmtDateTime(x.account.lastLoginAt) : null);

async function List() {
  const rows = await api<SupervisorRow[]>("/supervisors");
  if (!rows.length) {
    return <EmptyState icon={UserCog} title="No supervisors yet" body="Supervisors run the desk, but can’t add companies, technicians or other supervisors. Each one you add shows here." />;
  }
  return (
    <div className="panel">
      <div className="hidden md:block">
        <table className="table">
          <caption className="visually-hidden">Supervisors and their logins</caption>
          <thead>
            <tr>
              <th scope="col">Supervisor</th>
              <th scope="col">Phone</th>
              <th scope="col" className="w-[13rem]">Last signed in</th>
              <th scope="col" className="w-[5rem]">Login</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <td>
                  <span className="flex items-center gap-xs font-semibold">{x.name}<LoginState account={x.account} /></span>
                  <span className="block text-muted">{x.account.email}</span>
                </td>
                <td className="text-ink-2">{x.phone ? tel(x.phone) : <span className="text-muted">Not given</span>}</td>
                <td className="text-ink-2">{lastSeen(x) ?? <span className="text-muted">Not yet</span>}</td>
                <td><PersonLogin id={x.id} name={x.name} account={x.account} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="rows md:hidden" aria-label="Supervisors">
        {rows.map((x) => (
          <li key={x.id} className="flex items-start justify-between gap-sm py-sm">
            <span className="grid min-w-0 gap-xs">
              <span className="flex flex-wrap items-center gap-xs font-semibold">{x.name}<LoginState account={x.account} /></span>
              <span className="text-sm break-words text-ink-2">{x.account.email}</span>
              <span className="text-sm text-muted">{lastSeen(x) ? `Last signed in ${lastSeen(x)}` : "Hasn’t signed in yet"}</span>
              {x.phone && <span className="text-sm">{tel(x.phone)}</span>}
            </span>
            <PersonLogin id={x.id} name={x.name} account={x.account} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Supervisors() {
  return (
    <>
      <PageHeader title="Supervisors" back={BACK.more}><AddPerson role="supervisor" /></PageHeader>
      <Suspense fallback={<TicketListSkeleton />}><List /></Suspense>
    </>
  );
}
