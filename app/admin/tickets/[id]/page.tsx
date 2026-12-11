import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { ApiForm, Sheet } from "@/components/client";
import { Complaint, SiteAndDevice, TicketMeta, Technician, Timeline } from "@/components/ticket-parts";
import { PageHeader } from "@/components/ui";
import { api, type Settings, type TechnicianRow, type TicketDetail } from "@/lib/api";
import { PRIORITY, fmtDate, isOpen, slaText } from "@/lib/data";

export const metadata = { title: "Ticket" };

const ERRORS = {
  ILLEGAL_TRANSITION: "Someone else moved this ticket on. Reload the page to see where it stands.",
  SAME_TECHNICIAN: "That technician already has this job. Pick another one.",
  UNKNOWN_TECHNICIAN: "Pick one of the active technicians.",
  REASON_REQUIRED: "Tell the customer why, for example a duplicate of NP-0240.",
  ALREADY_ESCALATED: "This ticket is already escalated.",
  NOT_OPEN: "This ticket is resolved or closed, so it can't be changed.",
};
const jobs = (n: number) => `${n} open ${n === 1 ? "job" : "jobs"}`;

// validate and assign, assign again after a reopen, or reassign: one form, with the technician list and priority
function AssignForm({ t, techs, sla }: { t: TicketDetail; techs: TechnicianRow[]; sla: Settings["slaHours"] }) {
  const reassign = t.status === "assigned" || t.status === "accepted";
  const at = `assign-${t.id}`;
  return (
    <ApiForm endpoint={`/api/tickets/${t.id}/transition`} values={{ to: "assigned" }} then="refresh" errors={ERRORS} className="grid gap-md">
      <div className="field">
        <label className="label" htmlFor={`${at}-tech`}>{reassign ? "New technician" : "Technician"}</label>
        <select id={`${at}-tech`} name="technicianId" className="input" defaultValue={reassign ? "" : t.technician?.id ?? ""}
          required data-error="Pick the technician who takes this job." aria-describedby={`${at}-tech-help`}>
          <option value="" disabled>Choose a technician</option>
          {techs.filter((x) => x.isActive).map((x) => (
            <option key={x.id} value={x.id} disabled={reassign && x.id === t.technician?.id}>
              {x.name}, {reassign && x.id === t.technician?.id ? "has this job" : jobs(x.openJobs)}
            </option>
          ))}
        </select>
        <p className="help" id={`${at}-tech-help`}>The job appears in their list straight away.</p>
      </div>
      {!reassign && (
        <div className="field">
          <label className="label" htmlFor={`${at}-priority`}>Priority</label>
          <select id={`${at}-priority`} name="priority" className="input" defaultValue={t.priority} aria-describedby={`${at}-priority-help`}>
            {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <p className="help" id={`${at}-priority-help`}>
            Sets the SLA from the time of the complaint: critical {sla.critical} h, high {sla.high} h, medium {sla.medium} h, low {sla.low} h.
          </p>
        </div>
      )}
      <button type="submit" className="btn w-fit">{reassign ? "Reassign technician" : "Assign technician"}</button>
    </ApiForm>
  );
}

// the one thing the service desk does next on this ticket, if anything
function NextStep({ t, techs, sla }: { t: TicketDetail; techs: TechnicianRow[]; sla: Settings["slaHours"] }) {
  if (t.status === "under_review" || t.status === "reopened") {
    return (
      <section aria-labelledby="next" className="well grid gap-md">
        <h2 id="next">{t.status === "reopened" ? "Assign it again" : "Validate and assign"}</h2>
        {t.status === "reopened" && <p className="text-sm text-ink-2">The customer reported it again. The last technician is picked; choose another if needed.</p>}
        <AssignForm t={t} techs={techs} sla={sla} />
      </section>
    );
  }
  if (t.next.includes("assigned")) {
    return (
      <section aria-labelledby="next" className="panel grid gap-md">
        <h2 id="next">Reassign</h2>
        <p className="text-sm text-ink-2">{t.technician?.name} {t.status === "accepted" ? "accepted this job." : "hasn't accepted this job yet."}</p>
        <AssignForm t={t} techs={techs} sla={sla} />
      </section>
    );
  }
  if (t.status === "resolved" && t.next.includes("closed")) {
    return (
      <section aria-labelledby="next" className="well grid gap-md">
        <h2 id="next">Approve closure</h2>
        <p className="text-sm text-ink-2">
          {t.closureConfirmed ? "The customer confirmed the fix." : "The customer hasn't confirmed the fix yet. Close it only once you know it works."}
        </p>
        <ApiForm endpoint={`/api/tickets/${t.id}/transition`} values={{ to: "closed" }} then="refresh" errors={ERRORS}>
          <button type="submit" className="btn w-fit">Close ticket</button>
        </ApiForm>
      </section>
    );
  }
  return null;
}

async function AdminTicket({ params }: PageProps<"/admin/tickets/[id]">) {
  const id = (await params).id;
  // opening a new complaint puts it under review (the API does that on this read)
  const [t, techs, settings] = await Promise.all([api<TicketDetail>(`/tickets/${id}`), api<TechnicianRow[]>("/technicians"), api<Settings>("/settings")]);
  const due = slaText(t, new Date());
  const reopen = t.next.includes("reopened");
  return (
    <>
      <PageHeader title={t.title} back={{ href: "/admin/tickets", label: "Tickets" }} meta={<><TicketMeta t={t} />{due && <span className={due.startsWith("Overdue") ? "overdue" : ""}>{due}</span>}</>}>
        {t.canEscalate && (
          <Sheet title="Escalate this ticket" label="Escalate">
            <ApiForm endpoint={`/api/tickets/${id}/escalate`} then="refresh" errors={ERRORS} className="grid gap-md">
              <div className="field">
                <label className="label" htmlFor="esc">Why it needs attention</label>
                <textarea id="esc" name="note" className="input" required minLength={3} data-error="Write what makes this urgent." aria-describedby="esc-help" />
                <p className="help" id="esc-help">It joins the Escalated view. Staff and the technician see your note; the customer doesn&apos;t.</p>
              </div>
              <button type="submit" className="btn w-fit">Escalate ticket</button>
            </ApiForm>
          </Sheet>
        )}
        {isOpen(t) && t.status !== "under_review" && (
          <Sheet title="Change the priority" label="Priority">
            <ApiForm endpoint={`/api/tickets/${id}/priority`} then="refresh" errors={ERRORS} className="grid gap-md">
              <div className="field">
                <label className="label" htmlFor="prio">Priority</label>
                <select id="prio" name="priority" className="input" defaultValue={t.priority} aria-describedby="prio-help">
                  {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v}, {settings.slaHours[k as keyof typeof PRIORITY]} h</option>)}
                </select>
                <p className="help" id="prio-help">The SLA counts from the complaint, so the due time moves with the priority.</p>
              </div>
              <button type="submit" className="btn w-fit">Save priority</button>
            </ApiForm>
          </Sheet>
        )}
        {t.status === "under_review" && (
          <Sheet title="Reject this complaint" label="Reject">
            <ApiForm endpoint={`/api/tickets/${id}/transition`} values={{ to: "closed" }} then="refresh" errors={ERRORS} className="grid gap-md">
              <div className="field">
                <label className="label" htmlFor="reason">Reason the customer will see</label>
                <textarea id="reason" name="note" className="input" required data-error="Tell the customer why, for example a duplicate of NP-0240." aria-describedby="reason-help" />
                <p className="help" id="reason-help">The ticket closes, and this note shows on the customer&apos;s tracker.</p>
              </div>
              <button type="submit" className="btn btn-danger w-fit">Reject and close</button>
            </ApiForm>
          </Sheet>
        )}
        {reopen && (
          <Sheet title="Reopen this ticket" label="Reopen">
            <ApiForm endpoint={`/api/tickets/${id}/transition`} values={{ to: "reopened" }} then="refresh" errors={ERRORS} className="grid gap-md">
              <div className="field">
                <label className="label" htmlFor="reopen">What came back</label>
                <textarea id="reopen" name="note" className="input" required minLength={3} data-error="Say what came back, for example what the customer reported by phone." aria-describedby="reopen-help" />
                <p className="help" id="reopen-help">
                  {t.reopenUntil ? `Possible until ${fmtDate(t.reopenUntil)}. ` : ""}The customer sees this note, and the ticket waits for a technician again.
                </p>
              </div>
              <button type="submit" className="btn w-fit">Reopen ticket</button>
            </ApiForm>
          </Sheet>
        )}
      </PageHeader>
      {/* phones read the complaint, then the desk's next step, then the history; wide screens keep two columns,
          the second row flexible so a tall side column never opens a gap between complaint and history */}
      <div className="grid gap-x-xl gap-y-xl lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1"><Complaint t={t} /></div>
        <div className="grid content-start gap-xl lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
          <NextStep t={t} techs={techs} sla={settings.slaHours} />
          {t.technician && !t.next.includes("assigned") && <Technician t={t} />}
          <SiteAndDevice t={t} />
          <section aria-labelledby="note" className="panel grid gap-sm">
            <h2 id="note">Internal note</h2>
            <ApiForm endpoint={`/api/tickets/${id}/comments`} values={{ internal: true }} then="refresh" errors={ERRORS} className="grid gap-sm">
              <div className="field">
                <label className="label" htmlFor="note-text">Note for staff and the technician</label>
                <textarea id="note-text" name="note" className="input" required data-error="Write the note first." aria-describedby="note-help" />
                <p className="help" id="note-help">The customer never sees it.</p>
              </div>
              <button type="submit" className="btn btn-quiet w-fit">Add note</button>
            </ApiForm>
          </section>
        </div>
        <div className="lg:col-span-7 lg:col-start-1 lg:row-start-2"><Timeline t={t} internal /></div>
      </div>
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/admin/tickets/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><AdminTicket {...props} /></Suspense>;
}
