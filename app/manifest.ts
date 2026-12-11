import type { MetadataRoute } from "next";

// Installable (SCAFFOLD §10). The colours are the light paper of the top bar; the icons are the text wordmark until the
// official logo file arrives.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "NAS Pixels service",
    short_name: "NAS Pixels",
    description: "Report and track service tickets for NAS Pixels LED panels, screens and video walls.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7faf8",
    theme_color: "#f7faf8",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
