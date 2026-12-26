import { BASE_SUN_RECIPES } from "../lib/sunPresets";

interface GuideViewProps {
  onStartStudio: () => void;
}

export function GuideView({ onStartStudio }: GuideViewProps) {
  return (
    <div className="mx-auto max-w-[1040px] px-6 py-10 md:px-10 md:py-14">
      <div className="space-y-3 border-b border-[#E2E1DA] pb-8">
        <p className="text-xs font-medium text-[#5C5B57]">Lighting &amp; Workflow Reference</p>
        <h1 className="font-display text-3xl font-normal tracking-tight text-[#141413] md:text-4xl">
          Understanding the Five Sun Studies
        </h1>
        <p className="max-w-2xl text-[15px] leading-relaxed text-[#5C5B57]">
          Every photograph uploaded to Helios Studio passes through five calibrated optical light
          profiles modeled after natural solar elevation and darkroom printing. Because grading is
          performed directly on your original pixels, the subject identity and fine texture remain
          faithful across every export.
        </p>
      </div>

      <div className="mt-8 divide-y divide-[#E2E1DA]">
        {BASE_SUN_RECIPES.map((recipe, idx) => (
          <div
            key={recipe.id}
            className="grid grid-cols-1 gap-4 py-7 md:grid-cols-12 md:items-start md:gap-8"
          >
            <div className="md:col-span-4 space-y-1">
              <p className="font-mono text-xs text-[#B45309] tabular-nums">
                0{idx + 1} · {recipe.sunPhase}
              </p>
              <h2 className="font-display text-xl font-normal text-[#141413]">{recipe.name}</h2>
              <p className="font-mono text-xs text-[#5C5B57] tabular-nums">{recipe.sunElevation}</p>
            </div>
            <div className="md:col-span-8 space-y-3">
              <p className="text-sm leading-relaxed text-[#141413]">{recipe.moodNote}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[#5C5B57] tabular-nums">
                <span>Exposure {recipe.adjustments.exposure > 0 ? `+${recipe.adjustments.exposure}` : recipe.adjustments.exposure}</span>
                <span aria-hidden="true">·</span>
                <span>Contrast {recipe.adjustments.contrast > 0 ? `+${recipe.adjustments.contrast}` : recipe.adjustments.contrast}</span>
                <span aria-hidden="true">·</span>
                <span>Sun Angle {recipe.adjustments.sunAngle}°</span>
                <span aria-hidden="true">·</span>
                <span>Grain {recipe.adjustments.grain}%</span>
              </div>
              <p className="rounded-lg bg-[#EFEFE9] px-4 py-3 text-xs leading-relaxed text-[#5C5B57]">
                {recipe.promptHint}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-2xl border border-[#E2E1DA] bg-white p-6 md:p-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-normal text-[#141413]">
            Best source photos for consistent results
          </h2>
          <p className="max-w-xl text-sm text-[#5C5B57]">
            Use well-exposed photos with sharp focus on the subject and moderate shadows so each
            sun study has tonal headroom to shape highlights and depth cleanly.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartStudio}
          className="inline-flex items-center justify-center rounded-lg bg-[#141413] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#2C2B28] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Return to Studio
        </button>
      </div>
    </div>
  );
}
