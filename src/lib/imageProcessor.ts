import type { AspectRatioOption, GeneratedLook, StudioAdjustments } from "../types/studio";

export interface RenderedImage {
  dataUrl: string;
  width: number;
  height: number;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [242, 166, 73];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r : 242,
    Number.isFinite(g) ? g : 166,
    Number.isFinite(b) ? b : 73,
  ];
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode the selected image."));
    img.src = src;
  });
}

function computeCropRect(
  naturalW: number,
  naturalH: number,
  ratio: AspectRatioOption
): { sx: number; sy: number; sw: number; sh: number; outRatio: number } {
  if (ratio === "original") {
    return { sx: 0, sy: 0, sw: naturalW, sh: naturalH, outRatio: naturalW / naturalH };
  }
  const map: Record<Exclude<AspectRatioOption, "original">, number> = {
    "4:5": 4 / 5,
    "1:1": 1,
    "3:4": 3 / 4,
    "16:9": 16 / 9,
  };
  const targetRatio = map[ratio];
  const srcRatio = naturalW / naturalH;

  if (srcRatio > targetRatio) {
    const sw = naturalH * targetRatio;
    return {
      sx: (naturalW - sw) / 2,
      sy: 0,
      sw,
      sh: naturalH,
      outRatio: targetRatio,
    };
  }
  const sh = naturalW / targetRatio;
  return {
    sx: 0,
    sy: Math.max(0, (naturalH - sh) * 0.35), // slightly favor upper subject/face framing
    sw: naturalW,
    sh,
    outRatio: targetRatio,
  };
}

/**
 * Downscales and normalizes any uploaded image file into a crisp JPEG data URL
 * so canvas rendering, AI analysis, and IndexedDB history remain fast and compact.
 */
export async function normalizeImageFile(file: File, maxEdge = 1600): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.92);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function normalizeImageUrl(url: string, maxEdge = 1600): Promise<string> {
  const img = await loadImageElement(url);
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.92);
}

export async function createAnalysisThumbnail(sourceDataUrl: string, maxEdge = 768): Promise<string> {
  const img = await loadImageElement(sourceDataUrl);
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

// Fast deterministic PRNG for organic per-pixel grain
function pseudoNoise(index: number): number {
  const x = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/**
 * Renders a single professional sun-study variation from the original image pixels.
 */
export async function renderLookOnCanvas(
  sourceDataUrl: string,
  adjustments: StudioAdjustments,
  options: {
    sunColorHex: string;
    shadowColorHex: string;
    aspectRatio: AspectRatioOption;
    maxEdge?: number;
    quality?: number;
    outputMime?: "image/jpeg" | "image/png";
  }
): Promise<RenderedImage> {
  const img = await loadImageElement(sourceDataUrl);
  const maxEdge = options.maxEdge ?? 1080;
  const crop = computeCropRect(img.naturalWidth, img.naturalHeight, options.aspectRatio);

  let width: number;
  let height: number;
  if (crop.sw >= crop.sh) {
    const scale = Math.min(1, maxEdge / crop.sw);
    width = Math.max(1, Math.round(crop.sw * scale));
    height = Math.max(1, Math.round(crop.sh * scale));
  } else {
    const scale = Math.min(1, maxEdge / crop.sh);
    height = Math.max(1, Math.round(crop.sh * scale));
    width = Math.max(1, Math.round(crop.sw * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not initialize studio rendering context.");

  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const exposureFactor = Math.pow(2, adjustments.exposure / 38);
  const contrastNormalized = adjustments.contrast / 100;
  const contrastSlope = 1 + contrastNormalized * 1.15;
  const highlightsShift = (adjustments.highlights / 100) * 58;
  const shadowsShift = (adjustments.shadows / 100) * 62;
  const warmthShift = adjustments.warmth * 0.85;
  const tintShift = adjustments.tint * 0.55;
  const satFactor = adjustments.monochrome ? 0 : Math.max(0, 1 + adjustments.saturation / 100);
  const fadeLift = (adjustments.fade / 100) * 34;
  const grainAmp = (adjustments.grain / 100) * 34;
  const vigStrength = adjustments.vignette / 100;
  const [shR, shG, shB] = hexToRgb(options.shadowColorHex);
  const [sunR, sunG, sunB] = hexToRgb(options.sunColorHex);
  const shadowMix = adjustments.monochrome ? 0 : 0.08;

  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxDist = Math.sqrt(cx * cx + cy * cy);

  for (let y = 0; y < height; y++) {
    const dy = y - cy;
    const rowOffset = y * width * 4;

    for (let x = 0; x < width; x++) {
      const i = rowOffset + x * 4;
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // 1. Exposure
      r *= exposureFactor;
      g *= exposureFactor;
      b *= exposureFactor;

      // 2. Highlights & shadows shaping based on Rec.709 luminance
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const lumClamped = lum < 0 ? 0 : lum > 1 ? 1 : lum;

      if (shadowsShift !== 0) {
        const w = Math.pow(1 - lumClamped, 2.1);
        r += shadowsShift * w;
        g += shadowsShift * w;
        b += shadowsShift * w;
      }
      if (highlightsShift !== 0) {
        const w = Math.pow(lumClamped, 2.0);
        r += highlightsShift * w;
        g += highlightsShift * w;
        b += highlightsShift * w;
      }

      // 3. White balance (Warmth + Tint)
      if (!adjustments.monochrome) {
        r += warmthShift * 0.9 + tintShift * 0.35;
        g -= tintShift * 0.55;
        b -= warmthShift * 0.95 + tintShift * 0.25;

        // Subtle shadow color toning
        const shWeight = Math.pow(1 - lumClamped, 2.4) * shadowMix;
        r = r * (1 - shWeight) + shR * shWeight;
        g = g * (1 - shWeight) + shG * shWeight;
        b = b * (1 - shWeight) + shB * shWeight;

        // Delicate highlight solar kiss
        const hiWeight = Math.pow(lumClamped, 2.6) * (adjustments.sunIntensity / 100) * 0.14;
        r = r * (1 - hiWeight) + sunR * hiWeight;
        g = g * (1 - hiWeight) + sunG * hiWeight;
        b = b * (1 - hiWeight) + sunB * hiWeight;
      }

      // 4. Film S-curve contrast
      r = (r - 128) * contrastSlope + 128;
      g = (g - 128) * contrastSlope + 128;
      b = (b - 128) * contrastSlope + 128;

      // 5. Monochrome silver-gelatin channel mixer or color saturation
      if (adjustments.monochrome) {
        const silver = 0.32 * r + 0.55 * g + 0.13 * b;
        // Subtle warm paper tone for silver print richness
        r = silver * 1.01;
        g = silver;
        b = silver * 0.98;
      } else {
        const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = gray + (r - gray) * satFactor;
        g = gray + (g - gray) * satFactor;
        b = gray + (b - gray) * satFactor;
      }

      // 6. Matte black point fade
      if (fadeLift > 0) {
        r = r * (1 - fadeLift / 255) + fadeLift;
        g = g * (1 - fadeLift / 255) + fadeLift;
        b = b * (1 - fadeLift / 255) + fadeLift;
      }

      // 7. Optical vignette
      if (vigStrength > 0) {
        const dx = x - cx;
        const distNorm = Math.sqrt(dx * dx + dy * dy) / maxDist;
        const falloff = Math.max(0, (distNorm - 0.36) / 0.64);
        const vigFactor = 1 - falloff * falloff * vigStrength * 0.72;
        r *= vigFactor;
        g *= vigFactor;
        b *= vigFactor;
      }

      // 8. Organic film grain
      if (grainAmp > 0) {
        const n = pseudoNoise(i * 0.25) * grainAmp;
        r += n;
        g += n;
        b += n;
      }

      data[i] = clampByte(r);
      data[i + 1] = clampByte(g);
      data[i + 2] = clampByte(b);
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // 9. Directional Sunlight / Atmospheric Gradient Beam Overlay
  if (adjustments.sunIntensity > 0) {
    const rad = ((adjustments.sunAngle - 90) * Math.PI) / 180;
    const sunX = width * (0.5 + Math.cos(rad) * 0.52);
    const sunY = height * (0.5 + Math.sin(rad) * 0.52);
    const radius = Math.max(width, height) * 0.92;
    const alpha = (adjustments.sunIntensity / 100) * (adjustments.monochrome ? 0.26 : 0.34);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, radius);
    glow.addColorStop(0, `rgba(${sunR}, ${sunG}, ${sunB}, ${alpha})`);
    glow.addColorStop(0.45, `rgba(${sunR}, ${sunG}, ${sunB}, ${alpha * 0.35})`);
    glow.addColorStop(1, `rgba(${sunR}, ${sunG}, ${sunB}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // Subtle directional contrast drop on the opposite shadow edge
    const oppX = width - sunX;
    const oppY = height - sunY;
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const shadowGrad = ctx.createRadialGradient(oppX, oppY, 0, oppX, oppY, radius * 0.85);
    shadowGrad.addColorStop(0, `rgba(${shR}, ${shG}, ${shB}, ${alpha * 0.26})`);
    shadowGrad.addColorStop(1, `rgba(${shR}, ${shG}, ${shB}, 0)`);
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  const mime = options.outputMime ?? "image/jpeg";
  const quality = options.quality ?? 0.88;
  return {
    dataUrl: canvas.toDataURL(mime, quality),
    width,
    height,
  };
}

/**
 * Generates an editorial 5-up contact sheet containing the original photo and all 5 studies.
 */
export async function generateContactSheet(
  sessionTitle: string,
  sourceDataUrl: string,
  looks: GeneratedLook[]
): Promise<string> {
  const tileW = 460;
  const tileH = 520;
  const pad = 48;
  const gap = 28;
  const headerH = 128;
  const footerH = 72;
  const cols = 3;
  const rows = 2;

  const canvasW = pad * 2 + cols * tileW + (cols - 1) * gap;
  const canvasH = headerH + rows * tileH + (rows - 1) * gap + footerH;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to render contact sheet.");

  // Paper background
  ctx.fillStyle = "#F6F6F3";
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Header
  ctx.fillStyle = "#141413";
  ctx.font = '600 40px "Fraunces", Georgia, serif';
  ctx.fillText(sessionTitle || "Helios Studio Study", pad, 70);

  ctx.fillStyle = "#5C5B57";
  ctx.font = '400 18px "IBM Plex Mono", monospace';
  const dateStr = new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  ctx.fillText(`HELIOS STUDIO  ·  5 PROFESSIONAL SUN STUDIES  ·  ${dateStr.toUpperCase()}`, pad, 102);

  // Hairline rule
  ctx.fillStyle = "#DEDCD4";
  ctx.fillRect(pad, headerH - 12, canvasW - pad * 2, 1);

  const items = [
    {
      label: "00. Original Source",
      meta: "Unmodified Reference",
      url: sourceDataUrl,
    },
    ...looks.slice(0, 5).map((look, i) => ({
      label: `0${i + 1}. ${look.name}`,
      meta: `${look.sunPhase} · ${look.sunElevation}`,
      url: look.imageDataUrl,
    })),
  ];

  const imgBoxH = tileH - 64;

  for (let i = 0; i < items.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (tileW + gap);
    const y = headerH + 16 + row * (tileH + gap);

    // Frame bg
    ctx.fillStyle = "#EBEAE4";
    ctx.fillRect(x, y, tileW, imgBoxH);

    try {
      const im = await loadImageElement(items[i].url);
      const scale = Math.max(tileW / im.naturalWidth, imgBoxH / im.naturalHeight);
      const drawW = im.naturalWidth * scale;
      const drawH = im.naturalHeight * scale;
      const dx = x + (tileW - drawW) / 2;
      const dy = y + (imgBoxH - drawH) * 0.35;

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, tileW, imgBoxH);
      ctx.clip();
      ctx.drawImage(im, dx, dy, drawW, drawH);
      ctx.restore();
    } catch {
      // Fallback already filled
    }

    ctx.fillStyle = "#141413";
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(items[i].label, x, y + imgBoxH + 26);

    ctx.fillStyle = "#5C5B57";
    ctx.font = '400 13px "IBM Plex Mono", monospace';
    ctx.fillText(items[i].meta, x, y + imgBoxH + 46);
  }

  ctx.fillStyle = "#787771";
  ctx.font = '400 13px "IBM Plex Mono", monospace';
  ctx.fillText("Created with Helios Studio", pad, canvasH - 28);

  return canvas.toDataURL("image/jpeg", 0.92);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
