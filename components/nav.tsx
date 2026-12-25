"use client";
import Link from "next/link";
import { LinkPending } from "./link-pending";
import { usePathname } from "next/navigation";
import { Bell, User } from "lucide-react";
import { NAV, type Role } from "@/lib/nav";
import { UnreadCount, useUnread } from "./live";

type Kind = "top" | "icons" | "tabs";

// a section's home matches only itself; deeper links match their subtree
function currentFor(home: string, path: string) {
  return (href: string) => (href === home ? path === href : path === href || path.startsWith(href + "/")) ? ("page" as const) : undefined;
}

type Props = { kind: Kind; role: Role; admin?: boolean };

function Items({ kind, role, admin, path }: Props & { path: string }) {
  const { home, items, tabs } = NAV[role];
  const current = currentFor(home, path);
  const unread = useUnread();

  if (kind === "top") return (
    <nav className="topnav pillbar" aria-label="Main">
      {items.filter((i) => admin || !i.adminOnly).map(({ href, label }) => <Link key={href} className="navlink" href={href} aria-current={current(href)}>{label}<LinkPending /></Link>)}
    </nav>
  );

  if (kind === "icons") {
    const base = role === "technician" ? "/tech" : role === "customer" ? "/portal" : "/admin";
    return (
      <div className="pillbar">
        <Link className="icon-btn" href={`${base}/alerts`} aria-label={unread ? `Alerts, ${unread} unread` : "Alerts"} aria-current={current(`${base}/alerts`)}>
          <Bell size={20} strokeWidth={1.75} aria-hidden="true" /><span aria-hidden="true"><UnreadCount /></span>
        </Link>
        <Link className="icon-btn nav-profile" href={`${base}/profile`} aria-label="Profile" aria-current={current(`${base}/profile`)}><User size={20} strokeWidth={1.75} aria-hidden="true" /></Link>
      </div>
    );
  }

  // like a native app's pushed screens, pages below a tab (details, what More lists) show a back link instead of the tabs
  if (path && !tabs.some((t) => t.href === path)) return null;
  return (
    <nav className="tabbar" aria-label="Tabs">
      {tabs.map(({ href, label, icon: Icon }) => (
        <Link key={href} className="tab" href={href} aria-current={current(href)}>
          <Icon size={22} strokeWidth={1.75} aria-hidden="true" />{label}<LinkPending />
        </Link>
      ))}
    </nav>
  );
}

// the live nav reads the URL, so it streams in; NavStatic is its fallback in the shared shell
export function Nav(props: Props) {
  return <Items {...props} path={usePathname()} />;
}
export function NavStatic(props: Props) {
  return <Items {...props} path="" />;
}
