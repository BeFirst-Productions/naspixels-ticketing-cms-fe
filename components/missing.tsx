import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "./ui";

// a link to a ticket, device or page this account can't see, or that is gone
export function Missing({ home }: { home: string }) {
  return (
    <EmptyState icon={SearchX} title="This page is not here" body="The link may be old, or it points to something your account can't open."
      action={<Link className="btn btn-quiet" href={home}>Go to your home page</Link>} />
  );
}
