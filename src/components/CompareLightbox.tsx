import { useEffect, useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Copy,
  Download,
  RefreshCw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { GeneratedLook } from "../types/studio";
import { downloadDataUrl } from "../lib/imageProcessor";

interface CompareLightboxProps {
  looks: GeneratedLook[];
  activeIndex: number;
  sourceDataUrl: string;
  sessionTitle: string;
  onClose: () => void;
  onChangeIndex: (idx: number) => void;
  onEditLook: (look: GeneratedLook) => void;
  onRegenerateLook: (lookId: string) => void;
  regeneratingId: string | null;
}

export function CompareLightbox({
  looks,
  activeIndex,
  sourceDataUrl,
  sessionTitle,
  onClose,
  onChangeIndex,
  onEditLook,
  onRegenerateLook,
  regeneratingId,
}: CompareLightboxProps) {
  const [splitPct, setSplitPct] = useState(50);
  const [showCompare, setShowCompare] = useState(true);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const look = looks[activeIndex];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onChangeIndex((activeIndex - 1 + looks.length) % looks.length);
      if (e.key === "ArrowRight") onChangeIndex((activeIndex + 1) % looks.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, looks.length, onChangeIndex, onClose]);

  if (!look) return null;

  const updateSplitFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(0, Math.min(100, pct)));
  };

  const handleCopyPrompt = async () => {
    if (!look.promptHint) return;
    try {
      await navigator.clipboard.writeText(look.promptHint);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const safeSlug = `${sessionTitle}-${look.name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0E0E0D]/95 text-[#F6F6F3]"
      role="dialog"
      aria-modal="true"
      aria-label={`${look.name} light study comparison`}
    >
      {/* Top toolbar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-white/60 font-mono tabular-nums">
            <span>0{activeIndex + 1} / 0{looks.length}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{look.sunPhase}</span>
            <span aria-hidden="true">·</span>
            <span>{look.sunElevation}</span>
          </div>
          <h2 className="mt-0.5 truncate font-display text-xl font-normal text-white">
            {look.name}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showCompare
                ? "border-white/40 bg-white text-[#141413]"
                : "border-white/20 text-white/85 hover:border-white/40"
            }`}
          >
            {showCompare ? "Split Compare On" : "Split Compare Off"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 text-white/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Viewer Canvas */}
      <div className="flex flex-1 min-h-0 flex-col lg:flex-row">
        <div className="relative flex flex-1 min-h-0 items-center justify-center p-4 md:p-8 select-none">
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + looks.length) % looks.length)}
            aria-label="Previous variation"
            className="absolute left-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white/90 transition-colors hover:bg-black/80 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            ref={containerRef}
            onPointerDown={(e) => {
              if (!showCompare) return;
              draggingRef.current = true;
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
              updateSplitFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current || !showCompare) return;
              updateSplitFromClientX(e.clientX);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            className={`relative max-h-full max-w-full overflow-hidden rounded-lg bg-[#1A1A18] ${
              showCompare ? "cursor-ew-resize" : ""
            }`}
            style={{ aspectRatio: `${look.width} / ${look.height}` }}
          >
            {/* Rendered professional image (base) */}
            <img
              src={look.imageDataUrl}
              alt={look.name}
              referrerPolicy="no-referrer"
              className="block h-full w-full object-cover pointer-events-none"
            />

            {/* Original source clipped left */}
            {showCompare && (
              <>
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                >
                  <img
                    src={sourceDataUrl}
                    alt="Original unmodified photo"
                    referrerPolicy="no-referrer"
                    className="block h-full w-full object-cover"
                  />
                </div>

                {/* Vertical divider line & handle */}
                <div
                  className="absolute inset-y-0 w-[1.5px] bg-white/90 pointer-events-none"
                  style={{ left: `${splitPct}%` }}
                >
                  <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#141413] shadow-lg">
                    <ChevronLeft className="h-3.5 w-3.5 -mr-1" />
                    <ChevronRight className="h-3.5 w-3.5 -ml-1" />
                  </div>
                </div>

                <span className="absolute top-3 left-3 rounded bg-black/60 px-2 py-1 font-mono text-[10px] tracking-wide text-white pointer-events-none">
                  ORIGINAL
                </span>
                <span className="absolute top-3 right-3 rounded bg-black/60 px-2 py-1 font-mono text-[10px] tracking-wide text-white pointer-events-none">
                  {look.name.toUpperCase()}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % looks.length)}
            aria-label="Next variation"
            className="absolute right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white/90 transition-colors hover:bg-black/80 cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Right detail sidebar */}
        <aside className="flex w-full shrink-0 flex-col justify-between gap-6 border-t border-white/10 bg-[#151513] p-6 lg:w-[360px] lg:border-t-0 lg:border-l overflow-y-auto">
          <div className="space-y-6">
            <div>
              <p className="text-xs font-medium text-white/55">Lighting Study Note</p>
              <p className="mt-2 text-sm leading-relaxed text-white/90">{look.moodNote}</p>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-white/10 py-4 font-mono text-xs tabular-nums">
              <div>
                <p className="text-white/50">Exposure</p>
                <p className="mt-0.5 text-white">{look.adjustments.exposure > 0 ? `+${look.adjustments.exposure}` : look.adjustments.exposure}</p>
              </div>
              <div>
                <p className="text-white/50">Contrast</p>
                <p className="mt-0.5 text-white">{look.adjustments.contrast > 0 ? `+${look.adjustments.contrast}` : look.adjustments.contrast}</p>
              </div>
              <div>
                <p className="text-white/50">Warmth</p>
                <p className="mt-0.5 text-white">{look.adjustments.warmth > 0 ? `+${look.adjustments.warmth}` : look.adjustments.warmth}</p>
              </div>
              <div>
                <p className="text-white/50">Sun Angle</p>
                <p className="mt-0.5 text-white">{look.adjustments.sunAngle}°</p>
              </div>
              <div>
                <p className="text-white/50">Sun Intensity</p>
                <p className="mt-0.5 text-white">{look.adjustments.sunIntensity}%</p>
              </div>
              <div>
                <p className="text-white/50">Film Grain</p>
                <p className="mt-0.5 text-white">{look.adjustments.grain}%</p>
              </div>
            </div>

            {look.promptHint && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-white/55">Shoot / Lighting Prompt</p>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1 text-xs text-white/80 hover:text-white cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <p className="rounded-lg bg-white/5 p-3 text-xs leading-relaxed text-white/75">
                  {look.promptHint}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => downloadDataUrl(look.imageDataUrl, `${safeSlug}.jpg`)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-[#141413] transition-colors hover:bg-white/90 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Download High-Res Image</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditLook(look);
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Fine-Tune</span>
              </button>
              <button
                type="button"
                disabled={regeneratingId === look.id}
                onClick={() => onRegenerateLook(look.id)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${regeneratingId === look.id ? "animate-spin" : ""}`} />
                <span>Vary Light</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
