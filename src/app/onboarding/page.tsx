"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, KeyRound, ShieldCheck, User } from "lucide-react";
import { CalyxLogo } from "@/components/ui/CalyxLogo";
import { Button } from "@/components/ui/Button";
import { AmbientMesh } from "@/components/motion/AmbientMesh";
import { BlurText } from "@/components/motion/BlurText";
import { BorderBeam } from "@/components/motion/BorderBeam";
import { DotPattern } from "@/components/motion/DotPattern";
import { Magnetic } from "@/components/motion/Magnetic";
import { LOCAL_TEAM_ACCOUNTS } from "@/lib/auth/local-accounts";
import { playClick, playStamp } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";

export default function OnboardingPage() {
  const router = useRouter();
  const { activeUsername, authReady, loginWithPassword } = useCalyx();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedAccount = LOCAL_TEAM_ACCOUNTS.find(
    (a) => a.username === username.trim().toLowerCase()
  );
  const activeAccent = selectedAccount?.color ?? "#5BB5C0";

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
    playStamp();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#050708] text-zinc-900 dark:text-zinc-100 flex flex-col justify-center px-4 py-12 relative overflow-hidden">
      <DotPattern className="text-zinc-300/70 dark:text-[#1D353C]/50" />
      <AmbientMesh className="opacity-70 dark:opacity-80" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="relative z-10 mx-auto w-full max-w-[400px]"
      >
        {/* Bespoke Animated Botanical Emblem + Wordmark */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex flex-col items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-200/90 bg-white shadow-md dark:border-[#1E333A] dark:bg-[#0A1013]">
              <CalyxLogo className="h-9 w-9" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display text-2xl font-bold tracking-tight lowercase text-zinc-900 dark:text-zinc-50">
                calyx
              </span>
              <span className="rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-widest text-zinc-500 dark:border-[#1E333A] dark:bg-[#0B1417] dark:text-[#76C4CE]">
                HQ
              </span>
            </div>
          </div>

          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            <BlurText text="Discover. Organize. Compete." />
          </h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.35 }}
            className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400"
          >
            Private command center for Kevin, Leela &amp; Shiloh.
          </motion.p>
        </div>

        {/* Dynamic-Accent BorderBeam Card */}
        <div className="relative rounded-2xl border border-zinc-200/90 dark:border-[#1A2D33] bg-white/95 dark:bg-[#090E10]/95 shadow-2xl backdrop-blur-xl">
          <BorderBeam duration={8} colorFrom={activeAccent} colorTo="#0EA5E9" />

          <div className="relative z-10 p-6">
            {/* Interactive Member Selector First — feels tactile & instant */}
            <div className="mb-5">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Select Member
              </p>
              <div className="grid grid-cols-3 gap-2">
                {LOCAL_TEAM_ACCOUNTS.map((acc) => {
                  const selected =
                    username.trim().toLowerCase() === acc.username;
                  return (
                    <motion.button
                      key={acc.username}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        playClick();
                        setUsername(acc.username);
                        setError(null);
                      }}
                      className={`relative flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition-all cursor-pointer ${
                        selected
                          ? "border-zinc-900 bg-zinc-900 text-white shadow-md dark:border-[#5BB5C0] dark:bg-[#102930] dark:text-white"
                          : "border-zinc-200 bg-zinc-50/80 text-zinc-600 hover:border-zinc-300 dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-300 dark:hover:border-[#2C4750]"
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px] font-bold text-white shadow-sm"
                        style={{ backgroundColor: acc.color }}
                      >
                        {acc.initials}
                      </span>
                      <span>{acc.displayName}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  <User className="h-3 w-3" style={{ color: activeAccent }} />
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="shiloh, kevin, or leela"
                  autoComplete="username"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 text-xs text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-[#5BB5C0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5BB5C0]/20 dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  <KeyRound className="h-3 w-3" style={{ color: activeAccent }} />
                  Passcode
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter passcode"
                  autoComplete="current-password"
                  className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 text-xs text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-[#5BB5C0] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5BB5C0]/20 dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-100 dark:placeholder:text-zinc-500"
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
                  {submitting
                    ? "Unlocking workspace..."
                    : selectedAccount
                    ? `Continue as ${selectedAccount.displayName}`
                    : "Enter Workspace"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Magnetic>
            </form>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mt-4 flex items-center justify-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#5BB5C0]" />
          <span>Real-time Cloud Firestore · Asia/Kolkata (IST)</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
