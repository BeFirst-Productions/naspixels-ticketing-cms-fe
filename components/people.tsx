// Technicians' and supervisors' accounts: adding one, and the sheet that manages its login. Admins only (AdminOnly, isAdmin).
import { KeyRound } from "lucide-react";
import type { Account } from "@/lib/api";
import { fmtDateTime } from "@/lib/data";
import { ApiForm, Sheet } from "./client";
import { AccountBadge, Field } from "./customers";

type StaffRole = "technician" | "supervisor";

const errors = {
  EMAIL_TAKEN: "Another login already uses this email. Use a different one.",
  MAIL_FAILED: "The email couldn't be sent, so nothing changed. Try again in a few minutes.",
  ALREADY_ACTIVE: "They've already chosen their own password. If they forgot it, they can use Forgot password on the sign-in page.",
  ACCOUNT_INACTIVE: "Reactivate the login first.",
  FORBIDDEN: "Only an admin can do this.",
};

export const tel = (phone: string) => <a href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>;

export function AddPerson({ role }: { role: StaffRole }) {
  return (
    <Sheet label={`Add ${role}`} title={`Add a ${role}`} className="">
      <ApiForm endpoint="/api/users" values={{ role }} then="refresh" errors={errors} className="grid gap-y-2xs">
        <Field id={`${role}-name`} name="fullName" label="Full name" required maxLength={200} autoComplete="off" error="Enter their name." />
        <Field id={`${role}-email`} name="email" label="Login email" type="email" required maxLength={254} spellCheck={false} autoComplete="off"
          error="Enter an email like name@company.ae." help="The invite goes here, with a temporary password." />
        <Field id={`${role}-phone`} name="phone" label="Phone" type="tel" maxLength={40} autoComplete="off" />
        <button type="submit" className="btn mt-xs w-full sm:w-fit">Add {role}</button>
      </ApiForm>
    </Sheet>
  );
}

// the lists show a login's state only when something about it needs attention
export const LoginState = ({ account }: { account: Account }) => (account?.state === "active" ? null : <AccountBadge account={account} />);

// what state a login is in, and the one or two things to do about it. `openJobs`: a technician's, which outlast their login
export function PersonLogin({ id, name, account: a, openJobs = 0 }: { id: string; name: string; account: NonNullable<Account>; openJobs?: number }) {
  const url = `/api/users/${id}`;
  const waiting = a.state === "invited" || a.state === "expired";
  return (
    <Sheet label={<KeyRound size={18} strokeWidth={1.75} aria-hidden="true" />} name={`Login for ${name}`} title={`Login for ${name}`} className="btn-quiet btn-icon">
      <div className="grid gap-md">
        <div className="justify-self-start"><AccountBadge account={a} /></div>
        <p className="text-ink-2">
          {a.state === "invited" ? `Invite sent to ${a.email}. The temporary password works until ${fmtDateTime(a.expiresAt!)}.`
            : a.state === "expired" ? `The invite to ${a.email} expired on ${fmtDateTime(a.expiresAt!)}.`
            : a.state === "active" ? `${a.email} signs in with their own password.${a.lastLoginAt ? ` Last signed in ${fmtDateTime(a.lastLoginAt)}.` : ""}`
            : `${a.email} can’t sign in. Reactivate the login to let them back in.`}
        </p>
        {waiting && (
          <ApiForm endpoint={`${url}/resend`} then="refresh" errors={errors} className="grid gap-sm">
            <p className="text-ink-2">Resending emails a new temporary password. The old one stops working.</p>
            <button type="submit" className="btn w-full sm:w-fit">Resend invite</button>
          </ApiForm>
        )}
        {a.state === "deactivated" ? (
          <ApiForm endpoint={url} method="PATCH" values={{ active: true }} then="refresh" errors={errors}>
            <button type="submit" className="btn w-full sm:w-fit">Reactivate login</button>
          </ApiForm>
        ) : (
          <ApiForm endpoint={url} method="PATCH" values={{ active: false }} then="refresh" errors={errors} className="grid gap-sm border-t border-rule pt-md">
            <p className="text-ink-2">
              {waiting ? "Wrong email? Deactivate this login, then add them again with the right one. The invite stops working."
                : "Deactivating signs them out everywhere, and they can’t sign in until you reactivate the login. Their past work stays."}
              {openJobs > 0 && ` ${openJobs === 1 ? "Their open job stays" : `Their ${openJobs} open jobs stay`} with them until the desk reassigns ${openJobs === 1 ? "it" : "them"}.`}
            </p>
            <button type="submit" className="btn btn-danger w-full sm:w-fit">Deactivate login</button>
          </ApiForm>
        )}
      </div>
    </Sheet>
  );
}
