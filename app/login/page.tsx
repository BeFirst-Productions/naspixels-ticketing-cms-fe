import Link from "next/link";
import { ApiForm } from "@/components/client";

export const metadata = { title: "Sign in" };

const ERRORS = {
  INVALID_CREDENTIALS: "That email and password don't match. Check both and try again.",
  LOCKED: "Too many wrong passwords. Try again in 15 minutes, or reset your password.",
  INVITE_EXPIRED: "Your invite has expired. Ask NAS Pixels to send a new one.",
  "Too Many Requests": "Too many attempts. Wait a minute and try again.",
};

export default function Login() {
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-[24rem] content-center gap-xl px-[var(--gutter)] py-2xl">
      <header className="grid gap-xs">
        <p translate="no" className="wordmark text-lg"><b>NAS</b> Pixels</p>
        <h1>Sign in to the service portal</h1>
        <p className="text-ink-2">Your account is created by NAS Pixels. Ask the service desk if you do not have one.</p>
      </header>
      <ApiForm className="grid gap-md" endpoint="/api/auth/login" then="/" errors={ERRORS}>
        <div className="field">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" autoComplete="username" spellCheck={false} required data-error="Enter the email NAS Pixels set up for you." aria-describedby="email-help" />
          <p className="help" id="email-help" />
        </div>
        <div className="field">
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required data-error="Enter your password." aria-describedby="password-help" />
          <p className="help" id="password-help" />
        </div>
        <button type="submit" className="btn btn-block">Sign in</button>
        <Link className="text-center text-sm text-link" href="/forgot-password">Forgot your password?</Link>
      </ApiForm>
    </main>
  );
}
