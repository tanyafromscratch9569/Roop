import { useState, type DragEvent } from "react";
import { ArrowRight, ImagePlus, Upload } from "lucide-react";
import { SAMPLE_PHOTOS } from "../lib/sunPresets";

interface DropZoneHeroProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (url: string, fileName: string, title: string) => void;
  onUploadClick: () => void;
  historyCount: number;
  onOpenHistory: () => void;
  isProcessing: boolean;
}

export function DropZoneHero({
  onFileSelected,
  onSampleSelected,
  onUploadClick,
  historyCount,
  onOpenHistory,
  isProcessing,
}: DropZoneHeroProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onFileSelected(file);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-10 md:px-10 md:py-16">
      {/* Split-screen editorial hero */}
      <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Typography + Upload Dropzone */}
        <div className="flex flex-col justify-between gap-8 lg:col-span-6">
          <div className="space-y-5">
            <p className="text-xs font-medium text-[#5C5B57] tracking-wide">
              Digital darkroom &amp; sun lighting study
            </p>
            <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.9rem)] font-normal leading-[1.06] tracking-tight text-[#141413] [text-wrap:balance]">
              Five professional light studies from one photograph.
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-[#5C5B57]">
              Upload a portrait, product shot, or editorial frame to create five cohesive variations
              across natural sun phases—preserving the exact subject, pose, and sharp detail while
              saving every session to your local history.
            </p>
          </div>

          {/* Interactive Upload Surface */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => !isProcessing && onUploadClick()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !isProcessing) {
                e.preventDefault();
                onUploadClick();
              }
            }}
            className={`group flex flex-col items-center justify-center rounded-2xl border border-dashed px-8 py-10 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F6F3] ${
              isDragging
                ? "border-[#B45309] bg-[#F5EBE0]/60"
                : "border-[#C9C7BE] bg-white hover:border-[#141413]"
            }`}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#EFEFE9] text-[#141413] transition-transform duration-200 group-hover:scale-105">
              <Upload className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <p className="text-base font-semibold text-[#141413]">
              {isDragging ? "Drop your photo to begin" : "Drop a photo here, or click to browse"}
            </p>
            <p className="mt-1.5 text-xs text-[#5C5B57]">
              JPG, PNG, or WebP · Processed locally at high resolution
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg bg-[#141413] px-5 py-2.5 text-xs font-medium text-white transition-colors group-hover:bg-[#2C2B28]">
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Choose Image</span>
              </span>
              {historyCount > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenHistory();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2C9] bg-white px-4 py-2.5 text-xs font-medium text-[#141413] transition-colors hover:bg-[#EFEFE9] cursor-pointer"
                >
                  <span>View {historyCount} saved {historyCount === 1 ? "session" : "sessions"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Sample photos */}
          <div className="space-y-3 border-t border-[#E2E1DA] pt-5">
            <p className="text-xs font-medium text-[#5C5B57]">Or start with a sample studio photograph</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SAMPLE_PHOTOS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => onSampleSelected(sample.url, sample.fileName, sample.label)}
                  className="group flex items-center gap-3.5 rounded-xl border border-[#E2E1DA] bg-white p-2.5 text-left transition-colors hover:border-[#141413] cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413]"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#EAE9E2]">
                    <img
                      src={sample.url}
                      alt={sample.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#141413]">{sample.label}</p>
                    <p className="truncate text-xs text-[#5C5B57]">{sample.detail}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Matching-height editorial photography showcase */}
        <div className="grid grid-cols-2 gap-4 lg:col-span-6">
          <div className="relative col-span-2 overflow-hidden rounded-2xl bg-[#E9E8E1] lg:col-span-1 lg:row-span-2 min-h-[340px]">
            <img
              src={SAMPLE_PHOTOS[0].url}
              alt="Natural light editorial studio portrait"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 text-white">
              <p className="font-mono text-[11px] text-white/85 tabular-nums">
                01 · Golden Hour · 12° West
              </p>
              <p className="mt-1 font-display text-lg font-normal">
                Same subject, distinct light.
              </p>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-2xl bg-[#E9E8E1] min-h-[200px]">
            <img
              src={SAMPLE_PHOTOS[0].url}
              alt="Fine-art monochrome silver gelatin study"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top grayscale contrast-125 brightness-95"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-4 text-white">
              <p className="font-mono text-[11px] text-white/85 tabular-nums">
                03 · Silver Monochrome
              </p>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-2xl bg-[#E9E8E1] min-h-[200px]">
            <img
              src={SAMPLE_PHOTOS[1].url}
              alt="Minimalist ceramic still life study"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover brightness-105 contrast-105 saturate-75"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-4 text-white">
              <p className="font-mono text-[11px] text-white/85 tabular-nums">
                04 · Architectural Noon
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Full-width 4-column studio overview strip below the split */}
      <div className="mt-14 grid grid-cols-1 gap-6 border-t border-[#E2E1DA] pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            num: "05",
            title: "Cohesive Sun Studies",
            desc: "Golden hour, morning daylight, monochrome, architectural noon, and blue hour from one source image.",
          },
          {
            num: "100%",
            title: "Subject Fidelity",
            desc: "Real optical tonal grading transforms lighting mood while keeping every facial feature and detail intact.",
          },
          {
            num: "12",
            title: "Darkroom Controls",
            desc: "Refine exposure, warmth, sun elevation angle, highlights, shadows, film grain, and aspect ratio crop.",
          },
          {
            num: "Local",
            title: "Session History",
            desc: "Every generated set is automatically archived so you can revisit, compare, tweak, and re-export anytime.",
          },
        ].map((item) => (
          <div key={item.title} className="space-y-1.5">
            <p className="font-mono text-xs font-medium text-[#B45309] tabular-nums">{item.num}</p>
            <h2 className="font-sans text-sm font-semibold text-[#141413]">{item.title}</h2>
            <p className="text-[13px] leading-relaxed text-[#5C5B57]">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
