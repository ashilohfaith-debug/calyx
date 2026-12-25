"use client";

import React, { useState } from "react";
import {
  BookOpen,
  ExternalLink,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { StaggerGrid, StaggerItem } from "@/components/motion/ScrollReveal";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { formatDateOnly, getTodayISTDateOnly } from "@/lib/dates/ist";
import { useCalyx } from "@/lib/store/calyx-store";
import type { ResearchEntry } from "@/types/calyx";

const INPUT_CLASS =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#5BB5C0] focus:bg-white focus:outline-none dark:border-[#1E3137] dark:bg-[#0D1417] dark:text-zinc-100 dark:placeholder:text-zinc-500";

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
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResearchEntry | null>(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [dateOnly, setDateOnly] = useState("");
  const [summary, setSummary] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");

  const filtered = research.filter((r) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.title.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q) ||
      r.author.toLowerCase().includes(q) ||
      r.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setAuthor(currentMember?.displayName ?? "");
    setDateOnly(nowMs ? getTodayISTDateOnly(new Date(nowMs)) : "");
    setSummary("");
    setSourceUrl("");
    setTagsInput("");
    setModalOpen(true);
  };

  const openEdit = (r: ResearchEntry) => {
    setEditing(r);
    setTitle(r.title);
    setAuthor(r.author);
    setDateOnly(r.dateOnly);
    setSummary(r.summary);
    setSourceUrl(r.sourceUrl ?? "");
    setTagsInput(r.tags.join(", "));
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !dateOnly) return;
    const tags = tagsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (editing) {
      updateResearch(editing.id, {
        title: title.trim(),
        author: author.trim() || "Team",
        dateOnly,
        summary: summary.trim(),
        sourceUrl: sourceUrl.trim() || undefined,
        tags,
      });
    } else {
      addResearch({
        title: title.trim(),
        author: author.trim() || currentMember?.displayName || "Team",
        dateOnly,
        summary: summary.trim(),
        sourceUrl: sourceUrl.trim() || undefined,
        tags,
        pinned: false,
      });
    }
    setModalOpen(false);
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
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search research, author, or tag..."
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No research logged yet"
            description="Add a summary here or run `npm run calyx -- research add ...` from any AI agent."
            action={
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" />
                Log Research
              </Button>
            }
          />
        ) : (
          <StaggerGrid className="space-y-3">
            {filtered.map((entry) => (
              <StaggerItem key={entry.id}>
                <SpotlightCard className="p-5 space-y-2.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {entry.pinned && (
                        <Pin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      )}
                      <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                        {entry.title}
                      </h2>
                    </div>
                    <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatDateOnly(entry.dateOnly)} · by {entry.author}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {entry.sourceUrl && (
                      <a
                        href={entry.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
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
                      onClick={() =>
                        updateResearch(entry.id, { pinned: !entry.pinned })
                      }
                      aria-label={entry.pinned ? "Unpin" : "Pin"}
                    >
                      <Pin
                        className={`h-3.5 w-3.5 ${
                          entry.pinned ? "text-amber-500" : ""
                        }`}
                      />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(entry)}
                      aria-label="Edit research"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteResearch(entry.id)}
                      aria-label="Delete research"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-400" />
                    </Button>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {entry.summary}
                </p>

                {entry.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {entry.tags.map((tag) => (
                      <Badge key={tag} tone="neutral">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
                </SpotlightCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Research Entry" : "Log Research"}
        subtitle="Saved permanently to Cloud Firestore."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
            <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
                Source URL
              </label>
              <input
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://github.com/..."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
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
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? "Save Changes" : "Log Entry"}
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
