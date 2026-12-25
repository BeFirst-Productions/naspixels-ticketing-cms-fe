import { Suspense } from "react";
import { MonitorOff, Pencil, Trash2 } from "lucide-react";
import { ApiForm, Sheet } from "@/components/client";
import { CatalogFields, entryLabel } from "@/components/customers";
import { TicketListSkeleton } from "@/components/tickets";
import { EmptyState, PageHeader } from "@/components/ui";
import { BACK } from "@/lib/nav";
import { api, type CatalogEntry } from "@/lib/api";

export const metadata = { title: "Devices" };

// The desk's device list: what each device is, with no company or showroom. A showroom's device dropdown picks from it,
// and a unit put in a showroom adds its own serial number and dates.
const save = (label: string) => <button type="submit" className="btn mt-xs w-full sm:w-auto">{label}</button>;
const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;
const units = (n: number) => `${n} ${n === 1 ? "unit" : "units"}`;

function Row({ e }: { e: CatalogEntry }) {
  const label = entryLabel(e);
  return (
    <li className="flex flex-wrap items-center gap-x-md gap-y-xs py-sm">
      <span className="grid min-w-0 flex-1 basis-48 gap-3xs">
        <span className="font-semibold">{e.name}</span>
        {(e.model || e.pixelPitch) && <span className="text-sm text-ink-2">{[e.model, e.pixelPitch].filter(Boolean).join(", ")}</span>}
      </span>
      <span className="text-sm text-muted">{e.installed ? `${units(e.installed)} in showrooms` : "Not in a showroom yet"}</span>
      <span className="flex gap-xs">
        <Sheet label={<Pencil {...icon} />} name={`Edit ${label}`} title={`Edit ${e.name}`} className="btn-quiet btn-icon">
          {!!e.installed && <p className="mb-md text-ink-2">Saving also updates the {units(e.installed)} in showrooms. Their serial numbers and dates stay.</p>}
          <ApiForm endpoint={`/api/catalog/${e.id}`} method="PATCH" then="refresh" className="grid gap-md">
            <CatalogFields at={`e-${e.id}-`} v={e} />{save("Save device")}
          </ApiForm>
        </Sheet>
        <Sheet label={<Trash2 {...icon} />} name={`Delete ${label}`} title={`Delete ${e.name}?`} className="btn-danger btn-icon">
          {/* the API refuses one in use, so say what to do instead of offering a button that fails */}
          {e.installed ? (
            <p className="text-ink-2">{units(e.installed)} in showrooms {e.installed === 1 ? "is" : "are"} this device, so it stays. Remove {e.installed === 1 ? "it" : "them"} from {e.installed === 1 ? "its showroom" : "their showrooms"} first.</p>
          ) : (
            <>
              <p className="mb-md text-ink-2">It leaves the Devices list and the device dropdowns. This can’t be undone.</p>
              <ApiForm endpoint={`/api/catalog/${e.id}`} method="DELETE" then="refresh" errors={{ IN_USE: "A showroom has this device now, so it stays." }}>
                <button type="submit" className="btn btn-danger mt-xs w-full sm:w-auto">Delete device</button>
              </ApiForm>
            </>
          )}
        </Sheet>
      </span>
    </li>
  );
}

async function List() {
  const list = await api<CatalogEntry[]>("/catalog");
  if (!list.length) {
    return <EmptyState icon={MonitorOff} title="No devices yet" body="Add each device you install, once. A showroom’s Add device form then picks it from this list." />;
  }
  return (
    <div className="panel">
      <ul className="rows" aria-label="Devices">
        {list.map((e) => <Row key={e.id} e={e} />)}
      </ul>
    </div>
  );
}

export default function Devices() {
  return (
    <>
      <PageHeader title="Devices" back={BACK.more}>
        <Sheet label="Add device" title="Add a device" className="">
          <ApiForm endpoint="/api/catalog" then="refresh" className="grid gap-md"><CatalogFields at="new-" />{save("Add device")}</ApiForm>
        </Sheet>
      </PageHeader>
      <Suspense fallback={<TicketListSkeleton />}><List /></Suspense>
    </>
  );
}
