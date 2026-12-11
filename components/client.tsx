"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Camera, Moon, Sun, SunMoon, X } from "lucide-react";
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
      <p id={id} className="help mt-sm" role="status" aria-live="polite">{msg}</p>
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
export function ApiForm({ children, className = "", endpoint, method = "POST", values, then, errors = {}, tokenFromPath = false, saved = "" }: {
  children: React.ReactNode; className?: string; endpoint: string; method?: "POST" | "PATCH" | "DELETE"; values?: Record<string, unknown>;
  then: string; errors?: Record<string, string>; tokenFromPath?: boolean; saved?: string;
}) {
  const [msg, setMsg] = useState("");
  const busy = useRef(false);
  const id = useId();
  const router = useRouter();
  return (
    <form
      className={className}
      noValidate
      aria-describedby={id}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (busy.current || validate(form)) return;
        const body = { ...nest(new FormData(form)), ...values };
        if (tokenFromPath) body.token = decodeURIComponent(location.pathname.split("/").pop() ?? "");
        busy.current = true;
        setMsg("Sending…");
        try {
          const { res, data } = await apiCall(endpoint, method, body);
          if (res.ok) {
            // full page loads after sign-in, so nothing the router cached under the old identity survives;
            // replace, so Back never returns to the sign-in or change-password form
            if (data.scope === "password_change") return location.replace("/change-password");
            if (data.role) return location.replace(safeNext(new URLSearchParams(location.search).get("next")) ?? HOME[data.role as DbRole]);
            if (then === "refresh") {
              form.reset();
              setMsg(saved);
              form.closest("dialog")?.close();
              return router.refresh();
            }
            if (then.startsWith("/")) return location.assign(then.replace(":id", data.id));
            form.reset();
            return setMsg(then);
          }
          setMsg(errors[data.error] ?? data.issues?.[0]?.message ?? "That didn't work. Try again in a moment.");
        } catch {
          setMsg("Can't reach the server. Check your connection and try again.");
        } finally {
          busy.current = false;
        }
      }}
    >
      {children}
      <p id={id} className="help mt-sm" role="status" aria-live="polite">{msg}</p>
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

// a bottom sheet on phones, a centred dialog from 48rem
// `name` is the trigger's full accessible name when its label repeats down a list ("Edit" → "Edit Showroom A")
export function Sheet({ label, name, title, className = "btn-quiet", children }: { label: string; name?: string; title: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button type="button" className={`btn ${className}`} aria-label={name} aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>{label}</button>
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
