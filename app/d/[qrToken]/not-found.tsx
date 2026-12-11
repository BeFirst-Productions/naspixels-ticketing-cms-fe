import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[30rem] content-center gap-md p-xl">
      <h1>This label is not for your account</h1>
      <p className="text-ink-2">The device belongs to another company, or its label was replaced. Sign in with the account of the company that owns it, or call NAS Pixels.</p>
      <Link className="btn w-fit" href="/">Go to your home page</Link>
    </main>
  );
}
