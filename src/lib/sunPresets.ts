import type { LookRecipe } from "../types/studio";

export const SAMPLE_PHOTOS = [
  {
    id: "sample-portrait",
    label: "Editorial Portrait",
    detail: "Natural window light · 3:4",
    url: "/src/assets/images/sample_portrait_studio_1798286322005.jpg",
    fileName: "architect-portrait.jpg",
  },
  {
    id: "sample-still",
    label: "Ceramic Still Life",
    detail: "Travertine morning light · 4:3",
    url: "/src/assets/images/sample_product_ceramic_1798286321398.jpg",
    fileName: "stoneware-espresso.jpg",
  },
] as const;

export const BASE_SUN_RECIPES: LookRecipe[] = [
  {
    id: "golden-hour",
    name: "Golden Hour",
    sunPhase: "Golden Hour · 18:10",
    sunElevation: "12° Low West",
    moodNote:
      "Warm directional sunset key light with lifted amber highlights and gentle shadow depth for flattering editorial warmth.",
    promptHint:
      "Preserve exact subject identity and pose. Illuminate with natural low-angle golden hour sunlight from the upper left, subtle warm rim light, soft shadow roll-off, medium format 80mm lens, organic film color grade.",
    sunColorHex: "#F2A649",
    shadowColorHex: "#2C241E",
    adjustments: {
      exposure: 6,
      contrast: 12,
      highlights: -8,
      shadows: 14,
      warmth: 26,
      tint: 4,
      saturation: 10,
      fade: 4,
      grain: 8,
      vignette: 16,
      sunIntensity: 32,
      sunAngle: 35,
      monochrome: false,
    },
  },
  {
    id: "morning-editorial",
    name: "Morning Daylight",
    sunPhase: "Clear Morning · 09:30",
    sunElevation: "36° North-East",
    moodNote:
      "Clean, neutral north-window light with balanced skin tones, airy mid-tones, and crisp commercial clarity.",
    promptHint:
      "Preserve exact subject identity and framing. Bathe scene in crisp diffused north-facing morning window light, true neutral white balance, subtle clean contrast, authentic skin texture, high-end magazine look.",
    sunColorHex: "#FFF4E0",
    shadowColorHex: "#334155",
    adjustments: {
      exposure: 10,
      contrast: 8,
      highlights: -4,
      shadows: 18,
      warmth: -4,
      tint: -2,
      saturation: 4,
      fade: 2,
      grain: 3,
      vignette: 8,
      sunIntensity: 18,
      sunAngle: 120,
      monochrome: false,
    },
  },
  {
    id: "silver-gelatin",
    name: "Silver Monochrome",
    sunPhase: "Diffused Overcast · 14:00",
    sunElevation: "48° Overhead",
    moodNote:
      "Fine-art black and white darkroom print with rich obsidian shadows, sculpted mid-tone luminance, and subtle film grain.",
    promptHint:
      "Preserve exact subject identity. Render as a museum-grade silver gelatin black-and-white photograph, dramatic soft window modeling, deep tonal blacks, luminous highlights, fine organic 400-ISO grain.",
    sunColorHex: "#F4F4F1",
    shadowColorHex: "#0B0B0A",
    adjustments: {
      exposure: 2,
      contrast: 24,
      highlights: 6,
      shadows: -6,
      warmth: 0,
      tint: 0,
      saturation: -100,
      fade: 6,
      grain: 16,
      vignette: 26,
      sunIntensity: 16,
      sunAngle: 215,
      monochrome: true,
    },
  },
  {
    id: "architectural-noon",
    name: "Architectural Noon",
    sunPhase: "High Sun · 12:45",
    sunElevation: "68° Zenith",
    moodNote:
      "Refined cool daylight with taut structural contrast and restrained saturation for clean architectural and portfolio cohesion.",
    promptHint:
      "Preserve exact subject identity. Style with crisp high-noon architectural daylight, controlled specular highlights, slightly desaturated muted editorial palette, precise micro-contrast, Leica 35mm aesthetic.",
    sunColorHex: "#E8EFF7",
    shadowColorHex: "#1E293B",
    adjustments: {
      exposure: 4,
      contrast: 18,
      highlights: -14,
      shadows: 8,
      warmth: -14,
      tint: -3,
      saturation: -18,
      fade: 3,
      grain: 5,
      vignette: 14,
      sunIntensity: 20,
      sunAngle: 270,
      monochrome: false,
    },
  },
  {
    id: "twilight-blue",
    name: "Blue Hour Dusk",
    sunPhase: "Civil Twilight · 19:40",
    sunElevation: "-4° Below Horizon",
    moodNote:
      "Cool slate-blue evening ambiance balanced with gentle warm key separation for moody cinematic depth.",
    promptHint:
      "Preserve exact subject identity. Light the scene during serene twilight blue hour with cool slate ambient fill and delicate warm tungsten key light on the subject, deep atmospheric shadows, cinematic editorial grade.",
    sunColorHex: "#6B8EC4",
    shadowColorHex: "#0F172A",
    adjustments: {
      exposure: -6,
      contrast: 16,
      highlights: -10,
      shadows: -4,
      warmth: -24,
      tint: 5,
      saturation: -8,
      fade: 7,
      grain: 11,
      vignette: 30,
      sunIntensity: 30,
      sunAngle: 315,
      monochrome: false,
    },
  },
];

function jitter(val: number, span: number, min: number, max: number): number {
  const delta = (Math.random() * 2 - 1) * span;
  return Math.round(Math.max(min, Math.min(max, val + delta)));
}

/**
 * Produces a subtle, tasteful variation of a recipe when regenerating a look.
 */
export function varyRecipe(recipe: LookRecipe): LookRecipe {
  const a = recipe.adjustments;
  const nextAngle = (a.sunAngle + Math.round((Math.random() * 2 - 1) * 55) + 360) % 360;
  return {
    ...recipe,
    adjustments: {
      ...a,
      exposure: jitter(a.exposure, 5, -35, 35),
      contrast: jitter(a.contrast, 6, -30, 45),
      highlights: jitter(a.highlights, 6, -40, 35),
      shadows: jitter(a.shadows, 7, -35, 45),
      warmth: a.monochrome ? 0 : jitter(a.warmth, 7, -45, 55),
      tint: a.monochrome ? 0 : jitter(a.tint, 3, -25, 25),
      saturation: a.monochrome ? -100 : jitter(a.saturation, 6, -100, 35),
      fade: jitter(a.fade, 3, 0, 28),
      grain: jitter(a.grain, 4, 0, 38),
      vignette: jitter(a.vignette, 6, 0, 50),
      sunIntensity: jitter(a.sunIntensity, 10, 0, 65),
      sunAngle: nextAngle,
    },
  };
}
