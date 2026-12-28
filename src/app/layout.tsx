import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit } from "next/font/google";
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

const outfit = Outfit({
  variable: "--font-calyx-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "calyx — Private Hackathon Command Center",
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
      className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F8F9] text-[#0F172A] dark:bg-[#050809] dark:text-[#F1F5F9] transition-colors duration-200">
        <MotionConfig reducedMotion="user">
          <CalyxStoreProvider>{children}</CalyxStoreProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
