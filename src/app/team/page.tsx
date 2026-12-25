"use client";

import React, { useState } from "react";
import { Calendar, Check, Copy, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HudFrame } from "@/components/motion/HudFrame";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDateOnly } from "@/lib/dates/ist";
import { playClick } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";

export default function TeamPage() {
  const { teamName, teams, members, inviteCodePreview, regenerateInviteCode } =
    useCalyx();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    playClick();
    navigator.clipboard?.writeText(inviteCodePreview);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRotate = () => {
    playClick();
    regenerateInviteCode();
  };

  return (
    <AppShell
      title="Team Members"
      subtitle={`${members.length} active builders in ${teamName}.`}
    >
      <div className="space-y-6 max-w-4xl">
        {/* Created Teams & Deadlines */}
        {teams && teams.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Teams &amp; Deadlines
            </h2>
            <StaggerGrid className="grid gap-3 sm:grid-cols-2">
              {teams.map((t) => (
                <StaggerItem key={t.id}>
                  <TiltCard className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0] shrink-0" />
                        <h3 className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {t.name}
                        </h3>
                      </div>
                      <Badge tone="sky">
                        <Calendar className="h-3 w-3" />
                        {formatDateOnly(t.deadlineDate)}
                      </Badge>
                    </div>
                    <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Deadline: {t.deadlineTitle}
                    </p>
                    {t.description && (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {t.description}
                      </p>
                    )}
                    {t.members.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {t.members.map((m, idx) => (
                          <Badge key={idx} tone="neutral">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </TiltCard>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        )}

        {/* Private Invite Card */}
        <HudFrame
          label="ACCESS GATE"
          className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-[#5BB5C0]" />
              <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Private Workspace Invite
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Share this invite code with trusted teammates. Validated server-side on join.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <code className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-mono text-xs text-zinc-900 dark:border-[#1B2C31] dark:bg-[#0D1518] dark:text-[#9AD8E0]">
              {inviteCodePreview}
            </code>
            <Button size="sm" variant="secondary" onClick={handleCopy}>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleRotate}
              title="Rotate invite code"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </HudFrame>

        {/* Members Grid */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Workspace Roster
          </h2>
          <StaggerGrid className="grid gap-3 sm:grid-cols-2">
            {members.map((m) => (
              <StaggerItem key={m.id}>
                <TiltCard className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ring-2 ring-white dark:ring-[#0A0E10]"
                      style={{ backgroundColor: m.accentColor }}
                    >
                      {m.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {m.displayName}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Joined {formatDateOnly(m.joinedAt.slice(0, 10))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge tone={m.role === "Lead" ? "sky" : "neutral"}>
                      {m.role}
                    </Badge>
                    {m.fcmEnabled && <Badge tone="emerald">Push On</Badge>}
                  </div>
                </TiltCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      </div>
    </AppShell>
  );
}
