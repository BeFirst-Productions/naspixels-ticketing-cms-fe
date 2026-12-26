import { Suspense } from "react";
import Link from "next/link";
import { Field } from "@/components/customers";
import { PageSkeleton } from "@/components/page-skeleton";
import { MessageForm } from "@/components/recipients";
import { devices, plural, SentList } from "@/components/sent";
import { PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type Messages } from "@/lib/api";

export const metadata = { title: "Notifications" };

// admins only: proxy.ts sends a supervisor away, and the API refuses them too
const GROUPS = [["technicians", "technician", "Technicians"], ["customers", "customer", "Showrooms"], ["supervisors", "supervisor", "Supervisors"], ["admins", "admin", "Admins"]] as const;
const nameOf = (p: Messages["people"][number]) => (p.company ? `${p.company}, ${p.showroom}` : p.name);

function Send({ people }: Pick<Messages, "people">) {
  const groups = GROUPS.map(([key, role, label]) => ({ key, label, people: people.filter((p) => p.role === role).map((p) => ({ id: p.id, name: nameOf(p), devices: p.devices })) }))
    .filter((g) => g.people.length);
  return (
    <section className="panel grid content-start gap-md" aria-labelledby="send">
      <h2 id="send">Send a notification</h2>
      <MessageForm groups={groups}>
        <Field id="title" name="title" label="Title" required maxLength={80} autoComplete="off" error="Write a title." />
        <div className="field">
          <label className="label" htmlFor="body">Message <small>optional</small></label>
          <textarea id="body" name="body" className="input" maxLength={500} aria-describedby="body-help" />
          <p className="help" id="body-help">They see it under Alerts, and on every device where they turned notifications on.</p>
        </div>
        <button type="submit" className="btn mt-xs w-full sm:w-fit">Send notification</button>
      </MessageForm>
    </section>
  );
}

function Sent({ sent, total }: Pick<Messages, "sent" | "total">) {
  return (
    <section className="panel flex flex-col gap-sm" aria-labelledby="sent">
      <div className="flex items-center justify-between gap-sm">
        <h2 id="sent">Sent</h2>
        {total > sent.length && <Link className="btn btn-quiet -my-xs" href="/admin/notifications/sent" aria-label={`See all ${total} sent notifications`}>See all</Link>}
      </div>
      {sent.length ? <SentList sent={sent} /> : <p className="m-auto py-md text-center text-ink-2">Nothing sent yet. What you send shows here.</p>}
    </section>
  );
}

function Devices({ people }: Pick<Messages, "people">) {
  const on = people.filter((p) => p.devices).length;
  return (
    <section className="panel grid gap-sm lg:col-span-2" aria-labelledby="devices">
      <div className="grid gap-2xs">
        <h2 id="devices">Who has notifications on</h2>
        <p className="text-sm text-ink-2">{on} of {plural(people.length, "person has", "people have")} turned them on for a device. The others see alerts only when they open the app.</p>
      </div>
      <ul className="rows" aria-labelledby="devices">
        {people.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-md py-sm">
            <span className="grid min-w-0">
              <span className="font-semibold break-words">{nameOf(p)}</span>
              <span className="text-sm text-muted">{{ technician: "Technician", customer: "Showroom", supervisor: "Supervisor", admin: "Admin" }[p.role]}</span>
            </span>
            <span className={`shrink-0 text-sm ${p.devices ? "" : "text-muted"}`}>{p.devices ? devices(p.devices) : "Not turned on"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Content() {
  const { people, sent, total } = await api<Messages>("/messages");
  return (
    <div className="grid gap-md lg:grid-cols-2">
      <Send people={people} />
      <Sent sent={sent} total={total} />
      <Devices people={people} />
    </div>
  );
}

export default function Notifications() {
  return (
    <>
      <PageHeader title="Notifications" back={BACK.more} />
      <Suspense fallback={<PageSkeleton />}><Content /></Suspense>
    </>
  );
}
