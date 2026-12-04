import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MotionConfig } from "motion/react";
import { CalyxStoreProvider } from "@/lib/store/calyx-store";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Calyx — Private Hackathon Command Center",
  description: "Discover. Organize. Build. Compete. Stay organized and never miss a deadline.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#0A0A0B] text-zinc-100">
        <MotionConfig reducedMotion="user">
          <CalyxStoreProvider>{children}</CalyxStoreProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
