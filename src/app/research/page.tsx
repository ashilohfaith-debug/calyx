"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { HudFrame } from "@/components/motion/HudFrame";
import { StaggerGrid } from "@/components/motion/ScrollReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import { formatDateOnly, getTodayISTDateOnly } from "@/lib/dates/ist";
import { playClick } from "@/lib/sound/sfx";
import { useCalyx } from "@/lib/store/calyx-store";
import { cn } from "@/lib/utils";
import type { ResearchEntry } from "@/types/calyx";

type ResearchViewTab = "all" | "pinned";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#DCE3E7] bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#526270]/75 focus:border-[#0E7490] focus:outline-none focus:ring-2 focus:ring-[#0E7490]/15 dark:border-[#182A30] dark:bg-[#0B1114] dark:text-[#F1F5F9] dark:placeholder:text-[#8FA3AD]/70 dark:focus:border-[#5BB5C0] dark:focus:ring-[#5BB5C0]/20 [color-scheme:light] dark:[color-scheme:dark]";

function getSafeHttpUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function ResearchPage() {
  const {
    research,
    currentMember,
    nowMs,
    addResearch,
    updateResearch,
    deleteResearch,
  } = useCalyx();

  const [query, setQuery] = useState("");
  const [viewTab, setViewTab] = useState<ResearchViewTab>("all");
  const [authorFilter, setAuthorFilter] = useState<string | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResearchEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResearchEntry | null>(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [dateOnly, setDateOnly] = useState("");
  const [summary, setSummary] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceUrlError, setSourceUrlError] = useState<string | null>(null);
  const [tagsInput, setTagsInput] = useState("");

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const pinnedCount = useMemo(
    () => research.filter((r) => r.pinned).length,
    [research]
  );

  const authors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of research) {
      const normalized = entry.author.trim();
      if (!normalized) continue;
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }, [research]);

  const tagsList = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const entry of research) {
      const seenInEntry = new Set<string>();
      for (const rawTag of entry.tags) {
        const label = rawTag.trim();
        if (!label) continue;
        const key = label.toLowerCase();
        if (seenInEntry.has(key)) continue;
        seenInEntry.add(key);
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, { label, count: 1 });
        }
      }
    }
    return Array.from(map.entries())
      .map(([key, value]) => ({ key, ...value }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [research]);

  const effectiveAuthorFilter = useMemo(() => {
    if (!authorFilter) return null;
    return authors.some((a) => a.name === authorFilter) ? authorFilter : null;
  }, [authorFilter, authors]);

  const effectiveTagFilter = useMemo(() => {
    if (!tagFilter) return null;
    return tagsList.some((t) => t.key === tagFilter) ? tagFilter : null;
  }, [tagFilter, tagsList]);

  const viewTabs = useMemo(
    () => [
      { value: "all" as const, label: "All", count: research.length },
      { value: "pinned" as const, label: "Pinned", count: pinnedCount },
    ],
    [research.length, pinnedCount]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return research
      .filter((r) => {
        if (viewTab === "pinned" && !r.pinned) return false;
        if (
          effectiveAuthorFilter &&
          r.author.trim() !== effectiveAuthorFilter
        ) {
          return false;
        }
        if (
          effectiveTagFilter &&
          !r.tags.some((t) => t.trim().toLowerCase() === effectiveTagFilter)
        ) {
          return false;
        }
        if (!q) return true;
        return (
          r.title.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q) ||
          r.author.toLowerCase().includes(q) ||
          r.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [research, query, viewTab, effectiveAuthorFilter, effectiveTagFilter]);

  const hasActiveFilters = Boolean(
    query.trim() ||
      viewTab === "pinned" ||
      effectiveAuthorFilter ||
      effectiveTagFilter
  );

  const openCreate = () => {
    playClick();
    setEditing(null);
    setTitle("");
    setAuthor(currentMember?.displayName ?? "");
    setDateOnly(nowMs ? getTodayISTDateOnly(new Date(nowMs)) : "");
    setSummary("");
    setSourceUrl("");
    setSourceUrlError(null);
    setTagsInput("");
    setModalOpen(true);
  };

  const openEdit = (r: ResearchEntry) => {
    playClick();
    setEditing(r);
    setTitle(r.title);
    setAuthor(r.author);
    setDateOnly(r.dateOnly);
    setSummary(r.summary);
    setSourceUrl(r.sourceUrl ?? "");
    setSourceUrlError(null);
    setTagsInput(r.tags.join(", "));
    setModalOpen(true);
  };

  const handleTogglePin = (entry: ResearchEntry) => {
    playClick();
    updateResearch(entry.id, { pinned: !entry.pinned });
  };

  const handleCopySummary = (entry: ResearchEntry) => {
    playClick();
    const markCopied = () => {
      setCopiedId(entry.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
        copyTimerRef.current = null;
      }, 1800);
    };

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard
        .writeText(entry.summary)
        .then(markCopied)
        .catch(() => {});
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !dateOnly) return;

    const trimmedUrl = sourceUrl.trim();
    if (trimmedUrl && !getSafeHttpUrl(trimmedUrl)) {
      setSourceUrlError("Enter a valid https:// or http:// URL.");
      return;
    }
    setSourceUrlError(null);

    const seenTags = new Set<string>();
    const tags: string[] = [];
    for (const raw of tagsInput.split(",")) {
      const cleaned = raw.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seenTags.has(key)) continue;
      seenTags.add(key);
      tags.push(cleaned);
    }

    const safeUrl = trimmedUrl ? getSafeHttpUrl(trimmedUrl) ?? undefined : undefined;

    if (editing) {
      updateResearch(editing.id, {
        title: title.trim(),
        author: author.trim() || "Team",
        dateOnly,
        summary: summary.trim(),
        sourceUrl: safeUrl,
        tags,
      });
    } else {
      addResearch({
        title: title.trim(),
        author: author.trim() || currentMember?.displayName || "Team",
        dateOnly,
        summary: summary.trim(),
        sourceUrl: safeUrl,
        tags,
        pinned: false,
      });
    }
    playClick();
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    playClick();
    deleteResearch(deleteTarget.id);
    setDeleteTarget(null);
  };

  const resetFilters = () => {
    playClick();
    setQuery("");
    setViewTab("all");
    setAuthorFilter(null);
    setTagFilter(null);
  };

  return (
    <AppShell
      title="Research Log"
      subtitle="Permanent date-stamped summaries from team R&D and agents."
      actions={
        <Button variant="primary" size="sm" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5" />
          Log Research
        </Button>
      }
    >
      <div className="space-y-4 max-w-4xl">
        <HudFrame label="R&D ARCHIVE" className="p-4 pt-5 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#526270] dark:text-[#8FA3AD]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search research, author, or tag..."
                aria-label="Search research entries"
                className={cn(INPUT_CLASS, "pl-9 pr-8")}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#526270] hover:text-[#0F172A] dark:text-[#8FA3AD] dark:hover:text-[#F1F5F9] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AnimatedTabs
                items={viewTabs}
                value={viewTab}
                onChange={(next) => {
                  playClick();
                  setViewTab(next);
                }}
                layoutId="research-view-tab"
              />
            </div>
          </div>

          {authors.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DCE3E7] pt-3 dark:border-[#182A30]">
              <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                <User className="h-3 w-3" />
                Authors
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  playClick();
                  setAuthorFilter(null);
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                  effectiveAuthorFilter === null
                    ? "border-[#0E7490] bg-[#0E7490] text-white dark:border-[#5BB5C0]/60 dark:bg-[#134E5E] dark:text-[#F1F5F9]"
                    : "border-[#DCE3E7] bg-[#EEF3F5] text-[#526270] hover:border-[#0E7490]/40 hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD] dark:hover:border-[#5BB5C0]/40 dark:hover:text-[#F1F5F9]"
                )}
              >
                All
              </motion.button>
              {authors.map((a) => {
                const active = effectiveAuthorFilter === a.name;
                return (
                  <motion.button
                    key={a.name}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      playClick();
                      setAuthorFilter(active ? null : a.name);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[#0E7490] bg-[#0E7490] text-white dark:border-[#5BB5C0]/60 dark:bg-[#134E5E] dark:text-[#F1F5F9]"
                        : "border-[#DCE3E7] bg-[#EEF3F5] text-[#526270] hover:border-[#0E7490]/40 hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD] dark:hover:border-[#5BB5C0]/40 dark:hover:text-[#F1F5F9]"
                    )}
                  >
                    <span>{a.name}</span>
                    <span
                      className={cn(
                        "font-mono text-[10px]",
                        active
                          ? "opacity-80"
                          : "text-[#526270] dark:text-[#8FA3AD]"
                      )}
                    >
                      {a.count}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}

          {tagsList.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#DCE3E7] pt-3 dark:border-[#182A30]">
              <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#526270] dark:text-[#8FA3AD]">
                <Tag className="h-3 w-3" />
                Tags
              </span>
              {tagsList.map((tag) => {
                const active = effectiveTagFilter === tag.key;
                return (
                  <motion.button
                    key={tag.key}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      playClick();
                      setTagFilter(active ? null : tag.key);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[#0E7490] bg-[#0E7490] text-white dark:border-[#5BB5C0]/60 dark:bg-[#134E5E] dark:text-[#F1F5F9]"
                        : "border-[#DCE3E7] bg-[#F6F8F9] text-[#526270] hover:border-[#0E7490]/40 hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD] dark:hover:border-[#5BB5C0]/40 dark:hover:text-[#F1F5F9]"
                    )}
                  >
                    <span>#{tag.label}</span>
                    <span
                      className={cn(
                        "font-mono text-[10px]",
                        active
                          ? "opacity-80"
                          : "text-[#526270] dark:text-[#8FA3AD]"
                      )}
                    >
                      {tag.count}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}

          {research.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3E7] pt-2.5 dark:border-[#182A30]">
              <p className="font-mono text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                Showing {filtered.length} of {research.length}{" "}
                {research.length === 1 ? "entry" : "entries"}
              </p>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <RotateCcw className="h-3 w-3" />
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </HudFrame>

        {filtered.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={
              research.length === 0
                ? "No research logged yet"
                : "No matching research entries"
            }
            description={
              research.length === 0
                ? "Add a summary here or run `npm run calyx -- research add ...` from any AI agent."
                : "Try adjusting your search query, pin view, author, or tag filter."
            }
            action={
              hasActiveFilters && research.length > 0 ? (
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear filters
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus className="h-3.5 w-3.5" />
                  Log Research
                </Button>
              )
            }
          />
        ) : (
          <div className="relative pl-5 sm:pl-6">
            {/* Subtle vertical timeline rail */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[7px] top-3 bottom-3 w-px bg-[#DCE3E7] dark:bg-[#182A30]"
            />

            <StaggerGrid className="space-y-3.5">
              <AnimatePresence mode="popLayout">
                {filtered.map((entry) => {
                  const isCopied = copiedId === entry.id;
                  const safeSourceUrl = getSafeHttpUrl(entry.sourceUrl);
                  return (
                    <motion.div
                      key={entry.id}
                      layout
                      initial={{ opacity: 0, y: 12, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.97 }}
                      transition={{
                        layout: { type: "spring", stiffness: 360, damping: 30 },
                        duration: 0.28,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="relative"
                    >
                      {/* Timeline node */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute -left-[18px] sm:-left-[22px] top-6 h-2.5 w-2.5 rounded-full border-2 ring-4 ring-[#F6F8F9] dark:ring-[#050809]",
                          entry.pinned
                            ? "border-amber-500 bg-amber-400"
                            : "border-[#0E7490] bg-[#FFFFFF] dark:border-[#5BB5C0] dark:bg-[#0B1114]"
                        )}
                      />

                      <TiltCard
                        maxTilt={3.5}
                        className={cn(
                          "p-5 space-y-2.5",
                          entry.pinned &&
                            "border-amber-400/50 dark:border-amber-500/35"
                        )}
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <AnimatePresence initial={false}>
                                {entry.pinned && (
                                  <motion.span
                                    key="pin-indicator"
                                    initial={{
                                      scale: 0.4,
                                      rotate: -45,
                                      opacity: 0,
                                    }}
                                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                                    exit={{
                                      scale: 0.4,
                                      rotate: 25,
                                      opacity: 0,
                                    }}
                                    transition={{
                                      type: "spring",
                                      stiffness: 460,
                                      damping: 20,
                                    }}
                                    className="inline-flex items-center"
                                  >
                                    <Pin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                                  </motion.span>
                                )}
                              </AnimatePresence>
                              <h2 className="text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                                {entry.title}
                              </h2>
                            </div>
                            <p className="font-mono text-[11px] text-[#526270] dark:text-[#8FA3AD]">
                              {formatDateOnly(entry.dateOnly)} · by{" "}
                              {entry.author}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1 shrink-0">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.94 }}
                              onClick={() => handleCopySummary(entry)}
                              aria-label="Copy summary"
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
                                isCopied
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/40 dark:text-emerald-300"
                                  : "border-[#DCE3E7] bg-[#EEF3F5] text-[#526270] hover:border-[#0E7490]/40 hover:text-[#0F172A] dark:border-[#182A30] dark:bg-[#111B1F] dark:text-[#8FA3AD] dark:hover:border-[#5BB5C0]/40 dark:hover:text-[#F1F5F9]"
                              )}
                            >
                              <AnimatePresence mode="wait" initial={false}>
                                {isCopied ? (
                                  <motion.span
                                    key="copied"
                                    initial={{ opacity: 0, scale: 0.7 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.7 }}
                                    transition={{
                                      type: "spring",
                                      stiffness: 500,
                                      damping: 22,
                                    }}
                                    className="inline-flex items-center gap-1"
                                  >
                                    <Check className="h-3 w-3" />
                                    Copied
                                  </motion.span>
                                ) : (
                                  <motion.span
                                    key="copy"
                                    initial={{ opacity: 0, scale: 0.7 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.7 }}
                                    transition={{ duration: 0.14 }}
                                    className="inline-flex items-center gap-1"
                                  >
                                    <Copy className="h-3 w-3" />
                                    Copy
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </motion.button>
                            {safeSourceUrl && (
                              <a
                                href={safeSourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => playClick()}
                              >
                                <Button size="sm" variant="secondary">
                                  Source
                                  <ExternalLink className="h-3 w-3" />
                                </Button>
                              </a>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleTogglePin(entry)}
                              aria-label={entry.pinned ? "Unpin" : "Pin"}
                            >
                              <motion.span
                                animate={{
                                  rotate: entry.pinned ? -32 : 0,
                                  scale: entry.pinned ? 1.12 : 1,
                                }}
                                transition={{
                                  type: "spring",
                                  stiffness: 460,
                                  damping: 20,
                                }}
                                className="inline-flex items-center"
                              >
                                <Pin
                                  className={cn(
                                    "h-3.5 w-3.5 transition-colors",
                                    entry.pinned && "text-amber-500"
                                  )}
                                />
                              </motion.span>
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEdit(entry)}
                              aria-label={`Edit ${entry.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                playClick();
                                setDeleteTarget(entry);
                              }}
                              aria-label={`Delete ${entry.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
                            </Button>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD] whitespace-pre-wrap">
                          {entry.summary}
                        </p>

                        {entry.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {entry.tags.map((tag, idx) => {
                              const tagKey = tag.trim().toLowerCase();
                              const isActiveTag = effectiveTagFilter === tagKey;
                              return (
                                <button
                                  key={`${tag}-${idx}`}
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    setTagFilter(isActiveTag ? null : tagKey);
                                  }}
                                  className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490]/40 dark:focus-visible:ring-[#5BB5C0]/50"
                                  title={
                                    isActiveTag
                                      ? `Remove #${tag} filter`
                                      : `Filter by #${tag}`
                                  }
                                >
                                  <Badge
                                    tone={isActiveTag ? "sky" : "neutral"}
                                    className="hover:border-[#0E7490]/40 dark:hover:border-[#5BB5C0]/40"
                                  >
                                    #{tag}
                                  </Badge>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </TiltCard>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </StaggerGrid>
          </div>
        )}
      </div>

      {/* Create / Edit Research Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Research Entry" : "Log Research"}
        subtitle="Saved permanently to Cloud Firestore."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Title *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short topic title"
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Author *
              </label>
              <input
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Kevin / Leela / Shiloh"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Date (IST) *
              </label>
              <input
                required
                type="date"
                value={dateOnly}
                onChange={(e) => setDateOnly(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Summary *
            </label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Key takeaway or finding..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Source URL
              </label>
              <input
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value);
                  if (sourceUrlError) setSourceUrlError(null);
                }}
                placeholder="https://github.com/..."
                className={cn(
                  INPUT_CLASS,
                  sourceUrlError &&
                    "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15 dark:border-rose-500/60"
                )}
              />
              {sourceUrlError && (
                <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                  {sourceUrlError}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Tags (comma separated)
              </label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="H-Tech R&D, MRD, Hackathon"
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? "Save Changes" : "Log Entry"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Research Entry"
        subtitle={deleteTarget?.title}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[#526270] dark:text-[#8FA3AD]">
            Permanently remove this research entry from the archive? This action
            cannot be undone.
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
