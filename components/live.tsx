"use client";
// Live updates (SCAFFOLD §8): one stream per tab. A nudge about a ticket reloads the page's data when the page shows that
// ticket or a list; a new alert updates the unread count on the bell and the Alerts tab.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiCall } from "./client";

let unread = 0;
const subs = new Set<() => void>();
const setUnread = (n: number) => { unread = n; subs.forEach((f) => f()); };
const recount = () => fetch("/api/notifications/unread").then((r) => (r.ok ? r.json() : null)).then((d) => d && setUnread(d.count), () => {});
const RECORD = /[0-9a-f]{8}-[0-9a-f]{4}-/;

export const useUnread = () => useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, () => unread, () => 0);

export function UnreadCount() {
  const n = useUnread();
  return n > 0 ? <span className="unread">{n > 99 ? "99+" : n}<span className="visually-hidden"> unread</span></span> : null;
}

export function Live() {
  const router = useRouter();
  const pathname = usePathname();
  const here = useRef(pathname);
  useEffect(() => { here.current = pathname; }, [pathname]);

  useEffect(() => {
    let es: EventSource | undefined;
    let wait: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    let gone = false;
    const reload = () => { clearTimeout(wait); wait = setTimeout(() => router.refresh(), 250); };
    const open = () => {
      es = new EventSource("/api/events");
      es.onopen = () => { tries = 0; };
      es.onmessage = (e) => {
        const m = JSON.parse(e.data) as { type: "ticket"; id: string } | { type: "notification" };
        const p = here.current;
        if (m.type === "notification") {
          void recount();
          if (p.endsWith("/alerts")) reload();
        } else if (!RECORD.test(p) || p.includes(m.id)) reload();
      };
      // a dropped stream the browser retries by itself; a refused one is most likely the 15-minute session token
      es.onerror = () => {
        if (es?.readyState !== EventSource.CLOSED || gone || ++tries > 3) return;
        fetch("/api/auth/refresh", { method: "POST" }).then((r) => { if (r.ok && !gone) open(); }, () => {});
      };
    };
    void recount();
    open();
    return () => { gone = true; es?.close(); clearTimeout(wait); };
  }, [router]);
  return null;
}

// opening the Alerts tab reads them all; `latest` changes when one arrives while it is open
export function MarkRead({ latest }: { latest: string }) {
  useEffect(() => {
    setUnread(0);
    void apiCall("/api/notifications/read", "POST");
  }, [latest]);
  return null;
}
