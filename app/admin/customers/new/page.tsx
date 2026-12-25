import { ApiForm } from "@/components/client";
import { CompanyFields } from "@/components/customers";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Add a company" };

// just the company: Save opens its page, which asks for the first showroom and its login
export default function NewCustomer() {
  return (
    <>
      <PageHeader title="Add a company" back={{ href: "/admin/customers", label: "Companies" }} />
      <ApiForm endpoint="/api/customers" then="/admin/customers/:id" className="panel grid max-w-[36rem] gap-lg">
        <p className="text-ink-2">The company first. Its showrooms, each with its own login, come next on its page.</p>
        <CompanyFields at="c-" />
        <button type="submit" className="btn w-full sm:w-fit">Save</button>
      </ApiForm>
    </>
  );
}
