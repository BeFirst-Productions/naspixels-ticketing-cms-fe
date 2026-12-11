"use client";
// what a page shows when the API fails while loading it; inside the shell, so the tabs still work
import { TriangleAlert } from "lucide-react";
import { EmptyState } from "./ui";

export default function RouteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title="This screen could not load"
      body="The service desk did not answer. Your tickets are safe; try again, and if it keeps failing, tell the system admin."
      action={<button type="button" className="btn btn-quiet" onClick={reset}>Try again</button>}
    />
  );
}
