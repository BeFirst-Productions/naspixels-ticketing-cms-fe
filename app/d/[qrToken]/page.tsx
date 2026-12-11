// A scanned QR label (SCAFFOLD §11). Its owner goes to the report form for that device, staff to the device on its customer's
// page. Signed out, the proxy sends them to sign in first, then back here.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";

export const metadata = { title: "Report a problem" };

async function Scan({ params }: PageProps<"/d/[qrToken]">): Promise<React.ReactNode> {
  const { qrToken } = await params;
  // a device this account may not see answers 404, which shows ./not-found.tsx
  const [me, d] = await Promise.all([
    api<{ role: string }>("/me"),
    api<{ id: string; customerId: string }>(`/qr/${encodeURIComponent(qrToken)}`),
  ]);
  if (me.role === "customer") redirect(`/portal/products/${d.id}/report`);
  if (me.role === "admin" || me.role === "super_admin") redirect(`/admin/customers/${d.customerId}#device-${d.id}`);
  return redirect("/tech/jobs");
}

export default function Page(props: PageProps<"/d/[qrToken]">) {
  return <Suspense fallback={<p className="p-xl text-ink-2">Opening the device…</p>}><Scan {...props} /></Suspense>;
}
