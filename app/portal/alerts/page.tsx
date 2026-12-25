import { AlertsPage } from "@/components/pages";

export const metadata = { title: "Alerts" };
export default function Page() {
  return <AlertsPage role="customer" back={{ href: "/portal", label: "Home", narrow: true }} />;
}
