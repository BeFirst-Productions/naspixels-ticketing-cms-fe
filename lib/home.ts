// Where each role starts, by the role names in the database and the access token.
export const HOME = { super_admin: "/admin", admin: "/admin", technician: "/tech/jobs", customer: "/portal/products" } as const;
export type DbRole = keyof typeof HOME;

// a same-origin path, so ?next= can't send anyone to another site
export const safeNext = (v: string | null | undefined) =>
  v && v.startsWith("/") && !v.startsWith("//") && !v.includes("\\") ? v : null;
