"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Clock,
  Cloud,
  Keyboard,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { HudFrame } from "@/components/motion/HudFrame";
import { TiltCard } from "@/components/motion/TiltCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { isSfxEnabled, playClick, setSfxEnabled } from "@/lib/sound/sfx";
import { type SyncStatus, useCalyx } from "@/lib/store/calyx-store";

const SYNC_STATUS_META: Record<
  SyncStatus,
  {
    label: string;
    description: string;
    tone: "neutral" | "amber" | "emerald" | "rose" | "sky";
    dotClass: string;
  }
> = {
  live: {
    label: "Live Cloud Sync",
    description: "Connected to Firestore with real-time snapshot listeners active.",
    tone: "emerald",
    dotClass: "bg-emerald-500 dark:bg-emerald-400",
  },
  connecting: {
    label: "Connecting",
    description: "Establishing authenticated Firestore session and listeners.",
    tone: "sky",
    dotClass: "bg-[#0E7490] dark:bg-[#5BB5C0] animate-pulse",
  },
  local: {
    label: "Local Storage",
    description: "Running in local-only persistence mode without remote Firestore sync.",
    tone: "neutral",
    dotClass: "bg-[#526270] dark:bg-[#8FA3AD]",
  },
  error: {
    label: "Sync Error",
    description: "Firestore listener reported a connection or permission issue.",
    tone: "rose",
    dotClass: "bg-rose-500 dark:bg-rose-400",
  },
};

const KEYBOARD_SHORTCUTS = [
  {
    keys: ["Ctrl", "K"],
    altKeys: ["Cmd", "K"],
    title: "Command Palette",
    description: "Quick-jump to pages, hackathons, tasks, meetings, and actions.",
  },
  {
    keys: ["ESC"],
    title: "Close Modals",
    description: "Dismiss active dialogs, forms, and the command palette.",
  },
  {
    keys: ["Enter"],
    title: "Add Member Chip",
    description: "Confirm a teammate name while creating a team & deadline.",
  },
];

export default function SettingsPage() {
  const {
    theme,
    toggleTheme,
    currentMember,
    syncStatus,
    syncError,
    toggleFcmPreference,
    resetDemoWorkspace,
  } = useCalyx();

  const [sfxEnabled, setSfxEnabledState] = useState(false);
  const [sfxHydrated, setSfxHydrated] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSfxEnabledState(isSfxEnabled());
      setSfxHydrated(true);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const handleToggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    setSfxEnabledState(next);
    if (next) {
      playClick();
    }
  };

  const handleToggleFcm = () => {
    toggleFcmPreference();
  };

  const handleSelectTheme = (next: "light" | "dark") => {
    if (next === theme) return;
    playClick();
    toggleTheme();
  };

  const disarmClear = () => {
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    setConfirmingClear(false);
  };

  const handleClearClick = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
      clearTimerRef.current = window.setTimeout(() => {
        setConfirmingClear(false);
        clearTimerRef.current = null;
      }, 5000);
      return;
    }
    disarmClear();
    resetDemoWorkspace();
  };

  const syncMeta = SYNC_STATUS_META[syncStatus];

  return (
    <AppShell
      title="Settings"
      subtitle="Appearance, audio, shortcuts, notifications, and sync diagnostics."
    >
      <div className="space-y-6 max-w-2xl">
        {/* Preferences HUD */}
        <HudFrame
          label="PREFERENCES"
          className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]"
        >
          {/* Appearance / Theme selector */}
          <div className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {theme === "dark" ? (
                  <Moon className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                ) : (
                  <Sun className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                )}
                <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Appearance Theme
                </h2>
              </div>
              <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                Switch between Precision Slate light mode and Calyx Teal dark mode.
              </p>
            </div>
            <AnimatedTabs
              layoutId="settings-theme-tab"
              value={theme}
              onChange={handleSelectTheme}
              items={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
              className="self-start sm:self-auto shrink-0"
            />
          </div>

          {/* Tactile UI Sound Effects (SFX) */}
          <div className="p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {sfxHydrated && !sfxEnabled ? (
                  <VolumeX className="h-4 w-4 text-[#526270] dark:text-[#8FA3AD]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                )}
                <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Tactile UI Sound Effects (SFX)
                </h2>
              </div>
              <p className="text-xs text-[#526270] dark:text-[#8FA3AD] leading-relaxed">
                Synthesizes subtle mechanical clicks and stamp confirmations locally
                via Web Audio API. Zero external audio assets.
              </p>
            </div>
            <Button
              size="sm"
              variant={sfxHydrated && sfxEnabled ? "primary" : "secondary"}
              onClick={handleToggleSfx}
              disabled={!sfxHydrated}
              aria-pressed={sfxEnabled}
            >
              {!sfxHydrated ? "..." : sfxEnabled ? "On" : "Muted"}
            </Button>
          </div>

          {/* Notifications & FCM */}
          <div className="p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Browser Push Notifications (FCM)
                </h2>
              </div>
              <p className="text-xs text-[#526270] dark:text-[#8FA3AD] leading-relaxed">
                In-app notifications are always active. Browser push requires OS/browser
                permission, a registered service worker, and Firebase Cloud Messaging config.
              </p>
            </div>
            <Button
              size="sm"
              variant={currentMember?.fcmEnabled ? "primary" : "secondary"}
              onClick={handleToggleFcm}
            >
              {currentMember?.fcmEnabled ? "Enabled" : "Enable"}
            </Button>
          </div>

          {/* Display Timezone */}
          <div className="p-5 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Display Timezone
                </h2>
              </div>
              <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                All timestamps and date-only deadlines are normalized to IST.
              </p>
            </div>
            <Badge tone="amber">Asia/Kolkata (UTC+5:30)</Badge>
          </div>
        </HudFrame>

        {/* Keyboard Shortcuts Reference */}
        <HudFrame
          label="SHORTCUTS"
          className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]"
        >
          <div className="p-5 pb-3.5 flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
            <div>
              <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Keyboard Shortcuts
              </h2>
              <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                Built-in power-user controls for faster workspace navigation.
              </p>
            </div>
          </div>
          {KEYBOARD_SHORTCUTS.map((shortcut) => (
            <div
              key={shortcut.title}
              className="px-5 py-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  {shortcut.title}
                </p>
                <p className="text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                  {shortcut.description}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="inline-flex items-center gap-1">
                  {shortcut.keys.map((key, idx) => (
                    <React.Fragment key={key}>
                      {idx > 0 && (
                        <span className="font-mono text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                          +
                        </span>
                      )}
                      <kbd className="rounded-md border border-[#DCE3E7] bg-[#EEF3F5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0F172A] shadow-[0_1px_0_0_rgba(15,23,42,0.06)] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#5BB5C0] dark:shadow-none">
                        {key}
                      </kbd>
                    </React.Fragment>
                  ))}
                </span>
                {shortcut.altKeys && (
                  <>
                    <span className="font-mono text-[10px] text-[#526270]/70 dark:text-[#8FA3AD]/70">
                      /
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {shortcut.altKeys.map((key, idx) => (
                        <React.Fragment key={key}>
                          {idx > 0 && (
                            <span className="font-mono text-[10px] text-[#526270] dark:text-[#8FA3AD]">
                              +
                            </span>
                          )}
                          <kbd className="rounded-md border border-[#DCE3E7] bg-[#EEF3F5] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0F172A] shadow-[0_1px_0_0_rgba(15,23,42,0.06)] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#5BB5C0] dark:shadow-none">
                            {key}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}
        </HudFrame>

        {/* Diagnostics & Sync HUD */}
        <HudFrame
          label="DIAGNOSTICS"
          className="divide-y divide-[#DCE3E7] dark:divide-[#182A30]"
        >
          {/* Live Firestore Sync Status */}
          <div className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
                  <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Firestore Sync Diagnostics
                  </h2>
                </div>
                <p className="text-xs text-[#526270] dark:text-[#8FA3AD] leading-relaxed">
                  {syncMeta.description}
                </p>
              </div>
              <Badge tone={syncMeta.tone}>
                <span className={`h-1.5 w-1.5 rounded-full ${syncMeta.dotClass}`} />
                {syncMeta.label}
              </Badge>
            </div>

            {syncError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 font-mono text-[11px] text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">
                {syncError}
              </div>
            )}
          </div>

          {/* Anonymous Auth Notice */}
          <div className="p-5 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#0E7490] dark:text-[#5BB5C0]" />
              <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Anonymous Auth Session
              </h2>
            </div>
            <p className="text-xs text-[#526270] dark:text-[#8FA3AD] leading-relaxed">
              V1 uses Firebase Anonymous Authentication behind the scenes for zero-friction
              onboarding. Your identity is bound to this browser profile. Clearing site
              storage creates a new session until future OAuth linking is enabled.
            </p>
          </div>
        </HudFrame>

        {/* Clear Local Workspace */}
        <TiltCard
          maxTilt={3}
          className={`p-5 transition-colors ${
            confirmingClear
              ? "border-rose-300 dark:border-rose-500/50"
              : ""
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Clear Local Workspace Data
              </h2>
              <p className="text-xs text-[#526270] dark:text-[#8FA3AD]">
                {confirmingClear
                  ? "Click again within 5 seconds to clear all local workspace entries from this view."
                  : "Remove all locally stored hackathons, milestones, tasks, and team entries."}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {confirmingClear && (
                <Button size="sm" variant="ghost" onClick={disarmClear}>
                  Cancel
                </Button>
              )}
              <Button size="sm" variant="danger" onClick={handleClearClick}>
                {confirmingClear ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                {confirmingClear ? "Confirm Clear?" : "Clear"}
              </Button>
            </div>
          </div>
        </TiltCard>
      </div>
    </AppShell>
  );
}
