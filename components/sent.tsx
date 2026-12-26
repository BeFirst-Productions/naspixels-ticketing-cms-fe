// The notifications admins have sent: the latest on the Notifications page, all of them on its "See all" page.
import type { SentMessage } from "@/lib/api";
import { fmtDateTime } from "@/lib/data";

const GROUPS: Record<string, string> = { everyone: "Everyone", technicians: "All technicians", customers: "All showrooms", supervisors: "All supervisors", admins: "All admins" };
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const devices = (n: number) => plural(n, "device", "devices");

// "All technicians, Showroom A and 2 more"; `full` names everybody
const names = (to: string[], full: boolean) => {
  const shown = full || to.length <= 4 ? to : to.slice(0, 3);
  return shown.map((x) => GROUPS[x] ?? x).join(", ") + (shown.length < to.length ? ` and ${to.length - shown.length} more` : "");
};

export function SentList({ sent, full = false }: { sent: SentMessage[]; full?: boolean }) {
  return (
    <ul className="rows" aria-label="Sent notifications">
      {sent.map((m) => (
        <li key={m.id} className="grid gap-3xs py-sm">
          <span className="font-semibold break-words">{m.title}</span>
          {m.body && <span className="text-sm break-words whitespace-pre-line text-ink-2">{m.body}</span>}
          <span className="text-sm break-words text-muted">
            To {names(m.to, full)}: {plural(m.people, "person", "people")}, {devices(m.devices)}. {m.by}, <time dateTime={m.at}>{fmtDateTime(m.at)}</time>
          </span>
        </li>
      ))}
    </ul>
  );
}
