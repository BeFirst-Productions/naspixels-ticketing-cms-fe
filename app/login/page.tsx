import Image from "next/image";
import Link from "next/link";
import { ApiForm, PasswordInput } from "@/components/client";
import technician from "./technician.webp";

export const metadata = { title: "Sign in" };

const ERRORS = {
  EMAIL_NOT_FOUND: "Email address not found. Please check your email and try again, or contact your administrator for assistance.",
  WRONG_PASSWORD: "Incorrect password. Please check your password and try again.",
  ACCOUNT_DEACTIVATED: "This account has been deactivated. Ask the service desk to turn it back on.",
  LOCKED: "Too many wrong passwords. Try again in 15 minutes, or reset your password.",
  INVITE_EXPIRED: "Your invite has expired. Ask NAS Pixels to send a new one.",
  "Too Many Requests": "Too many attempts. Wait a minute and try again.",
};

export default function Login() {
  return (
    <main id="main" className="grid min-h-dvh md:grid-cols-2">
      {/* lazy, the default: a phone hides the photo and so never downloads it. 80vh: a tall half scales the 4:5 photo by its height */}
      <div className="relative my-md ml-md hidden overflow-hidden rounded-xl md:block">
        <Image src={technician} alt="" fill sizes="max(50vw, 80vh)" placeholder="blur" fetchPriority="high" className="object-cover" />
      </div>
      <div className="mx-auto grid w-full max-w-[24rem] content-center gap-xl px-[var(--gutter)] py-2xl">
        <header className="grid gap-xs">
          <p translate="no" className="wordmark text-lg"><b>NAS</b> Pixels</p>
          <h1>Sign in to the service portal</h1>
          <p className="text-ink-2">Your account is created by NAS Pixels. Ask the service desk if you do not have one.</p>
        </header>
        {/* the link sits outside the form, so a sign-in error shows right under the button */}
        <div className="grid gap-md">
          <ApiForm className="grid gap-md" endpoint="/api/auth/login" then="/" errors={ERRORS}>
            <div className="field">
              <label className="label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" className="input" autoComplete="username" spellCheck={false} required data-error="Enter the email NAS Pixels set up for you." aria-describedby="email-help" />
              <p className="help" id="email-help" />
            </div>
            <div className="field">
              <label className="label" htmlFor="password">Password</label>
              <PasswordInput id="password" name="password" autoComplete="current-password" required data-error="Enter your password." aria-describedby="password-help" />
              <p className="help" id="password-help" />
            </div>
            <button type="submit" className="btn btn-block">Sign in</button>
          </ApiForm>
          <Link className="text-center text-sm text-link" href="/forgot-password">Forgot your password?</Link>
        </div>
      </div>
    </main>
  );
}
