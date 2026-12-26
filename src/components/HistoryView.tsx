import { useState, useMemo } from "react";
import {
  ArrowUpRight,
  Download,
  Heart,
  Pencil,
  Search,
  Trash2,
  Check,
  X,
} from "lucide-react";
import type { StudioSession } from "../types/studio";
import { downloadDataUrl, generateContactSheet } from "../lib/imageProcessor";

interface HistoryViewProps {
  sessions: StudioSession[];
  activeSessionId: string | null;
  onRestoreSession: (session: StudioSession) => void;
  onDeleteSession: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
  onStartNew: () => void;
}

type HistoryFilter = "all" | "favorites" | "ai-directed" | "preset";

export function HistoryView({
  sessions,
  activeSessionId,
  onRestoreSession,
  onDeleteSession,
  onToggleFavorite,
  onRenameSession,
  onStartNew,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [exportingId, setExportingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filter === "favorites" && !s.favorite) return false;
      if (filter === "ai-directed" && s.mode !== "ai-directed") return false;
      if (filter === "preset" && s.mode !== "preset") return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.sourceFileName.toLowerCase().includes(q) ||
        (s.subjectSummary?.toLowerCase().includes(q) ?? false) ||
        s.looks.some(
          (l) =>
            l.name.toLowerCase().includes(q) || l.sunPhase.toLowerCase().includes(q)
        )
      );
    });
  }, [sessions, filter, query]);

  const handleExportSheet = async (session: StudioSession) => {
    setExportingId(session.id);
    try {
      const sheetUrl = await generateContactSheet(
        session.title,
        session.sourceDataUrl,
        session.looks
      );
      const slug = session.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "helios-study";
      downloadDataUrl(sheetUrl, `${slug}-contact-sheet.jpg`);
    } finally {
      setExportingId(null);
    }
  };

  const formatTimestamp = (ms: number) =>
    new Date(ms).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 md:px-10 md:py-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E2E1DA] pb-8 md:flex-row md:items-end">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#5C5B57]">Archive &amp; Sun Study Log</p>
          <h1 className="font-display text-3xl font-normal tracking-tight text-[#141413] md:text-4xl">
            Session History
          </h1>
          <p className="max-w-xl text-sm text-[#5C5B57]">
            Every uploaded photo and its five generated lighting studies are saved locally in this
            browser. Open any session to adjust sun angles, compare before and after, or re-export.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center justify-center rounded-lg bg-[#141413] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#2C2B28] whitespace-nowrap shrink-0 cursor-pointer"
        >
          New Photo Session
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-lg bg-[#EAE9E2] p-1 w-fit">
          {(
            [
              { id: "all", label: `All (${sessions.length})` },
              {
                id: "favorites",
                label: `Saved (${sessions.filter((s) => s.favorite).length})`,
              },
              { id: "ai-directed", label: "AI Directed" },
              { id: "preset", label: "Sun Presets" },
            ] as { id: HistoryFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? "bg-white text-[#141413] shadow-sm"
                  : "text-[#5C5B57] hover:text-[#141413]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787771]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sessions or sun phase..."
            className="w-full rounded-lg border border-[#D4D2C9] bg-white py-2 pl-9 pr-3 text-xs text-[#141413] placeholder:text-[#787771] focus:border-[#141413] focus:outline-none"
          />
        </div>
      </div>

      {/* Session List */}
      {filtered.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-[#D4D2C9] bg-white px-6 py-16 text-center">
          <p className="font-display text-xl text-[#141413]">
            {sessions.length === 0 ? "No sessions archived yet" : "No matching sessions"}
          </p>
          <p className="mt-2 text-sm text-[#5C5B57]">
            {sessions.length === 0
              ? "Upload a photo in the Studio to generate five sun lighting studies and save them here automatically."
              : "Try clearing your search or switching the filter tab above."}
          </p>
          {sessions.length === 0 && (
            <button
              type="button"
              onClick={onStartNew}
              className="mt-6 inline-flex items-center rounded-lg bg-[#141413] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#2C2B28] cursor-pointer"
            >
              Open Studio
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {filtered.map((session) => {
            const isActive = session.id === activeSessionId;
            const isEditing = editingId === session.id;

            return (
              <article
                key={session.id}
                className="rounded-2xl border border-[#E2E1DA] bg-white p-5 transition-colors hover:border-[#C7C5BB] md:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 space-y-1.5">
                    {isEditing ? (
                      <form
                        className="flex items-center gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const trimmed = draftTitle.trim();
                          if (trimmed) onRenameSession(session.id, trimmed);
                          setEditingId(null);
                        }}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          className="rounded-md border border-[#141413] px-2.5 py-1 text-sm font-medium text-[#141413] focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save title"
                          className="rounded-md bg-[#141413] p-1.5 text-white cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="rounded-md border border-[#D4D2C9] p-1.5 text-[#5C5B57] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <h2 className="truncate font-display text-xl font-normal text-[#141413]">
                          {session.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(session.id);
                            setDraftTitle(session.title);
                          }}
                          aria-label={`Rename ${session.title}`}
                          className="text-[#787771] hover:text-[#141413] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Clean unboxed metadata (Zero-Pill rule) */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5B57] font-mono tabular-nums">
                      <span>{formatTimestamp(session.updatedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{session.mode === "ai-directed" ? "AI Art Directed" : "Sun Study Presets"}</span>
                      <span aria-hidden="true">·</span>
                      <span>{session.aspectRatio === "original" ? "Original Ratio" : session.aspectRatio}</span>
                      {isActive && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B45309] font-medium">Open in Studio</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(session.id)}
                      aria-label={session.favorite ? "Remove from saved" : "Save session"}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                        session.favorite
                          ? "border-[#B45309]/40 bg-[#F5EBE0] text-[#B45309]"
                          : "border-[#E2E1DA] bg-white text-[#5C5B57] hover:border-[#141413] hover:text-[#141413]"
                      }`}
                    >
                      <Heart
                        className="h-3.5 w-3.5"
                        fill={session.favorite ? "currentColor" : "none"}
                      />
                    </button>
                    <button
                      type="button"
                      disabled={exportingId === session.id}
                      onClick={() => handleExportSheet(session)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E1DA] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] hover:bg-[#EFEFE9] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{exportingId === session.id ? "Exporting..." : "Contact Sheet"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRestoreSession(session)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2C2B28] cursor-pointer whitespace-nowrap"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      aria-label={`Delete ${session.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E1DA] bg-white text-[#787771] hover:border-red-300 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Filmstrip: Original + 5 Studies */}
                <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
                  <button
                    type="button"
                    onClick={() => onRestoreSession(session)}
                    className="group space-y-1.5 text-left cursor-pointer"
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#EFEFE9]">
                      <img
                        src={session.sourceDataUrl}
                        alt="Original source"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <p className="truncate font-mono text-[11px] text-[#5C5B57]">00 · Original</p>
                  </button>

                  {session.looks.map((look, i) => (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => onRestoreSession(session)}
                      className="group space-y-1.5 text-left cursor-pointer"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden rounded-lg bg-[#EFEFE9]">
                        <img
                          src={look.imageDataUrl}
                          alt={look.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <p className="truncate text-[11px] font-medium text-[#141413]">
                        0{i + 1} · {look.name}
                      </p>
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
