import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/jersey-15/400.css";
import "@fontsource/libre-caslon-text/400.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./globals.css";
import { THEME_SCRIPT } from "@/lib/theme";

const DESCRIPTION = "Seven chess questions a day. The rarer your answer, the better your piece.";

export const metadata: Metadata = {
  title: { default: "Chessillion, the daily chess knowledge game", template: "%s | Chessillion" },
  description: DESCRIPTION,
  openGraph: { title: "Chessillion", description: DESCRIPTION, type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#243b2e",
  // Shrinks the page above a phone keyboard, so the answer field and Submit stay in view.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script below sets the theme before React loads, so the attribute is expected to differ.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
