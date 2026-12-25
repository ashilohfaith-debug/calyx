"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, KeyRound, ShieldCheck, User } from "lucide-react";
import { CalyxLogo } from "@/components/ui/CalyxLogo";
import { Button } from "@/components/ui/Button";
import { BlurText } from "@/components/motion/BlurText";
import { BorderBeam } from "@/components/motion/BorderBeam";
import { DotPattern } from "@/components/motion/DotPattern";
import { Magnetic } from "@/components/motion/Magnetic";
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
      {/* Architectural Dot Grid + Subtle Top Ambient Cyan Glow */}
      <DotPattern className="text-zinc-300/75 dark:text-[#1D353C]/55" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-[#5BB5C0]/12 dark:bg-[#5BB5C0]/10 blur-[120px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="relative z-10 mx-auto w-full max-w-[400px]"
      >
        {/* Brand & Kinetic Headline */}
        <div className="mb-8 flex flex-col items-center text-center">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 22 }}
            className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-zinc-200 bg-white/90 px-3.5 py-1.5 shadow-sm backdrop-blur-md dark:border-[#1E333A] dark:bg-[#0A0E10]/90"
          >
            <CalyxLogo className="h-5 w-5" />
            <span className="font-display text-base font-bold tracking-tight lowercase text-sky-600 dark:text-[#5BB5C0]">
              calyx
            </span>
            <span className="h-3 w-px bg-zinc-200 dark:bg-[#1E333A]" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Command Center
            </span>
          </motion.div>

          <h1 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            <BlurText text="Discover. Organize. Compete." />
          </h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.22, duration: 0.35 }}
            className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400"
          >
            Private real-time workspace synced via Cloud Firestore.
          </motion.p>
        </div>

        {/* Animated BorderBeam Sign-in Card */}
        <div className="relative rounded-2xl border border-zinc-200/90 dark:border-[#1A2D33] bg-white/95 dark:bg-[#090E10]/95 shadow-2xl backdrop-blur-xl">
          <BorderBeam duration={9} colorFrom="#5BB5C0" colorTo="#0EA5E9" />

          <div className="relative z-10 p-6">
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

              <Magnetic className="w-full" strength={0.12}>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={submitting}
                  className="w-full h-10"
                >
                  {submitting ? "Entering workspace..." : "Enter Workspace"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Magnetic>
            </form>

            {/* Quick select team accounts */}
            <div className="mt-5 border-t border-zinc-200 dark:border-[#1B2C31] pt-4">
              <p className="mb-2.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Team Accounts
              </p>
              <div className="grid grid-cols-3 gap-2">
                {LOCAL_TEAM_ACCOUNTS.map((acc) => {
                  const selected =
                    username.trim().toLowerCase() === acc.username;
                  return (
                    <motion.button
                      key={acc.username}
                      type="button"
                      whileHover={{ y: -1.5 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        setUsername(acc.username);
                        setError(null);
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? "border-[#5BB5C0]/70 bg-[#5BB5C0]/15 text-[#0284C7] dark:text-[#A5DCE3] shadow-sm"
                          : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300 dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-300 dark:hover:border-[#2C4750]"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: acc.color }}
                      />
                      {acc.displayName}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-4 flex items-center justify-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#5BB5C0]" />
          <span>Live Firestore sync · Asia/Kolkata (IST)</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
