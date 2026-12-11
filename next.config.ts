import type { NextConfig } from "next";

// one .env for the whole repo; variables already set in the shell win
try { process.loadEnvFile("../../.env"); } catch {}

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // the browser tests build into their own folder, so their API address never ends up in .next
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // same origin for the browser: in production Nginx sends /api to the API before Next sees it (SCAFFOLD §15)
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://127.0.0.1:4000"}/api/:path*` }];
  },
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
