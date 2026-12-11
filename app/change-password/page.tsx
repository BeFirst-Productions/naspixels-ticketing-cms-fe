import { ApiForm } from "@/components/client";
import { SignOut } from "@/components/ui";

export const metadata = { title: "Change password" };

const ERRORS = {
  WRONG_PASSWORD: "That isn't your current password. If you just got an invite, use the temporary password from the email.",
  SAME_PASSWORD: "Choose a password different from your current one.",
  UNAUTHENTICATED: "Your session has ended. Sign in again.",
};

export default function ChangePassword() {
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-[24rem] content-center gap-xl px-[var(--gutter)] py-2xl">
      <header className="grid gap-xs">
        <h1>Change your password</h1>
        <p className="text-ink-2">On your first sign-in, set a password only you know.</p>
      </header>
      <ApiForm className="grid gap-md" endpoint="/api/auth/change-password" then="/" errors={ERRORS}>
        <div className="field">
          <label className="label" htmlFor="current">Current password</label>
          <input id="current" name="current" type="password" className="input" autoComplete="current-password" required data-error="Enter the password you signed in with." aria-describedby="current-help" />
          <p className="help" id="current-help" />
        </div>
        <div className="field">
          <label className="label" htmlFor="next">New password</label>
          <input id="next" name="next" type="password" className="input" autoComplete="new-password" required minLength={10} maxLength={200} data-error="Use at least 10 characters." aria-describedby="next-help" />
          <p className="help" id="next-help">At least 10 characters.</p>
        </div>
        <div className="field">
          <label className="label" htmlFor="confirm">New password again</label>
          <input id="confirm" type="password" className="input" autoComplete="new-password" required data-match="next" data-error="This doesn't match the new password." aria-describedby="confirm-help" />
          <p className="help" id="confirm-help" />
        </div>
        <button type="submit" className="btn btn-block">Save new password</button>
      </ApiForm>
      <SignOut className="justify-self-center text-sm text-link">Sign out instead</SignOut>
    </main>
  );
}
