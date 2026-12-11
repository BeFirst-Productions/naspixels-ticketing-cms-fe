import { redirect } from "next/navigation";

// proxy.ts sends "/" to the signed-in role's home before this renders; it only runs if the proxy is skipped
export default function Home() {
  redirect("/login");
}
