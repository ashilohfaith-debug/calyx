"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Globe, MapPin, Pencil, Plus, Search, Trash2, Trophy } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Badge,
  getApplicationTone,
  getLifecycleTone,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { formatDateOnly } from "@/lib/dates/ist";
import { playClick } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import type {
  Hackathon,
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

const INPUT_CLASS =
  "h-9 w-full rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] px-3 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#050809] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/75 dark:focus:border-[#5BB5C0]";

export default function HackathonsPage() {
  const { hackathons, milestones, addHackathon, updateHackathon, deleteHackathon } =
    useCalyx();
  const [query, setQuery] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Hackathon | null>(null);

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

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setOrganizer("");
    setWebsiteUrl("");
    setMode("online");
    setLocation("");
    setEventStartAt("");
    setEventEndAt("");
    setPrizeInfo("");
    setDescription("");
  };

  const openCreateModal = () => {
    playClick();
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (hack: Hackathon) => {
    playClick();
    setEditingId(hack.id);
    setName(hack.name);
    setOrganizer(hack.organizer);
    setWebsiteUrl(hack.websiteUrl);
    setMode(hack.mode);
    setLocation(hack.location ?? "");
    setEventStartAt(hack.eventStartAt);
    setEventEndAt(hack.eventEndAt);
    setPrizeInfo(hack.prizeInfo);
    setDescription(hack.description);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !eventStartAt) return;
    playClick();

    if (editingId) {
      updateHackathon(editingId, {
        name: name.trim(),
        organizer: organizer.trim() || "Organizer TBD",
        websiteUrl: websiteUrl.trim() || "https://example.com",
        mode,
        location: location.trim() || undefined,
        eventStartAt,
        eventEndAt: eventEndAt || eventStartAt,
        prizeInfo: prizeInfo.trim() || "TBD",
        description: description.trim() || "Team hackathon workspace entry.",
      });
    } else {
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
    }

    resetForm();
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    playClick();
    deleteHackathon(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <AppShell
      title="Hackathons"
      subtitle="Track competitions with separate lifecycle and application states."
      actions={
        <Button variant="primary" size="sm" onClick={openCreateModal}>
          <Plus className="h-3.5 w-3.5" />
          Add Hackathon
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#526270] dark:text-[#8FA3AD]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hackathons..."
              className="h-9 w-full rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/75 dark:focus:border-[#5BB5C0]"
            />
          </div>
          <div className="overflow-x-auto pb-1 sm:pb-0">
            <AnimatedTabs
              layoutId="hackathons-lifecycle-tab"
              value={lifecycleFilter}
              onChange={(next) => {
                playClick();
                setLifecycleFilter(next);
              }}
              items={["All", ...LIFECYCLE_OPTIONS.slice(0, 5)].map((status) => ({
                value: status,
                label: status,
              }))}
            />
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="No hackathons match"
            description="Adjust your filters or add a new hackathon to track."
            action={
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                Add Hackathon
              </Button>
            }
          />
        ) : (
          <StaggerGrid className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((hack) => {
              const count = milestones.filter(
                (m) => m.hackathonId === hack.id && m.status === "pending"
              ).length;
              return (
                <StaggerItem key={hack.id}>
                  <TiltCard className="group/card">
                    <div className="relative flex h-full flex-col justify-between gap-4 p-5">
                      <Link
                        href={`/hackathons/${hack.id}`}
                        aria-label={`Open ${hack.name}`}
                        className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490] dark:focus-visible:ring-[#5BB5C0]"
                      />

                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                            {hack.name}
                          </h2>
                          <div className="relative z-20 flex shrink-0 items-center gap-1">
                            <span className="rounded border border-[#DCE3E7] bg-[#EEF3F5] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#526270] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD]">
                              {hack.mode}
                            </span>
                            <button
                              type="button"
                              aria-label={`Edit ${hack.name}`}
                              title="Edit hackathon"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(hack);
                              }}
                              className="rounded-md p-1 text-[#526270] transition-colors hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#5BB5C0] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${hack.name}`}
                              title="Delete hackathon"
                              onClick={(e) => {
                                e.stopPropagation();
                                playClick();
                                setDeleteTarget(hack);
                              }}
                              className="rounded-md p-1 text-[#526270] transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-[#8FA3AD] dark:hover:bg-rose-950/50 dark:hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="line-clamp-2 text-xs text-[#526270] dark:text-[#8FA3AD] leading-relaxed">
                          {hack.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#526270] dark:text-[#8FA3AD]">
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

                      <div className="space-y-3 border-t border-[#DCE3E7] dark:border-[#182A30] pt-3">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone={getLifecycleTone(hack.lifecycleStatus)}>
                            {hack.lifecycleStatus}
                          </Badge>
                          <Badge tone={getApplicationTone(hack.applicationStatus)}>
                            {hack.applicationStatus}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-[#526270] dark:text-[#8FA3AD] font-mono">
                          <span>{formatDateOnly(hack.eventStartAt)}</span>
                          <span>{count} pending milestones</span>
                        </div>
                      </div>
                    </div>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}
      </div>

      {/* Add / Edit Hackathon Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          resetForm();
        }}
        title={editingId ? "Edit Hackathon" : "Add Hackathon"}
        subtitle={
          editingId
            ? "Update competition details and schedule."
            : "Create a new competition workspace entry."
        }
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. ETHGlobal Bangkok"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Organizer
              </label>
              <input
                value={organizer}
                onChange={(e) => setOrganizer(e.target.value)}
                placeholder="e.g. ETHGlobal"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as ParticipationMode)}
                className={`${INPUT_CLASS} px-2.5 [color-scheme:light] dark:[color-scheme:dark]`}
              >
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Event Start *
              </label>
              <input
                required
                type="date"
                value={eventStartAt}
                onChange={(e) => setEventStartAt(e.target.value)}
                className={`${INPUT_CLASS} px-2.5 font-mono [color-scheme:light] dark:[color-scheme:dark]`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Event End
              </label>
              <input
                type="date"
                value={eventEndAt}
                onChange={(e) => setEventEndAt(e.target.value)}
                className={`${INPUT_CLASS} px-2.5 font-mono [color-scheme:light] dark:[color-scheme:dark]`}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Website URL
              </label>
              <input
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Location
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bengaluru / Remote"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Prize Pool
              </label>
              <input
                value={prizeInfo}
                onChange={(e) => setPrizeInfo(e.target.value)}
                placeholder="e.g. $50,000"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Track focus, idea summary, or notes..."
              className="w-full rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] p-2.5 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#050809] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/75 dark:focus:border-[#5BB5C0]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setModalOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingId ? "Save Changes" : "Create Hackathon"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Hackathon"
        subtitle={deleteTarget?.name}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
            Remove this hackathon and all its associated milestones from the workspace?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={handleConfirmDelete}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
