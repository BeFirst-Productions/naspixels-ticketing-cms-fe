import { Bell, TriangleAlert } from "lucide-react";
import { MonthBars, StackedBar } from "@/components/charts";
import { ModeToggle, PendingForm, PhotoPicker, Sheet } from "@/components/client";
import { TicketList, TicketListSkeleton } from "@/components/tickets";
import { EmptyState, Meter, PageHeader, PriorityChip, Section, StatusBadge, Stepper } from "@/components/ui";
import { MONTHLY, PRIORITY, STATUS, TICKETS, asRow, type Priority, type Status } from "@/lib/data";

export const metadata = { title: "Components and states" };

export default function KitchenSink() {
  return (
    <main id="main" className="mx-auto grid max-w-[64rem] gap-2xl px-[var(--gutter)] py-2xl">
      <PageHeader title="Components and states" back={{ href: "/", label: "All screens" }} />

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-xs">
          <button type="button" className="btn">Assign technician</button>
          <button type="button" className="btn btn-quiet">Put on hold</button>
          <button type="button" className="btn btn-danger">Reject and close</button>
          <button type="button" className="btn" disabled>Send complaint</button>
          <button type="button" className="btn" aria-busy="true">Sending…</button>
        </div>
      </Section>

      <Section title="Fields">
        <div className="grid gap-lg sm:grid-cols-3">
          <div className="field">
            <label className="label" htmlFor="k1">Serial number</label>
            <input id="k1" className="input" defaultValue="SN 20931" aria-describedby="k1-help" />
            <p className="help" id="k1-help">On the sticker behind the cabinet.</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="k2">Describe the issue</label>
            <input id="k2" className="input" aria-invalid="true" aria-describedby="k2-help" />
            <p className="help" id="k2-help" data-state="error">Write at least a sentence: where on the screen, and since when.</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="k3">Customer</label>
            <input id="k3" className="input" defaultValue="Example Motors LLC" disabled aria-describedby="k3-help" />
            <p className="help" id="k3-help">Set by the service desk.</p>
          </div>
        </div>
        <PendingForm className="grid max-w-[24rem] gap-sm">
          <div className="field">
            <label className="label" htmlFor="k4">Try the pending form</label>
            <input id="k4" className="input" required data-error="Type anything, then send." aria-describedby="k4-help" />
            <p className="help" id="k4-help" />
          </div>
          <button type="submit" className="btn w-fit">Send test</button>
        </PendingForm>
        <PhotoPicker label="Photos" name="photos" max={4} />
        <ModeToggle />
      </Section>

      <Section title="Status and priority">
        <div className="flex flex-wrap gap-xs">{(Object.keys(STATUS) as Status[]).map((s) => <StatusBadge key={s} status={s} />)}</div>
        <div className="flex flex-wrap gap-xs">{(Object.keys(PRIORITY) as Priority[]).map((p) => <PriorityChip key={p} priority={p} />)}</div>
        <p className="text-sm"><span className="overdue">Overdue by 2 h</span></p>
      </Section>

      <Section title="Progress">
        <div className="grid gap-xl">
          {(["new", "in_progress", "on_hold", "resolved", "closed"] as Status[]).map((s) => (
            <div key={s} className="grid gap-sm">
              <p className="text-sm text-muted">{STATUS[s].label}, {STATUS[s].progress}%</p>
              <Meter value={STATUS[s].progress} label={`${STATUS[s].label} progress`} />
              <Stepper status={s} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Ticket list">
        <TicketList tickets={TICKETS.slice(0, 3).map(asRow)} href={(t) => `/admin/tickets/${t.id}`} caption="Sample tickets" />
      </Section>

      <div className="grid gap-2xl md:grid-cols-2">
        <Section title="Loading">
          <TicketListSkeleton rows={3} />
        </Section>
        <Section title="Empty">
          <EmptyState icon={Bell} level={3} title="No alerts yet" body="When a ticket changes status or a technician is assigned, it shows up here." />
        </Section>
        <Section title="Error">
          <EmptyState icon={TriangleAlert} level={3} title="This screen could not load" body="The service desk did not answer. Your tickets are safe; try again." action={<button type="button" className="btn btn-quiet">Try again</button>} />
        </Section>
        <Section title="Dialog">
          <Sheet title="Put the job on hold" label="Open the sheet" className="btn-quiet w-fit">
            <p className="text-ink-2">A bottom sheet on phones, a centred dialog from 48rem. Escape or the backdrop closes it.</p>
          </Sheet>
        </Section>
      </div>

      <div className="grid gap-2xl md:grid-cols-2">
        <Section title="Parts of a whole">
          <StackedBar label="Sample split" parts={[
            { name: "Critical", value: 1, color: "var(--color-critical)" }, { name: "High", value: 2, color: "var(--color-high)" },
            { name: "Medium", value: 1, color: "var(--color-tone-blue)" }, { name: "Low", value: 3, color: "var(--color-tone-grey)" },
          ]} />
        </Section>
        <Section title="Over time">
          <MonthBars data={MONTHLY} label="Sample monthly complaints" />
        </Section>
      </div>
    </main>
  );
}
