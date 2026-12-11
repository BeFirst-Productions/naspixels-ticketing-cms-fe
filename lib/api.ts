// Server components read the API as the signed-in user: the access token cookie goes along, and RLS does the rest.
// The proxy has already checked the token for this page load, so a 401 here is rare and shows the error page.
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Priority, Status } from "./data";

const API = process.env.API_URL ?? "http://127.0.0.1:4000";

export async function api<T>(path: string): Promise<T> {
  const token = (await cookies()).get("nas_at")?.value;
  const res = await fetch(`${API}/api${path}`, { headers: token ? { cookie: `nas_at=${token}` } : {} });
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`GET /api${path} answered ${res.status}`);
  return res.json() as Promise<T>;
}

// GET /me
export type Me = { id: string; email: string; role: "super_admin" | "admin" | "technician" | "customer"; fullName: string; customerId: string | null; company: string | null };

// apps/api/src/modules/reports.ts: every report is a table; rows may carry more keys than the columns (an id for a link)
export type ReportCol = { key: string; label: string; kind?: "num" | "pct" | "hours" | "date" };
export type Report = { title: string; columns: ReportCol[]; rows: Record<string, string | number | null>[] };

// apps/api/src/modules/notifications.ts
export type Notice = { id: string; ticketId: string | null; type: string; title: string; body: string | null; at: string; readAt: string | null };

// the shapes apps/api/src/modules/customers.ts and devices.ts answer with
export type AccountState = "invited" | "expired" | "active" | "deactivated";
export type Account = { email: string; state: AccountState; expiresAt: string | null; lastLoginAt: string | null } | null;
export type DeviceKind = "indoor_panel" | "outdoor_screen" | "cob_video_wall" | "kiosk" | "other";
export type CustomerRow = { id: string; companyName: string; contactName: string | null; email: string; showrooms: number; devices: number; account: Account };
export type Showroom = {
  id: string; name: string; address: string | null; city: string | null; emirate: string | null; mapUrl: string | null;
  contactPerson: string | null; contactPhone: string | null;
};
export type Device = {
  id: string; showroomId: string; name: string; category: DeviceKind; model: string | null; serialNumber: string; pixelPitch: string | null;
  size: string | null; installDate: string | null; warrantyUntil: string | null; notes: string | null;
};
export type Customer = Omit<CustomerRow, "showrooms" | "devices"> & {
  phone: string | null; address: string | null; notes: string | null; showrooms: Showroom[]; devices: Device[];
};
export type Product = Omit<Device, "showroomId" | "notes"> & {
  inWarranty: boolean; showroom: Pick<Showroom, "id" | "name" | "address" | "city" | "emirate">; customer: { id: string; name: string } | null;
  openTickets?: number;
};
export type ProductDetail = Product & { history: { id: string; ticketNo: string; title: string; status: Status; createdAt: string }[] };

// and apps/api/src/modules/tickets.ts
export type Category = { id: string; name: string };
export type TicketRow = {
  id: string; ticketNo: string; title: string; status: Status; priority: Priority; isEscalated: boolean; createdAt: string; slaDueAt: string | null;
  customer: string; showroom: string; device: string; model: string | null; technician: string | null;
  // the next booked visit that hasn't happened yet
  visitAt: string | null;
};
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
  // staff: the ticket is open and not escalated yet
  canEscalate: boolean;
};

// and apps/api/src/modules/desk.ts
export type TechnicianRow = {
  id: string; name: string; email: string; phone: string | null; isActive: boolean;
  openJobs: number; overdue: number; resolved30: number; rating: number | null; ratings: number;
};
export type Settings = {
  id: string; slaHours: Record<Priority, number>; closureRequiresAdmin: boolean; reopenWindowDays: number; tempPasswordTtlHours: number;
};

// "Al Quoz Industrial 3, Dubai": the street part, then the city (or the emirate when no city was given)
export const place = (s: Pick<Showroom, "address" | "city" | "emirate">) => [s.address, s.city ?? s.emirate].filter(Boolean).join(", ");
