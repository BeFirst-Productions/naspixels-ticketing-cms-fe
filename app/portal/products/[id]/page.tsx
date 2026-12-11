import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import Link from "next/link";
import { History } from "lucide-react";
import { Dl, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { api, place, type ProductDetail } from "@/lib/api";
import { fmtDate } from "@/lib/data";

async function Product({ params }: PageProps<"/portal/products/[id]">) {
  const { id } = await params;
  const d = await api<ProductDetail>(`/devices/${id}`);
  const report = `/portal/products/${d.id}/report`;

  return (
    <>
      <PageHeader title={d.name} back={{ href: "/portal/products", label: "Products" }} meta={<span>{[d.showroom.name, place(d.showroom)].filter(Boolean).join(", ")}</span>}>
        <Link className="btn hidden md:inline-flex" href={report}>Report an issue</Link>
      </PageHeader>

      <div className="grid gap-x-xl gap-y-xl lg:grid-cols-12">
        <section aria-labelledby="details" className="panel grid content-start gap-sm lg:col-span-5">
          <h2 id="details">Details</h2>
          <Dl items={([
            ["Model", d.model], ["Serial", <span key="s" className="ref">{d.serialNumber}</span>], ["Pixel pitch", d.pixelPitch], ["Size", d.size],
            ["Installed", d.installDate && fmtDate(d.installDate)],
            ["Warranty", d.warrantyUntil && (d.inWarranty ? `Until ${fmtDate(d.warrantyUntil)}` : `Ended ${fmtDate(d.warrantyUntil)}`)],
          ] as [string, React.ReactNode][]).filter(([, v]) => v)} />
        </section>

        <section aria-labelledby="service" className="panel grid content-start gap-sm lg:col-span-7">
          <h2 id="service">Service history</h2>
          {d.history.length ? (
            <ul className="rows">
              {d.history.map((t) => (
                <li key={t.id}>
                  <Link className="row-link" href={`/portal/tickets/${t.id}`}>
                    <span className="grid min-w-0 flex-1 gap-3xs">
                      <span className="font-semibold">{t.title}</span>
                      <span className="text-sm text-muted"><span translate="no" className="ref">{t.ticketNo}</span>, reported {fmtDate(t.createdAt)}</span>
                    </span>
                    <StatusBadge status={t.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={History} level={3} title="No service visits yet" body="Every complaint and repair on this device will be listed here." />
          )}
        </section>
      </div>

      <div className="actionbar mt-xl md:hidden">
        <Link className="btn" href={report}>Report an issue</Link>
      </div>
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/portal/products/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Product {...props} /></Suspense>;
}
