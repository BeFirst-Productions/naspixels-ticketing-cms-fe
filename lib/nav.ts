import { BellRing, Building2, CalendarDays, ChartColumn, ClipboardList, Ellipsis, House, LayoutDashboard, Monitor, Settings, Ticket, User, UserCog, Wrench, type LucideIcon } from "lucide-react";

export type Role = "admin" | "customer" | "technician";
// adminOnly: hidden from supervisors, who share the desk's pages
type Item = { href: string; label: string; icon: LucideIcon; adminOnly?: boolean };

// back links for admin pages a phone opens from the More tab or the top bar; the top bar's sections take over from 72rem
export const BACK = {
  more: { href: "/admin/more", label: "More", narrow: true },
  home: { href: "/admin", label: "Dashboard", narrow: true },
};

export const NAV: Record<Role, { home: string; items: Item[]; tabs: Item[] }> = {
  admin: {
    home: "/admin",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/tickets", label: "Tickets", icon: Ticket },
      { href: "/admin/customers", label: "Companies", icon: Building2 },
      { href: "/admin/devices", label: "Devices", icon: Monitor },
      { href: "/admin/technicians", label: "Technicians", icon: Wrench },
      { href: "/admin/supervisors", label: "Supervisors", icon: UserCog, adminOnly: true },
      { href: "/admin/reports", label: "Reports", icon: ChartColumn },
      { href: "/admin/notifications", label: "Notifications", icon: BellRing, adminOnly: true },
      { href: "/admin/settings", label: "Settings", icon: Settings, adminOnly: true },
    ],
    tabs: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/tickets", label: "Tickets", icon: Ticket },
      { href: "/admin/customers", label: "Companies", icon: Building2 },
      { href: "/admin/more", label: "More", icon: Ellipsis },
    ],
  },
  customer: {
    home: "/portal",
    items: [
      { href: "/portal", label: "Home", icon: House },
      { href: "/portal/products", label: "Products", icon: Monitor },
      { href: "/portal/tickets", label: "Tickets", icon: Ticket },
    ],
    tabs: [
      { href: "/portal", label: "Home", icon: House },
      { href: "/portal/products", label: "Products", icon: Monitor },
      { href: "/portal/tickets", label: "Tickets", icon: Ticket },
      { href: "/portal/profile", label: "Profile", icon: User },
    ],
  },
  technician: {
    home: "/tech/jobs",
    items: [
      { href: "/tech/jobs", label: "Jobs", icon: ClipboardList },
      { href: "/tech/schedule", label: "Schedule", icon: CalendarDays },
    ],
    tabs: [
      { href: "/tech/jobs", label: "Jobs", icon: ClipboardList },
      { href: "/tech/schedule", label: "Schedule", icon: CalendarDays },
      { href: "/tech/profile", label: "Profile", icon: User },
    ],
  },
};
