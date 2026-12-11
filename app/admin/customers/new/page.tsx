import { Onboarding } from "@/components/onboarding";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Add a customer" };

export default function NewCustomer() {
  return (
    <>
      <PageHeader title="Add a customer" back={{ href: "/admin/customers", label: "Customers" }} />
      <Onboarding />
    </>
  );
}
