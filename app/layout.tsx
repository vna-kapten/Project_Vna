import "./globals.css";
import type { Metadata, Viewport } from "next";
import Heartbeat from "@/components/layout/Heartbeat";
import BrowserCompat from "@/components/BrowserCompat";

export const metadata: Metadata = {
  title: "Smart Lens Studio",
  description: "Studio kamera profesional berbasis AI assistif"
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body><BrowserCompat /><Heartbeat />{children}</body>
    </html>
  );
}
