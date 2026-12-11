import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { ApiForm, Sheet } from "@/components/client";
import { Complaint, Progress, SiteAndDevice, Technician, TicketMeta, Timeline } from "@/components/ticket-parts";
import { PageHeader } from "@/components/ui";
import { api, type TicketDetail } from "@/lib/api";
import { fmtDateTime } from "@/lib/data";

export const metadata = { title: "Ticket" };

const RATINGS = ["Poor", "Fair", "Good", "Very good", "Excellent"];
const ERRORS = { ILLEGAL_TRANSITION: "This ticket has moved on since the page loaded. Reload to see where it is.", ALREADY_RATED: "You have already rated this repair." };

function ReportAgain({ t }: { t: TicketDetail }) {
  return (
    <Sheet title="Report it again" label="Report it again">
      <ApiForm className="grid gap-md" endpoint={`/api/tickets/${t.id}/transition`} values={{ to: "reopened" }} then="refresh" errors={ERRORS}>
        <div className="field">
          <label className="label" htmlFor="again">What is still wrong</label>
          <textarea id="again" name="note" className="input" required minLength={3} data-error="Tell the technician what came back." aria-describedby="again-help" />
          <p className="help" id="again-help">The ticket reopens and goes back to the service desk.</p>
        </div>
        <button type="submit" className="btn">Reopen ticket</button>
      </ApiForm>
    </Sheet>
  );
}

async function TrackTicket({ params }: PageProps<"/portal/tickets/[id]">) {
  const t = await api<TicketDetail>(`/tickets/${(await params).id}`);
  const canClose = t.next.includes("closed");
  const canReopen = t.next.includes("reopened");
  return (
    <>
      <PageHeader title={t.title} back={{ href: "/portal/tickets", label: "Your tickets" }} meta={<TicketMeta t={t} priority={false} />} />
      <div className="grid gap-x-xl gap-y-xl lg:grid-cols-12">
        <div className="grid content-start gap-xl lg:col-span-8">
          <Progress t={t} />

          {t.status === "resolved" && (
            <section aria-labelledby="confirm" className="grid gap-sm">
              <h2 id="confirm">Confirm the repair</h2>
              {canClose ? (
                <p className="text-ink-2">Check the screen, then confirm the fix to close the ticket. If the problem is still there, report it again.</p>
              ) : (
                <p className="text-ink-2">You confirmed the fix. The service desk closes the ticket after a final check.</p>
              )}
              <div className="flex flex-wrap items-start gap-xs">
                {canClose && (
                  <ApiForm endpoint={`/api/tickets/${t.id}/transition`} values={{ to: "closed" }} then="refresh" errors={ERRORS}>
                    <button type="submit" className="btn">Confirm the fix</button>
                  </ApiForm>
                )}
                {canReopen && <ReportAgain t={t} />}
              </div>
            </section>
          )}

          {t.status === "closed" && (
            <section aria-labelledby="rate" className="grid gap-sm">
              <h2 id="rate">{t.canRate ? "Rate this repair" : "Your rating"}</h2>
              {t.canRate ? (
                <ApiForm className="grid gap-md" endpoint={`/api/tickets/${t.id}/rating`} then="refresh" errors={ERRORS}>
                  <fieldset className="grid gap-xs border-0 p-0">
                    <legend className="label mb-2xs">How did it go?</legend>
                    <div className="flex flex-wrap gap-xs">
                      {RATINGS.map((r, i) => (
                        <label key={r} className="chip min-h-11 cursor-pointer px-sm has-checked:bg-paper-3 has-checked:font-semibold has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-focus">
                          <input type="radio" name="rating" value={i + 1} required data-error="Choose a rating." aria-describedby="rating-help" className="visually-hidden" />{r}
                        </label>
                      ))}
                    </div>
                    <p className="help" id="rating-help" />
                  </fieldset>
                  <div className="field">
                    <label className="label" htmlFor="feedback">Anything to add <small>optional</small></label>
                    <textarea id="feedback" name="feedback" className="input" maxLength={2000} />
                  </div>
                  <button type="submit" className="btn w-fit">Send rating</button>
                </ApiForm>
              ) : t.customerRating ? (
                <div className="grid gap-2xs">
                  <p className="font-semibold">{RATINGS[t.customerRating - 1]}</p>
                  {t.customerFeedback && <p className="max-w-[65ch] text-ink-2">{t.customerFeedback}</p>}
                </div>
              ) : (
                <p className="text-ink-2">Not rated.</p>
              )}
              {canReopen && t.reopenUntil && (
                <div className="mt-sm grid justify-items-start gap-xs">
                  <p className="text-sm text-ink-2">Problem back? You can report it again until <time dateTime={t.reopenUntil}>{fmtDateTime(t.reopenUntil)}</time>.</p>
                  <ReportAgain t={t} />
                </div>
              )}
            </section>
          )}

          <Complaint t={t} />
          <Timeline t={t} />
        </div>
        <div className="grid content-start gap-xl lg:col-span-4">
          <Technician t={t} />
          <SiteAndDevice t={t} />
        </div>
      </div>
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/portal/tickets/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><TrackTicket {...props} /></Suspense>;
}
