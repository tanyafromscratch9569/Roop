import { useEffect, useState } from "react";
import { RotateCcw, Save, X } from "lucide-react";
import type { AspectRatioOption, GeneratedLook, StudioAdjustments } from "../types/studio";
import { renderLookOnCanvas } from "../lib/imageProcessor";

interface StudioEditorModalProps {
  look: GeneratedLook;
  sourceDataUrl: string;
  aspectRatio: AspectRatioOption;
  onClose: () => void;
  onSave: (lookId: string, adjustments: StudioAdjustments, sunColorHex: string, shadowColorHex: string) => Promise<void>;
}

const SLIDERS: {
  key: Exclude<keyof StudioAdjustments, "monochrome">;
  label: string;
  min: number;
  max: number;
  unit?: string;
}[] = [
  { key: "sunIntensity", label: "Sun Light Intensity", min: 0, max: 65, unit: "%" },
  { key: "sunAngle", label: "Sun Direction Angle", min: 0, max: 360, unit: "°" },
  { key: "exposure", label: "Exposure", min: -35, max: 35 },
  { key: "contrast", label: "Contrast", min: -30, max: 45 },
  { key: "highlights", label: "Highlights", min: -40, max: 35 },
  { key: "shadows", label: "Shadows", min: -35, max: 45 },
  { key: "warmth", label: "Warmth", min: -45, max: 55 },
  { key: "tint", label: "Tint", min: -25, max: 25 },
  { key: "saturation", label: "Saturation", min: -100, max: 35 },
  { key: "fade", label: "Matte Fade", min: 0, max: 28 },
  { key: "grain", label: "Film Grain", min: 0, max: 38, unit: "%" },
  { key: "vignette", label: "Optical Vignette", min: 0, max: 50, unit: "%" },
];

export function StudioEditorModal({
  look,
  sourceDataUrl,
  aspectRatio,
  onClose,
  onSave,
}: StudioEditorModalProps) {
  const [draft, setDraft] = useState<StudioAdjustments>({ ...look.adjustments });
  const [sunColorHex, setSunColorHex] = useState(look.sunColorHex);
  const [shadowColorHex, setShadowColorHex] = useState(look.shadowColorHex);
  const [previewUrl, setPreviewUrl] = useState(look.imageDataUrl);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      renderLookOnCanvas(sourceDataUrl, draft, {
        sunColorHex,
        shadowColorHex,
        aspectRatio,
        maxEdge: 760,
        quality: 0.84,
      })
        .then((res) => {
          if (active) setPreviewUrl(res.dataUrl);
        })
        .catch(() => {
          // Keep previous preview if interrupted
        });
    }, 65);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft, sunColorHex, shadowColorHex, sourceDataUrl, aspectRatio]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(look.id, draft, sunColorHex, shadowColorHex);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 md:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Fine-tune ${look.name}`}
    >
      <div className="flex max-h-[92vh] w-full max-w-[1140px] flex-col overflow-hidden rounded-2xl bg-[#F6F6F3] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E1DA] bg-white px-6 py-4">
          <div>
            <p className="font-mono text-[11px] text-[#5C5B57] tabular-nums">
              {look.sunPhase} · {look.sunElevation}
            </p>
            <h2 className="font-display text-xl font-normal text-[#141413]">
              Fine-Tune — {look.name}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft({ ...look.adjustments });
                setSunColorHex(look.sunColorHex);
                setShadowColorHex(look.shadowColorHex);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2C9] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] hover:bg-[#EFEFE9] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C5B57] hover:bg-[#EFEFE9] hover:text-[#141413] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12">
          {/* Preview Canvas */}
          <div className="flex items-center justify-center bg-[#181816] p-6 lg:col-span-7 min-h-[280px]">
            <img
              src={previewUrl}
              alt={`Live preview of ${look.name}`}
              referrerPolicy="no-referrer"
              className="max-h-[64vh] max-w-full rounded-lg object-contain shadow-lg"
            />
          </div>

          {/* Controls */}
          <div className="flex flex-col border-t border-[#E2E1DA] bg-white lg:col-span-5 lg:border-t-0 lg:border-l min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Monochrome + Light Tints */}
              <div className="flex items-center justify-between border-b border-[#E2E1DA] pb-4">
                <label className="flex items-center gap-2.5 text-xs font-medium text-[#141413] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.monochrome}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        monochrome: e.target.checked,
                        saturation: e.target.checked ? -100 : 0,
                      }))
                    }
                    className="h-4 w-4 accent-[#141413]"
                  />
                  <span>Monochrome Silver Print</span>
                </label>

                <div className="flex items-center gap-3 text-xs text-[#5C5B57]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <span>Key</span>
                    <input
                      type="color"
                      value={sunColorHex}
                      onChange={(e) => setSunColorHex(e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border border-[#D4D2C9] bg-transparent"
                      aria-label="Sun key light color"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <span>Shadow</span>
                    <input
                      type="color"
                      value={shadowColorHex}
                      onChange={(e) => setShadowColorHex(e.target.value)}
                      className="h-6 w-6 cursor-pointer rounded border border-[#D4D2C9] bg-transparent"
                      aria-label="Shadow fill color"
                    />
                  </label>
                </div>
              </div>

              {/* Numeric Sliders */}
              <div className="space-y-4">
                {SLIDERS.map((s) => {
                  const disabled = draft.monochrome && (s.key === "warmth" || s.key === "tint" || s.key === "saturation");
                  const value = draft[s.key];
                  return (
                    <div key={s.key} className={disabled ? "opacity-40 pointer-events-none" : ""}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-[#141413]">{s.label}</span>
                        <span className="font-mono text-[#5C5B57] tabular-nums">
                          {value > 0 && s.min < 0 ? `+${value}` : value}
                          {s.unit ?? ""}
                        </span>
                      </div>
                      <input
                        type="range"
                        className="studio-slider"
                        min={s.min}
                        max={s.max}
                        step={1}
                        value={value}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            [s.key]: Number(e.target.value),
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E1DA] bg-[#F6F6F3] px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#D4D2C9] bg-white px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#EFEFE9] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-5 py-2 text-xs font-medium text-white hover:bg-[#2C2B28] disabled:opacity-60 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isSaving ? "Saving..." : "Apply to Study"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
