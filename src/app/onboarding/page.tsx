"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, KeyRound, ShieldAlert, User } from "lucide-react";
import { CalyxLogo } from "@/components/ui/CalyxLogo";
import { Button } from "@/components/ui/Button";
import { LOCAL_TEAM_ACCOUNTS } from "@/lib/auth/local-accounts";
import { useCalyx } from "@/lib/store/calyx-store";

export default function OnboardingPage() {
  const router = useRouter();
  const { activeUsername, authReady, loginWithPassword } = useCalyx();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authReady && activeUsername) {
      router.replace("/dashboard");
    }
  }, [authReady, activeUsername, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = loginWithPassword(username, password);
    if (!result.ok) {
      setError(result.error ?? "Invalid credentials.");
      setSubmitting(false);
      return;
    }
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#050708] text-zinc-900 dark:text-zinc-100 flex flex-col justify-center px-4 py-12 relative overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="relative mx-auto w-full max-w-sm"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex items-center gap-2.5">
            <CalyxLogo className="h-8 w-8" />
            <span className="font-display text-2xl font-bold tracking-tight lowercase text-sky-500 dark:text-[#5BB5C0]">
              calyx
            </span>
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Sign in to your workspace
          </h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Each username saves its own progress automatically.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-[#1E333A] bg-white dark:bg-[#090E10] shadow-xl">
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#5BB5C0] to-transparent opacity-80" />

          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  <User className="h-3 w-3 text-[#5BB5C0]" />
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  autoComplete="username"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 text-xs text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-[#5BB5C0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5BB5C0]/20 dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#5BB5C0]/80 dark:focus:bg-[#101A1E] dark:focus:ring-[#5BB5C0]/15"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  <KeyRound className="h-3 w-3 text-[#5BB5C0]" />
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 text-xs text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-[#5BB5C0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5BB5C0]/20 dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-[#5BB5C0]/80 dark:focus:bg-[#101A1E] dark:focus:ring-[#5BB5C0]/15"
                />
              </div>

              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-500 dark:text-rose-300"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="w-full h-10"
              >
                {submitting ? "Signing in..." : "Sign In"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </form>

            {/* Quick fill for the 3 local accounts */}
            <div className="mt-5 border-t border-zinc-200 dark:border-[#1B2C31] pt-4">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Team Accounts
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {LOCAL_TEAM_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => {
                      setUsername(acc.username);
                      setError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      username.trim().toLowerCase() === acc.username
                        ? "border-[#5BB5C0]/60 bg-[#5BB5C0]/15 text-[#0284C7] dark:text-[#A5DCE3]"
                        : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-300 dark:hover:border-[#2C4750]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: acc.color }}
                    />
                    {acc.displayName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-zinc-200 dark:border-[#162226] bg-white/80 dark:bg-[#090E10] px-3.5 py-2.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>
            Temporary local preview login (browser-saved per username). Replace
            with server-side authentication before public deployment.
          </span>
        </div>
      </motion.div>
    </div>
  );
}
