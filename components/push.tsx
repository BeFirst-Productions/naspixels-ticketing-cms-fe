"use client";
// Notifications on this device (SCAFFOLD §8): the browser gives an address that the API sends alerts to, and public/sw.js
// shows them, also when the app is closed. The browser asks for permission only after a tap, so nothing turns on by itself.
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Bell, BellOff, X } from "lucide-react";
import { apiCall } from "./client";
import { isIos, useInstallBanner } from "./install";

type State = "loading" | "unavailable" | "ios" | "blocked" | "off" | "on";
const OFF = "push-off"; // this browser said "not now" to the banner, or turned notifications off
let now: State = "loading";
let key: string | null = null;
const subs = new Set<() => void>();
const set = (s: State) => { now = s; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => void subs.delete(f); };

const save = async (s: PushSubscription) => (await apiCall("/api/push/subscribe", "POST", s.toJSON())).res.ok;
const sameKey = (s: PushSubscription) => {
  const k = s.options.applicationServerKey;
  return !!k && btoa(String.fromCharCode(...new Uint8Array(k))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "") === key;
};

// Once per page load: finds out what this browser can do, and tells the API again about a device that is already on,
// so it follows whoever is signed in here and survives a changed address.
async function start() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return set(isIos() ? "ios" : "unavailable");
  key = (await fetch("/api/push/key").then((r) => (r.ok ? r.json() : null)))?.key ?? null;
  if (!key) return set("unavailable");
  if (Notification.permission === "denied") return set("blocked");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // the server's keys changed: the old address no longer works
  if (sub && !sameKey(sub)) {
    await sub.unsubscribe();
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  }
  set(sub && (await save(sub)) ? "on" : "off");
}

async function turnOn() {
  if ((await Notification.requestPermission()) !== "granted") return set(Notification.permission === "denied" ? "blocked" : "off");
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key! });
  if (!(await save(sub))) throw new Error("not saved");
  localStorage.removeItem(OFF);
  set("on");
}

async function turnOff() {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (sub) {
    await apiCall("/api/push/unsubscribe", "POST", { endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
  localStorage.setItem(OFF, "1");
  set("off");
}

// mounted once, in the shell
export function PushSync() {
  useEffect(() => { start().catch(() => set("unavailable")); }, []);
  return null;
}

const TEXT = {
  ios: "To get notifications on this device, add NAS Pixels to your home screen first, then open it from there.",
  blocked: "Notifications are blocked for this site. Allow them in your browser's site settings, then reload the page.",
  off: "Get a notification on this device when a ticket needs you, even when the app is closed.",
  on: "This device gets a notification when a ticket needs you.",
};

// `banner`: the shell's one-time offer, after the install offer is out of the way; without it (the profile page) it always shows
export function PushPrompt({ banner = false }: { banner?: boolean }) {
  const s = useSyncExternalStore(subscribe, () => now, () => "loading" as State);
  const dismissed = useSyncExternalStore(subscribe, () => !!localStorage.getItem(OFF), () => true);
  const installing = useInstallBanner();
  // the profile page has the same offer in its own place
  const onProfile = usePathname().endsWith("/profile");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (s === "loading" || s === "unavailable" || (banner && (s !== "off" || dismissed || installing || onProfile))) return null;
  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    setFailed(false);
    await f().catch(() => setFailed(true));
    setBusy(false);
  };
  return (
    <section aria-label="Notifications" className={`flex flex-wrap items-center gap-sm ${banner ? "panel mb-lg" : ""}`}>
      <p className="min-w-0 flex-1 basis-60 text-sm text-ink-2" role="status">{failed ? "That didn't work. Check your connection and try again." : TEXT[s]}</p>
      {s === "off" && <button type="button" className="btn" disabled={busy} onClick={() => run(turnOn)}><Bell size={18} strokeWidth={1.75} aria-hidden="true" />Turn on notifications</button>}
      {s === "on" && <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => run(turnOff)}><BellOff size={18} strokeWidth={1.75} aria-hidden="true" />Turn off</button>}
      {banner && <button type="button" className="icon-btn" aria-label="Not now" onClick={() => { localStorage.setItem(OFF, "1"); set(now); }}><X size={20} strokeWidth={1.75} aria-hidden="true" /></button>}
    </section>
  );
}
