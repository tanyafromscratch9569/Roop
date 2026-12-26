import dotenv from "dotenv";
dotenv.config();

import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "12mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const DIRECTION_SCHEMA = {
  type: "object",
  properties: {
    subjectSummary: {
      type: "string",
      description:
        "A concise 1-sentence description of the main subject and existing lighting in the photo.",
    },
    detectedLighting: {
      type: "string",
      description:
        "Short label describing existing light direction and mood, e.g. 'Soft side window daylight'.",
    },
    suggestedSessionTitle: {
      type: "string",
      description: "A refined 2-4 word editorial title for this photography session.",
    },
    recipes: {
      type: "array",
      description: "Exactly 5 distinct professional photography lighting and sun-study grading recipes.",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string", description: "2-3 word editorial look name." },
          sunPhase: {
            type: "string",
            description: "Time-of-day sun phase label, e.g. 'Golden Hour · 18:10'.",
          },
          sunElevation: {
            type: "string",
            description: "Short solar elevation note, e.g. '12° Low West'.",
          },
          moodNote: {
            type: "string",
            description: "One concise sentence describing how this lighting serves the subject.",
          },
          promptHint: {
            type: "string",
            description:
              "A detailed professional photography prompt describing how to recreate this exact look in a studio shoot.",
          },
          sunColorHex: {
            type: "string",
            description: "Hex color representing the directional sun/key light hue (e.g. #F59E0B).",
          },
          shadowColorHex: {
            type: "string",
            description: "Hex color representing the subtle shadow fill tint (e.g. #1E293B).",
          },
          adjustments: {
            type: "object",
            properties: {
              exposure: { type: "number", description: "Range -35 to 35" },
              contrast: { type: "number", description: "Range -30 to 45" },
              highlights: { type: "number", description: "Range -40 to 35" },
              shadows: { type: "number", description: "Range -35 to 45" },
              warmth: { type: "number", description: "Range -45 to 55" },
              tint: { type: "number", description: "Range -25 to 25" },
              saturation: { type: "number", description: "Range -100 to 35" },
              fade: { type: "number", description: "Range 0 to 28" },
              grain: { type: "number", description: "Range 0 to 38" },
              vignette: { type: "number", description: "Range 0 to 50" },
              sunIntensity: { type: "number", description: "Range 0 to 65" },
              sunAngle: { type: "number", description: "Range 0 to 360 degrees" },
              monochrome: { type: "boolean" },
            },
            required: [
              "exposure",
              "contrast",
              "highlights",
              "shadows",
              "warmth",
              "tint",
              "saturation",
              "fade",
              "grain",
              "vignette",
              "sunIntensity",
              "sunAngle",
              "monochrome",
            ],
          },
        },
        required: [
          "id",
          "name",
          "sunPhase",
          "sunElevation",
          "moodNote",
          "promptHint",
          "sunColorHex",
          "shadowColorHex",
          "adjustments",
        ],
      },
    },
  },
  required: ["subjectSummary", "detectedLighting", "suggestedSessionTitle", "recipes"],
};

function isValidHex(value: unknown, fallback: string): string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function clamp(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === "number" && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, num));
}

app.post("/api/direct", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Gemini API key is not configured. Check Settings > Secrets to enable AI art direction.",
      });
      return;
    }

    const { imageBase64, mimeType, focusNote } = req.body ?? {};
    if (typeof imageBase64 !== "string" || imageBase64.length < 100) {
      res.status(400).json({ error: "Please provide a valid image payload." });
      return;
    }

    const safeMime =
      mimeType === "image/png" || mimeType === "image/webp" || mimeType === "image/jpeg"
        ? mimeType
        : "image/jpeg";

    const cleanBase64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
    if (!cleanBase64 || cleanBase64.length > 9_000_000) {
      res.status(400).json({ error: "Image payload is too large for art direction analysis." });
      return;
    }

    const extraInstruction =
      typeof focusNote === "string" && focusNote.trim().length > 0
        ? `User direction preference: "${focusNote.trim().slice(0, 240)}".`
        : "";

    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      system_instruction:
        "You are a senior editorial photography director and digital colorist. Analyze the uploaded photograph and design EXACTLY 5 distinct, cohesive professional lighting and sun-phase color grading recipes tailored specifically to this image's subject, tones, and existing light direction. Keep skin tones or material textures realistic and refined. Always include variety across natural sun phases: (1) warm golden hour sunlight, (2) crisp northern daylight editorial, (3) fine-art monochrome silver gelatin (monochrome: true, saturation: -100), (4) high-clarity architectural noon or clean commercial look, and (5) atmospheric twilight blue hour. Output subtle, tasteful numeric values—never clip or over-cook the image.",
      input: [
        {
          type: "image",
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: "text",
          text: `Analyze this photograph and craft 5 tailored professional sun-study and studio grading recipes that preserve the exact subject while transforming lighting mood, contrast, and atmosphere. ${extraInstruction}`,
        },
      ],
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: DIRECTION_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: "No art direction response was returned." });
      return;
    }

    const parsed = JSON.parse(rawText);
    const recipes = Array.isArray(parsed.recipes) ? parsed.recipes.slice(0, 5) : [];
    if (recipes.length !== 5) {
      res.status(502).json({ error: "Art direction returned an incomplete set of looks." });
      return;
    }

    const sanitizedRecipes = recipes.map((r: Record<string, unknown>, idx: number) => {
      const a = (r.adjustments as Record<string, unknown>) || {};
      const isMono = Boolean(a.monochrome);
      return {
        id: typeof r.id === "string" && r.id.trim() ? r.id.trim().slice(0, 40) : `ai-look-${idx + 1}`,
        name: typeof r.name === "string" && r.name.trim() ? r.name.trim().slice(0, 40) : `Study 0${idx + 1}`,
        sunPhase:
          typeof r.sunPhase === "string" && r.sunPhase.trim()
            ? r.sunPhase.trim().slice(0, 48)
            : "Natural Daylight",
        sunElevation:
          typeof r.sunElevation === "string" && r.sunElevation.trim()
            ? r.sunElevation.trim().slice(0, 32)
            : "35° Key",
        moodNote:
          typeof r.moodNote === "string" && r.moodNote.trim()
            ? r.moodNote.trim().slice(0, 220)
            : "Balanced studio light tuned to preserve subject fidelity.",
        promptHint:
          typeof r.promptHint === "string" && r.promptHint.trim()
            ? r.promptHint.trim().slice(0, 400)
            : "",
        sunColorHex: isValidHex(r.sunColorHex, "#E8A252"),
        shadowColorHex: isValidHex(r.shadowColorHex, "#1F2937"),
        adjustments: {
          exposure: clamp(a.exposure, -35, 35, 0),
          contrast: clamp(a.contrast, -30, 45, 8),
          highlights: clamp(a.highlights, -40, 35, 0),
          shadows: clamp(a.shadows, -35, 45, 8),
          warmth: clamp(a.warmth, -45, 55, 0),
          tint: clamp(a.tint, -25, 25, 0),
          saturation: isMono ? -100 : clamp(a.saturation, -100, 35, 0),
          fade: clamp(a.fade, 0, 28, 0),
          grain: clamp(a.grain, 0, 38, 6),
          vignette: clamp(a.vignette, 0, 50, 12),
          sunIntensity: clamp(a.sunIntensity, 0, 65, 20),
          sunAngle: clamp(a.sunAngle, 0, 360, 45),
          monochrome: isMono,
        },
      };
    });

    res.json({
      subjectSummary:
        typeof parsed.subjectSummary === "string"
          ? parsed.subjectSummary.slice(0, 260)
          : "Subject analyzed for balanced tonal shaping.",
      detectedLighting:
        typeof parsed.detectedLighting === "string"
          ? parsed.detectedLighting.slice(0, 80)
          : "Ambient studio light",
      suggestedSessionTitle:
        typeof parsed.suggestedSessionTitle === "string"
          ? parsed.suggestedSessionTitle.slice(0, 60)
          : "Studio Light Study",
      recipes: sanitizedRecipes,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to analyze photo.";
    console.error("POST /api/direct error:", message);
    const status = /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(message)
      ? 403
      : /429|RESOURCE_EXHAUSTED/i.test(message)
        ? 429
        : 500;
    const friendly =
      status === 403
        ? "API key permission denied. Please check your key in Settings > Secrets."
        : status === 429
          ? "Rate limit reached. Please wait a moment and try again."
          : "Could not complete AI art direction right now. You can continue using the studio lighting presets.";
    res.status(status).json({ error: friendly });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Helios Studio server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
