// What only an Admin may use (adding companies, technicians and supervisors). This just hides it from supervisors,
// who share the desk's pages; the API refuses them too.
import { Suspense } from "react";
import { isAdmin } from "@/lib/api";

const Check = async ({ children }: { children: React.ReactNode }) => ((await isAdmin()) ? children : null);

export const AdminOnly = ({ children }: { children: React.ReactNode }) => <Suspense fallback={null}><Check>{children}</Check></Suspense>;
