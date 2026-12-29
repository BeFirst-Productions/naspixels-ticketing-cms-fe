import { Suspense } from "react";
import Link from "next/link";
import { isAdmin } from "@/lib/api";
import { NAV, type Role } from "@/lib/nav";
import { InstallDialog, InstallPrompt } from "./install";
import { Live as LiveUpdates } from "./live";
import { Nav, NavStatic } from "./nav";
import { PushPrompt, PushSync } from "./push";

function Wordmark({ role }: { role: Role }) {
  // shortcut: text wordmark until the official NAS Pixels logo file arrives
  return (
    <Link translate="no" className="wordmark" href={NAV[role].home} aria-label="NAS Pixels service, home">
      <b>NAS</b> Pixels
    </Link>
  );
}

// the desk's sections depend on who is signed in: an admin has two more (Supervisors, Settings)
const DeskNav = async (props: React.ComponentProps<typeof Nav>) => <Nav {...props} admin={await isAdmin()} />;

function Live(props: React.ComponentProps<typeof Nav>) {
  return <Suspense fallback={<NavStatic {...props} />}>{props.role === "admin" && props.kind === "top" ? <DeskNav {...props} /> : <Nav {...props} />}</Suspense>;
}

export function Shell({ role, children }: { role: Role; children: React.ReactNode }) {
  return (
    <div className="shell" data-role={role}>
      <a className="skip" href="#main">Skip to content</a>
      {/* one bar for every role: the sections join it from 48rem (the desk's from 72rem); phones have the bottom tabs */}
      <header className="topbar">
        <Wordmark role={role} />
        <Live kind="top" role={role} />
        <Live kind="icons" role={role} />
      </header>
      <main id="main" className="main">
        {/* on a computer; phones get the dialog below, and the desk installs from its profile page */}
        {role !== "admin" && <InstallPrompt banner />}
        {/* reads the URL, like the nav */}
        <Suspense fallback={null}><PushPrompt banner /></Suspense>
        {children}
      </main>
      <Live kind="tabs" role={role} />
      {/* it reads the URL, so it streams in like the nav */}
      <Suspense fallback={null}><LiveUpdates /></Suspense>
      <Suspense fallback={null}><InstallDialog home={NAV[role].home} /></Suspense>
      <PushSync />
    </div>
  );
}
