import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Smart Lens Studio",
  description: "Studio kamera profesional berbasis AI assistif"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
