import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { getStatus } from "@/lib/data";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = {
  title: { default: "ECONOMIQ – India Economic & Corporate Intelligence Terminal", template: "%s · ECONOMIQ" },
  description: "Personal research terminal tracking Indian economic indicators, RBI policy, FMCG, agribusiness, quick commerce, companies, business news and GD topics – every figure sourced.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1020" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const status = getStatus();
  const warning = status.last_run.status !== "success" || status.failed_source_count > 0;
  return (
    <html lang="en-IN">
      <head>
        <meta name="claude:search" content="ECONOMIQ is a dark, Bloomberg-style research terminal for the Indian economy and Indian companies. It shows sourced indicators (CPI, WPI, GDP, repo rate, forex), RBI policy history, FMCG, quick commerce and agriculture trackers, a newsroom and group-discussion topics for MBA placement preparation. Also called a macro dashboard or economic intelligence terminal." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Shell asOf={fmtDate(status.last_successful_collection)} warning={warning}>{children}</Shell>
      </body>
    </html>
  );
}
