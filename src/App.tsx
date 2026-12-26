import { useEffect, useRef, useState, useCallback } from "react";
import {
  Download,
  Heart,
  Layers,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Check,
  AlertCircle,
  Pencil,
  X,
  ArrowRight,
  Maximize2,
} from "lucide-react";
import type {
  AppView,
  AspectRatioOption,
  DirectionResponse,
  GeneratedLook,
  LookRecipe,
  StudioAdjustments,
  StudioSession,
} from "./types/studio";
import { BASE_SUN_RECIPES, varyRecipe } from "./lib/sunPresets";
import {
  createAnalysisThumbnail,
  downloadDataUrl,
  generateContactSheet,
  normalizeImageFile,
  normalizeImageUrl,
  renderLookOnCanvas,
} from "./lib/imageProcessor";
import { deleteSession, listSessions, saveSession } from "./lib/historyDb";
import { TopNav } from "./components/TopNav";
import { DropZoneHero } from "./components/DropZoneHero";
import { CompareLightbox } from "./components/CompareLightbox";
import { StudioEditorModal } from "./components/StudioEditorModal";
import { HistoryView } from "./components/HistoryView";
import { GuideView } from "./components/GuideView";

const ASPECT_OPTIONS: { id: AspectRatioOption; label: string }[] = [
  { id: "original", label: "Original" },
  { id: "4:5", label: "4:5" },
  { id: "3:4", label: "3:4" },
  { id: "1:1", label: "1:1" },
  { id: "16:9", label: "16:9" },
];

function createSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function titleFromFileName(name: string): string {
  const base = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  if (!base) return "Studio Light Study";
  return base
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeView, setActiveView] = useState<AppView>("studio");
  const [sessions, setSessions] = useState<StudioSession[]>([]);
  const [activeSession, setActiveSession] = useState<StudioSession | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState("");
  const [isDirecting, setIsDirecting] = useState(false);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [isExportingSheet, setIsExportingSheet] = useState(false);
  const [directionNote, setDirectionNote] = useState("");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [editingLook, setEditingLook] = useState<GeneratedLook | null>(null);

  const [isRenamingTitle, setIsRenamingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  // Load persistent session history from IndexedDB on boot
  useEffect(() => {
    listSessions()
      .then((loaded) => {
        setSessions(loaded);
      })
      .catch(() => {
        // IndexedDB unavailable or blocked
      });
  }, []);

  const persistSession = useCallback(async (session: StudioSession) => {
    setActiveSession(session);
    setSessions((prev) => {
      const next = [session, ...prev.filter((s) => s.id !== session.id)];
      next.sort((a, b) => b.updatedAt - a.updatedAt);
      return next;
    });
    try {
      await saveSession(session);
    } catch {
      setErrorMessage("Could not save this session to local browser history.");
    }
  }, []);

  const renderAllFive = useCallback(
    async (
      sourceDataUrl: string,
      recipes: LookRecipe[],
      aspectRatio: AspectRatioOption
    ): Promise<GeneratedLook[]> => {
      const results: GeneratedLook[] = [];
      for (let i = 0; i < recipes.length; i++) {
        const r = recipes[i];
        setProcessingLabel(`Rendering 0${i + 1} / 05 — ${r.name}`);
        const rendered = await renderLookOnCanvas(sourceDataUrl, r.adjustments, {
          sunColorHex: r.sunColorHex,
          shadowColorHex: r.shadowColorHex,
          aspectRatio,
          maxEdge: 1080,
          quality: 0.88,
        });
        results.push({
          ...r,
          imageDataUrl: rendered.dataUrl,
          width: rendered.width,
          height: rendered.height,
        });
      }
      return results;
    },
    []
  );

  const startSessionFromDataUrl = useCallback(
    async (sourceDataUrl: string, fileName: string, customTitle?: string) => {
      setErrorMessage(null);
      setActiveView("studio");
      setIsProcessing(true);
      setProcessingLabel("Preparing source image...");
      try {
        const ratio: AspectRatioOption = activeSession?.aspectRatio ?? "original";
        const looks = await renderAllFive(sourceDataUrl, BASE_SUN_RECIPES, ratio);
        const now = Date.now();
        const session: StudioSession = {
          id: createSessionId(),
          title: customTitle || titleFromFileName(fileName),
          createdAt: now,
          updatedAt: now,
          sourceFileName: fileName,
          sourceDataUrl,
          aspectRatio: ratio,
          mode: "preset",
          favorite: false,
          looks,
        };
        await persistSession(session);
        showToast("Created 5 lighting studies and saved to History");
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not process the selected image."
        );
      } finally {
        setIsProcessing(false);
        setProcessingLabel("");
      }
    },
    [activeSession?.aspectRatio, persistSession, renderAllFive, showToast]
  );

  const handleFileSelected = async (file: File) => {
    setErrorMessage(null);
    setIsProcessing(true);
    setProcessingLabel("Reading image...");
    try {
      const normalized = await normalizeImageFile(file, 1500);
      await startSessionFromDataUrl(normalized, file.name);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Unable to load that image file.");
      setIsProcessing(false);
      setProcessingLabel("");
    }
  };

  const handleSampleSelected = async (url: string, fileName: string, label: string) => {
    setErrorMessage(null);
    setIsProcessing(true);
    setProcessingLabel("Loading sample photograph...");
    try {
      const normalized = await normalizeImageUrl(url, 1500);
      await startSessionFromDataUrl(normalized, fileName, label);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not load sample image.");
      setIsProcessing(false);
      setProcessingLabel("");
    }
  };

  const handleAiArtDirect = async () => {
    if (!activeSession || isDirecting || isProcessing) return;
    setErrorMessage(null);
    setIsDirecting(true);
    setProcessingLabel("Analyzing lighting & subject...");
    try {
      const thumb = await createAnalysisThumbnail(activeSession.sourceDataUrl, 768);
      const response = await fetch("/api/direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: thumb,
          mimeType: "image/jpeg",
          focusNote: directionNote.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Art direction request failed.");
      }
      const directed = data as DirectionResponse;
      setIsProcessing(true);
      const looks = await renderAllFive(
        activeSession.sourceDataUrl,
        directed.recipes,
        activeSession.aspectRatio
      );
      const updated: StudioSession = {
        ...activeSession,
        title: directed.suggestedSessionTitle || activeSession.title,
        subjectSummary: directed.subjectSummary,
        detectedLighting: directed.detectedLighting,
        mode: "ai-directed",
        looks,
        updatedAt: Date.now(),
      };
      await persistSession(updated);
      showToast("Applied 5 custom AI-directed sun studies");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not reach the art direction service."
      );
    } finally {
      setIsDirecting(false);
      setIsProcessing(false);
      setProcessingLabel("");
    }
  };

  const handleAspectRatioChange = async (ratio: AspectRatioOption) => {
    if (!activeSession || ratio === activeSession.aspectRatio || isProcessing) return;
    setErrorMessage(null);
    setIsProcessing(true);
    setProcessingLabel(`Reframing to ${ratio}...`);
    try {
      const looks = await renderAllFive(activeSession.sourceDataUrl, activeSession.looks, ratio);
      const updated: StudioSession = {
        ...activeSession,
        aspectRatio: ratio,
        looks,
        updatedAt: Date.now(),
      };
      await persistSession(updated);
    } catch {
      setErrorMessage("Failed to update aspect ratio.");
    } finally {
      setIsProcessing(false);
      setProcessingLabel("");
    }
  };

  const handleRegenerateAll = async () => {
    if (!activeSession || isProcessing) return;
    setErrorMessage(null);
    setIsProcessing(true);
    try {
      const variedRecipes = activeSession.looks.map((l) => varyRecipe(l));
      const looks = await renderAllFive(
        activeSession.sourceDataUrl,
        variedRecipes,
        activeSession.aspectRatio
      );
      const updated: StudioSession = {
        ...activeSession,
        looks,
        updatedAt: Date.now(),
      };
      await persistSession(updated);
      showToast("Generated fresh lighting variations");
    } catch {
      setErrorMessage("Failed to regenerate lighting variations.");
    } finally {
      setIsProcessing(false);
      setProcessingLabel("");
    }
  };

  const handleRegenerateSingle = async (lookId: string) => {
    if (!activeSession || regeneratingId) return;
    const target = activeSession.looks.find((l) => l.id === lookId);
    if (!target) return;
    setRegeneratingId(lookId);
    try {
      const varied = varyRecipe(target);
      const rendered = await renderLookOnCanvas(
        activeSession.sourceDataUrl,
        varied.adjustments,
        {
          sunColorHex: varied.sunColorHex,
          shadowColorHex: varied.shadowColorHex,
          aspectRatio: activeSession.aspectRatio,
          maxEdge: 1080,
          quality: 0.88,
        }
      );
      const nextLooks = activeSession.looks.map((l) =>
        l.id === lookId
          ? {
              ...varied,
              imageDataUrl: rendered.dataUrl,
              width: rendered.width,
              height: rendered.height,
            }
          : l
      );
      await persistSession({
        ...activeSession,
        looks: nextLooks,
        updatedAt: Date.now(),
      });
      showToast(`Updated ${target.name}`);
    } catch {
      setErrorMessage("Could not regenerate that lighting look.");
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleSaveLookEdit = async (
    lookId: string,
    adjustments: StudioAdjustments,
    sunColorHex: string,
    shadowColorHex: string
  ) => {
    if (!activeSession) return;
    const rendered = await renderLookOnCanvas(activeSession.sourceDataUrl, adjustments, {
      sunColorHex,
      shadowColorHex,
      aspectRatio: activeSession.aspectRatio,
      maxEdge: 1080,
      quality: 0.9,
    });
    const nextLooks = activeSession.looks.map((l) =>
      l.id === lookId
        ? {
            ...l,
            adjustments,
            sunColorHex,
            shadowColorHex,
            imageDataUrl: rendered.dataUrl,
            width: rendered.width,
            height: rendered.height,
            editedByUser: true,
          }
        : l
    );
    await persistSession({
      ...activeSession,
      looks: nextLooks,
      updatedAt: Date.now(),
    });
    showToast("Saved adjustments to session history");
  };

  const handleDownloadAll = () => {
    if (!activeSession) return;
    const base = activeSession.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "helios";
    activeSession.looks.forEach((look, idx) => {
      const slug = look.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      setTimeout(() => {
        downloadDataUrl(look.imageDataUrl, `${base}-0${idx + 1}-${slug}.jpg`);
      }, idx * 180);
    });
    showToast("Downloading all 5 images");
  };

  const handleExportContactSheet = async () => {
    if (!activeSession || isExportingSheet) return;
    setIsExportingSheet(true);
    try {
      const sheet = await generateContactSheet(
        activeSession.title,
        activeSession.sourceDataUrl,
        activeSession.looks
      );
      const base = activeSession.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "helios";
      downloadDataUrl(sheet, `${base}-contact-sheet.jpg`);
      showToast("Exported editorial contact sheet");
    } catch {
      setErrorMessage("Could not generate contact sheet.");
    } finally {
      setIsExportingSheet(false);
    }
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSession?.id === id) {
        setActiveSession(null);
      }
      showToast("Removed session from history");
    } catch {
      setErrorMessage("Could not delete session from history.");
    }
  };

  const handleToggleFavorite = async (id: string) => {
    const target = sessions.find((s) => s.id === id);
    if (!target) return;
    const updated: StudioSession = {
      ...target,
      favorite: !target.favorite,
      updatedAt: Date.now(),
    };
    setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    if (activeSession?.id === id) setActiveSession(updated);
    try {
      await saveSession(updated);
    } catch {
      // ignore
    }
  };

  const handleRenameSession = async (id: string, title: string) => {
    const target = sessions.find((s) => s.id === id);
    if (!target) return;
    const updated: StudioSession = {
      ...target,
      title,
      updatedAt: Date.now(),
    };
    setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    if (activeSession?.id === id) setActiveSession(updated);
    try {
      await saveSession(updated);
    } catch {
      // ignore
    }
  };

  const triggerUpload = () => fileInputRef.current?.click();

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F6F3] text-[#141413]">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelected(file);
          e.target.value = "";
        }}
      />

      <TopNav
        activeView={activeView}
        onNavigate={setActiveView}
        onUploadClick={triggerUpload}
        historyCount={sessions.length}
      />

      <main className="flex-1">
        {/* Global Inline Error Banner */}
        {errorMessage && (
          <div className="mx-auto max-w-[1360px] px-6 pt-5 md:px-10">
            <div className="flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <p>{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                aria-label="Dismiss error"
                className="text-red-700 hover:text-red-950 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STUDIO VIEW */}
        {activeView === "studio" && !activeSession && (
          <DropZoneHero
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            onUploadClick={triggerUpload}
            historyCount={sessions.length}
            onOpenHistory={() => setActiveView("history")}
            isProcessing={isProcessing}
          />
        )}

        {activeView === "studio" && activeSession && (
          <div className="mx-auto max-w-[1360px] px-6 py-8 md:px-10 md:py-10">
            {/* Session Header */}
            <div className="flex flex-col justify-between gap-6 border-b border-[#E2E1DA] pb-7 lg:flex-row lg:items-end">
              <div className="min-w-0 space-y-2">
                {isRenamingTitle ? (
                  <form
                    className="flex items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const clean = titleDraft.trim();
                      if (clean) handleRenameSession(activeSession.id, clean);
                      setIsRenamingTitle(false);
                    }}
                  >
                    <input
                      type="text"
                      autoFocus
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      className="rounded-lg border border-[#141413] bg-white px-3 py-1.5 font-display text-2xl text-[#141413] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#141413] p-2 text-white cursor-pointer"
                      aria-label="Save session title"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsRenamingTitle(false)}
                      className="rounded-lg border border-[#D4D2C9] bg-white p-2 text-[#5C5B57] cursor-pointer"
                      aria-label="Cancel rename"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-3">
                    <h1 className="truncate font-display text-3xl font-normal tracking-tight text-[#141413] md:text-4xl">
                      {activeSession.title}
                    </h1>
                    <button
                      type="button"
                      onClick={() => {
                        setTitleDraft(activeSession.title);
                        setIsRenamingTitle(true);
                      }}
                      aria-label="Rename session"
                      className="text-[#787771] hover:text-[#141413] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Unboxed metadata row */}
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#5C5B57] tabular-nums">
                  <span>{activeSession.looks.length} light studies</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {activeSession.mode === "ai-directed"
                      ? "AI Art Directed"
                      : "Calibrated Sun Presets"}
                  </span>
                  {activeSession.detectedLighting && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{activeSession.detectedLighting}</span>
                    </>
                  )}
                </div>

                {activeSession.subjectSummary && (
                  <p className="max-w-2xl text-sm text-[#5C5B57]">
                    {activeSession.subjectSummary}
                  </p>
                )}
              </div>

              {/* Primary Export & Session Actions */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(activeSession.id)}
                  aria-label={activeSession.favorite ? "Remove from saved" : "Save session"}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    activeSession.favorite
                      ? "border-[#B45309]/40 bg-[#F5EBE0] text-[#B45309]"
                      : "border-[#D4D2C9] bg-white text-[#5C5B57] hover:border-[#141413] hover:text-[#141413]"
                  }`}
                >
                  <Heart
                    className="h-4 w-4"
                    fill={activeSession.favorite ? "currentColor" : "none"}
                  />
                </button>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleRegenerateAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2C9] bg-white px-3.5 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#EFEFE9] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isProcessing && !isDirecting ? "animate-spin" : ""}`} />
                  <span>Vary All 5</span>
                </button>
                <button
                  type="button"
                  disabled={isExportingSheet}
                  onClick={handleExportContactSheet}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2C9] bg-white px-3.5 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#EFEFE9] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>{isExportingSheet ? "Building Sheet..." : "Contact Sheet"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2C2B28] cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download All 5</span>
                </button>
              </div>
            </div>

            {/* Workspace Toolbar: Aspect Ratio + AI Art Direction */}
            <div className="mt-6 flex flex-col gap-4 rounded-xl border border-[#E2E1DA] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-[#5C5B57] whitespace-nowrap">
                  Aspect Ratio
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-[#EFEFE9] p-1">
                  {ASPECT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isProcessing}
                      onClick={() => handleAspectRatioChange(opt.id)}
                      className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                        activeSession.aspectRatio === opt.id
                          ? "bg-white text-[#141413] shadow-sm"
                          : "text-[#5C5B57] hover:text-[#141413]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:flex-1 lg:max-w-xl">
                <input
                  type="text"
                  value={directionNote}
                  onChange={(e) => setDirectionNote(e.target.value)}
                  placeholder="Optional mood note (e.g. warm magazine portrait, crisp shadows)"
                  className="flex-1 rounded-lg border border-[#D4D2C9] bg-[#F6F6F3] px-3 py-2 text-xs text-[#141413] placeholder:text-[#787771] focus:border-[#141413] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isDirecting || isProcessing}
                  onClick={handleAiArtDirect}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#141413] bg-white px-4 py-2 text-xs font-medium text-[#141413] transition-colors hover:bg-[#141413] hover:text-white cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Sparkles className={`h-3.5 w-3.5 ${isDirecting ? "animate-pulse" : ""}`} />
                  <span>{isDirecting ? "Directing..." : "AI Art Direct"}</span>
                </button>
              </div>
            </div>

            {/* Progress indicator line when processing */}
            {isProcessing && processingLabel && (
              <div className="mt-4 flex items-center gap-3 text-xs font-mono text-[#B45309] tabular-nums">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>{processingLabel}</span>
              </div>
            )}

            {/* 3x2 Gallery Grid: Original Source + 5 Generated Studies */}
            <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {/* 00. Original Source Card */}
              <article className="flex flex-col">
                <div className="relative overflow-hidden rounded-xl border border-[#E2E1DA] bg-[#EAE9E2]">
                  <div
                    className="w-full"
                    style={{
                      aspectRatio:
                        activeSession.looks[0]
                          ? `${activeSession.looks[0].width} / ${activeSession.looks[0].height}`
                          : "4 / 5",
                    }}
                  >
                    <img
                      src={activeSession.sourceDataUrl}
                      alt="Original uploaded reference photograph"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <div className="mt-3.5 flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-[#5C5B57] tabular-nums">
                      00 · Reference Source
                    </p>
                    <h2 className="mt-0.5 truncate font-display text-lg font-normal text-[#141413]">
                      Original Photo
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={triggerUpload}
                    className="text-xs font-medium text-[#5C5B57] underline-offset-4 hover:text-[#141413] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Replace
                  </button>
                </div>
                <p className="mt-1 truncate text-xs text-[#787771]">
                  {activeSession.sourceFileName}
                </p>
              </article>

              {/* 01..05 Generated Professional Studies */}
              {activeSession.looks.map((look, index) => {
                const isBusy = regeneratingId === look.id;
                const safeSlug = `${activeSession.title}-${look.name}`
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-");

                return (
                  <article key={look.id} className="group flex flex-col">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(index)}
                      className="relative block w-full overflow-hidden rounded-xl border border-[#E2E1DA] bg-[#EAE9E2] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2"
                      aria-label={`Compare ${look.name} with original`}
                    >
                      <div
                        className="w-full"
                        style={{ aspectRatio: `${look.width} / ${look.height}` }}
                      >
                        <img
                          src={look.imageDataUrl}
                          alt={`${look.name} professional light study`}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                            isBusy ? "opacity-50" : "opacity-100"
                          }`}
                        />
                      </div>

                      <div className="pointer-events-none absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <Maximize2 className="h-3.5 w-3.5" />
                      </div>
                    </button>

                    <div className="mt-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[11px] text-[#B45309] tabular-nums">
                          0{index + 1} · {look.sunPhase}
                        </p>
                        <h2 className="mt-0.5 truncate font-display text-lg font-normal text-[#141413]">
                          {look.name}
                        </h2>
                      </div>
                      <p className="shrink-0 font-mono text-[11px] text-[#787771] tabular-nums pt-0.5">
                        {look.sunElevation}
                      </p>
                    </div>

                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5C5B57]">
                      {look.moodNote}
                    </p>

                    {/* Functional Action Row */}
                    <div className="mt-3 flex items-center gap-4 border-t border-[#E2E1DA] pt-2.5 text-xs font-medium text-[#5C5B57]">
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(index)}
                        className="hover:text-[#141413] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Compare
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingLook(look)}
                        className="inline-flex items-center gap-1 hover:text-[#141413] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        <span>Tune</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRegenerateSingle(look.id)}
                        className="inline-flex items-center gap-1 hover:text-[#141413] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3 w-3 ${isBusy ? "animate-spin" : ""}`} />
                        <span>Vary</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadDataUrl(look.imageDataUrl, `${safeSlug}.jpg`)}
                        className="ml-auto inline-flex items-center gap-1 text-[#141413] hover:text-[#B45309] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Download className="h-3 w-3" />
                        <span>Save</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Quiet History Shelf at Bottom of Studio */}
            {sessions.length > 1 && (
              <section className="mt-16 border-t border-[#E2E1DA] pt-10">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#5C5B57]">Recent Sessions</p>
                    <h2 className="mt-1 font-display text-2xl font-normal text-[#141413]">
                      History of Light Studies
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView("history")}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413] hover:text-[#B45309] whitespace-nowrap cursor-pointer"
                  >
                    <span>View All ({sessions.length})</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {sessions
                    .filter((s) => s.id !== activeSession.id)
                    .slice(0, 4)
                    .map((session) => (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => {
                          setActiveSession(session);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="group flex items-center gap-3.5 rounded-xl border border-[#E2E1DA] bg-white p-3 text-left transition-colors hover:border-[#141413] cursor-pointer"
                      >
                        <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-[#EAE9E2]">
                          <img
                            src={session.looks[0]?.imageDataUrl || session.sourceDataUrl}
                            alt={session.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#141413]">
                            {session.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] text-[#5C5B57] tabular-nums">
                            {new Date(session.updatedAt).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                            })}{" "}
                            · 5 studies
                          </p>
                        </div>
                      </button>
                    ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* HISTORY VIEW */}
        {activeView === "history" && (
          <HistoryView
            sessions={sessions}
            activeSessionId={activeSession?.id ?? null}
            onRestoreSession={(session) => {
              setActiveSession(session);
              setActiveView("studio");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onDeleteSession={handleDeleteSession}
            onToggleFavorite={handleToggleFavorite}
            onRenameSession={handleRenameSession}
            onStartNew={() => {
              setActiveSession(null);
              setActiveView("studio");
            }}
          />
        )}

        {/* GUIDE VIEW */}
        {activeView === "guide" && (
          <GuideView onStartStudio={() => setActiveView("studio")} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-auto border-t border-[#E2E1DA] bg-[#F6F6F3]">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-3 px-6 py-6 text-xs text-[#5C5B57] sm:flex-row sm:items-center md:px-10">
          <p>Helios Studio · Photos and session history are stored locally in your browser.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView("studio")}
              className="hover:text-[#141413] cursor-pointer"
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => setActiveView("history")}
              className="hover:text-[#141413] cursor-pointer"
            >
              History
            </button>
            <button
              type="button"
              onClick={() => setActiveView("guide")}
              className="hover:text-[#141413] cursor-pointer"
            >
              Sun Study Guide
            </button>
          </div>
        </div>
      </footer>

      {/* Lightbox Comparison Modal */}
      {lightboxIndex !== null && activeSession && (
        <CompareLightbox
          looks={activeSession.looks}
          activeIndex={lightboxIndex}
          sourceDataUrl={activeSession.sourceDataUrl}
          sessionTitle={activeSession.title}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
          onEditLook={(look) => setEditingLook(look)}
          onRegenerateLook={handleRegenerateSingle}
          regeneratingId={regeneratingId}
        />
      )}

      {/* Fine-Tune Studio Editor Modal */}
      {editingLook && activeSession && (
        <StudioEditorModal
          look={editingLook}
          sourceDataUrl={activeSession.sourceDataUrl}
          aspectRatio={activeSession.aspectRatio}
          onClose={() => setEditingLook(null)}
          onSave={handleSaveLookEdit}
        />
      )}

      {/* Processing Overlay on Hero Upload */}
      {isProcessing && !activeSession && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F6F6F3]/90 backdrop-blur-sm">
          <RefreshCw className="h-6 w-6 animate-spin text-[#141413]" />
          <p className="mt-4 font-display text-xl text-[#141413]">Creating 5 light studies</p>
          <p className="mt-1 font-mono text-xs text-[#5C5B57] tabular-nums">
            {processingLabel || "Processing your photograph..."}
          </p>
        </div>
      )}

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-40 rounded-lg bg-[#141413] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
