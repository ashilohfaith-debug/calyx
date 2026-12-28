"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Trophy,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { CalyxLogo } from "@/components/ui/CalyxLogo";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { LiveClockIST } from "@/components/ui/LiveClockIST";
import { CreateTeamModal } from "@/components/modals/CreateTeamModal";
import { isSfxEnabled, playClick, setSfxEnabled } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/hackathons", label: "Hackathons", shortLabel: "Hacks", icon: Trophy },
  { href: "/calendar", label: "Calendar", shortLabel: "Calendar", icon: CalendarDays },
  { href: "/tasks", label: "Tasks", shortLabel: "Tasks", icon: CheckSquare },
  { href: "/meetings", label: "Meetings", shortLabel: "Meets", icon: Video },
  { href: "/research", label: "Research", shortLabel: "Research", icon: BookOpen },
  { href: "/notifications", label: "Notifications", shortLabel: "Alerts", icon: Bell },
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
  const router = useRouter();
  const {
    activeUsername,
    authReady,
    currentMember,
    unreadCount,
    theme,
    toggleTheme,
    logout,
    syncStatus,
    syncError,
  } = useCalyx();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSfxOn(isSfxEnabled());
      const ua = navigator.platform || navigator.userAgent || "";
      setIsMac(/mac|iphone|ipad|ipod/i.test(ua));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const toggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    setSfxEnabled(next);
    if (next) {
      playClick();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (createTeamOpen) {
          setCreateTeamOpen(false);
        }
        setMobileMenuOpen(false);
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [createTeamOpen, mobileMenuOpen]);

  useEffect(() => {
    if (authReady && !activeUsername) {
      router.replace("/onboarding");
    }
  }, [authReady, activeUsername, router]);

  if (!authReady || !activeUsername) {
    return <div className="min-h-screen bg-[#F6F8F9] dark:bg-[#050809]" />;
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const shortcutLabel = isMac ? "⌘K" : "Ctrl K";

  const syncDotClass =
    syncStatus === "live"
      ? "bg-emerald-500"
      : syncStatus === "connecting"
      ? "bg-amber-500 animate-pulse"
      : syncStatus === "error"
      ? "bg-rose-500"
      : "bg-[#526270] dark:bg-[#8FA3AD]";

  const syncLabel =
    syncStatus === "live"
      ? "Live"
      : syncStatus === "connecting"
      ? "Syncing"
      : syncStatus === "error"
      ? "Sync Error"
      : "Local";

  const syncTitle = syncError
    ? `${syncError} — Click to inspect in Settings`
    : syncStatus === "live"
    ? "Connected to Cloud Firestore (real-time)"
    : syncStatus === "connecting"
    ? "Connecting to Cloud Firestore..."
    : syncStatus === "error"
    ? "Sync error — Click to open Settings"
    : "Local mode";

  const handleLogout = () => {
    playClick();
    setMobileMenuOpen(false);
    logout();
    router.push("/onboarding");
  };

  return (
    <div className="min-h-screen bg-[#F6F8F9] text-[#0F172A] dark:bg-[#050809] dark:text-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-58 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DCE3E7] bg-[#FFFFFF] dark:border-[#182A30] dark:bg-[#0B1114]">
        <div className="flex h-14 items-center justify-between px-4 border-b border-[#DCE3E7] dark:border-[#182A30]">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <CalyxLogo />
            <span className="font-display text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] leading-none lowercase group-hover:text-[#0E7490] dark:group-hover:text-[#5BB5C0] transition-colors">
              calyx
            </span>
          </Link>
          <LiveClockIST />
        </div>

        <nav
          aria-label="Workspace navigation"
          className="flex-1 space-y-6 px-3 py-4 overflow-y-auto"
        >
          <div className="space-y-0.5">
            <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-[#526270]/80 dark:text-[#8FA3AD]/70">
              Workspace
            </p>
            {PRIMARY_NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "text-white"
                      : "text-[#526270] hover:text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9] dark:hover:bg-[#111B1F]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#0E7490] dark:bg-[#134E5E] dark:border dark:border-[#1F6A7D]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5",
                        active ? "text-white" : "text-[#526270]/80 dark:text-[#8FA3AD]/80"
                      )}
                    />
                    {item.label}
                  </span>
                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span
                      className={cn(
                        "relative z-10 rounded-full px-1.5 py-0.2 font-mono text-[10px] border",
                        active
                          ? "bg-white/15 border-white/25 text-white"
                          : "bg-[#EEF3F5] border-[#DCE3E7] text-[#0E7490] dark:bg-[#111B1F] dark:border-[#182A30] dark:text-[#5BB5C0]"
                      )}
                    >
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-0.5">
            <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-[#526270]/80 dark:text-[#8FA3AD]/70">
              Operations
            </p>
            <button
              type="button"
              onClick={() => {
                playClick();
                setCreateTeamOpen(true);
              }}
              className={cn(
                "w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                createTeamOpen
                  ? "bg-[#0E7490] text-white dark:bg-[#134E5E] dark:border dark:border-[#1F6A7D] dark:text-white"
                  : "text-[#526270] hover:text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9] dark:hover:bg-[#111B1F]"
              )}
            >
              <Plus
                className={cn(
                  "h-3.5 w-3.5",
                  createTeamOpen ? "text-white" : "text-[#0E7490] dark:text-[#5BB5C0]"
                )}
              />
              <span>Create</span>
            </button>
            {SECONDARY_NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "text-white"
                      : "text-[#526270] hover:text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9] dark:hover:bg-[#111B1F]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#0E7490] dark:bg-[#134E5E] dark:border dark:border-[#1F6A7D]"
                    />
                  )}
                  <Icon
                    className={cn(
                      "relative z-10 h-3.5 w-3.5",
                      active ? "text-white" : "text-[#526270]/80 dark:text-[#8FA3AD]/80"
                    )}
                  />
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-[#DCE3E7] dark:border-[#182A30] p-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-[#DCE3E7]/80 bg-[#F6F8F9] px-2.5 py-2 transition-colors hover:border-[#0E7490]/30 dark:border-[#182A30] dark:bg-[#111B1F]/70 dark:hover:border-[#5BB5C0]/30">
            <div
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white shadow-sm"
              style={{ backgroundColor: currentMember?.accentColor ?? "#0E7490" }}
            >
              {currentMember?.avatarInitials ?? activeUsername.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {currentMember?.displayName ?? activeUsername}
              </p>
              <p className="flex items-center gap-1.5 truncate text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                <span className="truncate">@{activeUsername}</span>
                <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", syncDotClass)} />
                <span className="shrink-0">{syncLabel}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-[#526270] transition-colors hover:bg-[#EEF3F5] hover:text-rose-600 dark:text-[#8FA3AD] dark:hover:bg-[#182A30] dark:hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-58 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 sm:gap-4 border-b border-[#DCE3E7] bg-[#FFFFFF]/90 dark:border-[#182A30] dark:bg-[#0B1114]/90 backdrop-blur-md px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setMobileMenuOpen((v) => !v);
              }}
              aria-label="Toggle navigation"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="lg:hidden rounded-lg p-1.5 text-[#526270] hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block truncate text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setPaletteOpen(true);
              }}
              aria-label={`Open Command Palette (${shortcutLabel})`}
              className="hidden sm:inline-flex items-center gap-2 h-8 rounded-lg border border-[#DCE3E7] bg-[#F6F8F9] px-2.5 text-[11px] text-[#526270] hover:border-[#0E7490]/40 hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#8FA3AD] dark:hover:border-[#5BB5C0]/50 dark:hover:bg-[#111B1F] dark:hover:text-[#F1F5F9] transition-colors cursor-pointer"
            >
              <Search className="h-3 w-3 text-[#0E7490] dark:text-[#5BB5C0]" />
              <span>Quick jump...</span>
              <kbd className="rounded border border-[#DCE3E7] bg-[#FFFFFF] px-1 py-0.2 font-mono text-[9px] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]">
                {shortcutLabel}
              </kbd>
            </button>
            {syncStatus === "error" ? (
              <Link
                href="/settings"
                title={syncTitle}
                aria-label="Sync error — open Settings to resolve"
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-300 dark:hover:bg-rose-500/20"
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", syncDotClass)} />
                <span className="hidden sm:inline">{syncLabel}</span>
              </Link>
            ) : (
              <span
                title={syncTitle}
                className={cn(
                  "hidden md:inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium",
                  syncStatus === "live"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                    : syncStatus === "connecting"
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                    : "border-[#DCE3E7] bg-[#EEF3F5] text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", syncDotClass)} />
                {syncLabel}
              </span>
            )}
            {actions}
            <button
              type="button"
              onClick={() => {
                playClick();
                setPaletteOpen(true);
              }}
              aria-label="Search workspace"
              className="flex sm:hidden h-8 w-8 items-center justify-center rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] text-[#526270] hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#5BB5C0] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
            </button>
            <button
              type="button"
              onClick={toggleSfx}
              aria-label={sfxOn ? "Mute UI sound effects" : "Unmute UI sound effects"}
              title={sfxOn ? "Mute UI sounds" : "Enable UI sounds"}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] text-[#526270] hover:bg-[#EEF3F5] hover:text-[#0F172A] hover:border-[#0E7490]/40 dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#5BB5C0] dark:hover:border-[#5BB5C0]/50 transition-colors cursor-pointer overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={sfxOn ? "sfx-on" : "sfx-off"}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex"
                >
                  {sfxOn ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] text-[#526270] hover:bg-[#EEF3F5] hover:text-[#0F172A] hover:border-[#0E7490]/40 dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#5BB5C0] dark:hover:bg-[#111B1F] dark:hover:text-[#5BB5C0] dark:hover:border-[#5BB5C0]/50 transition-colors cursor-pointer overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -65, scale: 0.5, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 65, scale: 0.5, opacity: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex"
                >
                  {theme === "dark" ? (
                    <Sun className="h-3.5 w-3.5" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
            <Link
              href="/notifications"
              aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
              className="relative hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] text-[#526270] hover:bg-[#EEF3F5] hover:text-[#0F172A] hover:border-[#0E7490]/40 dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#5BB5C0] dark:hover:border-[#5BB5C0]/50 transition-colors"
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[#0E7490] dark:bg-[#5BB5C0]" />
              )}
            </Link>
          </div>
        </header>

        {/* Mobile Secondary Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-nav-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden overflow-hidden border-b border-[#DCE3E7] bg-[#FFFFFF] dark:border-[#182A30] dark:bg-[#0B1114]"
            >
              <div className="px-4 py-3 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setMobileMenuOpen(false);
                    setCreateTeamOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#526270] hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#F1F5F9] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#0E7490] dark:text-[#5BB5C0]" />
                  <span>Create Team &amp; Deadline</span>
                </button>
                {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                        active
                          ? "bg-[#0E7490] text-white dark:bg-[#134E5E] dark:border dark:border-[#1F6A7D] dark:text-white"
                          : "text-[#526270] hover:text-[#0F172A] hover:bg-[#EEF3F5] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#F1F5F9]"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </span>
                      {item.href === "/notifications" && unreadCount > 0 && (
                        <span className="font-mono text-[10px]">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
                <div className="mt-2 pt-2 border-t border-[#DCE3E7] dark:border-[#182A30] flex items-center justify-between gap-2 px-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                      style={{ backgroundColor: currentMember?.accentColor ?? "#0E7490" }}
                    >
                      {currentMember?.avatarInitials ?? activeUsername.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {currentMember?.displayName ?? activeUsername}
                      </p>
                      <p className="flex items-center gap-1 text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                        <span className={cn("h-1.5 w-1.5 rounded-full", syncDotClass)} />
                        {syncLabel}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E7] bg-[#F6F8F9] px-2.5 py-1.5 text-[11px] font-medium text-[#526270] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD] dark:hover:border-rose-500/35 dark:hover:text-rose-300 cursor-pointer"
                  >
                    <LogOut className="h-3 w-3" />
                    Sign out
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6, scale: 0.996 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 gap-0.5 border-t border-[#DCE3E7] bg-[#FFFFFF]/95 dark:border-[#182A30] dark:bg-[#0B1114]/95 backdrop-blur-md px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        {PRIMARY_NAV.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[10px] leading-none font-medium transition-colors",
                active
                  ? "bg-[#0E7490] text-white dark:bg-[#134E5E] dark:border dark:border-[#1F6A7D] dark:text-white"
                  : "text-[#526270] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Command Palette (Ctrl+K / Cmd+K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenCreateTeam={() => setCreateTeamOpen(true)}
      />

      {/* Create Team & Deadline Modal */}
      <CreateTeamModal
        open={createTeamOpen}
        onClose={() => setCreateTeamOpen(false)}
      />
    </div>
  );
}
