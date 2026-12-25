import { Suspense } from "react";
import { MonitorOff } from "lucide-react";
import { ProductGroups } from "@/components/products";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { api, type Product } from "@/lib/api";

export const metadata = { title: "Your LED products" };

async function List() {
  const products = await api<Product[]>("/devices");
  if (!products.length) {
    return <EmptyState icon={MonitorOff} title="No products yet" body="NAS Pixels adds your LED screens here once they are registered to your account." />;
  }
  return <ProductGroups products={products} href={(d) => `/portal/products/${d.id}`} />;
}

export default function Products() {
  return (
    <>
      <PageHeader title="Your LED products" />
      <Suspense fallback={<TicketListSkeleton rows={4} />}><List /></Suspense>
    </>
  );
}
