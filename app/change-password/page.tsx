import { decodeJwt } from "jose";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { ApiForm, PasswordInput } from "@/components/client";
import { SignOut } from "@/components/ui";

export const metadata = { title: "Change password" };

const ERRORS = {
  WRONG_PASSWORD: "That isn't your current password.",
  SAME_PASSWORD: "Choose a password different from your current one.",
  UNAUTHENTICATED: "Your session has ended. Sign in again.",
};

export default function ChangePassword() {
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-[24rem] content-center gap-xl px-[var(--gutter)] py-2xl">
      <Suspense fallback={null}><Content /></Suspense>
      <SignOut className="justify-self-center text-sm text-link">Sign out instead</SignOut>
    </main>
  );
}

async function Content() {
  // proxy.ts has already checked this token; a temporary-password sign-in isn't asked for the password it just used
  const token = (await cookies()).get("nas_at")?.value;
  const forced = !!token && decodeJwt(token).scope === "password_change";
  return (
    <>
      <header className="grid gap-xs">
        <h1>Change your password</h1>
        <p className="text-ink-2">{forced ? "On your first sign-in, set a password only you know." : "Enter your current password, then choose a new one."}</p>
      </header>
      <ApiForm className="grid gap-md" endpoint="/api/auth/change-password" then="/" errors={ERRORS}>
        {!forced && (
          <div className="field">
            <label className="label" htmlFor="current">Current password</label>
            <PasswordInput id="current" name="current" autoComplete="current-password" required data-error="Enter the password you signed in with." aria-describedby="current-help" />
            <p className="help" id="current-help" />
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="next">New password</label>
          <PasswordInput id="next" name="next" autoComplete="new-password" required minLength={10} maxLength={200} data-error="Use at least 10 characters." aria-describedby="next-help" />
          <p className="help" id="next-help">At least 10 characters.</p>
        </div>
        <div className="field">
          <label className="label" htmlFor="confirm">New password again</label>
          <PasswordInput id="confirm" autoComplete="new-password" required data-match="next" data-error="This doesn't match the new password." aria-describedby="confirm-help" />
          <p className="help" id="confirm-help" />
        </div>
        <button type="submit" className="btn btn-block">Save new password</button>
      </ApiForm>
    </>
  );
}
