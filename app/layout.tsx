import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardHeader } from "./components/DashboardHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Service Watch | Service health",
  description: "Review service traffic, errors and latency, and investigate sudden changes.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <DashboardHeader />
        {children}
      </body>
    </html>
  );
}
