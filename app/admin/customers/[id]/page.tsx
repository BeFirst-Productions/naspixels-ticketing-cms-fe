import { Suspense } from "react";
import { ApiForm, ScrollToHash, Sheet } from "@/components/client";
import { AccountBadge, CompanyFields, DeviceFields, KINDS, ShowroomFields } from "@/components/customers";
import { PageSkeleton } from "@/components/page-skeleton";
import { Dl, PageHeader, Section } from "@/components/ui";
import { api, place, type Customer } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/data";

export const metadata = { title: "Customer" };

const save = (label: string) => <button type="submit" className="btn mt-xs w-full sm:w-auto">{label}</button>;

function Account({ c }: { c: Customer }) {
  const a = c.account;
  const base = `/api/customers/${c.id}/account`;
  const errors = {
    EMAIL_TAKEN: "Another account already uses this email. Change the customer's email under Edit details, then try again.",
    MAIL_FAILED: "The email couldn't be sent, so nothing changed. Try again in a few minutes.",
    ACCOUNT_EXISTS: "This customer already has an account. Reload the page to see it.",
    ALREADY_ACTIVE: "They've already chosen their own password. If they forgot it, they can use Forgot password on the sign-in page.",
    ACCOUNT_INACTIVE: "Reactivate the account first.",
  };
  const resend = (primary: boolean) => (
    <Sheet label="Resend invite" title="Resend the invite?" className={primary ? "" : "btn-quiet"}>
      <p className="mb-md text-ink-2">A new temporary password goes to {a?.email}. The old one stops working.</p>
      <ApiForm endpoint={`${base}/resend`} then="refresh" errors={errors}>{save("Resend invite")}</ApiForm>
    </Sheet>
  );
  const toggle = (active: boolean) => (
    <Sheet label={active ? "Reactivate" : "Deactivate"} title={active ? "Reactivate the account?" : "Deactivate the account?"} className={active ? "" : "btn-danger"}>
      <p className="mb-md text-ink-2">
        {active ? `${a?.email} can sign in again with their password.` : `${a?.email} is signed out everywhere and can't sign in until you reactivate the account. Their products and tickets stay.`}
      </p>
      <ApiForm endpoint={base} method="PATCH" values={{ active }} then="refresh" errors={errors}>
        <button type="submit" className={`btn mt-xs w-full sm:w-auto ${active ? "" : "btn-danger"}`}>{active ? "Reactivate account" : "Deactivate account"}</button>
      </ApiForm>
    </Sheet>
  );

  const [text, actions] = !a ? [
    `No account yet. Creating one emails ${c.email} a temporary password; they choose their own the first time they sign in.`,
    <Sheet key="create" label="Create account" title="Create the account?" className="">
      <p className="mb-md text-ink-2">A temporary password goes to {c.email}. They choose their own password the first time they sign in.</p>
      <ApiForm endpoint={base} then="refresh" errors={errors}>{save("Send invite")}</ApiForm>
    </Sheet>,
  ] : a.state === "invited" ? [
    `Invite sent to ${a.email}. The temporary password works until ${fmtDateTime(a.expiresAt!)}.`,
    <>{resend(false)}{toggle(false)}</>,
  ] : a.state === "expired" ? [
    `The invite to ${a.email} expired on ${fmtDateTime(a.expiresAt!)}. Resend it to send a new temporary password.`,
    <>{resend(true)}{toggle(false)}</>,
  ] : a.state === "active" ? [
    `${a.email} signs in with their own password. ${a.lastLoginAt ? `Last signed in ${fmtDateTime(a.lastLoginAt)}.` : ""}`,
    toggle(false),
  ] : [
    `${a.email} can't sign in.`,
    toggle(true),
  ];

  return (
    <Section title="Service portal account" action={<AccountBadge account={a} />}>
      <p className="text-ink-2">{text}</p>
      <div className="flex flex-wrap gap-xs">{actions}</div>
    </Section>
  );
}

async function Detail({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  const c = await api<Customer>(`/customers/${id}`);
  const base = `/api/customers/${c.id}`;
  const rooms = c.showrooms.map((s) => ({ value: s.id, label: s.name }));
  const roomName = Object.fromEntries(c.showrooms.map((s) => [s.id, s.name]));

  return (
    <>
      <PageHeader title={c.companyName} back={{ href: "/admin/customers", label: "Customers" }}>
        <Sheet label="Edit details" title="Edit company details">
          <ApiForm endpoint={base} method="PATCH" then="refresh" className="grid gap-md"><CompanyFields at="edit-" v={c} />{save("Save details")}</ApiForm>
        </Sheet>
      </PageHeader>

      <div className="grid gap-x-xl gap-y-xl lg:grid-cols-12">
        <div className="grid content-start gap-xl lg:col-span-7">
          <Section title="Showrooms" action={
            <Sheet label="Add showroom" title="Add a showroom">
              <ApiForm endpoint={`${base}/showrooms`} then="refresh" className="grid gap-md"><ShowroomFields at="new-s-" />{save("Add showroom")}</ApiForm>
            </Sheet>
          }>
            {c.showrooms.length ? (
              <ul className="rows">
                {c.showrooms.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-x-md gap-y-xs py-sm">
                    <span className="grid min-w-0 flex-1 basis-56 gap-3xs">
                      <span className="font-semibold">{s.name}</span>
                      <span className="text-sm text-ink-2">{place(s) || "No address yet"}</span>
                      {s.contactPerson && <span className="text-sm text-muted">{[s.contactPerson, s.contactPhone].filter(Boolean).join(", ")}</span>}
                    </span>
                    <span className="flex gap-xs">
                      <Sheet label="Edit" name={`Edit ${s.name}`} title={`Edit ${s.name}`}>
                        <ApiForm endpoint={`${base}/showrooms/${s.id}`} method="PATCH" then="refresh" className="grid gap-md">
                          <ShowroomFields at={`s-${s.id}-`} v={s} />{save("Save showroom")}
                        </ApiForm>
                      </Sheet>
                      <Sheet label="Remove" name={`Remove ${s.name}`} title={`Remove ${s.name}?`}>
                        <p className="mb-md text-ink-2">Only a showroom with no devices and no tickets can be removed.</p>
                        <ApiForm endpoint={`${base}/showrooms/${s.id}`} method="DELETE" then="refresh"
                          errors={{ IN_USE: "This showroom still has devices or tickets. Move or remove its devices first." }}>
                          <button type="submit" className="btn btn-danger mt-xs w-full sm:w-auto">Remove showroom</button>
                        </ApiForm>
                      </Sheet>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-ink-2">No showrooms yet. Add one before adding devices.</p>}
          </Section>

          <Section title="LED devices" action={rooms.length ? (
            <Sheet label="Add device" title="Add a device">
              <ApiForm endpoint={`${base}/devices`} then="refresh" className="grid gap-md"
                errors={{ SERIAL_TAKEN: "A device with this serial number is already registered.", UNKNOWN_SHOWROOM: "Choose one of this customer's showrooms." }}>
                <DeviceFields at="new-d-" rooms={rooms} />{save("Add device")}
              </ApiForm>
            </Sheet>
          ) : undefined}>
            {c.devices.length ? (
              <ul className="rows">
                <ScrollToHash />
                {c.devices.map((d) => (
                  // the LED devices list links here; ScrollToHash marks the row it opened
                  <li key={d.id} id={`device-${d.id}`} className="-mx-xs flex flex-wrap items-center gap-x-md gap-y-xs rounded-md px-xs py-sm data-here:bg-paper-2">
                    <span className="grid min-w-0 flex-1 basis-56 gap-3xs">
                      <span className="font-semibold">{d.name}</span>
                      <span className="text-sm text-ink-2">
                        {/* the kind only when the name doesn't already say it */}
                        {[d.model, d.name !== KINDS[d.category] && KINDS[d.category]].filter(Boolean).map((x) => `${x}, `)}
                        <span translate="no" className="ref">{d.serialNumber}</span>
                      </span>
                      <span className="text-sm text-muted">
                        {roomName[d.showroomId]}{d.warrantyUntil && `, warranty until ${fmtDate(d.warrantyUntil)}`}
                      </span>
                    </span>
                    <span className="flex gap-xs">
                      <Sheet label="QR label" name={`QR label for ${d.name}, ${d.serialNumber}`} title={`QR label, ${d.name}`}>
                        {/* lazy: a closed sheet doesn't load it */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/api/devices/${d.id}/qr`} alt={`QR code for ${d.name}, ${d.serialNumber}`} width={200} height={200} loading="lazy" className="mx-auto mb-md" />
                        <p className="mb-md text-ink-2">Stick it on the device. Scanning it opens the report form for this device, after the customer signs in.</p>
                        <span className="flex flex-wrap gap-xs">
                          <a className="btn" href={`/api/devices/${d.id}/qr?format=pdf`} download>Label, PDF</a>
                          <a className="btn btn-quiet" href={`/api/devices/${d.id}/qr`} download>Code only, PNG</a>
                        </span>
                      </Sheet>
                      <Sheet label="Edit" name={`Edit ${d.name}, ${d.serialNumber}`} title={`Edit ${d.name}`}>
                        <ApiForm endpoint={`${base}/devices/${d.id}`} method="PATCH" then="refresh" className="grid gap-md"
                          errors={{ SERIAL_TAKEN: "Another device already has this serial number." }}>
                          <DeviceFields at={`d-${d.id}-`} v={d} rooms={rooms} />{save("Save device")}
                        </ApiForm>
                      </Sheet>
                      <Sheet label="Remove" name={`Remove ${d.name}, ${d.serialNumber}`} title={`Remove ${d.name}?`}>
                        <p className="mb-md text-ink-2">Only a device with no service tickets can be removed, so its history stays.</p>
                        <ApiForm endpoint={`${base}/devices/${d.id}`} method="DELETE" then="refresh"
                          errors={{ IN_USE: "This device has service tickets, so it stays for its history." }}>
                          <button type="submit" className="btn btn-danger mt-xs w-full sm:w-auto">Remove device</button>
                        </ApiForm>
                      </Sheet>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-ink-2">{rooms.length ? "No devices yet." : "Add a showroom first, then its devices."}</p>}
          </Section>
        </div>

        <div className="grid content-start gap-xl lg:col-span-5">
          <Account c={c} />
          <Section title="Contact">
            <Dl items={[
              ["Name", c.contactName ?? "Not given"], ["Email", c.email], ["Phone", c.phone ?? "Not given"], ["Office", c.address ?? "Not given"],
            ]} />
          </Section>
        </div>
      </div>
    </>
  );
}

// the URL read streams in behind a skeleton, so the shell is shared by every link to this route
export default function Page(props: PageProps<"/admin/customers/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Detail {...props} /></Suspense>;
}
