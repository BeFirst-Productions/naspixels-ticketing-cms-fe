import { Suspense } from "react";
import { EllipsisVertical, KeyRound, Pencil, QrCode, Store, Trash2 } from "lucide-react";
import { ApiForm, ScrollToHash, Sheet, TypeToConfirm } from "@/components/client";
import { AccountBadge, CompanyFields, DeviceFields, LoginField, ShowroomFields } from "@/components/customers";
import { PageSkeleton } from "@/components/page-skeleton";
import { Dl, PageHeader, Section } from "@/components/ui";
import { api, isAdmin, place, type CatalogEntry, type Customer, type Showroom } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/data";

export const metadata = { title: "Company" };

const save = (label: string) => <button type="submit" className="btn mt-xs w-full sm:w-auto">{label}</button>;
// the chosen device was deleted from the Devices list while the form was open
const deviceGone = { UNKNOWN_DEVICE: "That device is no longer in the Devices list. Choose another." };
const roomErrors = { EMAIL_TAKEN: "Another login already uses this email. Each showroom needs its own email." };

// each showroom's own login: what state it's in, and the one or two things to do next
function LoginSheet({ s, base, at, label, className, name }: { s: Showroom; base: string; at: string; label: React.ReactNode; className: string; name?: string }) {
  const a = s.account;
  const url = `${base}/showrooms/${s.id}/account`;
  const errors = {
    EMAIL_TAKEN: "Another login already uses this email. Use a different email for this showroom.",
    MAIL_FAILED: "The email couldn't be sent, so nothing changed. Try again in a few minutes.",
    ACCOUNT_EXISTS: "This showroom already has a login. Reload the page to see it.",
    ALREADY_ACTIVE: "They've already chosen their own password. If they forgot it, they can use Forgot password on the sign-in page.",
    ACCOUNT_INACTIVE: "Reactivate the login first.",
    SAME_EMAIL: "That's already this showroom's login email.",
  };
  const resend = (primary: boolean) => (
    <Sheet label="Resend invite" title="Resend the invite?" className={primary ? "" : "btn-quiet"}>
      <p className="mb-md text-ink-2">A new temporary password goes to {a?.email}. The old one stops working.</p>
      <ApiForm endpoint={`${url}/resend`} then="refresh" errors={errors}>{save("Resend invite")}</ApiForm>
    </Sheet>
  );
  // a mistyped address, or a new person at the showroom
  const change = (
    <Sheet label="Change email" title="Change the login email?" className="btn-quiet">
      <p className="mb-md text-ink-2">
        {a?.email} stops working: its password, every device signed in with it, and any reset link already sent. Nothing goes to the new email until you press Send invite.
      </p>
      <ApiForm endpoint={`${url}/email`} then="refresh" errors={errors} className="grid gap-md">
        <LoginField at={`${at}change-`} name={s.name} />{save("Change email")}
      </ApiForm>
    </Sheet>
  );
  const toggle = (active: boolean) => (
    <Sheet label={active ? "Reactivate" : "Deactivate"} title={active ? "Reactivate the login?" : "Deactivate the login?"} className={active ? "" : "btn-danger"}>
      <p className="mb-md text-ink-2">
        {active ? `${a?.email} can sign in again with their password.` : `${a?.email} is signed out everywhere and can't sign in until you reactivate the login. ${s.name}'s products and tickets stay.`}
      </p>
      <ApiForm endpoint={url} method="PATCH" values={{ active }} then="refresh" errors={errors}>
        <button type="submit" className={`btn mt-xs w-full sm:w-auto ${active ? "" : "btn-danger"}`}>{active ? "Reactivate login" : "Deactivate login"}</button>
      </ApiForm>
    </Sheet>
  );

  const [text, actions] = !a ? [
    `${s.name} has no login yet. Add its email first, then send the invite when you’re ready.`,
    <ApiForm key="create" endpoint={url} then="refresh" errors={errors} className="grid w-full gap-xs">
      <LoginField at={`${at}login-`} name={s.name} />{save("Add login")}
    </ApiForm>,
  ] : a.state === "unsent" ? [
    `Nothing has been sent to ${a.email} yet. The invite emails a temporary password; they choose their own the first time they sign in.`,
    <><ApiForm endpoint={`${url}/resend`} then="refresh" errors={errors}><button type="submit" className="btn">Send invite</button></ApiForm>{change}</>,
  ] : a.state === "invited" ? [
    `Invite sent to ${a.email}. The temporary password works until ${fmtDateTime(a.expiresAt!)}.`,
    <>{resend(false)}{change}{toggle(false)}</>,
  ] : a.state === "expired" ? [
    `The invite to ${a.email} expired on ${fmtDateTime(a.expiresAt!)}. Resend it to send a new temporary password.`,
    <>{resend(true)}{change}{toggle(false)}</>,
  ] : a.state === "active" ? [
    `${a.email} signs in with their own password. ${a.lastLoginAt ? `Last signed in ${fmtDateTime(a.lastLoginAt)}.` : ""}`,
    <>{change}{toggle(false)}</>,
  ] : [
    `${a.email} can't sign in.`,
    toggle(true),
  ];

  return (
    <Sheet label={label} name={name} title={`Login for ${s.name}`} className={className}>
      <div className="grid gap-md">
        <div className="justify-self-start"><AccountBadge account={a} /></div>
        <p className="text-ink-2">{text} This login sees only {s.name}.</p>
        <div className="flex flex-wrap items-start gap-xs">{actions}</div>
      </div>
    </Sheet>
  );
}

async function Detail({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  // canAdd: only an admin adds showrooms (migrations/0009); a supervisor edits them
  // the device dropdowns choose from the desk's device list, and can add to it
  const [c, catalog, canAdd] = await Promise.all([api<Customer>(`/customers/${id}`), api<CatalogEntry[]>("/catalog"), isAdmin()]);
  const base = `/api/customers/${c.id}`;
  const rooms = c.showrooms.map((s) => ({ value: s.id, label: s.name }));
  const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;
  const logins = c.showrooms.filter((s) => s.account).length;

  return (
    <>
      <PageHeader title={c.companyName} back={{ href: "/admin/customers", label: "Companies" }} meta={c.address}>
        {/* with no showroom yet, the page itself is the form for the first one */}
        {canAdd && c.showrooms.length > 0 && (
          <Sheet label="Add showroom" title="Add a showroom">
            <ApiForm endpoint={`${base}/showrooms`} then="refresh" className="grid gap-md" errors={roomErrors}><ShowroomFields at="new-s-" login />{save("Add showroom")}</ApiForm>
          </Sheet>
        )}
        <Sheet label="Edit details" title="Edit company details">
          <ApiForm endpoint={base} method="PATCH" then="refresh" className="grid gap-md"><CompanyFields at="edit-" v={c} />{save("Save details")}</ApiForm>
        </Sheet>
      </PageHeader>

      <div className="grid gap-md lg:grid-cols-12">
        {/* one panel per showroom, its login in its header and its devices inside it */}
        <div className="grid content-start gap-md lg:col-span-8">
          <ScrollToHash />
          {!c.showrooms.length && !canAdd && <section className="panel"><p className="text-ink-2">No showrooms yet. An admin adds the first one here.</p></section>}
          {!c.showrooms.length && canAdd && (
            <section className="panel grid gap-lg" aria-labelledby="first-room">
              <div className="grid gap-xs">
                <h2 id="first-room">Add the first showroom</h2>
                <p className="max-w-[60ch] text-ink-2">
                  Each showroom has its own login. That login sees only this showroom’s screens and tickets. Saving sends nothing: you send the invite when you’re ready.
                </p>
              </div>
              <ApiForm endpoint={`${base}/showrooms`} then="refresh" className="grid gap-md" errors={roomErrors}>
                <ShowroomFields at="first-s-" login />{save("Save showroom")}
              </ApiForm>
            </section>
          )}
          {c.showrooms.map((s) => {
            const devices = c.devices.filter((d) => d.showroomId === s.id);
            const contact = [s.contactPerson, s.contactPhone].filter(Boolean).join(", ");
            // desktop shows every action beside its row; a phone keeps one Edit button and moves the rest into its sheet,
            // so these render twice: `at` keeps field ids unique, and only one copy is ever displayed
            const addDevice = (at: string, className?: string) => (
              <Sheet label="Add device" name={`Add device to ${s.name}`} title={`Add a device to ${s.name}`} className={className}>
                <ApiForm endpoint={`${base}/devices`} then="refresh" className="grid gap-md"
                  errors={{ SERIAL_TAKEN: "A device with this serial number is already registered.", UNKNOWN_SHOWROOM: "Choose one of this company's showrooms.", ...deviceGone }}>
                  {/* only this showroom to choose; Edit moves a device to another */}
                  <DeviceFields at={at} rooms={[{ value: s.id, label: s.name }]} catalog={catalog} />{save("Add device")}
                </ApiForm>
              </Sheet>
            );
            const editRoom = (label: React.ReactNode, className: string, at: string, name?: string) => (
              <Sheet label={label} name={name} title={`Edit ${s.name}`} className={className}>
                <ApiForm endpoint={`${base}/showrooms/${s.id}`} method="PATCH" then="refresh" className="grid gap-md">
                  <ShowroomFields at={at} v={s} />{save("Save showroom")}
                </ApiForm>
              </Sheet>
            );
            const deleteRoom = (label: React.ReactNode, className: string, name?: string) => (
              <Sheet label={label} name={name} title={`Delete ${s.name}?`} className={className}>
                {/* the API refuses a showroom that still has devices, so say what to do instead of offering a button that fails */}
                {devices.length ? (
                  <p className="text-ink-2">
                    {s.name} still has {devices.length} {devices.length === 1 ? "device" : "devices"}. Move each one to another showroom with its Edit button, or remove it, then delete the showroom.
                  </p>
                ) : (
                  <>
                    <p className="mb-md text-ink-2">
                      This can’t be undone. Only a showroom with no devices and no tickets can be deleted.{s.account && ` Its login, ${s.account.email}, is deleted with it.`}
                    </p>
                    <ApiForm endpoint={`${base}/showrooms/${s.id}`} method="DELETE" then="refresh" className="grid gap-xs"
                      errors={{ IN_USE: "This showroom still has devices or tickets. Move or remove its devices first." }}>
                      <TypeToConfirm phrase={`i need to delete ${s.name}`} label="Delete showroom" />
                    </ApiForm>
                  </>
                )}
              </Sheet>
            );
            return (
              <section key={s.id} className="panel grid content-start gap-md" aria-labelledby={`room-${s.id}`}>
                {/* the showroom reads as a place (an icon tile, the display face); its devices sit apart in a well below */}
                <div className="flex items-start gap-sm">
                  <span className="grid size-xl shrink-0 place-items-center rounded-md bg-paper-2 text-ink-2" aria-hidden="true"><Store size={20} strokeWidth={1.75} /></span>
                  <div className="grid min-w-0 flex-1 gap-3xs">
                    <h2 id={`room-${s.id}`}>{s.name}</h2>
                    <p className="text-sm text-ink-2">{place(s) || "No address yet"}</p>
                    {contact && <p className="text-sm text-muted">{contact}</p>}
                    <p className="mt-2xs flex min-w-0 flex-wrap items-center gap-x-xs gap-y-3xs text-sm">
                      {s.account && <span translate="no" className="min-w-0 truncate text-ink-2">{s.account.email}</span>}
                      <AccountBadge account={s.account} />
                    </p>
                    {/* nothing goes out by itself, so the next step is in plain sight */}
                    {s.account?.state === "unsent" && (
                      <div className="mt-xs"><LoginSheet s={s} base={base} at={`l-${s.id}-send-`} label="Send invite" name={`Send invite to ${s.name}`} className="btn-quiet" /></div>
                    )}
                  </div>
                  <span className="flex shrink-0 gap-xs">
                    <span className="contents max-sm:hidden">
                      {addDevice(`new-d-${s.id}-`)}
                      <LoginSheet s={s} base={base} at={`l-${s.id}-`} label={<KeyRound {...icon} />} className="btn-quiet btn-icon" name={`Login for ${s.name}`} />
                      {editRoom(<Pencil {...icon} />, "btn-quiet btn-icon", `s-${s.id}-`, `Edit ${s.name}`)}
                      {deleteRoom(<Trash2 {...icon} />, "btn-danger btn-icon", `Delete ${s.name}`)}
                    </span>
                    {/* a phone gets one menu (an action sheet) in place of the row of buttons */}
                    <span className="contents sm:hidden">
                      <Sheet label={<EllipsisVertical {...icon} />} name={`More for ${s.name}`} title={s.name} className="btn-quiet btn-icon">
                        <div className="grid gap-xs">
                          {editRoom(<><Pencil {...icon} />Edit showroom</>, "btn-quiet justify-start", `s-${s.id}-m-`)}
                          <LoginSheet s={s} base={base} at={`l-${s.id}-m-`} label={<><KeyRound {...icon} />Login</>} className="btn-quiet justify-start" />
                          {deleteRoom(<><Trash2 {...icon} />Delete showroom</>, "btn-danger justify-start")}
                        </div>
                      </Sheet>
                    </span>
                  </span>
                </div>
                {devices.length ? (
                  <ul className="well rows py-2xs" aria-label={`Devices in ${s.name}`}>
                    {devices.map((d) => {
                      const qr = (label: React.ReactNode, className: string, name?: string) => (
                        <Sheet label={label} name={name} title={`QR label, ${d.name}`} className={className}>
                          {/* lazy: a closed sheet doesn't load it */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/devices/${d.id}/qr`} alt={`QR code for ${d.name}, ${d.serialNumber}`} width={200} height={200} loading="lazy" className="mx-auto mb-md" />
                          <p className="mb-md text-ink-2">Stick it on the device. Scanning it opens the report form for this device, after the customer signs in.</p>
                          <span className="flex flex-wrap gap-xs">
                            <a className="btn" href={`/api/devices/${d.id}/qr?format=pdf`} download>Label, PDF</a>
                            <a className="btn btn-quiet" href={`/api/devices/${d.id}/qr`} download>Code only, PNG</a>
                          </span>
                        </Sheet>
                      );
                      const remove = (label: React.ReactNode, className: string, name?: string) => (
                        <Sheet label={label} name={name} title={`Remove ${d.name}?`} className={className}>
                          <p className="mb-md text-ink-2">Only a device with no service tickets can be removed, so its history stays.</p>
                          <ApiForm endpoint={`${base}/devices/${d.id}`} method="DELETE" then="refresh"
                            errors={{ IN_USE: "This device has service tickets, so it stays for its history." }}>
                            <button type="submit" className="btn btn-danger mt-xs w-full sm:w-auto">Remove device</button>
                          </ApiForm>
                        </Sheet>
                      );
                      return (
                        // the devices list links here; ScrollToHash marks the row it opened, and only then does it widen, so hairlines line up at rest
                        <li key={d.id} id={`device-${d.id}`} className="flex flex-wrap items-center gap-x-md gap-y-xs py-sm data-here:-mx-xs data-here:rounded-md data-here:bg-raised data-here:px-xs">
                          <span className="grid min-w-0 flex-1 basis-40 gap-3xs">
                            <span className="font-semibold">{d.name}</span>
                            <span className="text-sm text-ink-2">
                              {d.model && `${d.model}, `}
                              <span translate="no" className="ref">{d.serialNumber}</span>
                            </span>
                            {d.warrantyUntil && <span className="text-sm text-muted">Warranty until {fmtDate(d.warrantyUntil)}</span>}
                          </span>
                          <span className="flex gap-xs">
                            <span className="contents max-sm:hidden">{qr(<QrCode {...icon} />, "btn-quiet btn-icon", `QR label for ${d.name}, ${d.serialNumber}`)}</span>
                            <Sheet label={<Pencil {...icon} />} name={`Edit ${d.name}, ${d.serialNumber}`} title={`Edit ${d.name}`} className="btn-quiet btn-icon">
                              <ApiForm endpoint={`${base}/devices/${d.id}`} method="PATCH" then="refresh" className="grid gap-md"
                                errors={{ SERIAL_TAKEN: "Another device already has this serial number.", ...deviceGone }}>
                                <DeviceFields at={`d-${d.id}-`} v={d} rooms={rooms} catalog={catalog} />{save("Save device")}
                              </ApiForm>
                              <div className="mt-lg flex flex-wrap gap-xs border-t border-rule pt-md sm:hidden">
                                {qr(<><QrCode {...icon} />QR label</>, "btn-quiet")}{remove("Remove device", "btn-danger")}
                              </div>
                            </Sheet>
                            <span className="contents max-sm:hidden">{remove(<Trash2 {...icon} />, "btn-danger btn-icon", `Remove ${d.name}, ${d.serialNumber}`)}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : <p className="well text-sm text-muted">No devices in this showroom yet.</p>}
                <div className="sm:hidden">{addDevice(`new-d-${s.id}-m-`, "btn-quiet w-full")}</div>
              </section>
            );
          })}
        </div>

        <div className="grid content-start gap-md lg:col-span-4">
          <Section title="Company">
            <Dl items={[
              ["Address", c.address ?? "Not given"], ["Showrooms", String(c.showrooms.length)], ["Devices", String(c.devices.length)],
              ["Logins", c.showrooms.length ? `${logins} of ${c.showrooms.length} showrooms` : "None yet"],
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
