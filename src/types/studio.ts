export type AspectRatioOption = "original" | "4:5" | "1:1" | "3:4" | "16:9";

export type AppView = "studio" | "history" | "guide";

export interface StudioAdjustments {
  exposure: number; // -35 to 35
  contrast: number; // -30 to 45
  highlights: number; // -40 to 35
  shadows: number; // -35 to 45
  warmth: number; // -45 to 55
  tint: number; // -25 to 25
  saturation: number; // -100 to 35
  fade: number; // 0 to 28
  grain: number; // 0 to 38
  vignette: number; // 0 to 50
  sunIntensity: number; // 0 to 65
  sunAngle: number; // 0 to 360 degrees
  monochrome: boolean;
}

export interface LookRecipe {
  id: string;
  name: string;
  sunPhase: string;
  sunElevation: string;
  moodNote: string;
  promptHint: string;
  sunColorHex: string;
  shadowColorHex: string;
  adjustments: StudioAdjustments;
}

export interface GeneratedLook extends LookRecipe {
  imageDataUrl: string;
  width: number;
  height: number;
  editedByUser?: boolean;
}

export interface StudioSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  sourceFileName: string;
  sourceDataUrl: string;
  aspectRatio: AspectRatioOption;
  mode: "preset" | "ai-directed";
  subjectSummary?: string;
  detectedLighting?: string;
  favorite: boolean;
  looks: GeneratedLook[];
}

export interface DirectionResponse {
  subjectSummary: string;
  detectedLighting: string;
  suggestedSessionTitle: string;
  recipes: LookRecipe[];
}
