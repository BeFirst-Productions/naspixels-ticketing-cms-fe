import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[30rem] content-center gap-md p-xl">
      <h1>This label is not for your login</h1>
      <p className="text-ink-2">The device is at another showroom, or its label was replaced. Each showroom has its own login: sign in with the login of the showroom that has it, or call NAS Pixels.</p>
      <Link className="btn w-fit" href="/">Go to your home page</Link>
    </main>
  );
}
