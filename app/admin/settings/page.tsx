import { Suspense } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { PageSkeleton } from "@/components/page-skeleton";
import { ApiForm, Sheet } from "@/components/client";
import { NAME_TAKEN, NameField } from "@/components/customers";
import { PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type FaultCategory, type Settings } from "@/lib/api";

export const metadata = { title: "Settings" };

function Num({ id, name, label, value, unit, min, max, error, help }: {
  id: string; name: string; label: string; value: number; unit: string; min: number; max: number; error: string; help?: string;
}) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>{label}</label>
      <span className="flex items-center gap-xs">
        <input id={id} name={name} type="number" inputMode="numeric" min={min} max={max} step={1} defaultValue={value} required
          className="input w-28" data-error={error} aria-describedby={`${id}-help`} />
        <span className="text-sm text-ink-2">{unit}</span>
      </span>
      <p className="help" id={`${id}-help`}>{help}</p>
    </div>
  );
}

async function Form() {
  const s = await api<Settings>("/settings");
  return (
    <ApiForm endpoint="/api/settings" method="PATCH" then="refresh" saved="Settings saved." className="grid max-w-[40rem] gap-md"
      errors={{ FORBIDDEN: "Only admins can change the settings." }}>
      <fieldset className="panel grid gap-md">
        {/* a browser draws a legend across the box's top edge unless it floats; floated, it's a normal row of this grid */}
        <legend className="float-left"><h2>Closing and reopening</h2></legend>
        <div className="grid gap-sm" role="radiogroup" aria-label="Who closes a resolved ticket">
          {([
            ["false", "The customer closes it", "Confirming the fix closes the ticket."],
            ["true", "The service desk approves each closing", "The customer's confirmation is recorded, and a supervisor or admin closes the ticket."],
          ] as const).map(([value, label, help]) => (
            <label key={value} className="flex cursor-pointer items-start gap-sm">
              <input type="radio" name="closureRequiresAdmin" value={value} defaultChecked={String(s.closureRequiresAdmin) === value} className="check mt-3xs" />
              <span className="grid gap-3xs">
                <span className="font-semibold">{label}</span>
                <span className="text-sm text-ink-2">{help}</span>
              </span>
            </label>
          ))}
        </div>
        <Num id="reopen" name="reopenWindowDays" label="Reopen window" value={s.reopenWindowDays} unit="days after closing" min={0} max={90}
          error="Enter whole days, from 0 to 90." help="How long the customer can report a closed ticket again. 0 turns reopening off." />
      </fieldset>

      <button type="submit" className="btn w-fit">Save settings</button>
    </ApiForm>
  );
}

// ── the lists behind the dropdowns: each entry is a name; one still in use can't be deleted ──
const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;
const save = (label: string) => <button type="submit" className="btn mt-xs w-full sm:w-auto">{label}</button>;

function NameList({ id, title, help, noun, endpoint, children }: { id: string; title: string; help: string; noun: string; endpoint: string; children: React.ReactNode }) {
  return (
    <section className="panel grid max-w-[40rem] gap-md" aria-labelledby={id}>
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="grid gap-3xs">
          <h2 id={id}>{title}</h2>
          <p className="text-sm text-ink-2">{help}</p>
        </div>
        <Sheet label={`Add ${noun}`} title={`Add a ${noun}`}>
          <ApiForm endpoint={endpoint} then="refresh" errors={NAME_TAKEN} className="grid gap-md"><NameField at={`${id}-new-`} label="Name" />{save(`Add ${noun}`)}</ApiForm>
        </Sheet>
      </div>
      <ul className="well rows py-2xs" aria-label={title}>{children}</ul>
    </section>
  );
}

// one entry: its name and how much uses it, Edit (rename, and `more`), and Delete unless `kept` says why it stays
function NameRow({ at, name, endpoint, noun, use, badge, more, kept }: {
  at: string; name: string; endpoint: string; noun: string; use: string; badge?: React.ReactNode; more?: React.ReactNode; kept: string | null;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-md gap-y-xs py-sm">
      <span className="flex min-w-0 flex-1 basis-40 flex-wrap items-center gap-xs"><span className="font-semibold">{name}</span>{badge}</span>
      <span className="text-sm text-muted">{use}</span>
      <span className="flex gap-xs">
        <Sheet label={<Pencil {...icon} />} name={`Edit ${name}`} title={`Edit ${name}`} className="btn-quiet btn-icon">
          <ApiForm endpoint={endpoint} method="PATCH" then="refresh" errors={NAME_TAKEN} className="grid gap-md"><NameField at={at} v={name} label="Name" />{save("Save")}</ApiForm>
          {more}
        </Sheet>
        <Sheet label={<Trash2 {...icon} />} name={`Delete ${name}`} title={`Delete ${name}?`} className="btn-danger btn-icon">
          {kept ? <p className="text-ink-2">{kept}</p> : (
            <>
              <p className="mb-md text-ink-2">It leaves the list and its dropdowns. This can’t be undone.</p>
              <ApiForm endpoint={endpoint} method="DELETE" then="refresh" errors={{ IN_USE: `Something uses this ${noun} now, so it stays.` }}>
                <button type="submit" className="btn btn-danger mt-xs w-full sm:w-auto">Delete {noun}</button>
              </ApiForm>
            </>
          )}
        </Sheet>
      </span>
    </li>
  );
}

async function Faults() {
  const cats = await api<FaultCategory[]>("/complaint-categories");
  return (
    <NameList id="faults" title="Fault categories" help="What a customer picks when they report a problem." noun="category" endpoint="/api/complaint-categories">
      {cats.map((c) => (
        <NameRow key={c.id} at={`f-${c.id}-`} name={c.name} endpoint={`/api/complaint-categories/${c.id}`} noun="category"
          use={c.used ? `On ${c.used} ${c.used === 1 ? "ticket" : "tickets"}` : "Not used yet"}
          badge={!c.isActive && <span className="badge" data-tone="grey">Hidden</span>}
          more={
            <ApiForm endpoint={`/api/complaint-categories/${c.id}`} method="PATCH" values={{ isActive: !c.isActive }} then="refresh"
              className="mt-lg grid gap-xs border-t border-rule pt-md">
              <p className="text-sm text-ink-2">{c.isActive ? "Hiding it takes it off the report form. Tickets that have it keep it." : "It’s hidden: customers can’t pick it on the report form."}</p>
              <button type="submit" className="btn btn-quiet w-full sm:w-auto sm:justify-self-start">{c.isActive ? "Hide from the report form" : "Show on the report form"}</button>
            </ApiForm>
          }
          kept={c.used ? "Tickets have this category, so it stays for their history. To stop customers picking it, hide it from the report form with Edit." : null} />
      ))}
    </NameList>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" back={BACK.more} />
      <div className="grid gap-xl">
        <Suspense fallback={<PageSkeleton />}><Form /></Suspense>
        <Suspense fallback={null}><Faults /></Suspense>
      </div>
    </>
  );
}
