// Route gating (SCAFFOLD §1, layer 1). This only decides which pages to show: the API and Postgres RLS enforce access again.
import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";
import { HOME, type DbRole } from "@/lib/home";

const PUBLIC = ["/login", "/forgot-password", "/reset-password", "/unavailable"];
// the first matching prefix decides who may open a page; pages outside these areas need only a signed-in user
const AREAS: [string, DbRole[]][] = [
  ["/admin/customers/new", ["admin"]],
  ["/admin/supervisors", ["admin"]],
  ["/admin/notifications", ["admin"]],
  ["/admin/settings", ["admin"]],
  ["/admin/audit", ["admin"]],
  ["/admin", ["admin", "supervisor"]],
  ["/tech", ["technician"]],
  ["/portal", ["customer"]],
];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);
const go = (req: NextRequest, path: string) => NextResponse.redirect(new URL(path, req.url));

async function claims(token: string | undefined) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Set JWT_SECRET for the web app (the same value as the API's).");
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
    return { role: payload.role as DbRole, scope: payload.scope as "full" | "password_change" };
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const me = await claims(req.cookies.get("nas_at")?.value);

  if (PUBLIC.some((p) => under(pathname, p)) || (process.env.NODE_ENV !== "production" && pathname === "/kitchen-sink")) {
    return me?.scope === "full" && pathname === "/login" ? go(req, HOME[me.role]) : NextResponse.next();
  }
  // no valid access token: the API tries the refresh cookie (only sent to /api/auth) and comes back, or goes to /login
  if (!me) return go(req, `/api/auth/refresh?next=${encodeURIComponent(pathname + search)}`);
  // a temporary password opens nothing but the change-password page
  if (me.scope !== "full") return pathname === "/change-password" ? NextResponse.next() : go(req, "/change-password");
  if (pathname === "/") return go(req, HOME[me.role]);
  const area = AREAS.find(([prefix]) => under(pathname, prefix));
  if (area && !area[1].includes(me.role)) return go(req, HOME[me.role]);
  return NextResponse.next();
}

export const config = {
  // files, the service worker (sw.js) and offline.html included, open signed out too
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|ico|txt|xml|webmanifest|js|html)$).*)"],
};
