"use client";

import React from "react";
import { Activity as ActivityIcon, Shield } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRelativeTime } from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";

export default function ActivityPage() {
  const { activities, members, nowMs } = useCalyx();

  return (
    <AppShell
      title="Team Activity"
      subtitle="Chronological log of trusted workspace operations."
    >
      <div className="space-y-4 max-w-3xl">
        <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#111113] px-3.5 py-2.5 text-[11px] text-zinc-400">
          <Shield className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>
            In production, activity events are written exclusively by Cloud Functions
            and cannot be fabricated by clients.
          </span>
        </div>

        {activities.length === 0 ? (
          <EmptyState
            icon={ActivityIcon}
            title="No activity yet"
            description="Team actions on hackathons, milestones, and tasks will appear here."
          />
        ) : (
          <Card className="divide-y divide-white/[0.06]">
            {activities.map((item) => {
              const actor = members.find((m) => m.id === item.actorId);
              return (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 p-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                      style={{
                        backgroundColor: actor?.accentColor ?? "#F59E0B",
                      }}
                    >
                      {actor?.avatarInitials ?? item.actorName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs text-zinc-200 leading-relaxed">
                        <span className="font-semibold text-zinc-100">
                          {item.actorName}
                        </span>{" "}
                        · {item.summary}
                      </p>
                      <div className="flex items-center gap-2">
                        <Badge tone="neutral">
                          {item.actionType.replace("_", " ")}
                        </Badge>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {formatRelativeTime(item.createdAt, nowMs)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
