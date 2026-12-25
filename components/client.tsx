"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Camera, Eye, EyeOff, Moon, Sun, SunMoon, X } from "lucide-react";
import { HOME, safeNext, type DbRole } from "@/lib/home";

// Marks every invalid field in a form or one of its fieldsets and shows its message; returns the first invalid field,
// or null when all are valid. data-match="<name>" on a field means it must equal that field (password confirmation).
export function validate(root: HTMLFormElement | HTMLFieldSetElement) {
  let first: HTMLElement | null = null;
  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select").forEach((el) => {
    const twin = el.dataset.match ? root.elements.namedItem(el.dataset.match) as HTMLInputElement | null : null;
    const ok = el.checkValidity() && (!twin || twin.value === el.value);
    if (ok) el.removeAttribute("aria-invalid"); else el.setAttribute("aria-invalid", "true");
    const helpId = el.getAttribute("aria-describedby");
    const help = helpId ? document.getElementById(helpId) : null;
    if (help) {
      help.dataset.help ??= help.textContent ?? "";
      help.dataset.state = ok ? "" : "error";
      help.textContent = ok ? help.dataset.help : el.dataset.error ?? "Fill in this field.";
    }
    if (!ok && !first) first = el;
  });
  if (first) (first as HTMLElement).focus();
  return first;
}

// A form with no server behind it yet: it validates for real, then says plainly that nothing was sent.
export function PendingForm({ children, className = "", note = "Nothing was sent: this screen is not connected to the server yet." }: { children: React.ReactNode; className?: string; note?: string }) {
  const [msg, setMsg] = useState("");
  const id = useId();
  return (
    <form
      className={className}
      noValidate
      data-endpoint=""
      aria-describedby={id}
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(validate(e.currentTarget) ? "" : note);
      }}
    >
      {children}
      {/* empty, it leaves the layout (no dead strip at the foot of a panel) but stays in the tree, so a message is still announced */}
      <p id={id} className="help mt-sm empty:absolute" role="status" aria-live="polite">{msg}</p>
    </form>
  );
}

// Form fields as JSON; a dotted name nests, and a number in it makes a list: "showrooms.0.name".
function nest(data: FormData) {
  const out: Record<string, unknown> = {};
  for (const [name, value] of data) {
    const path = name.split(".");
    let at = out;
    path.slice(0, -1).forEach((key, i) => {
      at = (at[key] ??= /^\d+$/.test(path[i + 1]) ? [] : {}) as Record<string, unknown>;
    });
    at[path.at(-1)!] = value;
  }
  return out;
}

// JSON to the API. An access token that expired while the page was open is refreshed once and the call retried.
export async function apiCall(endpoint: string, method: string, body?: unknown) {
  const send = () => fetch(endpoint, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const read = async (res: Response) => (res.status === 204 ? {} : await res.json().catch(() => ({})));
  let res = await send();
  let data = await read(res);
  if (data.error === "UNAUTHENTICATED" && (await fetch("/api/auth/refresh", { method: "POST" })).ok) {
    res = await send();
    data = await read(res);
  }
  return { res, data };
}

// Sends the named fields (plus `values`) as JSON to the API. Success: a response with a role (sign-in, password change)
// opens ?next= or that role's home; otherwise `then` is "refresh" (close the sheet, reload the page's data), a path to
// open (":id" becomes the new record's id) or a message to show. Errors show `errors[code]`. `saved` is said after a refresh.
// onDone (from client components only): what to do with a saved form, in place of `then`
export function ApiForm({ children, className = "", endpoint, method = "POST", values, then, errors = {}, tokenFromPath = false, saved = "", onDone }: {
  children: React.ReactNode; className?: string; endpoint: string; method?: "POST" | "PATCH" | "DELETE"; values?: Record<string, unknown>;
  then: string; errors?: Record<string, string>; tokenFromPath?: boolean; saved?: string;
  onDone?: (body: Record<string, unknown>, data: Record<string, unknown>) => void;
}) {
  const [msg, setMsg] = useState("");
  // the message is an error (red, like a field's) until the next send
  const [failed, setFailed] = useState(false);
  // the submit button spins while this is set (globals.css); "Sending…" is then for screen readers only
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const id = useId();
  const router = useRouter();
  return (
    <form
      className={className}
      // a click before the script loads sends the form natively: POST keeps a password out of the address and history
      method="post"
      noValidate
      aria-describedby={id}
      aria-busy={pending}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (busy.current || validate(form)) return;
        const body = { ...nest(new FormData(form)), ...values };
        if (tokenFromPath) body.token = decodeURIComponent(location.pathname.split("/").pop() ?? "");
        busy.current = true;
        setPending(true);
        setFailed(false);
        setMsg("Sending…");
        // a page about to load keeps the spinner until it does
        // shortcut: Back to a page the browser kept in memory would still spin; reset on pageshow if that shows up
        let leaving = false;
        const leave = (url: string, how: "replace" | "assign" = "replace") => { leaving = true; location[how](url); };
        try {
          const { res, data } = await apiCall(endpoint, method, body);
          if (res.ok) {
            if (onDone) {
              form.reset();
              setMsg("");
              return onDone(body, data);
            }
            // full page loads after sign-in, so nothing the router cached under the old identity survives;
            // replace, so Back never returns to the sign-in or change-password form
            if (data.scope === "password_change") return leave("/change-password");
            if (data.role) return leave(safeNext(new URLSearchParams(location.search).get("next")) ?? HOME[data.role as DbRole]);
            if (then === "refresh") {
              form.reset();
              setMsg(saved);
              // a sheet opened from another sheet (the phone's showroom menu) closes the whole stack
              for (let d = form.closest("dialog"); d; d = d.parentElement?.closest("dialog") ?? null) d.close();
              return router.refresh();
            }
            if (then.startsWith("/")) return leave(then.replace(":id", data.id), "assign");
            form.reset();
            return setMsg(then);
          }
          setFailed(true);
          setMsg(errors[data.error] ?? data.issues?.[0]?.message ?? "That didn't work. Try again in a moment.");
        } catch {
          setFailed(true);
          setMsg("Can't reach the server. Check your connection and try again.");
        } finally {
          busy.current = false;
          if (!leaving) setPending(false);
        }
      }}
    >
      {children}
      {/* empty, it leaves the layout (no dead strip at the foot of a panel) but stays in the tree, so a message is still announced */}
      <p id={id} className={`help mt-sm empty:absolute${pending ? " sr-only" : ""}`} data-state={failed ? "error" : undefined} role="status" aria-live="polite">{msg}</p>
    </form>
  );
}

// "#device-…" in the address opens the page at that row and marks it. The rows stream in after the browser's own jump
// to the fragment (and a link inside the app never sets :target), so this runs when they arrive.
export function ScrollToHash() {
  useEffect(() => {
    const el = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.setAttribute("data-here", "");
  }, []);
  return null;
}

export function PhotoPicker({ label, name, max = 8, onFiles }: { label: string; name: string; max?: number; onFiles?: (files: File[]) => void }) {
  const [files, setAll] = useState<{ url: string; name: string; file: File }[]>([]);
  const setFiles = (next: typeof files) => {
    setAll(next);
    onFiles?.(next.map((f) => f.file));
  };
  useEffect(() => () => files.forEach((f) => URL.revokeObjectURL(f.url)), [files]);
  const id = useId();
  return (
    <fieldset className="grid gap-xs border-0 p-0">
      <legend className="label mb-2xs">{label} <small>up to {max}</small></legend>
      <div className="flex flex-wrap gap-xs">
        {files.map((f, i) => (
          <div key={f.url} className="thumb">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.url} alt={f.name} width={88} height={88} />
            <button type="button" className="icon-btn absolute top-0 right-0 size-8 bg-paper/80" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}>
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        ))}
        {files.length < max && (
          <label className="thumb" htmlFor={id}>
            <span className="grid justify-items-center gap-3xs"><Camera size={22} strokeWidth={1.75} aria-hidden="true" />Add photo</span>
            <input
              id={id} name={name} type="file" accept="image/*" capture="environment" multiple className="visually-hidden"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []).slice(0, max - files.length);
                setFiles([...files, ...picked.map((f) => ({ url: URL.createObjectURL(f), name: f.name, file: f }))]);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
    </fieldset>
  );
}

const MODES = [
  { value: "", label: "System", icon: SunMoon },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

// the mode lives on <html data-mode>; the pre-paint script in layout.tsx restores it
function setMode(v: string) {
  const root = document.documentElement;
  if (v) { root.dataset.mode = v; localStorage.setItem("mode", v); }
  else { delete root.dataset.mode; localStorage.removeItem("mode"); }
}
function watchMode(cb: () => void) {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  return () => o.disconnect();
}

export function ModeToggle() {
  const mode = useSyncExternalStore(watchMode, () => document.documentElement.dataset.mode ?? "", () => null);
  return (
    <fieldset className="grid gap-xs border-0 p-0">
      <legend className="label mb-2xs">Appearance</legend>
      <div className="inline-flex w-fit rounded-md bg-paper-2 p-3xs">
        {MODES.map(({ value, label, icon: Icon }) => (
          <label key={label} className="relative inline-flex min-h-10 cursor-pointer items-center gap-xs rounded-sm px-sm text-sm text-ink-2 has-checked:bg-raised has-checked:font-semibold has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-focus">
            <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="visually-hidden" />
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />{label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// the submit of a delete that can't be undone: disabled until the phrase is typed. Case and spacing don't count,
// since phone keyboards capitalise the first letter. The field has no name, so ApiForm never sends it.
// A password field with a show/hide button. The label stays "Show password"; aria-pressed says whether it is shown.
export function PasswordInput(props: Omit<React.ComponentProps<"input">, "type" | "className">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={shown ? "text" : "password"} className="input pr-[44px]" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <button type="button" className="absolute inset-y-0 right-0 grid w-[44px] place-items-center rounded-md text-muted hover:text-ink focus-visible:outline-offset-[-3px]"
        aria-label="Show password" aria-pressed={shown} aria-controls={props.id} onClick={() => setShown((v) => !v)}>
        {shown ? <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" /> : <Eye size={18} strokeWidth={1.75} aria-hidden="true" />}
      </button>
    </div>
  );
}

const ADD = "+add";
const noSubscribe = () => () => {};

// A dropdown of one of the desk's lists whose first entry adds to it: "+ Add new kind" opens a sheet over the form it
// sits in, and the new entry is saved, joins the list and is chosen, while the form behind keeps what was typed.
// `children` are the new entry's fields; `show` names the ones that make its label ("name", "model" → "Hall panel, NP-1").
export function AddableSelect({ id, name, label, noun, options, defaultValue = "", placeholder, required, error, help = "", endpoint, show = ["name"], errors, className = "", children }: {
  id: string; name: string; label: string; noun: string; options: { value: string; label: string }[]; defaultValue?: string; placeholder: string;
  required?: boolean; error?: string; help?: string; endpoint: string; show?: string[]; errors?: Record<string, string>; className?: string; children: React.ReactNode;
}) {
  const [list, setList] = useState(options);
  const [value, setValue] = useState(defaultValue);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // the sheet goes to the end of the page, so its form isn't inside the form behind; only in the browser
  const browser = useSyncExternalStore(noSubscribe, () => true, () => false);
  return (
    <div className={`field ${className}`}>
      <label className="label" htmlFor={id}>{label}{!required && <> <small>optional</small></>}</label>
      {/* choosing "Add" opens the sheet and leaves the choice as it was */}
      <select id={id} name={name} className="input" required={required} data-error={error} aria-describedby={`${id}-help`} value={value}
        onChange={(e) => (e.target.value === ADD ? ref.current?.showModal() : setValue(e.target.value))}>
        <option value="" disabled hidden>{placeholder}</option>
        <option value={ADD}>+ Add new {noun}</option>
        {list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <p className="help" id={`${id}-help`}>{help}</p>
      {browser && createPortal(
        // a submit inside stops here: the form behind must not hear it
        <dialog ref={ref} className="sheet" aria-labelledby={titleId} onSubmit={(e) => e.stopPropagation()} onClick={(e) => e.target === ref.current && ref.current?.close()}>
          <div className="mb-md flex items-center justify-between gap-md">
            <h2 id={titleId}>New {noun}</h2>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current?.close()}><X size={20} strokeWidth={1.75} aria-hidden="true" /></button>
          </div>
          <ApiForm endpoint={endpoint} then="" errors={errors} className="grid gap-md" onDone={(body, data) => {
            const added = { value: String(data.id), label: show.map((k) => body[k]).filter(Boolean).join(", ") };
            setList((l) => [...l, added].sort((a, b) => a.label.localeCompare(b.label)));
            setValue(added.value);
            ref.current?.close();
          }}>
            {children}
            <button type="submit" className="btn mt-xs w-full sm:w-auto">Add to the list</button>
          </ApiForm>
        </dialog>,
        document.body,
      )}
    </div>
  );
}

export function TypeToConfirm({ phrase, label }: { phrase: string; label: string }) {
  const [typed, setTyped] = useState("");
  const id = useId();
  const norm = (x: string) => x.trim().replace(/\s+/g, " ").toLowerCase();
  const ok = norm(typed) === norm(phrase);
  return (
    <>
      <div className="field">
        <label className="label" htmlFor={id}>Type “<span translate="no">{phrase}</span>” to confirm</label>
        <input id={id} className="input" value={typed} onChange={(e) => setTyped(e.target.value)}
          autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-describedby={`${id}-help`} />
        <p className="help" id={`${id}-help`}>{ok ? "" : "The delete button turns on once it matches."}</p>
      </div>
      <button type="submit" className="btn btn-danger mt-xs w-full sm:w-auto" disabled={!ok}>{label}</button>
    </>
  );
}

// a bottom sheet on phones, a centred dialog from 48rem
// `name` is the trigger's full accessible name when its label repeats down a list ("Edit" → "Edit Showroom A");
// an icon label (a `.btn-icon` row action) shows it as the tooltip too
export function Sheet({ label, name, title, className = "btn-quiet", children }: { label: React.ReactNode; name?: string; title: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button type="button" className={`btn ${className}`} aria-label={name} title={typeof label === "string" ? undefined : name} aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>{label}</button>
      <dialog ref={ref} className="sheet" aria-labelledby={id} onClick={(e) => e.target === ref.current && ref.current?.close()}>
        <div className="mb-md flex items-center justify-between gap-md">
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current?.close()}><X size={20} strokeWidth={1.75} aria-hidden="true" /></button>
        </div>
        {children}
      </dialog>
    </>
  );
}
