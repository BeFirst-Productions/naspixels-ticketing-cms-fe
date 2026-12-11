import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Poppins } from "next/font/google";
import { ServiceWorker } from "@/components/install";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: "600" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: { default: "NAS Pixels service portal", template: "%s | NAS Pixels service" },
  description: "Report and track service tickets for NAS Pixels LED panels, screens and video walls.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8faf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0e100f" },
  ],
};

// read the saved mode before first paint so the page never flashes the wrong one
const modeScript = `try{var m=localStorage.getItem("mode");if(m)document.documentElement.dataset.mode=m}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${inter.variable} ${poppins.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: modeScript }} />
      </head>
      <body>{children}<ServiceWorker /></body>
    </html>
  );
}
