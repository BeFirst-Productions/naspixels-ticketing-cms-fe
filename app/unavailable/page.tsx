import { Suspense } from "react";
import Link from "next/link";
import { CloudOff } from "lucide-react";
import { safeNext } from "@/lib/home";

export const metadata = { title: "Service desk out of reach" };

// where the sign-in check lands when the API can't reach the database (Backend/api/src/modules/auth.ts); no shell, like not-found
async function Retry({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = (await searchParams).next;
  // a full page load, so the sign-in check runs again
  return <a className="btn" href={safeNext(typeof next === "string" ? next : null) ?? "/"}>Try again</a>;
}

export default function Unavailable(props: PageProps<"/unavailable">) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[36rem] content-center justify-items-start gap-xs p-xl">
      <CloudOff size={32} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
      <h1 className="text-xl">The service desk is out of reach</h1>
      <p className="max-w-[48ch] text-ink-2">We couldn&rsquo;t connect just now. You are still signed in. Check your internet connection, then try again.</p>
      <div className="mt-xs"><Suspense fallback={<Link className="btn" href="/">Try again</Link>}><Retry searchParams={props.searchParams} /></Suspense></div>
    </main>
  );
}
