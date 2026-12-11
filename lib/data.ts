// shortcut: sample data for the design pass; replace with API calls in build steps 5 to 8
import type { TicketRow } from "./api";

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

export const NOW = new Date("2026-12-09T10:30:00+04:00");

export type Showroom = { id: string; name: string; area: string; contact: string };
export type Device = { id: string; showroomId: string; name: string; model: string; serial: string; pitch: string; size: string; installed: string; warrantyUntil: string };
export type Event = { at: string; text: string; by: string; internal?: boolean };
export type Ticket = {
  id: string; no: string; customer: string; showroomId: string; deviceId: string; category: string; title: string; description: string;
  priority: Priority; status: Status; technician?: string; createdAt: string; slaDueAt?: string; visit?: string; escalated?: boolean;
  resolution?: string; events: Event[];
};

export const CUSTOMER = { company: "Example Motors LLC", contact: "Customer contact", email: "service@example.com" };

export const SHOWROOMS: Showroom[] = [
  { id: "s-a", name: "Showroom A", area: "Al Quoz Industrial 3, Dubai", contact: "Showroom manager" },
  { id: "s-b", name: "Showroom B", area: "Deira, Dubai", contact: "Showroom manager" },
  { id: "s-c", name: "Showroom C", area: "Al Khan, Sharjah", contact: "Showroom manager" },
];

export const DEVICES: Device[] = [
  { id: "d-1", showroomId: "s-a", name: "Indoor LED panel", model: "NP-IN P2.5", serial: "SN 20931", pitch: "2.5 mm", size: "4 × 2.25 m", installed: "2025-03-14", warrantyUntil: "2028-03-14" },
  { id: "d-2", showroomId: "s-a", name: "Interactive kiosk", model: "NP-K55", serial: "SN 31208", pitch: "1.8 mm", size: "55 in", installed: "2025-03-14", warrantyUntil: "2027-03-14" },
  { id: "d-3", showroomId: "s-b", name: "Outdoor LED screen", model: "NP-OUT P6", serial: "SN 18855", pitch: "6 mm", size: "6 × 3 m", installed: "2024-06-02", warrantyUntil: "2026-06-02" },
  { id: "d-4", showroomId: "s-c", name: "COB video wall", model: "NP-COB P1.2", serial: "SN 40117", pitch: "1.2 mm", size: "5 × 2.8 m", installed: "2026-01-20", warrantyUntil: "2029-01-20" },
];

export const TECHNICIANS = ["Arun M.", "Faisal R.", "Joseph T.", "Imran S."];

const t = (s: string) => `2026-12-${s}+04:00`;
export const TICKETS: Ticket[] = [
  { id: "248", no: "NP-0248", customer: CUSTOMER.company, showroomId: "s-a", deviceId: "d-1", category: "Display fault", title: "Lines on the left section", description: "Part of the screen shows horizontal lines on the left section since this morning.", priority: "high", status: "in_progress", technician: "Arun M.", createdAt: t("08T09:12:00"), slaDueAt: t("09T09:12:00"), visit: t("09T11:00:00"),
    events: [
      { at: t("08T09:12:00"), text: "Complaint submitted with 2 photos", by: "Customer" },
      { at: t("08T09:40:00"), text: "Validated and set to high priority", by: "Admin" },
      { at: t("08T09:41:00"), text: "Assigned to Arun M.", by: "Admin" },
      { at: t("08T10:05:00"), text: "Accepted, visit booked for 9 Dec, 11:00", by: "Arun M." },
      { at: t("09T08:50:00"), text: "Spare module reserved from stock", by: "Admin", internal: true },
      { at: t("09T10:15:00"), text: "Work started on site", by: "Arun M." },
    ] },
  { id: "247", no: "NP-0247", customer: CUSTOMER.company, showroomId: "s-c", deviceId: "d-4", category: "Power", title: "Wall does not power on", description: "The video wall stays black after the morning restart.", priority: "critical", status: "assigned", technician: "Faisal R.", createdAt: t("09T07:55:00"), slaDueAt: t("09T11:55:00"),
    events: [{ at: t("09T07:55:00"), text: "Complaint submitted", by: "Customer" }, { at: t("09T08:10:00"), text: "Assigned to Faisal R.", by: "Admin" }] },
  { id: "246", no: "NP-0246", customer: CUSTOMER.company, showroomId: "s-b", deviceId: "d-3", category: "Dead pixels", title: "Dark patch in the lower right corner", description: "A block of dead pixels in the lower right corner, about 20 cm wide.", priority: "medium", status: "resolved", technician: "Joseph T.", createdAt: t("05T14:20:00"), slaDueAt: t("07T14:20:00"), visit: t("06T10:00:00"), resolution: "Replaced one module and recalibrated the cabinet.",
    events: [
      { at: t("05T14:20:00"), text: "Complaint submitted", by: "Customer" },
      { at: t("05T15:02:00"), text: "Assigned to Joseph T.", by: "Admin" },
      { at: t("06T10:00:00"), text: "Work started on site", by: "Joseph T." },
      { at: t("06T12:40:00"), text: "Resolved: replaced one module and recalibrated the cabinet", by: "Joseph T." },
    ] },
  { id: "245", no: "NP-0245", customer: CUSTOMER.company, showroomId: "s-a", deviceId: "d-2", category: "Controller", title: "Touch does not respond", description: "The kiosk shows content but ignores touch.", priority: "low", status: "on_hold", technician: "Arun M.", createdAt: t("04T11:00:00"), slaDueAt: t("07T11:00:00"),
    events: [{ at: t("04T11:00:00"), text: "Complaint submitted", by: "Customer" }, { at: t("05T09:30:00"), text: "On hold: waiting for a touch controller", by: "Arun M." }] },
  { id: "244", no: "NP-0244", customer: CUSTOMER.company, showroomId: "s-b", deviceId: "d-3", category: "Content", title: "Screen shows the wrong playlist", description: "The evening playlist plays all day.", priority: "low", status: "new", createdAt: t("09T09:58:00"), events: [{ at: t("09T09:58:00"), text: "Complaint submitted", by: "Customer" }] },
  { id: "243", no: "NP-0243", customer: CUSTOMER.company, showroomId: "s-c", deviceId: "d-4", category: "Display fault", title: "Colour shift on two cabinets", description: "Two cabinets look warmer than the rest.", priority: "medium", status: "under_review", createdAt: t("08T16:30:00"), slaDueAt: t("10T16:30:00"), events: [{ at: t("08T16:30:00"), text: "Complaint submitted", by: "Customer" }] },
  { id: "242", no: "NP-0242", customer: CUSTOMER.company, showroomId: "s-b", deviceId: "d-3", category: "Power", title: "Flicker after rain", description: "The outdoor screen flickers after rain.", priority: "high", status: "reopened", technician: "Joseph T.", createdAt: t("01T08:00:00"), slaDueAt: t("08T20:00:00"), escalated: true, events: [{ at: t("01T08:00:00"), text: "Complaint submitted", by: "Customer" }, { at: t("07T09:00:00"), text: "Reopened: flicker came back", by: "Customer" }] },
  { id: "241", no: "NP-0241", customer: CUSTOMER.company, showroomId: "s-a", deviceId: "d-1", category: "Dead pixels", title: "Single dead pixel row", description: "One row of pixels stays dark.", priority: "low", status: "closed", technician: "Imran S.", createdAt: "2026-11-20T10:00:00+04:00", resolution: "Reseated the receiving card.", events: [{ at: "2026-11-20T10:00:00+04:00", text: "Complaint submitted", by: "Customer" }, { at: "2026-11-21T15:00:00+04:00", text: "Resolved: reseated the receiving card", by: "Imran S." }, { at: "2026-11-22T09:00:00+04:00", text: "Closed after customer confirmed", by: "Customer" }] },
];

export const MONTHLY = [ // sample series, Jul to Dec 2026
  { month: "Jul", count: 6 }, { month: "Aug", count: 9 }, { month: "Sep", count: 7 }, { month: "Oct", count: 11 }, { month: "Nov", count: 8 }, { month: "Dec", count: 8 },
];

export const showroom = (id: string) => SHOWROOMS.find((s) => s.id === id)!;
export const device = (id: string) => DEVICES.find((d) => d.id === id)!;
export const ticket = (id: string) => TICKETS.find((x) => x.id === id);
// sample and API tickets alike; pages on real data pass the real time
type Sla = { status: Status; slaDueAt?: string | null };
export const isOpen = (x: { status: Status }) => OPEN.includes(x.status);
export const isOverdue = (x: Sla, now = NOW) => isOpen(x) && !!x.slaDueAt && new Date(x.slaDueAt) < now;

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", ...o });
export const fmtDateTime = (s: string) => fmt({ day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(s));
export const fmtDate = (s: string) => fmt({ day: "numeric", month: "short", year: "numeric" }).format(new Date(s));
export const fmtShort = (s: string) => fmt({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(s));

export function slaText(x: Sla, now = NOW) {
  if (!x.slaDueAt || !isOpen(x)) return "";
  const h = Math.round((new Date(x.slaDueAt).getTime() - now.getTime()) / 36e5);
  // past two days, hours stop being readable: 471 h reads as 20 d
  if (h < 0) return -h < 48 ? `Overdue by ${-h} h` : `Overdue by ${Math.round(-h / 24)} d`;
  return h < 48 ? `Due in ${h} h` : `Due ${fmtDate(x.slaDueAt)}`;
}

// the kitchen sink shows sample tickets in the API's shape
export const asRow = (t: Ticket): TicketRow => ({
  id: t.id, ticketNo: t.no, title: t.title, status: t.status, priority: t.priority, isEscalated: !!t.escalated, createdAt: t.createdAt,
  slaDueAt: t.slaDueAt ?? null, customer: t.customer, showroom: showroom(t.showroomId).name, device: device(t.deviceId).name,
  model: device(t.deviceId).model, technician: t.technician ?? null, visitAt: t.visit ?? null,
});
