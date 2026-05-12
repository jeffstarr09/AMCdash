import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "AMC Dashboard | Automotive",
  description: "Amazon Marketing Cloud dashboard for automotive agencies",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-squid text-offwhite font-sans antialiased">{children}</body>
    </html>
  );
}
