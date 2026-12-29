// Server components read the API as the signed-in user: the access token cookie goes along, and RLS does the rest.
// The proxy has already checked the token for this page load, so a 401 here is rare and shows the error page.
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { decodeJwt } from "jose";
import type { Priority, Status } from "./data";

const API = process.env.API_URL ?? "http://127.0.0.1:4000";

export async function api<T>(path: string): Promise<T> {
  const token = (await cookies()).get("nas_at")?.value;
  const res = await fetch(`${API}/api${path}`, { headers: token ? { cookie: `nas_at=${token}` } : {} });
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`GET /api${path} answered ${res.status}`);
  return res.json() as Promise<T>;
}

// Only chooses what to show, so the role in the token is enough: the proxy checked it for this page load, and the API checks again.
export async function isAdmin() {
  const token = (await cookies()).get("nas_at")?.value;
  return !!token && decodeJwt(token).role === "admin";
}

// GET /me
export type Me = { id: string; email: string; role: "admin" | "supervisor" | "technician" | "customer"; fullName: string; customerId: string | null; company: string | null; showroom: string | null };

// Backend/api/src/modules/reports.ts: every report is a table; rows may carry more keys than the columns (an id for a link)
export type ReportCol = { key: string; label: string; kind?: "num" | "hours" | "date" };
export type Report = { title: string; columns: ReportCol[]; rows: Record<string, string | number | null>[] };

// Backend/api/src/modules/notifications.ts
export type Notice = { id: string; ticketId: string | null; type: string; title: string; body: string | null; at: string; readAt: string | null };

// the shapes Backend/api/src/modules/customers.ts and devices.ts answer with
export type AccountState = "unsent" | "invited" | "expired" | "active" | "deactivated";
export type Account = { email: string; state: AccountState; expiresAt: string | null; lastLoginAt: string | null } | null;
// the desk's lists (Backend/api/src/modules/customers.ts): `used` and `installed` say what still points at an entry
export type CatalogEntry = { id: string; name: string; model: string | null; pixelPitch: string | null; installed: number };
export type FaultCategory = { id: string; name: string; isActive: boolean; used: number };
// `logins`: how many of its showrooms have a login
export type CustomerRow = { id: string; companyName: string; address: string | null; showrooms: number; devices: number; logins: number };
// each showroom has its own login, which sees only that showroom
export type Showroom = {
  id: string; name: string; address: string | null; city: string | null; emirate: string | null; mapUrl: string | null;
  contactPerson: string | null; contactPhone: string | null; account: Account;
};
// an installed unit: name, model and pixel pitch come from its device list entry (catalogId)
export type Device = {
  id: string; showroomId: string; catalogId: string | null; name: string; model: string | null; serialNumber: string; pixelPitch: string | null;
  size: string | null; installDate: string | null; warrantyUntil: string | null; notes: string | null;
};
export type Customer = { id: string; companyName: string; address: string | null; notes: string | null; showrooms: Showroom[]; devices: Device[] };
export type Product = Omit<Device, "showroomId" | "notes" | "catalogId"> & {
  inWarranty: boolean; showroom: Pick<Showroom, "id" | "name" | "address" | "city" | "emirate">; customer: { id: string; name: string } | null;
  openTickets?: number;
};
export type ProductDetail = Product & { history: { id: string; ticketNo: string; title: string; status: Status; createdAt: string }[] };

// and Backend/api/src/modules/tickets.ts
export type Category = { id: string; name: string };
export type TicketRow = {
  id: string; ticketNo: string; title: string; status: Status; priority: Priority; createdAt: string;
  customer: string; showroom: string; device: string; model: string | null; technician: string | null;
  // the next booked visit that hasn't happened yet
  visitAt: string | null;
};
// GET /tickets?view&q&page: one page, and how many tickets each view holds (today and visits: technicians only)
export type TicketView = "all" | "open" | "new" | "unassigned" | "reopened" | "done" | "resolved" | "closed" | "active" | "hold" | "today" | "visits";
export type TicketPage = { rows: TicketRow[]; total: number; page: number; pageSize: number; counts: Record<TicketView, number> };
// ?page= from the address: anything but a page number is page 1
export const pageNo = (page?: string | string[]) => {
  const n = Number(page);
  return Number.isInteger(n) && n > 0 && n <= 100_000 ? `${n}` : "1";
};
export const ticketPage = (view: TicketView, page?: string | string[], q = "") =>
  api<TicketPage>(`/tickets?${new URLSearchParams({ view, q, page: pageNo(page) })}`);
export type TicketEvent = {
  id: string; at: string; type: "status_change" | "assigned" | "comment" | "priority" | "escalated" | "attachment";
  fromStatus: Status | null; toStatus: Status | null; note: string | null; meta: { kind?: AttachmentKind; mime?: string } | null; internal: boolean; by: string;
};
export type AttachmentKind = "complaint" | "before" | "after" | "report";
export type Visit = { id: string; scheduledFor: string | null; mode: "onsite" | "remote" | "phone"; completedAt: string | null };
export type TicketDetail = Omit<TicketRow, "technician"> & {
  description: string; category: string; resolutionSummary: string | null; closedAt: string | null;
  customerRating: number | null; customerFeedback: string | null; closureConfirmed: boolean;
  place: Pick<Showroom, "address" | "city" | "emirate" | "mapUrl" | "contactPerson" | "contactPhone">;
  unit: {
    id: string; model: string | null; serialNumber: string; warrantyUntil: string | null; pixelPitch: string | null; size: string | null; installDate: string | null;
  };
  technician: { id: string; name: string; phone: string | null } | null;
  visit: Visit | null;
  // every visit, oldest first; a visit with no time is one logged when the job was resolved
  visits: Visit[];
  events: TicketEvent[];
  attachments: { id: string; kind: AttachmentKind; mime: string; url: string }[];
  // the statuses the signed-in user may move it to
  next: Status[];
  // closed tickets: the last moment the customer can report it again
  reopenUntil: string | null;
  canRate: boolean;
};

// and Backend/api/src/modules/desk.ts
export type TechnicianRow = {
  id: string; name: string; email: string; phone: string | null; isActive: boolean; account: NonNullable<Account>;
  openJobs: number; resolved30: number; rating: number | null; ratings: number;
};
export type SupervisorRow = { id: string; name: string; phone: string | null; account: NonNullable<Account> };
export type Settings = {
  id: string; closureRequiresAdmin: boolean; reopenWindowDays: number;
};

export type SentMessage = { id: string; at: string; by: string | null; to: string[]; title: string; body: string | null; people: number; devices: number };
export type SentPage = { rows: SentMessage[]; total: number; page: number; pageSize: number };
// Backend/api/src/modules/messages.ts: who a notification can go to, and the latest ones sent
export type Messages = {
  people: { id: string; name: string; role: Me["role"]; company: string | null; showroom: string | null; devices: number }[];
  sent: SentMessage[]; total: number;
};

// "Al Quoz Industrial 3, Dubai": the street part, then the city (or the emirate when no city was given)
export const place = (s: Pick<Showroom, "address" | "city" | "emirate">) => [s.address, s.city ?? s.emirate].filter(Boolean).join(", ");
