import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "What Works for Me | Insight",
    template: "%s | What Works for Me",
  },
  description: "Personal training history analysis with lagged factors, effect sizes, confidence intervals, and clear limits.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

