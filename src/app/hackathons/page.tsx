"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Globe,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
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
import { formatDateOnly, getDaysRemainingIST } from "@/lib/dates/ist";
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

function normalizeSafeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function HackathonsPage() {
  const {
    hackathons,
    milestones,
    nowMs,
    addHackathon,
    updateHackathon,
    deleteHackathon,
  } = useCalyx();
  const [query, setQuery] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Hackathon | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [mode, setMode] = useState<ParticipationMode>("online");
  const [location, setLocation] = useState("");
  const [eventStartAt, setEventStartAt] = useState("");
  const [eventEndAt, setEventEndAt] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [pptDeadline, setPptDeadline] = useState("");
  const [registrationFee, setRegistrationFee] = useState("");
  const [prizeInfo, setPrizeInfo] = useState("");
  const [description, setDescription] = useState("");

  const hasActiveFilters = query.trim() !== "" || lifecycleFilter !== "All";

  const lifecycleTabs = useMemo(
    () =>
      ["All", ...LIFECYCLE_OPTIONS].map((status) => ({
        value: status,
        label: status,
        count:
          status === "All"
            ? hackathons.length
            : hackathons.filter((h) => h.lifecycleStatus === status).length,
      })),
    [hackathons]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return hackathons.filter((h) => {
      const matchesQuery =
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.organizer.toLowerCase().includes(q) ||
        (h.location?.toLowerCase().includes(q) ?? false) ||
        h.description.toLowerCase().includes(q);
      const matchesLifecycle =
        lifecycleFilter === "All" || h.lifecycleStatus === lifecycleFilter;
      return matchesQuery && matchesLifecycle;
    });
  }, [hackathons, query, lifecycleFilter]);

  const resetForm = () => {
    setEditingId(null);
    setFormError(null);
    setName("");
    setOrganizer("");
    setWebsiteUrl("");
    setMode("online");
    setLocation("");
    setEventStartAt("");
    setEventEndAt("");
    setRegistrationDeadline("");
    setPptDeadline("");
    setRegistrationFee("");
    setPrizeInfo("");
    setDescription("");
  };

  const clearFilters = () => {
    playClick();
    setQuery("");
    setLifecycleFilter("All");
  };

  const openCreateModal = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEditModal = (hack: Hackathon) => {
    playClick();
    setFormError(null);
    setEditingId(hack.id);
    setName(hack.name);
    setOrganizer(hack.organizer);
    setWebsiteUrl(hack.websiteUrl);
    setMode(hack.mode);
    setLocation(hack.location ?? "");
    setEventStartAt(hack.eventStartAt);
    setEventEndAt(hack.eventEndAt);
    setRegistrationDeadline(hack.registrationDeadline ?? "");
    setPptDeadline(hack.pptDeadline ?? "");
    setRegistrationFee(hack.registrationFee ?? "");
    setPrizeInfo(hack.prizeInfo);
    setDescription(hack.description);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Please enter a hackathon name.");
      return;
    }
    if (!eventStartAt) {
      setFormError("Please choose an event start date.");
      return;
    }
    if (eventEndAt && eventEndAt < eventStartAt) {
      setFormError("Event end date cannot be earlier than the start date.");
      return;
    }
    const normalizedUrl = normalizeSafeExternalUrl(websiteUrl);
    if (normalizedUrl === null) {
      setFormError("Enter a valid http:// or https:// website URL.");
      return;
    }

    setFormError(null);
    playClick();

    if (editingId) {
      updateHackathon(editingId, {
        name: trimmedName,
        organizer: organizer.trim() || "Organizer TBD",
        websiteUrl: normalizedUrl,
        mode,
        location: location.trim() || undefined,
        eventStartAt,
        eventEndAt: eventEndAt || eventStartAt,
        registrationDeadline: registrationDeadline || undefined,
        pptDeadline: pptDeadline || undefined,
        registrationFee: registrationFee.trim() || undefined,
        prizeInfo: prizeInfo.trim() || "TBD",
        description: description.trim() || "Team hackathon workspace entry.",
      });
    } else {
      addHackathon({
        name: trimmedName,
        organizer: organizer.trim() || "Organizer TBD",
        websiteUrl: normalizedUrl,
        mode,
        location: location.trim() || undefined,
        eventStartAt,
        eventEndAt: eventEndAt || eventStartAt,
        registrationDeadline: registrationDeadline || undefined,
        pptDeadline: pptDeadline || undefined,
        registrationFee: registrationFee.trim() || undefined,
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
    deleteHackathon(deleteTarget.id);
    setDeleteTarget(null);
  };

  const deleteTargetMilestoneCount = deleteTarget
    ? milestones.filter((m) => m.hackathonId === deleteTarget.id).length
    : 0;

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
              placeholder="Search name, organizer, location..."
              className="h-9 w-full rounded-lg border border-[#DCE3E7] bg-[#FFFFFF] pl-9 pr-8 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/75 dark:focus:border-[#5BB5C0]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  playClick();
                  setQuery("");
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#526270] hover:bg-[#EEF3F5] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:bg-[#111B1F] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="max-w-full overflow-x-auto pb-1 sm:pb-0">
            <AnimatedTabs
              layoutId="hackathons-lifecycle-tab"
              value={lifecycleFilter}
              onChange={(next) => {
                playClick();
                setLifecycleFilter(next);
              }}
              items={lifecycleTabs}
            />
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title={
              hasActiveFilters && hackathons.length > 0
                ? "No hackathons match your filters"
                : "No hackathons yet"
            }
            description={
              hasActiveFilters && hackathons.length > 0
                ? "Try clearing your search or switching lifecycle status."
                : "Add your first competition to start tracking deadlines and tasks."
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                {hasActiveFilters && hackathons.length > 0 && (
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
                <Button variant="primary" size="sm" onClick={openCreateModal}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Hackathon
                </Button>
              </div>
            }
          />
        ) : (
          <StaggerGrid className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((hack) => {
              const hackMilestones = milestones.filter(
                (m) => m.hackathonId === hack.id && m.status !== "cancelled"
              );
              const totalActive = hackMilestones.length;
              const completedCount = hackMilestones.filter(
                (m) => m.status === "completed"
              ).length;
              const pendingCount = hackMilestones.filter(
                (m) => m.status === "pending"
              ).length;
              const overdueCount = hackMilestones.filter((m) => {
                if (m.status !== "pending") return false;
                const days = getDaysRemainingIST({
                  isAllDay: m.isAllDay,
                  dateOnly: m.dateOnly,
                  dueAt: m.dueAt,
                  nowMs,
                });
                return days !== null && days < 0;
              }).length;
              const progressPct =
                totalActive > 0
                  ? Math.round((completedCount / totalActive) * 100)
                  : 0;

              return (
                <StaggerItem key={hack.id}>
                  <TiltCard className="group/card h-full">
                    <div className="relative flex h-full flex-col justify-between gap-4 p-5">
                      <Link
                        href={`/hackathons/${hack.id}`}
                        aria-label={`Open ${hack.name}`}
                        className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490] dark:focus-visible:ring-[#5BB5C0]"
                      />

                      <div className="min-w-0 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="min-w-0 break-words text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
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
                            <Globe className="h-3 w-3 shrink-0" />
                            {hack.organizer}
                          </span>
                          {hack.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 shrink-0" />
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

                        {totalActive > 0 && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#526270] dark:text-[#8FA3AD]">
                              <span>
                                {completedCount}/{totalActive} milestones done
                              </span>
                              <span className="flex items-center gap-1.5">
                                {overdueCount > 0 && (
                                  <span className="text-rose-600 dark:text-rose-400">
                                    {overdueCount} overdue
                                  </span>
                                )}
                                <span
                                  className={
                                    progressPct === 100
                                      ? "font-semibold text-emerald-600 dark:text-emerald-400"
                                      : "text-[#0F172A] dark:text-[#F1F5F9]"
                                  }
                                >
                                  {progressPct}%
                                </span>
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3F5] dark:bg-[#111B1F]">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${progressPct}%` }}
                                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                className={`h-full rounded-full ${
                                  progressPct === 100
                                    ? "bg-emerald-500 dark:bg-emerald-400"
                                    : overdueCount > 0
                                    ? "bg-rose-500 dark:bg-rose-400"
                                    : "bg-[#0E7490] dark:bg-[#5BB5C0]"
                                }`}
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-[#526270] dark:text-[#8FA3AD] font-mono">
                          <span>
                            {formatDateOnly(hack.eventStartAt)}
                            {hack.eventEndAt && hack.eventEndAt !== hack.eventStartAt
                              ? ` – ${formatDateOnly(hack.eventEndAt)}`
                              : ""}
                          </span>
                          <span>
                            {pendingCount} pending
                          </span>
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
          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-300"
            >
              {formError}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError(null);
                }}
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
                onChange={(e) => {
                  setEventStartAt(e.target.value);
                  if (formError) setFormError(null);
                }}
                className={`${INPUT_CLASS} px-2.5 font-mono [color-scheme:light] dark:[color-scheme:dark]`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Event End
              </label>
              <input
                type="date"
                min={eventStartAt || undefined}
                value={eventEndAt}
                onChange={(e) => {
                  setEventEndAt(e.target.value);
                  if (formError) setFormError(null);
                }}
                className={`${INPUT_CLASS} px-2.5 font-mono [color-scheme:light] dark:[color-scheme:dark]`}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Reg Deadline
              </label>
              <input
                type="date"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
                className={`${INPUT_CLASS} px-2.5 font-mono [color-scheme:light] dark:[color-scheme:dark]`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                PPT / Deck Deadline
              </label>
              <input
                type="date"
                value={pptDeadline}
                onChange={(e) => setPptDeadline(e.target.value)}
                className={`${INPUT_CLASS} px-2.5 font-mono [color-scheme:light] dark:[color-scheme:dark]`}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Registration Fee
              </label>
              <input
                value={registrationFee}
                onChange={(e) => setRegistrationFee(e.target.value)}
                placeholder="e.g. Free or ₹500"
                className={INPUT_CLASS}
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
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  if (formError) setFormError(null);
                }}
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
            {deleteTargetMilestoneCount > 0
              ? `Remove this hackathon and its ${deleteTargetMilestoneCount} associated milestone${deleteTargetMilestoneCount === 1 ? "" : "s"} from the workspace?`
              : "Remove this hackathon from the workspace? This action cannot be undone."}
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              autoFocus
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
