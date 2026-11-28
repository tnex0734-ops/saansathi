import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SaansathiProvider } from "@/components/providers/saansathi-provider";
import { AppShell } from "@/components/app-shell/app-shell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Saansathi — Family & Community Air-Action Planner",
  description:
    "Turn local air-quality context and household routines into practical, evidence-linked daily decisions.",
  applicationName: "Saansathi",
  icons: {
    icon: "/brand/saansathi-mark.svg",
    apple: "/brand/saansathi-mark.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#1f5b50",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <SaansathiProvider>
          <AppShell>{children}</AppShell>
        </SaansathiProvider>
      </body>
    </html>
  );
}
