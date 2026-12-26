// Labels and date formats the pages share

export type Status = "new" | "under_review" | "assigned" | "accepted" | "in_progress" | "on_hold" | "resolved" | "closed" | "reopened";
export type Priority = "low" | "medium" | "high" | "critical";
export type Tone = "blue" | "amber" | "green" | "teal" | "orange" | "grey" | "none";

// tone groups statuses by who holds the ticket; the label says which status it is
export const STATUS: Record<Status, { label: string; tone: Tone; progress: number; step: number }> = {
  new: { label: "New", tone: "blue", progress: 10, step: 0 },
  under_review: { label: "Under review", tone: "blue", progress: 20, step: 1 },
  assigned: { label: "Assigned", tone: "amber", progress: 40, step: 2 },
  accepted: { label: "Accepted", tone: "amber", progress: 40, step: 2 },
  in_progress: { label: "In progress", tone: "green", progress: 60, step: 3 },
  on_hold: { label: "On hold", tone: "grey", progress: 60, step: 3 },
  resolved: { label: "Resolved", tone: "teal", progress: 90, step: 4 },
  closed: { label: "Closed", tone: "none", progress: 100, step: 5 },
  reopened: { label: "Reopened", tone: "orange", progress: 25, step: 1 },
};
export const STEPS = ["Complaint submitted", "Admin validating", "Technician assigned", "Work in progress", "Resolved", "Closed"];
export const PRIORITY: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", critical: "Critical" };
export const OPEN: Status[] = ["new", "under_review", "assigned", "accepted", "in_progress", "on_hold", "reopened"];

export const isOpen = (x: { status: Status }) => OPEN.includes(x.status);

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", ...o });
export const fmtDateTime = (s: string) => fmt({ day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(s));
export const fmtDate = (s: string) => fmt({ day: "numeric", month: "short", year: "numeric" }).format(new Date(s));
export const fmtShort = (s: string) => fmt({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(s));
