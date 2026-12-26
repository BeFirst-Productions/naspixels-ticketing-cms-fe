import type { NextConfig } from "next";

// Scripts need 'unsafe-inline': pages are prerendered (cacheComponents), so Next's inline scripts can't carry a per-request
// nonce. Everything else is this site, plus R2 for ticket photos (uploads and views go straight to it).
const R2 = "https://*.r2.cloudflarestorage.com";
const csp = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob: ${R2}`,
  `connect-src 'self' ${R2}`, "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // the browser tests build into their own folder, so their API address never ends up in .next
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // same origin for the browser: in production the web server sends /api to the API before Next sees it (Backend/docs/HANDOVER.md)
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/:path*` }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        // `next dev` runs its code through eval, which the policy refuses; the browser tests use a production build
        ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
        // browsers ignore it over plain http, so localhost is unaffected
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        // a password reset link must not leak to another site
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
  poweredByHeader: false,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
