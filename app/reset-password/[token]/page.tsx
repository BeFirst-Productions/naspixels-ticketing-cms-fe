import Link from "next/link";
import { ApiForm } from "@/components/client";

export const metadata = { title: "Set a new password" };

// The token is read from the URL when the form is sent, so this page renders the same for every link.
export default function ResetPassword() {
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-[24rem] content-center gap-xl px-[var(--gutter)] py-2xl">
      <header className="grid gap-xs">
        <h1>Set a new password</h1>
        <p className="text-ink-2">This signs you out everywhere else.</p>
      </header>
      <ApiForm className="grid gap-md" endpoint="/api/auth/reset-password" tokenFromPath then="Your new password is set. Sign in with it now."
        errors={{ INVALID_TOKEN: "This link has expired or was already used. Ask for a new one." }}>
        <div className="field">
          <label className="label" htmlFor="password">New password</label>
          <input id="password" name="password" type="password" className="input" autoComplete="new-password" required minLength={10} maxLength={200} data-error="Use at least 10 characters." aria-describedby="password-help" />
          <p className="help" id="password-help">At least 10 characters.</p>
        </div>
        <div className="field">
          <label className="label" htmlFor="confirm">New password again</label>
          <input id="confirm" type="password" className="input" autoComplete="new-password" required data-match="password" data-error="This doesn't match the new password." aria-describedby="confirm-help" />
          <p className="help" id="confirm-help" />
        </div>
        <button type="submit" className="btn btn-block">Save new password</button>
        <Link className="text-center text-sm text-link" href="/login">Back to sign in</Link>
      </ApiForm>
    </main>
  );
}
