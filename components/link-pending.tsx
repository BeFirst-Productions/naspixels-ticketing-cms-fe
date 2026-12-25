"use client";
import { useLinkStatus } from "next/link";

// inside a Link: marks it while its page is on the way, for the CSS in globals.css (search link-pending)
export function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <span className="link-pending" hidden /> : null;
}
