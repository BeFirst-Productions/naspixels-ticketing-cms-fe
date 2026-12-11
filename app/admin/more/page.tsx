import Link from "next/link";
import { ChevronRight, LogOut, User } from "lucide-react";
import { NAV } from "@/lib/nav";
import { PageHeader, SignOut } from "@/components/ui";

export const metadata = { title: "More" };

export default function More() {
  const items = [...NAV.admin.items.slice(3), { href: "/admin/profile", label: "Profile", icon: User }];
  return (
    <>
      <PageHeader title="More" />
      <ul className="rows max-w-[40rem]">
        {items.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link className="row-link" href={href}>
              <Icon size={20} strokeWidth={1.75} className="text-muted" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <ChevronRight size={18} strokeWidth={1.75} className="text-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
        <li>
          <SignOut className="row-link w-full text-left">
            <LogOut size={20} strokeWidth={1.75} className="text-muted" aria-hidden="true" />
            <span className="flex-1">Sign out</span>
          </SignOut>
        </li>
      </ul>
    </>
  );
}
