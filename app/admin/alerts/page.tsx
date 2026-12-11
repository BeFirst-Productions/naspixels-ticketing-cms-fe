import { AlertsPage } from "@/components/pages";
import { BACK } from "@/lib/nav";

export const metadata = { title: "Alerts" };
export default function Page() {
  return <AlertsPage role="admin" back={BACK.home} />;
}
