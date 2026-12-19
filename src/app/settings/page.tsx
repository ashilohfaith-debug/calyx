"use client";

import React from "react";
import { Bell, Clock, RotateCcw, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useCalyx } from "@/lib/store/calyx-store";

export default function SettingsPage() {
  const { currentMember, toggleFcmPreference, resetDemoWorkspace } = useCalyx();

  return (
    <AppShell
      title="Settings"
      subtitle="Notifications, timezone, and session preferences."
    >
      <div className="space-y-4 max-w-2xl">
        {/* Notifications & FCM */}
        <Card className="p-5 flex items-start justify-between gap-4">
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
            onClick={toggleFcmPreference}
          >
            {currentMember?.fcmEnabled ? "Enabled" : "Enable"}
          </Button>
        </Card>

        {/* Display Timezone */}
        <Card className="p-5 flex items-center justify-between gap-4">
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
        </Card>

        {/* Anonymous Auth Notice */}
        <Card className="p-5 space-y-2">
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
        </Card>

        {/* Clear Local Workspace */}
        <Card className="p-5 flex items-center justify-between gap-4">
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
        </Card>
      </div>
    </AppShell>
  );
}
