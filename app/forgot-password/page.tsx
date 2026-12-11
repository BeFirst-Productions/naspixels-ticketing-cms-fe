import Link from "next/link";
import { ApiForm } from "@/components/client";

export const metadata = { title: "Reset your password" };

export default function ForgotPassword() {
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-[24rem] content-center gap-xl px-[var(--gutter)] py-2xl">
      <header className="grid gap-xs">
        <h1>Reset your password</h1>
        <p className="text-ink-2">Enter the email you sign in with. We’ll send a link that works for 30 minutes.</p>
      </header>
      <ApiForm className="grid gap-md" endpoint="/api/auth/forgot-password" errors={{ "Too Many Requests": "Too many requests. Wait 15 minutes and try again." }}
        then="If an account uses that email, the reset link is on its way. Check your inbox and spam folder.">
        <div className="field">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" autoComplete="username" spellCheck={false} required data-error="Enter the email you sign in with." aria-describedby="email-help" />
          <p className="help" id="email-help" />
        </div>
        <button type="submit" className="btn btn-block">Send reset link</button>
        <Link className="text-center text-sm text-link" href="/login">Back to sign in</Link>
      </ApiForm>
    </main>
  );
}
