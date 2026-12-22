import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Plateau Radar | Lift trends",
    template: "%s | Plateau Radar",
  },
  description:
    "Per-lift Hevy trends with exploratory plateau, fatigue, and personal-record insights.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
