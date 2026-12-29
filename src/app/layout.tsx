import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "What Works for Me", template: "%s | What Works for Me" },
  description:
    "Checks your Hevy history for the training habits that went with better lifts, and shows what your log cannot answer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
