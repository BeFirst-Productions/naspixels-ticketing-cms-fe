import { Suspense } from "react";
import Link from "next/link";
import { Bell, LogOut } from "lucide-react";
import { api, type Me, type Notice } from "@/lib/api";
import { fmtShort } from "@/lib/data";
import type { Role } from "@/lib/nav";
import { ModeToggle } from "./client";
import { InstallPrompt } from "./install";
import { MarkRead } from "./live";
import { PushPrompt } from "./push";
import { PageSkeleton } from "./page-skeleton";
import { Dl, EmptyState, PageHeader, SignOut } from "./ui";

// a ticket number stays on one line
const nowrap = (s: string) => s.split(/(NP-\d+)/).map((x, i) => (i % 2 ? <span key={i} translate="no" className="whitespace-nowrap">{x}</span> : x));
const TICKET = { customer: "/portal/tickets/", technician: "/tech/jobs/", admin: "/admin/tickets/" };

// a message from an admin has nothing to open
const Row = ({ href, children }: { href: string | null; children: React.ReactNode }) =>
  href ? <Link href={href} className="row-link items-start">{children}</Link> : <div className="flex min-h-16 items-start gap-md py-sm">{children}</div>;

async function Alerts({ to }: { to: string }) {
  const items = await api<Notice[]>("/notifications");
  if (!items.length) {
    return <EmptyState icon={Bell} title="No alerts yet" body="When one of your tickets changes, it shows up here. Turn on notifications in your profile to get it on this device too." />;
  }
  return (
    <ul className="panel rows py-xs">
      <MarkRead latest={items[0].id} />
      {items.map((n) => (
        <li key={n.id}>
          <Row href={n.type === "message" ? null : n.ticketId ? `${to}${n.ticketId}` : to.slice(0, -1)}>
            <span className={`mt-xs size-2 shrink-0 rounded-pill ${n.readAt ? "" : "bg-link"}`} aria-hidden="true" />
            <span className="grid min-w-0 flex-1 gap-3xs">
              <span className={n.readAt ? "" : "font-semibold"}>{nowrap(n.title)}{!n.readAt && <span className="visually-hidden"> (new)</span>}</span>
              {n.body && <span className="text-sm break-words whitespace-pre-line text-ink-2">{n.body}</span>}
            </span>
            <time className="num shrink-0 text-sm text-muted" dateTime={n.at}>{fmtShort(n.at)}</time>
          </Row>
        </li>
      ))}
    </ul>
  );
}

// the latest 50; the ones new since the last visit keep their dot on this visit, then count as read
type Back = React.ComponentProps<typeof PageHeader>["back"];

export function AlertsPage({ role, back }: { role: Role; back?: Back }) {
  return (
    <>
      <PageHeader title="Alerts" back={back} />
      <Suspense fallback={<PageSkeleton />}><Alerts to={TICKET[role]} /></Suspense>
    </>
  );
}

const ROLE: Record<Me["role"], string> = { admin: "Admin", supervisor: "Supervisor", technician: "Technician", customer: "Showroom" };

async function Profile() {
  const me = await api<Me>("/me");
  const rows: [string, React.ReactNode][] = [["Name", me.fullName], ["Email", me.email], ["Role", ROLE[me.role]]];
  if (me.company) rows.splice(1, 0, ["Company", me.company]);
  if (me.showroom) rows.splice(2, 0, ["Showroom", me.showroom]);
  return (
    <div className="panel grid max-w-[40rem] gap-xl">
      <Dl items={rows} />
      <InstallPrompt />
      <PushPrompt />
      <ModeToggle />
      <div className="flex flex-wrap gap-xs">
        <Link className="btn btn-quiet" href="/change-password">Change password</Link>
        <SignOut className="btn btn-quiet"><LogOut size={18} strokeWidth={1.75} aria-hidden="true" />Sign out</SignOut>
      </div>
    </div>
  );
}

export function ProfilePage({ back }: { back?: Back }) {
  return (
    <>
      <PageHeader title="Profile" back={back} />
      <Suspense fallback={<PageSkeleton />}><Profile /></Suspense>
    </>
  );
}
