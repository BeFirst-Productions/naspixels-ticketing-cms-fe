import { Suspense } from "react";
import { redirect } from "next/navigation";
import { MonitorOff } from "lucide-react";
import { ProductGroups } from "@/components/products";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, type Product } from "@/lib/api";

export const metadata = { title: "Open a ticket" };

// Open a ticket, step one: which screen. One screen skips straight to its report form
async function Pick() {
  const products = await api<Product[]>("/devices");
  if (products.length === 1) redirect(`/portal/products/${products[0].id}/report`);
  if (!products.length) {
    return <EmptyState icon={MonitorOff} title="No products yet" body="NAS Pixels adds your LED screens here once they are registered to your account. Then you can open a ticket for one." />;
  }
  return <ProductGroups products={products} href={(d) => `/portal/products/${d.id}/report`} />;
}

export default function OpenTicket() {
  return (
    <>
      <PageHeader title="Which screen has the problem?" back={{ href: "/portal", label: "Home" }} />
      <Suspense fallback={<TicketListSkeleton rows={4} />}><Pick /></Suspense>
    </>
  );
}
