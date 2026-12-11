"use client";
import RouteError from "@/components/route-error";

// the sign-in and password pages have no shell, so this stands on its own
export default function Error(props: { error: Error; reset: () => void }) {
  return <main className="mx-auto grid min-h-dvh max-w-[36rem] content-center p-xl"><RouteError {...props} /></main>;
}
