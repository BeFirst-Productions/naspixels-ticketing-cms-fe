"use client";
// The technician's completion report (Backend/docs/SCAFFOLD.md §6): before and after photos go to storage first,
// then the job is marked resolved. The API refuses a resolution without at least one after photo.
import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiCall, PhotoPicker, validate } from "./client";
import { upload } from "./report";

const ERRORS: Record<string, string> = {
  AFTER_PHOTO_REQUIRED: "Add at least one after photo, so the customer sees the fix.",
  ILLEGAL_TRANSITION: "This job changed while you were on it. Reload the page to see where it stands.",
};

export function ResolveForm({ ticketId }: { ticketId: string }) {
  const photos = useRef<{ before: File[]; after: File[] }>({ before: [], after: [] });
  // a second try sends only what didn't go up the first time
  const sent = useRef(new Set<File>());
  const busy = useRef(false);
  const [msg, setMsg] = useState("");
  const id = useId();
  const router = useRouter();

  return (
    <form
      className="grid gap-lg"
      noValidate
      aria-describedby={id}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (busy.current || validate(form)) return;
        const { before, after } = photos.current;
        if (!after.length) return setMsg(ERRORS.AFTER_PHOTO_REQUIRED);
        const f = new FormData(form);
        busy.current = true;
        try {
          const todo = [...before.map((file) => ["before", file] as const), ...after.map((file) => ["after", file] as const)].filter(([, file]) => !sent.current.has(file));
          let n = 0;
          if (todo.length) setMsg(`Sending photos, 0 of ${todo.length}…`);
          await Promise.allSettled(todo.map(async ([kind, file]) => {
            await upload(ticketId, file, kind).catch(() => upload(ticketId, file, kind));
            sent.current.add(file);
            setMsg(`Sending photos, ${++n} of ${todo.length}…`);
          }));
          const missed = todo.filter(([, file]) => !sent.current.has(file)).length;
          if (missed) return setMsg(`${missed === 1 ? "One photo" : `${missed} photos`} didn't go through. Check your connection and press the button again; the rest are saved.`);
          setMsg("Marking the job as resolved…");
          const { res, data } = await apiCall(`/api/tickets/${ticketId}/transition`, "POST", { to: "resolved", note: f.get("note"), mode: f.get("mode") });
          if (!res.ok) return setMsg(ERRORS[data.error] ?? data.issues?.[0]?.message ?? "That didn't work. Try again in a moment.");
          setMsg("");
          router.refresh();
        } catch {
          setMsg("Can't reach the server. Check your connection and try again.");
        } finally {
          busy.current = false;
        }
      }}
    >
      <div className="grid gap-lg sm:grid-cols-2">
        <PhotoPicker label="Before" name="before" max={4} onFiles={(files) => { photos.current.before = files; }} />
        <PhotoPicker label="After, at least one" name="after" max={4} onFiles={(files) => { photos.current.after = files; }} />
      </div>
      <div className="field">
        <label className="label" htmlFor={`${id}-mode`}>How it was fixed</label>
        <select id={`${id}-mode`} name="mode" className="input" defaultValue="onsite">
          <option value="onsite">On site</option>
          <option value="remote">Remotely</option>
          <option value="phone">By phone</option>
        </select>
      </div>
      <div className="field">
        <label className="label" htmlFor={`${id}-note`}>Work notes</label>
        <textarea id={`${id}-note`} name="note" className="input" required minLength={10} data-error="Say what you changed, so the next visit starts from it."
          aria-describedby={`${id}-note-help`} placeholder="Replaced the receiving card, tested for an hour…" />
        <p className="help" id={`${id}-note-help`}>The customer sees these notes with the after photos.</p>
      </div>
      {/* on phones the bar sticks above the tab bar, so the progress shows in it, next to the button */}
      <div className="actionbar flex-col md:items-start">
        <p id={id} className="help min-h-0" role="status" aria-live="polite">{msg}</p>
        <button type="submit" className="btn">Mark as resolved</button>
      </div>
    </form>
  );
}
