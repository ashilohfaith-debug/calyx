"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Globe, MapPin, Plus, Search, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Badge,
  getApplicationTone,
  getLifecycleTone,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { formatDateOnly } from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";
import type {
  LifecycleStatus,
  ParticipationMode,
} from "@/types/calyx";

const LIFECYCLE_OPTIONS: LifecycleStatus[] = [
  "Interested",
  "Evaluating",
  "Applied",
  "Registered",
  "In Progress",
  "Completed",
  "Withdrawn",
];

export default function HackathonsPage() {
  const { hackathons, milestones, addHackathon } = useCalyx();
  const [query, setQuery] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [mode, setMode] = useState<ParticipationMode>("online");
  const [location, setLocation] = useState("");
  const [eventStartAt, setEventStartAt] = useState("");
  const [eventEndAt, setEventEndAt] = useState("");
  const [prizeInfo, setPrizeInfo] = useState("");
  const [description, setDescription] = useState("");

  const filtered = hackathons.filter((h) => {
    const matchesQuery =
      h.name.toLowerCase().includes(query.toLowerCase()) ||
      h.organizer.toLowerCase().includes(query.toLowerCase());
    const matchesLifecycle =
      lifecycleFilter === "All" || h.lifecycleStatus === lifecycleFilter;
    return matchesQuery && matchesLifecycle;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !eventStartAt) return;
    addHackathon({
      name: name.trim(),
      organizer: organizer.trim() || "Organizer TBD",
      websiteUrl: websiteUrl.trim() || "https://example.com",
      mode,
      location: location.trim() || undefined,
      eventStartAt,
      eventEndAt: eventEndAt || eventStartAt,
      eligibility: "Open",
      teamSize: "2–4 members",
      prizeInfo: prizeInfo.trim() || "TBD",
      notes: "",
      description: description.trim() || "Team hackathon workspace entry.",
      lifecycleStatus: "Interested",
      applicationStatus: "Not Started",
    });
    setName("");
    setOrganizer("");
    setWebsiteUrl("");
    setLocation("");
    setEventStartAt("");
    setEventEndAt("");
    setPrizeInfo("");
    setDescription("");
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Hackathons"
      subtitle="Track competitions with separate lifecycle and application states."
      actions={
        <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add Hackathon
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500 dark:text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hackathons..."
              className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-white dark:bg-[#0A0E10] pl-9 pr-3 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:text-zinc-400 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {["All", ...LIFECYCLE_OPTIONS.slice(0, 5)].map((status) => (
              <button
                key={status}
                onClick={() => setLifecycleFilter(status)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  lifecycleFilter === status
                    ? "bg-sky-50 dark:bg-[#0D2E35] text-sky-700 dark:text-[#9AD8E0] border border-sky-200 dark:border-[#1B4B55]"
                    : "bg-white dark:bg-[#0A0E10] text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-[#162226] hover:text-zinc-800 dark:text-zinc-200"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No hackathons match"
            description="Adjust your filters or add a new hackathon to track."
            action={
              <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add Hackathon
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((hack) => {
              const count = milestones.filter(
                (m) => m.hackathonId === hack.id && m.status === "pending"
              ).length;
              return (
                <Link key={hack.id} href={`/hackathons/${hack.id}`}>
                  <Card
                    interactive
                    className="p-5 h-full flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                          {hack.name}
                        </h2>
                        <span className="rounded border border-zinc-200 dark:border-[#162226] px-1.5 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:text-zinc-400">
                          {hack.mode}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                        {hack.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          {hack.organizer}
                        </span>
                        {hack.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {hack.location}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-zinc-200 dark:border-[#162226] pt-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={getLifecycleTone(hack.lifecycleStatus)}>
                          {hack.lifecycleStatus}
                        </Badge>
                        <Badge tone={getApplicationTone(hack.applicationStatus)}>
                          {hack.applicationStatus}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                        <span>{formatDateOnly(hack.eventStartAt)}</span>
                        <span>{count} pending milestones</span>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Hackathon Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Hackathon"
        subtitle="Create a new competition workspace entry."
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. ETHGlobal Bangkok"
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Organizer
              </label>
              <input
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="e.g. ETHGlobal"
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as ParticipationMode)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              >
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Event Start *
              </label>
              <input
                required
                type="date"
                value={eventStartAt}
                onChange={(e) => setEventStartAt(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Event End
              </label>
              <input
                type="date"
                value={eventEndAt}
                onChange={(e) => setEventEndAt(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-2.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Website URL
              </label>
              <input
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                Prize Pool
              </label>
              <input
                value={prizeInfo}
                onChange={(e) => setPrizeInfo(e.target.value)}
                placeholder="e.g. $50,000"
                className="h-9 w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Track focus, idea summary, or notes..."
              className="w-full rounded-lg border border-zinc-200 dark:border-[#162226] bg-zinc-50 dark:bg-[#070B0C] p-2.5 text-xs text-zinc-900 dark:text-zinc-100 focus:border-sky-500 dark:focus:border-[#246A78] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Hackathon
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
