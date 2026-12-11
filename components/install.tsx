"use client";
// The app on the home screen (SCAFFOLD §10). Chrome and Edge offer an install prompt, kept here for our own button;
// Safari on iPhone and iPad has none, so it says where Add to Home Screen is.
import { useEffect, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let offer: Prompt | null = null;
const subs = new Set<() => void>();
const changed = () => subs.forEach((f) => f());
// listen from the start: the browser may offer before this component mounts
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as Prompt; changed(); });
  addEventListener("appinstalled", () => { offer = null; localStorage.setItem("install", "done"); changed(); });
}

type State = "none" | "prompt" | "ios";
function state(): State {
  const installed = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone || localStorage.getItem("install") === "done";
  if (installed) return "none";
  if (offer) return "prompt";
  // iPadOS reports itself as a Mac; a touch screen gives it away
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) ? "ios" : "none";
}
const useInstall = () => useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, state, () => "none" as State);

// `banner`: the shell's one-time offer, gone for good once dismissed; without it (the profile page) it always shows
export function InstallPrompt({ banner = false }: { banner?: boolean }) {
  const s = useInstall();
  const dismissed = useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, () => !!localStorage.getItem("install"), () => true);
  if (s === "none" || (banner && dismissed)) return null;
  const install = async () => {
    await offer?.prompt();
    if ((await offer?.userChoice)?.outcome === "accepted") localStorage.setItem("install", "done");
    offer = null;
    changed();
  };
  const dismiss = () => { localStorage.setItem("install", "dismissed"); changed(); };
  return (
    <section aria-label="Install the app" className={`panel flex flex-wrap items-center gap-sm ${banner ? "mb-lg" : ""}`}>
      <p className="min-w-0 flex-1 basis-60 text-sm text-ink-2">
        {s === "ios"
          ? <>Add NAS Pixels to your home screen: tap <b>Share</b>, then <b>Add to Home Screen</b>.</>
          : "Install NAS Pixels on this device to open it like an app."}
      </p>
      {s === "prompt" && <button type="button" className="btn" onClick={install}><Download size={18} strokeWidth={1.75} aria-hidden="true" />Install</button>}
      {banner && <button type="button" className="icon-btn" aria-label="Not now" onClick={dismiss}><X size={20} strokeWidth={1.75} aria-hidden="true" /></button>}
    </section>
  );
}

// production only: in development a cached build file would hide your edits, so a worker left by a production run on
// the same address is removed
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") void navigator.serviceWorker.register("/sw.js").catch(() => {});
    else void navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => void r.unregister()));
  }, []);
  return null;
}
