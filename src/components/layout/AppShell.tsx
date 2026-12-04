"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  Activity,
  Bell,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Menu,
  Settings,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { CalyxLogo } from "@/components/ui/CalyxLogo";
import { useCalyx } from "@/lib/store/calyx-store";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/hackathons", label: "Hackathons", icon: Trophy },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const SECONDARY_NAV = [
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { teamName, currentMember, unreadCount } = useCalyx();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-58 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#222226] bg-[#0B0B0F]">
        <div className="flex h-14 items-center justify-between px-4 border-b border-[#222226]">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <CalyxLogo />
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-zinc-100 leading-none">
                Calyx
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-zinc-500 leading-none">
                {teamName}
              </span>
            </div>
          </Link>
          <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
            IST
          </span>
        </div>

        <nav className="flex-1 space-y-6 px-3 py-4 overflow-y-auto">
          <div className="space-y-0.5">
            <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Workspace
            </p>
            {PRIMARY_NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "text-zinc-100"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.035]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg border border-white/[0.08] bg-[#14141B]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5",
                        active ? "text-amber-400" : "text-zinc-500"
                      )}
                    />
                    {item.label}
                  </span>
                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span className="relative z-10 rounded-full bg-amber-500/20 border border-amber-500/30 px-1.5 py-0.2 font-mono text-[10px] text-amber-300">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-0.5">
            <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              Operations
            </p>
            {SECONDARY_NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "text-zinc-100"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.035]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg border border-white/[0.08] bg-[#14141B]"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-3.5 w-3.5",
                      active ? "text-amber-400" : "text-zinc-500"
                    )}
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-[#222226] p-3">
          <Link
            href="/onboarding"
            className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.04]"
          >
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
              style={{ backgroundColor: currentMember?.accentColor ?? "#F59E0B" }}
            >
              {currentMember?.avatarInitials ?? "CX"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-zinc-200">
                {currentMember?.displayName ?? "Guest"}
              </p>
              <p className="truncate text-[10px] text-zinc-500">
                {currentMember?.role ?? "Join Workspace"} · Switch
              </p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-58 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#222226] bg-[#0A0A0B]/85 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="lg:hidden rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight text-zinc-100">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block truncate text-[11px] text-zinc-400">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {actions}
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121217] text-zinc-400 hover:text-zinc-100 hover:border-white/15 transition-colors"
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-amber-400" />
              )}
            </Link>
          </div>
        </header>

        {/* Mobile Secondary Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-white/[0.08] bg-[#111113] px-4 py-3 space-y-1">
            {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium",
                    active
                      ? "bg-[#18181F] text-zinc-100"
                      : "text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </span>
                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span className="font-mono text-[10px] text-amber-300">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-white/[0.08] bg-[#0A0A0B]/95 backdrop-blur-md px-2 py-1.5"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] font-medium transition-colors",
                active ? "text-amber-300" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {item.href === "/notifications" && unreadCount > 0 && (
                <span className="absolute top-1 right-2 h-1.5 w-1.5 rounded-full bg-amber-400" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
