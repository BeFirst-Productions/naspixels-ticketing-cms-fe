"use client";
// The Notifications form with its "Send to": groups with a box each, Select all over them, and the people inside a group.
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ApiForm } from "./client";

export type Group = { key: string; label: string; people: { id: string; name: string; devices: number }[] };

function Box({ label, note, all, on, set, required = false }: { label: string; note?: string; all: string[]; on: Set<string>; set: (ids: string[], on: boolean) => void; required?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const n = all.filter((id) => on.has(id)).length;
  const checked = n > 0 && n === all.length;
  useEffect(() => {
    ref.current!.indeterminate = n > 0 && !checked;
    // validate() in client.tsx reads this: nobody chosen is an error, on the first box
    if (required) ref.current!.setCustomValidity(n ? "" : "Choose who gets it.");
  });
  return (
    <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-sm">
      <input ref={ref} type="checkbox" className="check shrink-0" checked={checked} onChange={() => set(all, !checked)}
        {...(required && { "aria-describedby": "to-help", "data-error": "Choose who gets it." })} />
      <span className="min-w-0 flex-1 break-words">{label}</span>
      {note && <span className="shrink-0 text-sm text-muted">{note}</span>}
    </label>
  );
}

export function MessageForm({ groups, children }: { groups: Group[]; children: React.ReactNode }) {
  const [on, setOn] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const everyone = groups.flatMap((g) => g.people.map((p) => p.id));
  const chosen = everyone.filter((id) => on.has(id)).length;
  const set = (ids: string[], add: boolean) => setOn((was) => {
    const now = new Set(was);
    for (const id of ids) if (add) now.add(id); else now.delete(id);
    return now;
  });
  // a full group goes by its name, so the Sent list can say it
  const to: string[] = chosen && chosen === everyone.length ? ["everyone"] : groups.flatMap((g) => {
    const some = g.people.filter((p) => on.has(p.id));
    return some.length === g.people.length ? [g.key] : some.map((p) => p.id);
  });
  return (
    // the form resets once it is sent, and the boxes with it
    <div onReset={() => { setOn(new Set()); setOpen(null); }}>
      <ApiForm endpoint="/api/messages" values={{ to }} then="refresh" saved="Notification sent."
        errors={{ NOBODY: "None of them can sign in any more, so nothing was sent.", FORBIDDEN: "Only an admin can do this." }}>
        <fieldset className="field">
          <legend className="label mb-2xs">Send to</legend>
          <div className="well rows py-2xs">
            <div className="flex font-semibold"><Box label="Select all" note={`${chosen} of ${everyone.length} chosen`} all={everyone} on={on} set={set} required /></div>
            {groups.map((g) => (
              <div key={g.key}>
                <div className="flex items-center gap-xs">
                  <Box label={g.label} note={`${g.people.filter((p) => on.has(p.id)).length} of ${g.people.length}`} all={g.people.map((p) => p.id)} on={on} set={set} />
                  <button type="button" className="icon-btn shrink-0" aria-expanded={open === g.key} aria-controls={`to-${g.key}`} aria-label={`Choose from ${g.label.toLowerCase()}`}
                    onClick={() => setOpen(open === g.key ? null : g.key)}>
                    <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" className={open === g.key ? "rotate-180" : ""} />
                  </button>
                </div>
                <ul id={`to-${g.key}`} hidden={open !== g.key} className="max-h-72 overflow-y-auto pb-xs pl-xl" aria-label={g.label}>
                  {g.people.map((p) => (
                    <li key={p.id} className="flex">
                      <Box label={p.name} note={p.devices ? `${p.devices} ${p.devices === 1 ? "device" : "devices"}` : "No device"} all={[p.id]} on={on} set={set} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="help" id="to-help" />
        </fieldset>
        {children}
      </ApiForm>
    </div>
  );
}
