import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "What Works for Me", template: "%s | What Works for Me" },
  description:
    "Finds which training choices actually moved your lifts, from your own Hevy history, and says plainly what it cannot tell.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
