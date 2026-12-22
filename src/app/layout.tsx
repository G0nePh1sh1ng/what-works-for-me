import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Rep Ledger | Hevy Labs starter",
    template: "%s | Rep Ledger",
  },
  description:
    "A privacy-first starter for building thoughtful tools with your Hevy training data.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
