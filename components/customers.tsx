// The customer, showroom and device fields, shared by the 3-step form and the sheets on the customer page.
// `at` keeps ids unique when several of these forms share a page; `prefix` names a row of a list ("showrooms.0.");
// `v` fills the fields for editing.
import type { Account, Customer, Device, DeviceKind, Showroom } from "@/lib/api";

export const KINDS: Record<DeviceKind, string> = {
  indoor_panel: "Indoor LED panel", outdoor_screen: "Outdoor LED screen", cob_video_wall: "COB video wall", kiosk: "Interactive kiosk", other: "Other LED device",
};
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

export function CompanyFields({ at, v }: { at: string; v?: Pick<Customer, "companyName" | "contactName" | "email" | "phone" | "address"> }) {
  return (
    <div className={grid}>
      <Field id={`${at}company`} name="companyName" label="Company name" required maxLength={200} autoComplete="off" defaultValue={v?.companyName}
        error="Enter the company name, as it appears on the contract." className={wide} />
      <Field id={`${at}contact`} name="contactName" label="Contact name" maxLength={200} autoComplete="off" defaultValue={v?.contactName ?? ""} />
      <Field id={`${at}phone`} name="phone" label="Phone" type="tel" maxLength={40} autoComplete="off" defaultValue={v?.phone ?? ""} />
      <Field id={`${at}email`} name="email" label="Email" type="email" required maxLength={254} spellCheck={false} autoComplete="off" defaultValue={v?.email}
        error="Enter an email like name@company.ae." help="Their service portal invite goes here." className={wide} />
      <Field id={`${at}address`} name="address" label="Office address" maxLength={500} autoComplete="off" defaultValue={v?.address ?? ""} className={wide} />
    </div>
  );
}

export function ShowroomFields({ at, prefix = "", v }: { at: string; prefix?: string; v?: Showroom }) {
  return (
    <div className={grid}>
      <Field id={`${at}name`} name={`${prefix}name`} label="Showroom name" required maxLength={200} autoComplete="off" defaultValue={v?.name}
        error="Name the showroom, like Showroom A or Mall store." className={wide} />
      <Field id={`${at}address`} name={`${prefix}address`} label="Address" maxLength={500} autoComplete="off" defaultValue={v?.address ?? ""} className={wide} />
      <Field id={`${at}city`} name={`${prefix}city`} label="City" maxLength={100} autoComplete="off" defaultValue={v?.city ?? ""} />
      <Select id={`${at}emirate`} name={`${prefix}emirate`} label="Emirate" defaultValue={v?.emirate ?? ""}>
        <option value="">Not set</option>
        {EMIRATES.map((e) => <option key={e}>{e}</option>)}
      </Select>
      <Field id={`${at}map`} name={`${prefix}mapUrl`} label="Map link" type="url" pattern="https?://.+" maxLength={500} autoComplete="off" defaultValue={v?.mapUrl ?? ""}
        error="Paste a link that starts with https://." help="Technicians open it to find the site." className={wide} />
      <Field id={`${at}person`} name={`${prefix}contactPerson`} label="On-site contact" maxLength={200} autoComplete="off" defaultValue={v?.contactPerson ?? ""} />
      <Field id={`${at}tel`} name={`${prefix}contactPhone`} label="Their phone" type="tel" maxLength={40} autoComplete="off" defaultValue={v?.contactPhone ?? ""} />
    </div>
  );
}

// `rooms` are the showrooms to choose from; the 3-step form sends its own keys as "showroom", the customer page ids as "showroomId"
export function DeviceFields({ at, prefix = "", v, rooms, roomField = "showroomId" }: {
  at: string; prefix?: string; v?: Device; rooms: { value: string; label: string }[]; roomField?: string;
}) {
  return (
    <div className={grid}>
      <Select id={`${at}room`} name={`${prefix}${roomField}`} label="Showroom" required defaultValue={v?.showroomId ?? (rooms.length === 1 ? rooms[0].value : "")}
        error="Choose the showroom this device is in.">
        <option value="">Choose a showroom</option>
        {rooms.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </Select>
      <Select id={`${at}kind`} name={`${prefix}category`} label="Kind of device" required defaultValue={v?.category ?? ""} error="Choose the kind of device.">
        <option value="" disabled>Choose one</option>
        {Object.entries(KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </Select>
      <Field id={`${at}serial`} name={`${prefix}serialNumber`} label="Serial number" required maxLength={100} spellCheck={false} autoComplete="off" defaultValue={v?.serialNumber}
        error="Enter the serial number from the device label." />
      <Field id={`${at}model`} name={`${prefix}model`} label="Model" maxLength={100} spellCheck={false} autoComplete="off" defaultValue={v?.model ?? ""} />
      <Field id={`${at}name`} name={`${prefix}name`} label="Name the customer sees" maxLength={200} autoComplete="off" defaultValue={v?.name ?? ""}
        help="Left empty, it's the kind of device." className={wide} />
      <Field id={`${at}pitch`} name={`${prefix}pixelPitch`} label="Pixel pitch" maxLength={40} autoComplete="off" placeholder="2.5 mm…" defaultValue={v?.pixelPitch ?? ""} />
      <Field id={`${at}size`} name={`${prefix}size`} label="Size" maxLength={40} autoComplete="off" placeholder="4 × 2.25 m…" defaultValue={v?.size ?? ""} />
      <Field id={`${at}installed`} name={`${prefix}installDate`} label="Installed on" type="date" defaultValue={v?.installDate ?? ""} />
      <Field id={`${at}warranty`} name={`${prefix}warrantyUntil`} label="Warranty until" type="date" defaultValue={v?.warrantyUntil ?? ""} />
    </div>
  );
}

const ACCOUNT = {
  none: ["No account", "none"], invited: ["Invite sent", "blue"], expired: ["Invite expired", "orange"], active: ["Active", "green"], deactivated: ["Deactivated", "grey"],
} as const;

export function AccountBadge({ account }: { account: Account }) {
  const [label, tone] = ACCOUNT[account?.state ?? "none"];
  return <span className="badge" data-tone={tone}>{label}</span>;
}
