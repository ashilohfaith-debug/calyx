"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  Clock,
  Cloud,
  RotateCcw,
  ShieldAlert,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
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
    dotClass: "bg-sky-500 dark:bg-[#5BB5C0] animate-pulse",
  },
  local: {
    label: "Local Storage",
    description: "Running in local-only persistence mode without remote Firestore sync.",
    tone: "neutral",
    dotClass: "bg-zinc-400 dark:bg-zinc-500",
  },
  error: {
    label: "Sync Error",
    description: "Firestore listener reported a connection or permission issue.",
    tone: "rose",
    dotClass: "bg-rose-500 dark:bg-rose-400",
  },
};

export default function SettingsPage() {
  const {
    currentMember,
    syncStatus,
    syncError,
    toggleFcmPreference,
    resetDemoWorkspace,
  } = useCalyx();

  const [sfxEnabled, setSfxEnabledState] = useState(false);
  const [sfxHydrated, setSfxHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSfxEnabledState(isSfxEnabled());
      setSfxHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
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
    playClick();
    toggleFcmPreference();
  };

  const syncMeta = SYNC_STATUS_META[syncStatus];

  return (
    <AppShell
      title="Settings"
      subtitle="Notifications, tactile audio, timezone, and sync diagnostics."
    >
      <div className="space-y-6 max-w-2xl">
        {/* Preferences HUD */}
        <HudFrame
          label="PREFERENCES"
          className="divide-y divide-zinc-100 dark:divide-[#162226]"
        >
          {/* Tactile UI Sound Effects (SFX) */}
          <div className="p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {sfxHydrated && !sfxEnabled ? (
                  <VolumeX className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                ) : (
                  <Volume2 className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
                )}
                <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Tactile UI Sound Effects (SFX)
                </h2>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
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
                <Bell className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
                <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Browser Push Notifications (FCM)
                </h2>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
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
                <Clock className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
                <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Display Timezone
                </h2>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                All timestamps and date-only deadlines are normalized to IST.
              </p>
            </div>
            <Badge tone="amber">Asia/Kolkata (UTC+5:30)</Badge>
          </div>
        </HudFrame>

        {/* Diagnostics & Sync HUD */}
        <HudFrame
          label="DIAGNOSTICS"
          className="divide-y divide-zinc-100 dark:divide-[#162226]"
        >
          {/* Live Firestore Sync Status */}
          <div className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
                  <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Firestore Sync Diagnostics
                  </h2>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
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
              <ShieldAlert className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
              <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Anonymous Auth Session
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              V1 uses Firebase Anonymous Authentication behind the scenes for zero-friction
              onboarding. Your identity is bound to this browser profile. Clearing site
              storage creates a new session until future OAuth linking is enabled.
            </p>
          </div>
        </HudFrame>

        {/* Clear Local Workspace */}
        <TiltCard maxTilt={3} className="p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Clear Local Workspace Data
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Remove all locally stored hackathons, milestones, tasks, and team entries.
              </p>
            </div>
            <Button size="sm" variant="danger" onClick={resetDemoWorkspace}>
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </TiltCard>
      </div>
    </AppShell>
  );
}
