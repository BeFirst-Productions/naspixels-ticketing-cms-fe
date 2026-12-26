import { Suspense } from "react";
import { Send } from "lucide-react";
import { PageSkeleton } from "@/components/page-skeleton";
import { SentList } from "@/components/sent";
import { Pager } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, pageNo, type SentPage } from "@/lib/api";

export const metadata = { title: "Sent notifications" };

async function List({ searchParams }: PageProps<"/admin/notifications/sent">) {
  const list = await api<SentPage>(`/messages/sent?page=${pageNo((await searchParams).page)}`);
  if (!list.total) return <EmptyState icon={Send} title="Nothing sent yet" body="What an admin sends from Notifications shows here." />;
  return (
    <>
      <div className="panel py-xs"><SentList sent={list.rows} full /></div>
      <Pager list={list} path="/admin/notifications/sent" />
    </>
  );
}

export default function Page(props: PageProps<"/admin/notifications/sent">) {
  return (
    <>
      <PageHeader title="Sent notifications" back={{ href: "/admin/notifications", label: "Notifications" }} />
      <Suspense fallback={<PageSkeleton />}><List {...props} /></Suspense>
    </>
  );
}
