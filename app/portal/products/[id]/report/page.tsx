import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { notFound } from "next/navigation";
import { ReportForm } from "@/components/report";
import { PageHeader } from "@/components/ui";
import { api, place, type Category, type Product } from "@/lib/api";

export const metadata = { title: "Report an issue" };

async function Report({ params }: PageProps<"/portal/products/[id]/report">) {
  const { id } = await params;
  const [products, categories] = await Promise.all([api<Product[]>("/devices"), api<Category[]>("/categories")]);
  const d = products.find((x) => x.id === id);
  if (!d) notFound();
  return (
    <>
      <PageHeader title="Report an issue" back={{ href: `/portal/products/${d.id}`, label: d.name }} />
      <ReportForm
        deviceId={d.id}
        categories={categories}
        devices={products.map((x) => ({ id: x.id, name: x.name, serialNumber: x.serialNumber, room: x.showroom.name, where: [x.showroom.name, place(x.showroom)].filter(Boolean).join(", ") }))}
      />
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/portal/products/[id]/report">) {
  return <Suspense fallback={<PageSkeleton />}><Report {...props} /></Suspense>;
}
