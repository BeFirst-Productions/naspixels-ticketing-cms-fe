import { Suspense } from "react";
import Link from "next/link";
import { Bell, LogOut, User } from "lucide-react";
import { NAV, type Role } from "@/lib/nav";
import { InstallPrompt } from "./install";
import { Live as LiveUpdates, UnreadCount } from "./live";
import { Nav, NavStatic } from "./nav";
import { SignOut } from "./ui";

function Wordmark({ role }: { role: Role }) {
  // shortcut: text wordmark until the official NAS Pixels logo file arrives
  return (
    <Link translate="no" className="wordmark" href={NAV[role].home} aria-label="NAS Pixels service, home">
      <b>NAS</b> Pixels
    </Link>
  );
}

function Live(props: React.ComponentProps<typeof Nav>) {
  return <Suspense fallback={<NavStatic {...props} />}><Nav {...props} /></Suspense>;
}

export function Shell({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <div className="shell" data-role={role}>
      <a className="skip" href="#main">Skip to content</a>
      {role === "admin" && (
        <aside className="sidebar" aria-label="Admin">
          <Wordmark role={role} />
          <nav aria-label="Main" className="flex-1"><Live kind="side" role={role} /></nav>
          <div className="grid gap-3xs">
            <Link className="navlink" href="/admin/alerts"><Bell size={18} strokeWidth={1.75} aria-hidden="true" />Alerts<UnreadCount /></Link>
            <Link className="navlink" href="/admin/profile"><User size={18} strokeWidth={1.75} aria-hidden="true" />Profile</Link>
            <SignOut className="navlink"><LogOut size={18} strokeWidth={1.75} aria-hidden="true" />Sign out</SignOut>
          </div>
        </aside>
      )}
      <header className="topbar">
        <Wordmark role={role} />
        {role !== "admin" && <Live kind="top" role={role} />}
        <Live kind="icons" role={role} />
      </header>
      <main id="main" className="main">
        {/* phones are where customers and technicians work; the desk installs from its profile page */}
        {role !== "admin" && <InstallPrompt banner />}
        {children}
      </main>
      <Live kind="tabs" role={role} />
      {/* it reads the URL, so it streams in like the nav */}
      <Suspense fallback={null}><LiveUpdates /></Suspense>
    </div>
  );
}
