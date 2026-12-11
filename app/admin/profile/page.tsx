import { ProfilePage } from "@/components/pages";
import { BACK } from "@/lib/nav";

export const metadata = { title: "Profile" };
export default function Page() {
  return <ProfilePage back={BACK.more} />;
}
