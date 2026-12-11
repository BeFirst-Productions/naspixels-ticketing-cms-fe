import { Missing } from "@/components/missing";

export const metadata = { title: "Not found" };

// an address outside every area: no shell here, so it stands on its own
export default function NotFound() {
  return <main className="mx-auto grid min-h-dvh max-w-[36rem] content-center p-xl"><Missing home="/" /></main>;
}
