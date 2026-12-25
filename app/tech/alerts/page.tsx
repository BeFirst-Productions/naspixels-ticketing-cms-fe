import { AlertsPage } from "@/components/pages";

export const metadata = { title: "Alerts" };
export default function Page() {
  return <AlertsPage role="technician" back={{ href: "/tech/jobs", label: "Jobs", narrow: true }} />;
}
