"use client";
// Admin ▸ Customers ▸ New (docs/SCAFFOLD.md §5): three steps in one form, sent once at the end. Each step checks its own
// fields before the next one opens. Devices name their showroom by a key the form makes, since nothing has an id yet.
import { useEffect, useId, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { ApiForm, validate } from "./client";
import { CompanyFields, DeviceFields, ShowroomFields } from "./customers";

const STEPS = ["Company and contact", "Showrooms", "LED products"];

// defined outside Onboarding: a component made during render remounts on every change and wipes what was typed
function Step({ i, now, id, intro, children }: { i: number; now: number; id: string; intro: string; children: React.ReactNode }) {
  return (
    <fieldset hidden={now !== i} id={`${id}-${i}`} className="grid gap-lg">
      <legend className="mb-xs flex w-full flex-wrap items-baseline justify-between gap-x-md">
        <h2 tabIndex={-1} className="outline-none">{STEPS[i]}</h2>
        <span className="text-sm text-muted">Step {i + 1} of 3</span>
      </legend>
      <p className="max-w-[60ch] text-ink-2">{intro}</p>
      {children}
    </fieldset>
  );
}

function Row({ title, onRemove, children }: { title: string; onRemove?: () => void; children: React.ReactNode }) {
  return (
    <div className="panel grid gap-sm">
      <div className="flex min-h-11 items-center justify-between gap-md">
        <h3>{title}</h3>
        {onRemove && <button type="button" className="btn btn-quiet" aria-label={`Remove ${title.toLowerCase()}`} onClick={onRemove}>Remove</button>}
      </div>
      {children}
    </div>
  );
}

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [rooms, setRooms] = useState(["r0"]);
  const [items, setItems] = useState(["d0"]);
  const [names, setNames] = useState<Record<string, string>>({});
  const made = useRef(1);
  const id = useId();
  const fieldset = (i: number) => document.getElementById(`${id}-${i}`) as HTMLFieldSetElement;
  const moved = useRef(false);

  // a new step takes focus at its heading, so a screen reader hears where it landed
  useEffect(() => {
    if (moved.current) document.getElementById(`${id}-${step}`)?.querySelector("h2")?.focus();
  }, [id, step]);

  const go = (to: number) => {
    if (to > step && validate(fieldset(step))) return;
    if (to === 2) {
      const f = fieldset(1);
      setNames(Object.fromEntries(rooms.map((k, i) => [k, (f.elements.namedItem(`showrooms.${i}.name`) as HTMLInputElement).value.trim()])));
    }
    moved.current = true;
    setStep(to);
  };
  const add = (list: string[], set: (l: string[]) => void, p: string) => set([...list, `${p}${made.current++}`]);

  return (
    <ApiForm endpoint="/api/customers" then="/admin/customers/:id" className="grid max-w-[44rem] gap-lg" errors={{
      SERIAL_TAKEN: "One of the serial numbers in step 3 is already registered to another device. Check the serials.",
      UNKNOWN_SHOWROOM: "Choose a showroom for every device.",
    }}>
      <Step i={0} now={step} id={id} intro="Who NAS Pixels works with. Only the company name and email are needed now.">
        <CompanyFields at="c-" />
        <div className="actionbar">
          <button type="button" className="btn" onClick={() => go(1)}>Next: showrooms</button>
        </div>
      </Step>

      <Step i={1} now={step} id={id} intro="Every site with a NAS Pixels screen. Technicians use these details to plan visits.">
        {rooms.map((k, i) => (
          <Row key={k} title={`Showroom ${i + 1}`} onRemove={rooms.length > 1 ? () => setRooms(rooms.filter((x) => x !== k)) : undefined}>
            <input type="hidden" name={`showrooms.${i}.key`} value={k} />
            <ShowroomFields at={`${k}-`} prefix={`showrooms.${i}.`} />
          </Row>
        ))}
        <button type="button" className="btn btn-quiet w-fit" onClick={() => add(rooms, setRooms, "r")}>
          <Plus size={18} strokeWidth={1.75} aria-hidden="true" />Add another showroom
        </button>
        <div className="actionbar">
          <button type="button" className="btn btn-quiet" onClick={() => go(0)}>Back</button>
          <button type="button" className="btn" onClick={() => go(2)}>Next: LED products</button>
        </div>
      </Step>

      <Step i={2} now={step} id={id} intro="The screens under service. You can also add them later from the customer's page.">
        {items.map((k, i) => (
          <Row key={k} title={`Device ${i + 1}`} onRemove={() => setItems(items.filter((x) => x !== k))}>
            <DeviceFields at={`${k}-`} prefix={`devices.${i}.`} roomField="showroom"
              rooms={rooms.map((r, n) => ({ value: r, label: names[r] || `Showroom ${n + 1}` }))} />
          </Row>
        ))}
        <button type="button" className="btn btn-quiet w-fit" onClick={() => add(items, setItems, "d")}>
          <Plus size={18} strokeWidth={1.75} aria-hidden="true" />{items.length ? "Add another device" : "Add a device"}
        </button>
        <div className="actionbar">
          <button type="button" className="btn btn-quiet" onClick={() => go(1)}>Back</button>
          <button type="submit" className="btn">Save customer</button>
        </div>
      </Step>
    </ApiForm>
  );
}
