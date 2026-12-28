"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SharedCalendar } from "@/components/calendar/SharedCalendar";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

export default function CalendarPage() {
  return (
    <AppShell
      title="Shared Calendar"
      subtitle="Live milestone and team meeting schedule synced in Asia/Kolkata (IST)."
    >
      <ScrollReveal y={10}>
        <SharedCalendar />
      </ScrollReveal>
    </AppShell>
  );
}
