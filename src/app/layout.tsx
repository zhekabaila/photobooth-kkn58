import type { Metadata } from "next";
import { EVENT } from "@/config/event";
import { bodyFont, displayFont } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: `${EVENT.short} Photobooth`,
  description: `Photo strip ${EVENT.group} untuk ${EVENT.occasion} di ${EVENT.school}.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
