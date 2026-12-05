import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import { ServiceWorkerRegister } from "@/components/pwa/sw-register";
import { Toaster } from "@/components/ui/sonner";
import { appUrl } from "@/lib/env";

import "./globals.css";

// latin-ext je potreban za č, ć, š, ž, đ
// Italic se koristi za slogan na početnoj.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: {
    default: "Kombiko – kombi prevoz i selidbe",
    template: "%s | Kombiko",
  },
  description:
    "Kombiko spaja klijente i prevoznike sa kombijima. Pošaljite upit, dobijte okvirnu cenu odmah i ponude firmi emailom.",
  applicationName: "Kombiko",
  appleWebApp: { capable: true, title: "Kombiko", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B2D6B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sr" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <Toaster />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
