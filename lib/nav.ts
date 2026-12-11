import { Bell, Building2, CalendarDays, ChartColumn, ClipboardList, Ellipsis, LayoutDashboard, Monitor, Settings, Ticket, User, Wrench, type LucideIcon } from "lucide-react";

export type Role = "admin" | "customer" | "technician";
type Item = { href: string; label: string; icon: LucideIcon };

// back links for admin pages a phone opens from the More tab or the top bar; the sidebar takes over from 64rem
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
      { href: "/admin/customers", label: "Customers", icon: Building2 },
      { href: "/admin/devices", label: "LED devices", icon: Monitor },
      { href: "/admin/technicians", label: "Technicians", icon: Wrench },
      { href: "/admin/reports", label: "Reports", icon: ChartColumn },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
    tabs: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/tickets", label: "Tickets", icon: Ticket },
      { href: "/admin/customers", label: "Customers", icon: Building2 },
      { href: "/admin/more", label: "More", icon: Ellipsis },
    ],
  },
  customer: {
    home: "/portal/products",
    items: [
      { href: "/portal/products", label: "Products", icon: Monitor },
      { href: "/portal/tickets", label: "Tickets", icon: Ticket },
    ],
    tabs: [
      { href: "/portal/products", label: "Products", icon: Monitor },
      { href: "/portal/tickets", label: "Tickets", icon: Ticket },
      { href: "/portal/alerts", label: "Alerts", icon: Bell },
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
      { href: "/tech/alerts", label: "Alerts", icon: Bell },
      { href: "/tech/profile", label: "Profile", icon: User },
    ],
  },
};
