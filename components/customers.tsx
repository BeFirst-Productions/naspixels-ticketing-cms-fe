// The company, showroom and device fields, shared by the add-customer page and the forms on the customer page.
// `at` keeps ids unique when several of these forms share a page; `v` fills the fields for editing.
import { AddableSelect } from "@/components/client";
import type { Account, CatalogEntry, Customer, Device, Showroom } from "@/lib/api";

const EMIRATES = ["Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah"];

type Own = { id: string; label: string; help?: string; error?: string; className?: string };

export function Field({ id, label, help = "", error, className = "", ...input }: Own & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`field ${className}`}>
      <label className="label" htmlFor={id}>{label}{!input.required && <> <small>optional</small></>}</label>
      <input id={id} className="input" data-error={error} aria-describedby={`${id}-help`} {...input} />
      <p className="help" id={`${id}-help`}>{help}</p>
    </div>
  );
}

function Select({ id, label, help = "", error, className = "", children, ...select }: Own & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`field ${className}`}>
      <label className="label" htmlFor={id}>{label}{!select.required && <> <small>optional</small></>}</label>
      <select id={id} className="input" data-error={error} aria-describedby={`${id}-help`} {...select}>{children}</select>
      <p className="help" id={`${id}-help`}>{help}</p>
    </div>
  );
}

const grid = "grid gap-x-md gap-y-2xs sm:grid-cols-2";
const wide = "sm:col-span-2";

// the company is a name and an address; its people, phones and logins belong to its showrooms
export function CompanyFields({ at, v }: { at: string; v?: Pick<Customer, "companyName" | "address"> }) {
  return (
    <div className="grid gap-y-2xs">
      <Field id={`${at}company`} name="companyName" label="Company name" required maxLength={200} autoComplete="off" defaultValue={v?.companyName}
        error="Enter the company name, as it appears on the contract." />
      <Field id={`${at}address`} name="address" label="Company address" maxLength={500} autoComplete="off" defaultValue={v?.address ?? ""} />
    </div>
  );
}

// the showroom's login email: its invite goes here once the desk sends it, and that login sees only this showroom
export function LoginField({ at, name }: { at: string; name: string }) {
  return (
    <Field id={`${at}email`} name="email" label="Login email" type="email" required maxLength={254} spellCheck={false} autoComplete="off"
      error="Enter an email like name@company.ae." help={`Nothing is sent until you press Send invite. This login sees only ${name}.`} />
  );
}

// `login`: a new showroom also asks for its login email
export function ShowroomFields({ at, v, login = false }: { at: string; v?: Omit<Showroom, "account">; login?: boolean }) {
  return (
    <div className={grid}>
      <Field id={`${at}name`} name={`name`} label="Showroom name" required maxLength={200} autoComplete="off" defaultValue={v?.name}
        error="Name the showroom, like Showroom A or Mall store." className={wide} />
      <Field id={`${at}address`} name={`address`} label="Address" maxLength={500} autoComplete="off" defaultValue={v?.address ?? ""} className={wide} />
      <Field id={`${at}city`} name={`city`} label="City" maxLength={100} autoComplete="off" defaultValue={v?.city ?? ""} />
      <Select id={`${at}emirate`} name={`emirate`} label="Emirate" defaultValue={v?.emirate ?? ""}>
        <option value="">Not set</option>
        {EMIRATES.map((e) => <option key={e}>{e}</option>)}
      </Select>
      <Field id={`${at}map`} name={`mapUrl`} label="Map link" type="url" pattern="https?://.+" maxLength={500} autoComplete="off" defaultValue={v?.mapUrl ?? ""}
        error="Paste a link that starts with https://." help="Technicians open it to find the site." className={wide} />
      <Field id={`${at}person`} name={`contactPerson`} label="On-site contact" maxLength={200} autoComplete="off" defaultValue={v?.contactPerson ?? ""} />
      <Field id={`${at}tel`} name={`contactPhone`} label="Their phone" type="tel" maxLength={40} autoComplete="off" defaultValue={v?.contactPhone ?? ""} />
      {login && <div className={wide}><LoginField at={at} name="this showroom" /></div>}
    </div>
  );
}

// a fault category: a name, unique in its list
export const NAME_TAKEN = { NAME_TAKEN: "That name is already in the list." };
export function NameField({ at, v, label }: { at: string; v?: string; label: string }) {
  return <Field id={`${at}name`} name="name" label={label} required maxLength={100} autoComplete="off" defaultValue={v} error="Enter a name." />;
}

export const entryLabel = (e: Pick<CatalogEntry, "name" | "model">) => [e.name, e.model].filter(Boolean).join(", ");

// an entry in the device list (the Devices page)
export function CatalogFields({ at, v }: { at: string; v?: CatalogEntry }) {
  return (
    <div className={grid}>
      <Field id={`${at}name`} name="name" label="Device name" required maxLength={200} autoComplete="off" defaultValue={v?.name}
        error="Name the device, like Indoor LED panel." help="Customers see this name." className={wide} />
      <Field id={`${at}model`} name="model" label="Model" maxLength={100} spellCheck={false} autoComplete="off" defaultValue={v?.model ?? ""} />
      <Field id={`${at}pitch`} name="pixelPitch" label="Pixel pitch" maxLength={40} autoComplete="off" placeholder="2.5 mm…" defaultValue={v?.pixelPitch ?? ""} />
    </div>
  );
}

// a unit in a showroom: which device from the list ("+ Add new device" adds to it), and the unit's own serial, size and dates.
// `rooms` are the showrooms to choose from
export function DeviceFields({ at, v, rooms, catalog }: { at: string; v?: Device; rooms: { value: string; label: string }[]; catalog: CatalogEntry[] }) {
  return (
    <div className={grid}>
      <AddableSelect id={`${at}device`} name="catalogId" label="Device" noun="device" required placeholder="Choose a device" defaultValue={v?.catalogId ?? ""}
        options={catalog.map((e) => ({ value: e.id, label: entryLabel(e) }))} endpoint="/api/catalog" show={["name", "model"]}
        error="Choose the device, or add it to the list." help="From the Devices list." className={wide}>
        <CatalogFields at={`${at}device-new-`} />
      </AddableSelect>
      <Select id={`${at}room`} name="showroomId" label="Showroom" required defaultValue={v?.showroomId ?? (rooms.length === 1 ? rooms[0].value : "")}
        error="Choose the showroom this device is in." className={wide}>
        <option value="">Choose a showroom</option>
        {rooms.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </Select>
      <Field id={`${at}serial`} name="serialNumber" label="Serial number" required maxLength={100} spellCheck={false} autoComplete="off" defaultValue={v?.serialNumber}
        error="Enter the serial number from the device label." />
      <Field id={`${at}size`} name="size" label="Size" maxLength={40} autoComplete="off" placeholder="4 × 2.25 m…" defaultValue={v?.size ?? ""} />
      <Field id={`${at}installed`} name="installDate" label="Installed on" type="date" defaultValue={v?.installDate ?? ""} />
      <Field id={`${at}warranty`} name="warrantyUntil" label="Warranty until" type="date" defaultValue={v?.warrantyUntil ?? ""} />
    </div>
  );
}

const ACCOUNT = {
  none: ["No login", "none"], unsent: ["Invite not sent", "orange"], invited: ["Invite sent", "blue"], expired: ["Invite expired", "orange"], active: ["Active", "green"], deactivated: ["Deactivated", "grey"],
} as const;

export function AccountBadge({ account }: { account: Account }) {
  const [label, tone] = ACCOUNT[account?.state ?? "none"];
  return <span className="badge" data-tone={tone}>{label}</span>;
}
