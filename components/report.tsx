"use client";
// The customer's complaint (Backend/docs/SCAFFOLD.md §7): file the ticket, then send each photo straight to storage
// (presign → PUT → confirm), shrunk on the phone first so three photos go up in seconds on mobile data.
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { apiCall, PhotoPicker, validate } from "./client";

type Device = { id: string; name: string; serialNumber: string; room: string; where: string };

const ERRORS: Record<string, string> = {
  UNKNOWN_DEVICE: "That device is no longer on your account. Reload the page and choose it again.",
  UNKNOWN_CATEGORY: "That category was just removed. Reload the page and choose another.",
};

// longest side 1920 px, JPEG at 0.8: a 4 MB phone photo becomes about 400 KB. Anything the browser can't
// decode (HEIC outside Safari) goes up as it is, when the API accepts that type.
async function shrink(file: File): Promise<Blob> {
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 1920 / Math.max(img.width, img.height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    const out = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.8));
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
}

// also the technician's before and after photos (components/job.tsx)
export async function upload(ticketId: string, file: File, kind: "complaint" | "before" | "after" = "complaint") {
  const blob = await shrink(file);
  const mime = blob.type || file.type;
  const p = await apiCall(`/api/tickets/${ticketId}/attachments/presign`, "POST", { kind, mime, size: blob.size });
  if (!p.res.ok) throw new Error(p.data.error);
  const put = await fetch(p.data.url, { method: "PUT", headers: { "content-type": mime }, body: blob });
  if (!put.ok) throw new Error(`PUT ${put.status}`);
  const c = await apiCall(`/api/tickets/${ticketId}/attachments/${p.data.id}/confirm`, "POST");
  if (!c.res.ok) throw new Error(c.data.error);
}

export function ReportForm({ devices, deviceId, categories }: { devices: Device[]; deviceId: string; categories: { id: string; name: string }[] }) {
  const [device, setDevice] = useState(deviceId);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState<{ id: string; ticketNo: string; failed: number } | null>(null);
  const photos = useRef<File[]>([]);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const here = devices.find((d) => d.id === device);

  useEffect(() => {
    if (done) heading.current?.focus();
  }, [done]);

  if (done) {
    return (
      <section aria-labelledby={`${id}-done`} className="panel grid max-w-[36rem] justify-items-start gap-md" data-tone="accent">
        <CircleCheck size={28} strokeWidth={1.75} className="text-accent" aria-hidden="true" />
        <h2 id={`${id}-done`} ref={heading} tabIndex={-1} className="outline-none">Complaint sent</h2>
        <p>Your ticket number is <strong translate="no" className="ref text-xl">{done.ticketNo}</strong>. The service desk reviews it and assigns a technician.</p>
        {done.failed > 0 && (
          <p className="text-ink-2" role="alert">
            {done.failed === 1 ? "One photo" : `${done.failed} photos`} could not be sent, so the complaint went without {done.failed === 1 ? "it" : "them"}. The technician can take new photos on site.
          </p>
        )}
        <div className="flex flex-wrap gap-xs">
          <Link className="btn" href={`/portal/tickets/${done.id}`}>Track this ticket</Link>
          <Link className="btn btn-quiet" href="/portal/products">Back to your products</Link>
        </div>
      </section>
    );
  }

  return (
    <form
      className="grid max-w-[36rem] gap-lg"
      noValidate
      aria-describedby={id}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (busy.current || validate(form)) return;
        const f = new FormData(form);
        busy.current = true;
        setMsg("Sending your complaint…");
        try {
          const { res, data } = await apiCall("/api/tickets", "POST", { deviceId: f.get("deviceId"), categoryId: f.get("categoryId"), description: f.get("description") });
          if (!res.ok) {
            busy.current = false;
            return setMsg(ERRORS[data.error] ?? data.issues?.[0]?.message ?? "That didn't work. Try again in a moment.");
          }
          // the ticket exists now; photos that fail twice are reported, not retried forever
          const files = photos.current;
          let sent = 0;
          if (files.length) setMsg(`Sending photos, 0 of ${files.length}…`);
          const results = await Promise.allSettled(files.map(async (file) => {
            await upload(data.id, file).catch(() => upload(data.id, file));
            setMsg(`Sending photos, ${++sent} of ${files.length}…`);
          }));
          setDone({ id: data.id, ticketNo: data.ticketNo, failed: results.filter((r) => r.status === "rejected").length });
        } catch {
          busy.current = false;
          setMsg("Can't reach the server. Check your connection and try again.");
        }
      }}
    >
      <div className="field">
        <label className="label" htmlFor="device">Device</label>
        <select id="device" name="deviceId" className="input" value={device} onChange={(e) => setDevice(e.target.value)} aria-describedby="device-help">
          {[...Map.groupBy(devices, (x) => x.room)].map(([room, list]) => (
            <optgroup key={room} label={room}>
              {list.map((x) => <option key={x.id} value={x.id}>{x.name}, {x.serialNumber}</option>)}
            </optgroup>
          ))}
        </select>
        <p className="help" id="device-help">{here?.where}</p>
      </div>
      <div className="field">
        <label className="label" htmlFor="category">What is wrong</label>
        <select id="category" name="categoryId" className="input" defaultValue="" required data-error="Pick the closest match; the technician reads your words too." aria-describedby="category-help">
          <option value="" disabled>Choose a category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <p className="help" id="category-help" />
      </div>
      <div className="field">
        <label className="label" htmlFor="description">Describe the issue</label>
        <textarea id="description" name="description" className="input" required minLength={10} maxLength={4000} data-error="Write at least a sentence: where on the screen, and since when." aria-describedby="description-help" placeholder="Lines on the left section since this morning…" />
        <p className="help" id="description-help">Where on the screen, since when, and whether it comes and goes.</p>
      </div>
      <PhotoPicker label="Photos of the problem" name="photos" onFiles={(f) => { photos.current = f; }} />
      <div className="actionbar">
        <button type="submit" className="btn">Send complaint</button>
      </div>
      <p id={id} className="help" role="status" aria-live="polite">{msg}</p>
    </form>
  );
}
