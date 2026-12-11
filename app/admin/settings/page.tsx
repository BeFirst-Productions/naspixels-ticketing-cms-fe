import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { ApiForm } from "@/components/client";
import { PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type Settings } from "@/lib/api";
import { PRIORITY, type Priority } from "@/lib/data";

export const metadata = { title: "Settings" };

const ORDER: Priority[] = ["critical", "high", "medium", "low"];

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
    <ApiForm endpoint="/api/settings" method="PATCH" then="refresh" saved="Settings saved." className="grid max-w-[40rem] gap-xl"
      errors={{ FORBIDDEN: "Only admins can change the settings." }}>
      <fieldset className="panel grid gap-md">
        <legend className="mb-xs"><h2>Time to fix, by priority</h2></legend>
        <p className="text-sm text-ink-2">
          Hours from the customer&apos;s complaint to the fix. A ticket takes its due time when it is assigned or its priority changes, so
          tickets already assigned keep theirs.
        </p>
        <div className="grid gap-md sm:grid-cols-2">
          {ORDER.map((p) => (
            <Num key={p} id={`sla-${p}`} name={`slaHours.${p}`} label={PRIORITY[p]} value={s.slaHours[p]} unit="hours" min={1} max={720}
              error="Enter whole hours, from 1 to 720." />
          ))}
        </div>
      </fieldset>

      <fieldset className="panel grid gap-md">
        <legend className="mb-xs"><h2>Closing and reopening</h2></legend>
        <div className="grid gap-sm" role="radiogroup" aria-label="Who closes a resolved ticket">
          {([
            ["false", "The customer closes it", "Confirming the fix closes the ticket."],
            ["true", "The service desk approves each closing", "The customer's confirmation is recorded, and an admin closes the ticket."],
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

      <fieldset className="panel grid gap-md">
        <legend className="mb-xs"><h2>New customer accounts</h2></legend>
        <Num id="ttl" name="tempPasswordTtlHours" label="Temporary password lasts" value={s.tempPasswordTtlHours} unit="hours" min={1} max={720}
          error="Enter whole hours, from 1 to 720." help="After this the invite expires, and you resend it from the customer's page." />
      </fieldset>

      <button type="submit" className="btn w-fit">Save settings</button>
    </ApiForm>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" back={BACK.more} />
      <Suspense fallback={<PageSkeleton />}><Form /></Suspense>
    </>
  );
}
