"use client";
// The app on the home screen (SCAFFOLD §10). Chrome and Edge offer an install prompt, kept here for our own button;
// Safari on iPhone and iPad has none, so it says where Add to Home Screen is.
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Download, Share, X } from "lucide-react";

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let offer: Prompt | null = null;
const subs = new Set<() => void>();
const changed = () => subs.forEach((f) => f());
// listen from the start: the browser may offer before this component mounts
if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as Prompt; changed(); });
  addEventListener("appinstalled", () => { offer = null; localStorage.setItem("install", "done"); changed(); });
}

// iPadOS reports itself as a Mac; a touch screen gives it away
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
const isPhone = () => isIos() || /Android/.test(navigator.userAgent);

type State = "none" | "prompt" | "ios";
function state(): State {
  const installed = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone || localStorage.getItem("install") === "done";
  if (installed) return "none";
  if (offer) return "prompt";
  return isIos() ? "ios" : "none";
}
const useInstall = () => useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, state, () => "none" as State);

const useDismissed = () => useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, () => !!localStorage.getItem("install"), () => true);
// whether the shell's offer is on screen, so another one waits for it
export function useInstallBanner() {
  const s = useInstall();
  const dismissed = useDismissed();
  return s !== "none" && !dismissed;
}

async function install() {
  const o = offer;
  if (!o) return;
  await o.prompt();
  localStorage.setItem("install", (await o.userChoice).outcome === "accepted" ? "done" : "dismissed");
  offer = null;
  changed();
}
const dismiss = () => { localStorage.setItem("install", "dismissed"); changed(); };
// each sign-in on a phone asks once more
export const askInstallAgain = () => { if (isPhone() && localStorage.getItem("install") === "dismissed") localStorage.removeItem("install"); };

// Phones: asked on the dashboard after signing in, until Cancel or Add. Android's browser then installs it; iPhone lets no
// site do that, so Add shows the steps.
export function InstallDialog({ home }: { home: string }) {
  const s = useInstall();
  const offered = useInstallBanner();
  const open = usePathname() === home && offered && isPhone();
  const [steps, setSteps] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { if (open) ref.current?.showModal(); }, [open]);
  if (!open) return null;
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={dismiss} onClick={(e) => e.target === ref.current && close()}>
      <h2 id={id}>Add to Home Screen</h2>
      {steps ? (
        <>
          <ol className="mt-sm grid list-decimal gap-sm pl-lg text-ink-2">
            <li>Tap <b>Share</b> <Share className="inline align-text-bottom" size={18} strokeWidth={1.75} aria-hidden="true" /> in your browser. If you can’t see it, tap <b>•••</b> first.</li>
            <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
            <li>Tap <b>Add</b>.</li>
          </ol>
          <button type="button" className="btn mt-lg w-full" onClick={close}>Done</button>
        </>
      ) : (
        <>
          <p className="mt-xs text-ink-2">Open NAS Pixels from an icon on your home screen, like an app.</p>
          <div className="mt-lg grid grid-cols-2 gap-sm">
            <button type="button" className="btn btn-quiet" onClick={close}>Cancel</button>
            <button type="button" className="btn" onClick={() => (s === "ios" ? setSteps(true) : install())}>Add</button>
          </div>
        </>
      )}
    </dialog>
  );
}

// `banner`: the shell's one-time offer on a computer, gone for good once dismissed; without it (the profile page) it always shows
export function InstallPrompt({ banner = false }: { banner?: boolean }) {
  const s = useInstall();
  const dismissed = useDismissed();
  if (s === "none" || (banner && (dismissed || isPhone()))) return null;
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

// "?dev": in development a cached build file would hide your edits, so that worker only shows notifications
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register(process.env.NODE_ENV === "production" ? "/sw.js" : "/sw.js?dev").catch(() => {});
  }, []);
  return null;
}
