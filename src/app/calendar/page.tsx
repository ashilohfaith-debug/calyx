"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { SharedCalendar } from "@/components/calendar/SharedCalendar";

export default function CalendarPage() {
  return (
    <AppShell
      title="Shared Calendar"
      subtitle="Live milestone schedule synced in Asia/Kolkata (IST)."
    >
      <SharedCalendar />
    </AppShell>
  );
}
