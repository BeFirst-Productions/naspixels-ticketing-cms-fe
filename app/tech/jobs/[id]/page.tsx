import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { Navigation } from "lucide-react";
import { ApiForm, Sheet } from "@/components/client";
import { ResolveForm } from "@/components/job";
import { Complaint, TicketMeta, Timeline } from "@/components/ticket-parts";
import { Dl, PageHeader } from "@/components/ui";
import { api, place, type TicketDetail, type Visit } from "@/lib/api";
import { fmtDate, fmtDateTime, isOverdue, slaText } from "@/lib/data";

export const metadata = { title: "Job" };

const ERRORS = {
  ILLEGAL_TRANSITION: "This job changed while you were on it. Reload the page to see where it stands.",
  NOT_ACTIVE: "Book visits once you have accepted the job.",
};
const MODE = { onsite: "On site", remote: "Remote", phone: "By phone" };
const tel = (phone: string) => <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>;

// a visit time and how; both optional when accepting, the time required when booking later
function VisitFields({ at, required = false }: { at: string; required?: boolean }) {
  return (
    <div className="grid gap-md sm:grid-cols-2">
      <div className="field">
        <label className="label" htmlFor={`${at}-when`}>Visit {!required && <small>if you know it</small>}</label>
        <input id={`${at}-when`} name="visitAt" type="datetime-local" className="input" required={required}
          data-error="Pick the day and time of the visit." aria-describedby={`${at}-when-help`} />
        <p className="help" id={`${at}-when-help`}>The customer sees it on their tracker.</p>
      </div>
      <div className="field">
        <label className="label" htmlFor={`${at}-mode`}>How</label>
        <select id={`${at}-mode`} name="mode" className="input" defaultValue="onsite">
          {Object.entries(MODE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
    </div>
  );
}

// what moves the job on from here; while work is in progress that is the completion report instead
function NextStep({ t }: { t: TicketDetail }) {
  const held = t.events.findLast((e) => e.note?.startsWith("On hold: "))?.note?.replace(/^On hold: /, "");
  const step = {
    assigned: { title: "New job", body: "Accept it to tell the customer a technician is on it.", button: "Accept job", to: "accepted" },
    accepted: { title: "Next step", body: "Start work when you are on site or connected.", button: "Start work", to: "in_progress" },
    on_hold: { title: "On hold", body: `Paused${held ? `, ${held}` : ""}. Resume when you can carry on.`, button: "Resume work", to: "in_progress" },
  }[t.status as "assigned" | "accepted" | "on_hold"];
  if (!step || !t.next.includes(step.to as TicketDetail["status"])) return null;
  return (
    <section aria-labelledby="next" className="well grid gap-sm">
      <h2 id="next">{step.title}</h2>
      <ApiForm endpoint={`/api/tickets/${t.id}/transition`} values={{ to: step.to }} then="refresh" errors={ERRORS} className="grid gap-md">
        <p className="text-sm text-ink-2">{step.body}</p>
        {t.status === "assigned" && <VisitFields at="accept" />}
        <button type="submit" className="btn w-fit">{step.button}</button>
      </ApiForm>
    </section>
  );
}

const visitText = (v: Visit) =>
  v.completedAt ? `Done ${fmtDateTime(v.completedAt)}` : v.scheduledFor ? `Booked for ${fmtDateTime(v.scheduledFor)}` : "Not booked";

async function Job({ params }: PageProps<"/tech/jobs/[id]">) {
  const t = await api<TicketDetail>(`/tickets/${(await params).id}`);
  const now = new Date();
  const p = place(t.place);
  const map = t.place.mapUrl ?? (p ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${t.showroom}, ${p}`)}` : null);
  const u = t.unit;
  const active = t.status === "accepted" || t.status === "in_progress" || t.status === "on_hold";
  const due = slaText(t, now);

  return (
    <>
      <PageHeader title={t.title} back={{ href: "/tech/jobs", label: "Your jobs" }}
        meta={<><TicketMeta t={t} />{due && <span className={isOverdue(t, now) ? "overdue" : ""}>{due}</span>}</>}>
        {t.next.includes("on_hold") && (
          <Sheet title="Put the job on hold" label="Put on hold">
            <ApiForm endpoint={`/api/tickets/${t.id}/transition`} values={{ to: "on_hold" }} then="refresh" errors={ERRORS} className="grid gap-md">
              <div className="field">
                <label className="label" htmlFor="hold">Waiting for</label>
                <select id="hold" name="reason" className="input" defaultValue="" required data-error="Pick what the job is waiting for." aria-describedby="hold-help">
                  <option value="" disabled>Choose a reason</option>
                  <option value="parts">Parts</option>
                  <option value="customer">The customer</option>
                  <option value="access">Site access</option>
                </select>
                <p className="help" id="hold-help">The customer sees the job as paused, with this reason.</p>
              </div>
              <button type="submit" className="btn w-fit">Put on hold</button>
            </ApiForm>
          </Sheet>
        )}
      </PageHeader>
      {/* phones read it top to bottom: what to do, the complaint, the report, then where, what, when and the history */}
      <div className="grid gap-x-xl gap-y-xl lg:grid-cols-12">
        <div className="grid content-start gap-xl lg:col-span-7">
          <NextStep t={t} />
          <Complaint t={t} />
          {t.next.includes("resolved") && (
            <section aria-labelledby="work" className="panel grid gap-md">
              <h2 id="work">Completion report</h2>
              <ResolveForm ticketId={t.id} />
            </section>
          )}
        </div>

        <div className="grid content-start gap-xl lg:col-span-5">
          <section aria-labelledby="site" className="panel grid gap-sm">
            <div className="flex items-center justify-between gap-md">
              <h2 id="site">Site</h2>
              {map && (
                <a className="btn btn-quiet" href={map} target="_blank" rel="noreferrer">
                  <Navigation size={18} strokeWidth={1.75} aria-hidden="true" />Directions
                </a>
              )}
            </div>
            <Dl items={([
              ["Customer", t.customer],
              ["Showroom", t.showroom],
              ["Address", p],
              ["On-site contact", t.place.contactPerson],
              ["Contact phone", t.place.contactPhone && tel(t.place.contactPhone)],
            ] as [string, React.ReactNode][]).filter(([, x]) => x)} />
          </section>

          <section aria-labelledby="device" className="panel grid gap-sm">
            <h2 id="device">Device</h2>
            <Dl items={([
              ["Device", t.device],
              ["Model", u.model],
              ["Serial", <span key="s" translate="no" className="ref">{u.serialNumber}</span>],
              ["Pixel pitch", u.pixelPitch],
              ["Size", u.size],
              ["Installed", u.installDate && fmtDate(u.installDate)],
              ["Warranty until", u.warrantyUntil && fmtDate(u.warrantyUntil)],
            ] as [string, React.ReactNode][]).filter(([, x]) => x)} />
          </section>

          <section aria-labelledby="visits" className="panel grid gap-sm">
            <div className="flex items-center justify-between gap-md">
              <h2 id="visits">Visits</h2>
              {active && (
                <Sheet title="Book a visit" label="Book a visit">
                  <ApiForm endpoint={`/api/tickets/${t.id}/visits`} then="refresh" errors={ERRORS} className="grid gap-md">
                    <VisitFields at="book" required />
                    <button type="submit" className="btn w-fit">Book visit</button>
                  </ApiForm>
                </Sheet>
              )}
            </div>
            {t.visits.length ? (
              <ul className="rows text-sm">
                {t.visits.toReversed().map((v) => (
                  <li key={v.id} className="flex justify-between gap-md py-xs">
                    <span>{visitText(v)}</span>
                    <span className="text-muted">{MODE[v.mode]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-2">No visit booked yet.</p>
            )}
          </section>

          <Timeline t={t} internal />
        </div>
      </div>
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/tech/jobs/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Job {...props} /></Suspense>;
}
