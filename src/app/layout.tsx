import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ServiceWorkerRegister } from "./ServiceWorkerRegister";

/**
 * Cascadia Mono — Microsoft's OFL monospace, self-hosted so phones show the
 * same tabular digits as Windows. Downloaded from the v2404.23 release at
 * github.com/microsoft/cascadia-code (OFL-1.1 licence).
 */
const cascadiaMono = localFont({
  src: [
    { path: "../fonts/CascadiaMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/CascadiaMono-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-cascadia-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Afterburner",
  description: "Personal multi-sport training tracker",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cascadiaMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
