"use client";

import React, { useState } from "react";
import { Check, Copy, RefreshCw, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatDateOnly } from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";

export default function TeamPage() {
  const { teamName, members, inviteCodePreview, regenerateInviteCode } =
    useCalyx();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(inviteCodePreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AppShell
      title="Team Members"
      subtitle={`${members.length} active builders in ${teamName}.`}
    >
      <div className="space-y-6 max-w-4xl">
        {/* Private Invite Card */}
        <Card className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <h2 className="text-xs font-semibold text-zinc-100">
                Private Workspace Invite
              </h2>
            </div>
            <p className="text-xs text-zinc-400">
              Share this invite code with trusted teammates. Validated server-side on join.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <code className="rounded-lg border border-white/10 bg-[#121217] px-3 py-1.5 font-mono text-xs text-amber-300">
              {inviteCodePreview}
            </code>
            <Button size="sm" variant="secondary" onClick={handleCopy}>
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={regenerateInviteCode}
              title="Rotate invite code"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>

        {/* Members Grid */}
        <div className="grid gap-3 sm:grid-cols-2">
          {members.map((m) => (
            <Card key={m.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: m.accentColor }}
                >
                  {m.avatarInitials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-zinc-100">
                    {m.displayName}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Joined {formatDateOnly(m.joinedAt.slice(0, 10))}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge tone={m.role === "Lead" ? "amber" : "neutral"}>
                  {m.role}
                </Badge>
                {m.fcmEnabled && <Badge tone="amber">Push On</Badge>}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
