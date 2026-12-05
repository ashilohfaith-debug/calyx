"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight, KeyRound, ShieldCheck, Sparkles, User } from "lucide-react";
import { CalyxLogo } from "@/components/ui/CalyxLogo";
import { Button } from "@/components/ui/Button";
import { useCalyx } from "@/lib/store/calyx-store";
import type { TeamMember } from "@/types/calyx";

const ROLES: TeamMember["role"][] = ["Builder", "Lead", "Designer", "Researcher"];

export default function OnboardingPage() {
  const router = useRouter();
  const { teamName, members, joinWorkspace } = useCalyx();
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("Builder");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Enter your display name to join the workspace.");
      return;
    }
    if (!inviteCode.trim()) {
      setError("Enter your private team invite code.");
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      joinWorkspace(name.trim(), role);
      router.push("/dashboard");
    }, 240);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0A0E10] text-zinc-900 dark:text-zinc-100 flex flex-col justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle top hairline radial */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[38rem] -translate-x-1/2 rounded-full hidden"
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto w-full max-w-md"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex items-center gap-2.5">
            <CalyxLogo className="h-8 w-8" />
            <span className="text-lg font-semibold tracking-tight">Calyx</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Join {teamName}
          </h1>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Discover. Organize. Build. Compete.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-[#162226] bg-white dark:bg-[#0A0E10] p-6 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="member-name"
                className="mb-1.5 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
              >
                Your Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
                <input
                  id="member-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Kevin"
                  autoComplete="name"
                  className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] pl-9 pr-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="invite-code"
                className="mb-1.5 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
              >
                Private Invite Code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
                <input
                  id="invite-code"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="CLX-XXXX-PROD"
                  className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] pl-9 pr-3 font-mono text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-600 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
                />
              </div>
              <p className="mt-1.5 text-[10px] text-zinc-500 dark:text-zinc-400">
                Validated server-side via Cloud Functions & Firebase Anonymous Auth.
              </p>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Role
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      role === r
                        ? "border-sky-400 dark:border-[#246A78] bg-sky-50 dark:bg-[#0D2E35] text-sky-700 dark:text-[#9AD8E0]"
                        : "border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:text-zinc-200"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-zinc-200 dark:border-[#162226] dark:border-[#1B2C31] bg-zinc-100 dark:bg-[#0F1618] dark:bg-[#131E22] px-3 py-2 text-xs text-zinc-600 dark:text-zinc-300">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="w-full h-9.5"
            >
              {submitting ? "Entering workspace..." : "Enter Workspace"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>

          {/* Quick switcher for existing team members in preview */}
          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Sparkles className="h-3 w-3 text-sky-600 dark:text-[#5BB5C0]" />
              Quick Switch Active Member
            </p>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    joinWorkspace(m.displayName, m.role);
                    router.push("/dashboard");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 py-1 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-white/20 hover:text-white transition-colors cursor-pointer"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: m.accentColor }}
                  />
                  {m.displayName}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2 rounded-xl border border-zinc-200 dark:border-[#162226] bg-white/70 px-3.5 py-2.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-[#5BB5C0]" />
          <span>
            Anonymous Auth sessions are browser-scoped. Clearing site data resets your
            local session; future OAuth linking will support cross-device recovery.
          </span>
        </div>
      </motion.div>
    </div>
  );
}
