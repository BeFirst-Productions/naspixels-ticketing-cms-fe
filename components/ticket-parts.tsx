import { FileText } from "lucide-react";
import { place, type TicketDetail, type TicketEvent } from "@/lib/api";
import { STATUS, fmtDate, fmtDateTime, fmtShort, type Status } from "@/lib/data";
import { Dl, Meter, PriorityChip, StatusBadge, Stepper } from "./ui";

type T = { t: TicketDetail };

export function TicketMeta({ t, priority = true }: T & { priority?: boolean }) {
  return (
    <>
      <span translate="no" className="ref">{t.ticketNo}</span>
      <StatusBadge status={t.status} />
      {priority && <PriorityChip priority={t.priority} />}
      {t.isEscalated && <span className="badge" data-tone="orange">Escalated</span>}
      <span>Reported <time dateTime={t.createdAt}>{fmtDateTime(t.createdAt)}</time></span>
    </>
  );
}

export function Progress({ t }: T) {
  const p = STATUS[t.status].progress;
  const held = t.status === "on_hold" && t.events.findLast((e) => e.note?.startsWith("On hold: "))?.note?.replace(/^On hold: /, "");
  return (
    <section aria-labelledby="progress" className="well grid gap-lg">
      <div className="grid gap-xs">
        <div className="flex items-baseline justify-between gap-md">
          <h2 id="progress">Progress</h2>
          <span className="num text-sm font-semibold">{p}%</span>
        </div>
        <Meter value={p} label="Ticket progress" />
        {held && <p className="text-sm text-ink-2">Paused: {held}.</p>}
      </div>
      <Stepper status={t.status} />
    </section>
  );
}

// thumbnails open the full file; /api/files/:id redirects to a short-lived signed URL
function Files({ files, label }: { files: TicketDetail["attachments"]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-xs" aria-label={label}>
      {files.map((f, i) => (
        <li key={f.id}>
          <a className="thumb" href={f.url} target="_blank" rel="noreferrer">
            {f.mime === "application/pdf" ? (
              <span className="grid justify-items-center gap-3xs"><FileText size={22} strokeWidth={1.75} aria-hidden="true" />PDF {i + 1}</span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.url} alt={`${label}, ${i + 1} of ${files.length}`} width={88} height={88} loading="lazy" />
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Complaint({ t }: T) {
  const of = (k: string) => t.attachments.filter((a) => a.kind === k);
  const work = [...of("before"), ...of("after"), ...of("report")];
  return (
    <section aria-labelledby="complaint" className="panel grid gap-sm">
      <h2 id="complaint">Complaint</h2>
      <p className="text-sm text-muted">{t.category}</p>
      <p className="max-w-[65ch] whitespace-pre-line">{t.description}</p>
      {of("complaint").length ? <Files files={of("complaint")} label="Photos of the problem" /> : <p className="text-sm text-muted">No photos attached.</p>}
      {t.resolutionSummary && (
        <div className="mt-xs grid gap-2xs">
          <h3>Resolution</h3>
          <p className="max-w-[65ch] text-ink-2">{t.resolutionSummary}</p>
          {work.length > 0 && <Files files={work} label="Photos from the repair" />}
        </div>
      )}
    </section>
  );
}

export function SiteAndDevice({ t }: T) {
  const p = t.place;
  return (
    <section aria-labelledby="site" className="panel grid gap-sm">
      <h2 id="site">Site and device</h2>
      <Dl items={([
        ["Customer", t.customer],
        ["Showroom", t.showroom],
        ["Address", p.mapUrl ? <a key="a" href={p.mapUrl} target="_blank" rel="noreferrer">{place(p) || "Open the map"}</a> : place(p)],
        ["On site", [p.contactPerson, p.contactPhone].filter(Boolean).join(", ")],
        ["Device", t.device],
        ["Model", t.unit.model],
        ["Serial", <span key="s" translate="no" className="ref">{t.unit.serialNumber}</span>],
        ["Warranty until", t.unit.warrantyUntil && fmtDate(t.unit.warrantyUntil)],
      ] as [string, React.ReactNode][]).filter(([, v]) => v)} />
    </section>
  );
}

const MODE = { onsite: "on site", remote: "remote", phone: "by phone" };

export function Technician({ t }: T) {
  const v = t.visit;
  return (
    <section aria-labelledby="tech" className="panel grid gap-sm">
      <h2 id="tech">Technician</h2>
      {t.technician ? (
        <Dl items={([
          ["Name", t.technician.name],
          ["Phone", t.technician.phone && <a key="p" href={`tel:${t.technician.phone.replace(/\s/g, "")}`}>{t.technician.phone}</a>],
          ["Visit", v?.completedAt ? `Done ${fmtDateTime(v.completedAt)}, ${MODE[v.mode]}` : v?.scheduledFor ? `${fmtDateTime(v.scheduledFor)}, ${MODE[v.mode]}` : "Not booked yet"],
        ] as [string, React.ReactNode][]).filter(([, x]) => x)} />
      ) : (
        <p className="text-sm text-ink-2">Not assigned yet. The service desk assigns one after validating the complaint.</p>
      )}
    </section>
  );
}

// what a status change says when nobody wrote a note
const SAY: Record<Status, string> = {
  new: "Complaint submitted", under_review: "Service desk is validating the complaint", assigned: "Technician assigned",
  accepted: "Technician accepted the job", in_progress: "Work started", on_hold: "On hold", resolved: "Resolved", closed: "Closed", reopened: "Reopened",
};
const NOUN = { complaint: "photo", before: "before photo", after: "after photo", report: "service report" };

// one line per event; a run of uploads by one person reads as one line ("Added 3 photos")
function lines(events: TicketEvent[]) {
  type Line = { key: string; at: string; text: string; by: string; internal: boolean };
  const out: Line[] = [];
  let run: { noun: string; n: number; line: Line } | null = null;
  for (const e of events) {
    if (e.type === "attachment") {
      const noun = e.meta?.mime === "application/pdf" ? "PDF" : NOUN[e.meta?.kind ?? "complaint"];
      if (run && run.noun === noun && run.line.by === e.by) {
        run.n++;
        run.line.text = `Added ${run.n} ${noun}s`;
        continue;
      }
      const line: Line = { key: e.id, at: e.at, text: `Added ${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`, by: e.by, internal: e.internal };
      out.push(line);
      run = { noun, n: 1, line };
      continue;
    }
    run = null;
    out.push({ key: e.id, at: e.at, text: e.note ?? (e.toStatus ? SAY[e.toStatus] : e.type), by: e.by, internal: e.internal });
  }
  return out;
}

export function Timeline({ t, internal = false }: T & { internal?: boolean }) {
  const events = lines(t.events.filter((e) => internal || !e.internal)).toReversed();
  return (
    <section aria-labelledby="history" className="panel grid gap-md">
      <h2 id="history">History</h2>
      <ol className="grid gap-md">
        {events.map((e) => (
          <li key={e.key} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-md text-sm">
            <time className="num text-muted" dateTime={e.at}>{fmtShort(e.at)}</time>
            <span className="grid gap-3xs">
              <span>{e.text}{e.internal && <span className="chip ml-xs">Internal</span>}</span>
              <span className="text-muted">{e.by}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
