import { EFFECTS_META, SPOT_INK_META, getLayerSpotInk } from '../data/studioData';
import {
  EffectKind,
  EffectLassoSelection,
  EffectLayer,
  EffectRectSelection,
  ImageOps,
  PaintDot,
  WandSeed,
} from '../types/studio';

const imageCache = new Map<string, HTMLImageElement>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  if (!url) {
    return Promise.reject(new Error('Empty image URL'));
  }
  const cached = imageCache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const isCrossOriginHttp = (() => {
    if (!/^https?:\/\//i.test(url)) return false;
    try {
      return typeof window !== 'undefined' && new URL(url).origin !== window.location.origin;
    } catch {
      return false;
    }
  })();

  const attempt = (useCors: boolean): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      if (useCors) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (img.naturalWidth > 0) {
          imageCache.set(url, img);
          resolve(img);
        } else {
          reject(new Error('Image loaded with 0 width'));
        }
      };
      img.onerror = (err) => reject(err);
      img.src = url;
    });

  if (isCrossOriginHttp) {
    return attempt(true).catch(() => attempt(false));
  }
  return attempt(false);
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Compute a boolean mask (Uint8Array of 0/1) on an image of size w x h
 * from magic-wand flood-fill seeds and brush dots.
 */
export function computeRegionMask(
  srcData: Uint8ClampedArray,
  w: number,
  h: number,
  seeds: WandSeed[],
  dots: PaintDot[],
  smartBgRemove = false,
  invert = false,
  rects?: EffectRectSelection[],
  lassos?: EffectLassoSelection[],
  contiguous = true
): Uint8Array {
  const mask = new Uint8Array(w * h);

  // Smart background removal: flood-fill from all 4 corners
  if (smartBgRemove) {
    const corners: Array<[number, number]> = [
      [1, 1],
      [w - 2, 1],
      [1, h - 2],
      [w - 2, h - 2],
    ];
    for (const [cx, cy] of corners) {
      floodFillInto(srcData, w, h, cx, cy, 42, mask, 1);
    }
  }

  for (const seed of seeds) {
    const sx = Math.max(0, Math.min(w - 1, Math.round(seed.nx * w)));
    const sy = Math.max(0, Math.min(h - 1, Math.round(seed.ny * h)));
    const fillVal: 0 | 1 = seed.erase ? 0 : 1;
    if (contiguous) {
      floodFillInto(srcData, w, h, sx, sy, seed.tolerance, mask, fillVal);
    } else {
      const startIdx = (sy * w + sx) * 4;
      const sr = srcData[startIdx];
      const sg = srcData[startIdx + 1];
      const sb = srcData[startIdx + 2];
      const maxDist = seed.tolerance * 2.2;
      for (let pos = 0; pos < w * h; pos++) {
        const idx = pos * 4;
        if (colorDist(srcData[idx], srcData[idx + 1], srcData[idx + 2], sr, sg, sb) <= maxDist) {
          mask[pos] = fillVal;
        }
      }
    }
  }

  if (rects && rects.length > 0) {
    for (const r of rects) {
      const x0 = Math.max(0, Math.floor(r.x * w));
      const y0 = Math.max(0, Math.floor(r.y * h));
      const x1 = Math.min(w - 1, Math.ceil((r.x + r.w) * w));
      const y1 = Math.min(h - 1, Math.ceil((r.y + r.h) * h));
      const val = r.erase ? 0 : 1;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          mask[y * w + x] = val;
        }
      }
    }
  }

  if (lassos && lassos.length > 0) {
    for (const lasso of lassos) {
      if (lasso.points.length < 3) continue;
      const poly = lasso.points.map((pt) => ({ x: pt.nx * w, y: pt.ny * h }));
      let minX = w;
      let maxX = 0;
      let minY = h;
      let maxY = 0;
      for (const pt of poly) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
      const x0 = Math.max(0, Math.floor(minX));
      const x1 = Math.min(w - 1, Math.ceil(maxX));
      const y0 = Math.max(0, Math.floor(minY));
      const y1 = Math.min(h - 1, Math.ceil(maxY));
      const val = lasso.erase ? 0 : 1;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          let inside = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const xi = poly[i].x;
            const yi = poly[i].y;
            const xj = poly[j].x;
            const yj = poly[j].y;
            const intersect =
              yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-6) + xi;
            if (intersect) inside = !inside;
          }
          if (inside) mask[y * w + x] = val;
        }
      }
    }
  }

  for (const dot of dots) {
    const cx = dot.nx * w;
    const cy = dot.ny * h;
    const rad = Math.max(2, dot.r * w);
    const r2 = rad * rad;
    const x0 = Math.max(0, Math.floor(cx - rad));
    const x1 = Math.min(w - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad));
    const y1 = Math.min(h - 1, Math.ceil(cy + rad));
    const val = dot.erase ? 0 : 1;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          mask[y * w + x] = val;
        }
      }
    }
  }

  if (invert) {
    for (let i = 0; i < mask.length; i++) {
      mask[i] = mask[i] ? 0 : 1;
    }
  }

  return mask;
}

function floodFillInto(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  sx: number,
  sy: number,
  tolerance: number,
  mask: Uint8Array,
  fillValue: 0 | 1
) {
  const startIdx = (sy * w + sx) * 4;
  const sr = data[startIdx];
  const sg = data[startIdx + 1];
  const sb = data[startIdx + 2];
  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let top = 0;
  stack[top++] = sy * w + sx;
  visited[sy * w + sx] = 1;
  const maxDist = tolerance * 2.2;

  while (top > 0) {
    const pos = stack[--top];
    mask[pos] = fillValue;
    const x = pos % w;
    const y = (pos - x) / w;

    const neighbors = [
      x > 0 ? pos - 1 : -1,
      x < w - 1 ? pos + 1 : -1,
      y > 0 ? pos - w : -1,
      y < h - 1 ? pos + w : -1,
    ];
    for (let k = 0; k < 4; k++) {
      const npos = neighbors[k];
      if (npos >= 0 && !visited[npos]) {
        const idx = npos * 4;
        if (colorDist(data[idx], data[idx + 1], data[idx + 2], sr, sg, sb) <= maxDist) {
          visited[npos] = 1;
          stack[top++] = npos;
        }
      }
    }
  }
}

/**
 * Pixel-based smart auto-selection for craft effect layers (荧光 / 夜光 / 烫金 / 仿珐琅 / etc.).
 * Analyzes an image on a 96x96 offscreen buffer, separates foreground from corner background,
 * and picks well-spaced WandSeeds tailored to the craft and selection strategy.
 */
export async function detectSmartEffectSelection(
  imageUrl: string,
  fx: EffectKind,
  mode: 'auto' | 'subject' | 'full' = 'auto'
): Promise<WandSeed[]> {
  if (mode === 'full') {
    return [{ nx: 0.5, ny: 0.5, tolerance: 220 }];
  }

  try {
    const img = await loadImage(imageUrl);
    const size = 96;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [{ nx: 0.5, ny: 0.45, tolerance: 42 }];

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    // Estimate background color from 4 corners
    const cornerIndices = [
      (2 * size + 2) * 4,
      (2 * size + (size - 3)) * 4,
      ((size - 3) * size + 2) * 4,
      ((size - 3) * size + (size - 3)) * 4,
    ];
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    for (const ci of cornerIndices) {
      bgR += data[ci];
      bgG += data[ci + 1];
      bgB += data[ci + 2];
    }
    bgR /= 4;
    bgG /= 4;
    bgB /= 4;

    const candidates: Array<{ x: number; y: number; score: number }> = [];
    const margin = 8;
    for (let y = margin; y < size - margin; y += 3) {
      for (let x = margin; x < size - margin; x += 3) {
        const idx = (y * size + x) * 4;
        const a = data[idx + 3];
        if (a < 80) continue;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const bgDiff = colorDist(r, g, b, bgR, bgG, bgB);
        if (bgDiff < 26) continue;

        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const centerDist = Math.hypot((x - size / 2) / (size / 2), (y - size / 2) / (size / 2));
        const centerWeight = Math.max(0.25, 1 - centerDist * 0.55);

        let score = 0;
        if (mode === 'subject') {
          score = bgDiff * 0.65 + (1 - Math.abs(lum - 0.52)) * 40 + centerWeight * 55;
        } else if (fx === '荧光' || fx === '夜光') {
          // Prefer vivid, bright, high-saturation foreground highlights
          score = sat * 140 + lum * 85 + bgDiff * 0.35 + centerWeight * 35;
        } else if (fx === '烫金' || fx === '仿珐琅' || fx === '仿宝石') {
          // Prefer warm metallic/golden or bold high-contrast foreground regions
          const warmth = Math.max(0, (r - b) / 255) * 45;
          score = sat * 95 + warmth + bgDiff * 0.5 + centerWeight * 40;
        } else {
          // Varnish / glass / nacre: salient foreground clusters
          score = bgDiff * 0.55 + sat * 70 + centerWeight * 50;
        }

        candidates.push({ x, y, score });
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    const seeds: WandSeed[] = [];
    const covered = new Uint8Array(size * size);
    const tol = mode === 'subject' ? 46 : fx === '荧光' || fx === '夜光' ? 38 : 42;
    const maxSeeds = mode === 'subject' ? 4 : 3;

    for (const c of candidates) {
      if (seeds.length >= maxSeeds) break;
      const pos = c.y * size + c.x;
      if (covered[pos]) continue;

      // Keep seeds visually spaced apart
      const tooClose = seeds.some(
        (s) => Math.hypot(s.nx * size - c.x, s.ny * size - c.y) < 15
      );
      if (tooClose) continue;

      const testMask = new Uint8Array(size * size);
      floodFillInto(data, size, size, c.x, c.y, tol, testMask, 1);
      let count = 0;
      for (let i = 0; i < testMask.length; i++) {
        if (testMask[i]) count++;
      }
      // Avoid selecting tiny noise specks or flooding the entire frame
      const ratio = count / (size * size);
      if (ratio < 0.006 || (mode !== 'subject' && ratio > 0.68)) continue;

      for (let i = 0; i < testMask.length; i++) {
        if (testMask[i]) covered[i] = 1;
      }
      seeds.push({
        nx: +(c.x / size).toFixed(3),
        ny: +(c.y / size).toFixed(3),
        tolerance: tol,
      });
    }

    if (seeds.length > 0) return seeds;
  } catch {
    // Fallback below
  }

  return [
    { nx: 0.5, ny: 0.44, tolerance: 42 },
    { nx: 0.42, ny: 0.58, tolerance: 36 },
  ];
}

export interface HoverPreviewSeed {
  nx: number;
  ny: number;
  tolerance: number;
  contiguous?: boolean;
  color?: string;
}

export interface RenderOptions {
  maxDim?: number;
  raw?: boolean;
  ghostCutout?: boolean;
  forceLineart?: boolean;
  showEffectOverlay?: boolean;
  activeLayerId?: number | null;
  hoverPreview?: HoverPreviewSeed | null;
  simulateEffects?: boolean;
  uvBlacklight?: boolean;
  darkroomMode?: boolean;
  tiltAngle?: number; // 0..100
  applyReliefShadow?: boolean;
}

/**
 * Fast hit-test: checks whether normalized point (nx, ny) is currently selected in an effect layer,
 * enabling click-to-toggle (select unselected color block / deselect already-selected color block).
 */
export async function isPointSelectedInLayer(
  imageUrl: string,
  im: ImageOps,
  layer: EffectLayer,
  nx: number,
  ny: number
): Promise<boolean> {
  if (
    layer.seeds.length === 0 &&
    layer.dots.length === 0 &&
    (!layer.rects || layer.rects.length === 0) &&
    (!layer.lassos || layer.lassos.length === 0) &&
    !layer.channelMapUrl
  ) {
    return false;
  }
  try {
    const img = await loadImage(imageUrl);
    const crop = im.crop;
    const sx = Math.round(crop.x * img.naturalWidth);
    const sy = Math.round(crop.y * img.naturalHeight);
    const sw = Math.max(16, Math.round(crop.w * img.naturalWidth));
    const sh = Math.max(16, Math.round(crop.h * img.naturalHeight));
    const maxDim = 140;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const w = Math.max(24, Math.round(sw * scale));
    const h = Math.max(24, Math.round(sh * scale));
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const mask = computeRegionMask(
      data,
      w,
      h,
      layer.seeds,
      layer.dots,
      false,
      !!layer.inverted,
      layer.rects,
      layer.lassos,
      layer.contiguous ?? true
    );
    const px = Math.max(0, Math.min(w - 1, Math.round(nx * w)));
    const py = Math.max(0, Math.min(h - 1, Math.round(ny * h)));
    return mask[py * w + px] === 1;
  } catch {
    return false;
  }
}

/**
 * Renders the artwork onto a target HTMLCanvasElement with real pixel-level processing:
 * Crop, Cutout, Brightness/Contrast/Saturation/Grayscale/Invert/Binarize/Dithering,
 * Sobel Lineart Extraction, and Regional Craft Effects (both Editing Overlay & Realistic Optical Simulation).
 */
export function renderArtworkToCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  im: ImageOps,
  layers: EffectLayer[],
  opts: RenderOptions = {}
) {
  const maxDim = opts.maxDim ?? 420;
  const crop = im.crop;
  const sx = Math.round(crop.x * img.naturalWidth);
  const sy = Math.round(crop.y * img.naturalHeight);
  const sw = Math.max(16, Math.round(crop.w * img.naturalWidth));
  const sh = Math.max(16, Math.round(crop.h * img.naturalHeight));

  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const w = Math.max(32, Math.round(sw * scale));
  const h = Math.max(32, Math.round(sh * scale));

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

  let srcImageData: ImageData;
  try {
    srcImageData = ctx.getImageData(0, 0, w, h);
  } catch {
    // Tainted cross-origin canvas: keep the raw drawImage result visible instead of failing silently
    return;
  }
  const origPixels = new Uint8ClampedArray(srcImageData.data);
  const out = srcImageData.data;

  // 1. Cutout mask
  const hasCutout = im.smartCutout || im.cutoutSeeds.length > 0 || im.cutoutDots.length > 0 || im.cutoutInvert;
  const cutMask = hasCutout
    ? computeRegionMask(origPixels, w, h, im.cutoutSeeds, im.cutoutDots, im.smartCutout, im.cutoutInvert)
    : null;

  // 2. Adjustments or Lineart
  const useLineart = (im.line.on || opts.forceLineart) && !opts.raw;
  if (useLineart) {
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      gray[i] = 0.299 * origPixels[idx] + 0.587 * origPixels[idx + 1] + 0.114 * origPixels[idx + 2];
    }
    const detailShift = ((im.line.detail ?? 50) - 50) * 0.7;
    const thresh = Math.max(10, (100 - im.line.dt) * 1.9 + 18 - detailShift);
    const inv = im.line.inv;
    const thick = Math.max(1, Math.round(im.line.w / 2));
    const edges = new Uint8Array(w * h);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const gx =
          -gray[(y - 1) * w + (x - 1)] +
          gray[(y - 1) * w + (x + 1)] -
          2 * gray[y * w + (x - 1)] +
          2 * gray[y * w + (x + 1)] -
          gray[(y + 1) * w + (x - 1)] +
          gray[(y + 1) * w + (x + 1)];
        const gy =
          -gray[(y - 1) * w + (x - 1)] -
          2 * gray[(y - 1) * w + x] -
          gray[(y - 1) * w + (x + 1)] +
          gray[(y + 1) * w + (x - 1)] +
          2 * gray[(y + 1) * w + x] +
          gray[(y + 1) * w + (x + 1)];
        const mag = Math.sqrt(gx * gx + gy * gy);
        if (mag > thresh) {
          for (let dy = -thick + 1; dy < thick; dy++) {
            for (let dx = -thick + 1; dx < thick; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                edges[ny * w + nx] = 1;
              }
            }
          }
        }
      }
    }

    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const isEdge = edges[i] === 1;
      const c = inv ? (isEdge ? 250 : 18) : isEdge ? 20 : 252;
      out[idx] = c;
      out[idx + 1] = c;
      out[idx + 2] = c;
      out[idx + 3] = 255;
    }
  } else if (!opts.raw) {
    const { br, ct, sat, temp = 0, gray, inv, bin, dith } = im.adj;
    const brFactor = br * 2.55;
    const ctFactor = (259 * (ct * 2.55 + 255)) / (255 * (259 - ct * 2.55));
    const satFactor = 1 + sat / 100;
    const tempShift = temp * 0.65;

    // Basic tonal pipeline
    const lumBuf = dith > 0 ? new Float32Array(w * h) : null;
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      let r = out[idx];
      let g = out[idx + 1];
      let b = out[idx + 2];

      // Brightness & Contrast
      r = ctFactor * (r + brFactor - 128) + 128;
      g = ctFactor * (g + brFactor - 128) + 128;
      b = ctFactor * (b + brFactor - 128) + 128;

      // Color temperature (warm +R/-B, cool -R/+B)
      if (temp !== 0) {
        r += tempShift;
        b -= tempShift;
      }

      // Saturation
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (gray || bin || dith > 0) {
        r = g = b = lum;
      } else if (sat !== 0) {
        r = lum + (r - lum) * satFactor;
        g = lum + (g - lum) * satFactor;
        b = lum + (b - lum) * satFactor;
      }

      if (inv) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b;
      }

      if (bin && dith === 0) {
        const v = (r + g + b) / 3 > 128 ? 255 : 16;
        r = g = b = v;
      }

      out[idx] = Math.max(0, Math.min(255, r));
      out[idx + 1] = Math.max(0, Math.min(255, g));
      out[idx + 2] = Math.max(0, Math.min(255, b));
      if (lumBuf) lumBuf[i] = out[idx];
    }

    // Real Floyd-Steinberg Dithering
    if (dith === 1 && lumBuf) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const oldP = lumBuf[i];
          const newP = oldP < 128 ? 16 : 250;
          lumBuf[i] = newP;
          const err = oldP - newP;
          if (x + 1 < w) lumBuf[i + 1] += (err * 7) / 16;
          if (y + 1 < h) {
            if (x > 0) lumBuf[i + w - 1] += (err * 3) / 16;
            lumBuf[i + w] += (err * 5) / 16;
            if (x + 1 < w) lumBuf[i + w + 1] += (err * 1) / 16;
          }
          const idx = i * 4;
          out[idx] = out[idx + 1] = out[idx + 2] = newP;
        }
      }
    } else if (dith === 2 && lumBuf) {
      // Ordered Bayer 4x4 dithering
      const bayer = [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5],
      ];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const t = ((bayer[y & 3][x & 3] + 0.5) / 16) * 255;
          const v = lumBuf[i] > t ? 250 : 20;
          const idx = i * 4;
          out[idx] = out[idx + 1] = out[idx + 2] = v;
        }
      }
    } else if (dith === 3 && lumBuf) {
      // Halftone circular dot screening
      const cell = 4;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const cx = ((x % cell) + 0.5) / cell - 0.5;
          const cy = ((y % cell) + 0.5) / cell - 0.5;
          const dist = Math.hypot(cx, cy) * 1.45;
          const darkness = 1 - lumBuf[i] / 255;
          const v = dist < darkness * 0.78 ? 18 : 250;
          const idx = i * 4;
          out[idx] = out[idx + 1] = out[idx + 2] = v;
        }
      }
    }
  }

  // Darkroom / UV Blacklight ambient attenuation for Preview
  if (opts.simulateEffects && (opts.uvBlacklight || opts.darkroomMode)) {
    const dim = opts.darkroomMode ? 0.16 : 0.34;
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      out[idx] = Math.round(out[idx] * dim);
      out[idx + 1] = Math.round(out[idx + 1] * dim);
      out[idx + 2] = Math.round(out[idx + 2] * (opts.uvBlacklight ? dim * 1.65 : dim));
    }
  }

  // 3. Effect Layers: either edit-mode tint overlay OR optical simulation
  const tilt = (opts.tiltAngle ?? 50) / 100;
  const visibleLayers = layers.filter(
    (l) =>
      l.vis &&
      (l.seeds.length > 0 ||
        l.dots.length > 0 ||
        (l.rects && l.rects.length > 0) ||
        (l.lassos && l.lassos.length > 0) ||
        !!l.channelMapUrl)
  );

  let activeLayerMask: Uint8Array | null = null;
  for (const layer of visibleLayers) {
    const lMask = computeRegionMask(
      origPixels,
      w,
      h,
      layer.seeds,
      layer.dots,
      false,
      !!layer.inverted,
      layer.rects,
      layer.lassos,
      layer.contiguous ?? true
    );
    // If a PS grayscale channel map was uploaded and no manual mask yet, sample luminance as active mask
    if (
      layer.channelMapUrl &&
      layer.seeds.length === 0 &&
      layer.dots.length === 0 &&
      (!layer.rects || layer.rects.length === 0) &&
      (!layer.lassos || layer.lassos.length === 0)
    ) {
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        const lum = 0.299 * origPixels[idx] + 0.587 * origPixels[idx + 1] + 0.114 * origPixels[idx + 2];
        lMask[i] = lum > 110 ? 1 : 0;
      }
    }
    if (opts.activeLayerId === layer.id) {
      activeLayerMask = lMask;
    }
    const meta = EFFECTS_META[layer.fx];
    const spotKey = layer.spotInk ?? getLayerSpotInk(layer);
    let hex = layer.spotInk ? SPOT_INK_META[spotKey].color : meta.color;
    if (!layer.spotInk) {
      if (layer.fx === '荧光') {
        const fIdx = layer.params['荧光颜色'] ?? layer.params['荧光色系'] ?? 0;
        hex = ['#ff2a5f', '#ff6b1a'][fIdx] ?? meta.color;
      } else if (layer.fx === '夜光') {
        hex = ['#4ade80', '#38bdf8', '#a855f7'][layer.params['发光色系'] ?? 0] ?? meta.color;
      } else if (layer.fx === '烫金') {
        const foilIdx = layer.params['烫印效果'] ?? layer.params['箔膜材质'] ?? 0;
        hex = ['#eab308', '#cbd5e1', '#e18b7e'][foilIdx] ?? meta.color;
      } else if (layer.fx === '仿珐琅') {
        hex = ['#eab308', '#cbd5e1', '#e18b7e'][layer.params['金属掐丝'] ?? 0] ?? meta.color;
      }
    }
    const cr = parseInt(hex.slice(1, 3), 16);
    const cg = parseInt(hex.slice(3, 5), 16);
    const cb = parseInt(hex.slice(5, 7), 16);

    if (opts.showEffectOverlay) {
      const isAct = opts.activeLayerId === layer.id;
      const alpha = isAct ? 0.5 : 0.34;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!lMask[i]) continue;
          const idx = i * 4;
          const isBorder =
            isAct &&
            (x === 0 ||
              x === w - 1 ||
              y === 0 ||
              y === h - 1 ||
              !lMask[i - 1] ||
              !lMask[i + 1] ||
              !lMask[i - w] ||
              !lMask[i + w]);
          if (isBorder) {
            out[idx] = Math.min(255, Math.round(cr * 0.85 + 38));
            out[idx + 1] = Math.min(255, Math.round(cg * 0.85 + 38));
            out[idx + 2] = Math.min(255, Math.round(cb * 0.85 + 38));
          } else {
            out[idx] = Math.round(out[idx] * (1 - alpha) + cr * alpha);
            out[idx + 1] = Math.round(out[idx + 1] * (1 - alpha) + cg * alpha);
            out[idx + 2] = Math.round(out[idx + 2] * (1 - alpha) + cb * alpha);
          }
        }
      }
    } else if (opts.simulateEffects) {
      const foilVariant =
        layer.fx === '烫金' ? (layer.params['烫印效果'] ?? layer.params['箔膜材质'] ?? 0) : 0;
      const fluoColor =
        layer.fx === '荧光' ? (layer.params['荧光颜色'] ?? layer.params['荧光色系'] ?? 0) : 0;
      const glowColor = layer.fx === '夜光' ? (layer.params['发光色系'] ?? 0) : 0;
      const enamelStyle = layer.fx === '仿珐琅' ? (layer.params['釉面效果'] ?? 0) : 0;
      const enamelMetal = layer.fx === '仿珐琅' ? (layer.params['金属掐丝'] ?? 0) : 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!lMask[i]) continue;
          const idx = i * 4;
          const diag = (x / w + y / h) * 0.5;
          const sheen = Math.max(0, 1 - Math.abs(diag - tilt) * 3.4);

          if (layer.fx === '荧光') {
            const boost = 1.45;
            if (fluoColor === 1) {
              // 荧光橙
              out[idx] = Math.min(255, Math.round(origPixels[idx] * boost + 96));
              out[idx + 1] = Math.min(255, Math.round(origPixels[idx + 1] * 1.12 + 54));
              out[idx + 2] = Math.min(255, Math.round(origPixels[idx + 2] * 0.45 + 14));
            } else {
              // 荧光红
              out[idx] = Math.min(255, Math.round(origPixels[idx] * boost + 82));
              out[idx + 1] = Math.min(255, Math.round(origPixels[idx + 1] * 0.72 + 24));
              out[idx + 2] = Math.min(255, Math.round(origPixels[idx + 2] * 0.76 + 52));
            }
          } else if (layer.fx === '夜光') {
            const brBoost = 213;
            if (glowColor === 1) {
              out[idx] = Math.min(255, Math.round(brBoost * 0.56));
              out[idx + 1] = Math.min(255, Math.round(brBoost * 1.05));
              out[idx + 2] = Math.min(255, Math.round(brBoost * 1.18));
            } else if (glowColor === 2) {
              out[idx] = Math.min(255, Math.round(brBoost * 0.92));
              out[idx + 1] = Math.min(255, Math.round(brBoost * 0.65));
              out[idx + 2] = Math.min(255, Math.round(brBoost * 1.18));
            } else {
              out[idx] = Math.min(255, Math.round(brBoost * 0.72));
              out[idx + 1] = Math.min(255, Math.round(brBoost * 1.12));
              out[idx + 2] = Math.min(255, Math.round(brBoost * 0.84));
            }
          } else if (layer.fx === '烫金') {
            const grain = 0;
            if (foilVariant === 1) {
              // 烫银
              const v = Math.max(0, Math.min(255, Math.round(168 + sheen * 86 + grain)));
              out[idx] = v;
              out[idx + 1] = Math.min(255, v + 4);
              out[idx + 2] = Math.min(255, v + 10);
            } else if (foilVariant === 2) {
              // 烫玫瑰金
              out[idx] = Math.max(0, Math.min(255, Math.round(205 + sheen * 50 + grain)));
              out[idx + 1] = Math.max(0, Math.min(255, Math.round(138 + sheen * 76 + grain * 0.7)));
              out[idx + 2] = Math.max(0, Math.min(255, Math.round(132 + sheen * 74 + grain * 0.7)));
            } else if (foilVariant === 3) {
              // 香槟金
              out[idx] = Math.max(0, Math.min(255, Math.round(212 + sheen * 43 + grain)));
              out[idx + 1] = Math.max(0, Math.min(255, Math.round(186 + sheen * 58 + grain * 0.8)));
              out[idx + 2] = Math.max(0, Math.min(255, Math.round(126 + sheen * 78 + grain * 0.6)));
            } else {
              // 24K 烫金
              out[idx] = Math.max(0, Math.min(255, Math.round(195 + sheen * 60 + grain)));
              out[idx + 1] = Math.max(0, Math.min(255, Math.round(152 + sheen * 86 + grain * 0.8)));
              out[idx + 2] = Math.max(0, Math.min(255, Math.round(42 + sheen * 110 + grain * 0.4)));
            }
          } else if (layer.fx === '仿珐琅') {
            // Check boundary for metallic cloisonné rim
            const isEdge =
              (x > 1 && !lMask[i - 2]) ||
              (x < w - 2 && !lMask[i + 2]) ||
              (y > 1 && !lMask[i - w * 2]) ||
              (y < h - 2 && !lMask[i + w * 2]);
            if (isEdge) {
              if (enamelMetal === 1) {
                out[idx] = 212;
                out[idx + 1] = 218;
                out[idx + 2] = 226;
              } else if (enamelMetal === 2) {
                out[idx] = 224;
                out[idx + 1] = 162;
                out[idx + 2] = 152;
              } else {
                out[idx] = 228;
                out[idx + 1] = 186;
                out[idx + 2] = 74;
              }
            } else if (enamelStyle === 1) {
              // 透明玻璃 variant inside 仿珐琅
              const crystal = sheen * 105;
              out[idx] = Math.min(255, Math.max(0, Math.round(out[idx] * 0.72 + 54 + crystal)));
              out[idx + 1] = Math.min(255, Math.max(0, Math.round(out[idx + 1] * 0.76 + 64 + crystal)));
              out[idx + 2] = Math.min(255, Math.max(0, Math.round(out[idx + 2] * 0.82 + 78 + crystal)));
            } else {
              const glaze = sheen * 88;
              const satBoost = 1.18;
              const avg = (origPixels[idx] + origPixels[idx + 1] + origPixels[idx + 2]) / 3;
              out[idx] = Math.min(255, Math.max(0, Math.round(avg + (origPixels[idx] - avg) * satBoost + glaze * 0.82)));
              out[idx + 1] = Math.min(255, Math.max(0, Math.round(avg + (origPixels[idx + 1] - avg) * satBoost + glaze * 0.85)));
              out[idx + 2] = Math.min(255, Math.max(0, Math.round(avg + (origPixels[idx + 2] - avg) * satBoost + glaze * 0.92)));
            }
          } else if (layer.fx === '哑光') {
            const avg = (out[idx] + out[idx + 1] + out[idx + 2]) / 3;
            out[idx] = Math.round(out[idx] * 0.72 + avg * 0.28);
            out[idx + 1] = Math.round(out[idx + 1] * 0.72 + avg * 0.28);
            out[idx + 2] = Math.round(out[idx + 2] * 0.72 + avg * 0.28);
          } else if (layer.fx === '镜面' || layer.fx === '光油堆高') {
            const gloss = sheen * 95;
            out[idx] = Math.min(255, Math.round(out[idx] * 1.06 + gloss));
            out[idx + 1] = Math.min(255, Math.round(out[idx + 1] * 1.06 + gloss));
            out[idx + 2] = Math.min(255, Math.round(out[idx + 2] * 1.08 + gloss));
          } else if (layer.fx === '仿宝石') {
            const facet = Math.sin((x * 0.14 + y * 0.08 + tilt * 6)) * 26;
            out[idx] = Math.max(0, Math.min(255, Math.round(out[idx] * 0.55 + 115 + sheen * 85 + facet)));
            out[idx + 1] = Math.max(0, Math.min(255, Math.round(out[idx + 1] * 0.35 + 58 + sheen * 95)));
            out[idx + 2] = Math.max(0, Math.min(255, Math.round(out[idx + 2] * 0.65 + 140 + sheen * 90 - facet)));
          } else if (layer.fx === '仿螺钿') {
            const wave = Math.sin(diag * 14 + tilt * 8);
            const rN = 180 + Math.sin(wave * 2.1) * 65 + sheen * 45;
            const gN = 195 + Math.sin(wave * 2.1 + 2.1) * 55 + sheen * 40;
            const bN = 215 + Math.sin(wave * 2.1 + 4.2) * 40 + sheen * 35;
            out[idx] = Math.max(0, Math.min(255, Math.round(out[idx] * 0.3 + rN * 0.7)));
            out[idx + 1] = Math.max(0, Math.min(255, Math.round(out[idx + 1] * 0.3 + gN * 0.7)));
            out[idx + 2] = Math.max(0, Math.min(255, Math.round(out[idx + 2] * 0.3 + bN * 0.7)));
          }
        }
      }
    }
  }

  // 4. Apply Cutout Transparency (or Ghost preview in Cutout Editor)
  // Hover color-block live highlight (for instant click-to-select / click-to-deselect)
  if (opts.hoverPreview && opts.showEffectOverlay) {
    const hp = opts.hoverPreview;
    const hMask = computeRegionMask(
      origPixels,
      w,
      h,
      [{ nx: hp.nx, ny: hp.ny, tolerance: hp.tolerance }],
      [],
      false,
      false,
      undefined,
      undefined,
      hp.contiguous ?? true
    );
    const hx = Math.max(0, Math.min(w - 1, Math.round(hp.nx * w)));
    const hy = Math.max(0, Math.min(h - 1, Math.round(hp.ny * h)));
    const willDeselect = !!(activeLayerMask && activeLayerMask[hy * w + hx] === 1);
    const hex = willDeselect ? '#f43f5e' : hp.color || '#2563eb';
    const hr = parseInt(hex.slice(1, 3), 16);
    const hg = parseInt(hex.slice(3, 5), 16);
    const hb = parseInt(hex.slice(5, 7), 16);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!hMask[i]) continue;
        const idx = i * 4;
        const isEdge =
          x === 0 ||
          x === w - 1 ||
          y === 0 ||
          y === h - 1 ||
          !hMask[i - 1] ||
          !hMask[i + 1] ||
          !hMask[i - w] ||
          !hMask[i + w];
        if (isEdge) {
          out[idx] = Math.min(255, Math.round(hr * 0.75 + 64));
          out[idx + 1] = Math.min(255, Math.round(hg * 0.75 + 64));
          out[idx + 2] = Math.min(255, Math.round(hb * 0.75 + 64));
        } else {
          const blend = willDeselect ? 0.28 : 0.24;
          out[idx] = Math.round(out[idx] * (1 - blend) + hr * blend);
          out[idx + 1] = Math.round(out[idx + 1] * (1 - blend) + hg * blend);
          out[idx + 2] = Math.round(out[idx + 2] * (1 - blend) + hb * blend);
        }
      }
    }
  }

  if (cutMask) {
    for (let i = 0; i < w * h; i++) {
      if (cutMask[i]) {
        const idx = i * 4;
        if (opts.ghostCutout) {
          out[idx] = Math.round(out[idx] * 0.35 + 239 * 0.65);
          out[idx + 1] = Math.round(out[idx + 1] * 0.35 + 68 * 0.65);
          out[idx + 2] = Math.round(out[idx + 2] * 0.35 + 68 * 0.65);
          out[idx + 3] = 115;
        } else {
          out[idx + 3] = 0;
        }
      }
    }
  }

  // Circle crop clipping
  if (crop.shape === 'circle') {
    const cx = w / 2;
    const cy = h / 2;
    const rad = Math.min(w, h) / 2;
    const r2 = rad * rad;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > r2) {
          out[(y * w + x) * 4 + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(srcImageData, 0, 0);
}

/**
 * Renders ONLY the selected pixels of a single EffectLayer onto a target canvas
 * (unselected pixels become transparent) for the dedicated ZoneSelectionModal preview pane.
 */
export function renderZoneExtractedPreview(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  im: ImageOps,
  layer: EffectLayer,
  maxDim = 480
): boolean {
  const crop = im.crop;
  const sx = Math.round(crop.x * img.naturalWidth);
  const sy = Math.round(crop.y * img.naturalHeight);
  const sw = Math.max(16, Math.round(crop.w * img.naturalWidth));
  const sh = Math.max(16, Math.round(crop.h * img.naturalHeight));

  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const w = Math.max(32, Math.round(sw * scale));
  const h = Math.max(32, Math.round(sh * scale));

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;

  ctx.clearRect(0, 0, w, h);
  const hasSelection =
    layer.seeds.length > 0 ||
    layer.dots.length > 0 ||
    (layer.rects && layer.rects.length > 0) ||
    (layer.lassos && layer.lassos.length > 0) ||
    !!layer.channelMapUrl ||
    !!layer.inverted;
  if (!hasSelection) return false;

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  let srcData: ImageData;
  try {
    srcData = ctx.getImageData(0, 0, w, h);
  } catch {
    return true;
  }
  const orig = new Uint8ClampedArray(srcData.data);
  const out = srcData.data;

  const mask = computeRegionMask(
    orig,
    w,
    h,
    layer.seeds,
    layer.dots,
    false,
    !!layer.inverted,
    layer.rects,
    layer.lassos,
    layer.contiguous ?? true
  );
  if (
    layer.channelMapUrl &&
    layer.seeds.length === 0 &&
    layer.dots.length === 0 &&
    (!layer.rects || layer.rects.length === 0) &&
    (!layer.lassos || layer.lassos.length === 0)
  ) {
    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const lum = 0.299 * orig[idx] + 0.587 * orig[idx + 1] + 0.114 * orig[idx + 2];
      mask[i] = lum > 110 ? 1 : 0;
    }
  }

  let selectedCount = 0;
  for (let i = 0; i < w * h; i++) {
    if (mask[i]) {
      selectedCount++;
    } else {
      out[i * 4 + 3] = 0;
    }
  }
  ctx.putImageData(srcData, 0, 0);
  return selectedCount > 0;
}

/**
 * Renders a real Height / Depth Map canvas from the artwork + depth parameters & sculpt brush strokes.
 */
export function renderDepthMapCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  im: ImageOps,
  mode: 'grayscale' | 'relief3d',
  tiltAngle = 50,
  customHeightImg?: HTMLImageElement | null
) {
  const maxDim = 340;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(32, Math.round(img.naturalWidth * scale));
  const h = Math.max(32, Math.round(img.naturalHeight * scale));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const src = ctx.getImageData(0, 0, w, h);
  const p = src.data;
  const dp = im.dp;

  // Optional custom uploaded grayscale map sampling
  let customData: Uint8ClampedArray | null = null;
  if (customHeightImg && customHeightImg.complete && customHeightImg.naturalWidth > 0) {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (octx) {
      octx.drawImage(customHeightImg, 0, 0, w, h);
      customData = octx.getImageData(0, 0, w, h).data;
    }
  }

  const brShift = (dp.brightness ?? 0) / 200;
  const ctVal = dp.contrast ?? 0;
  const ctFactor = ctVal >= 0 ? 1 + ctVal / 65 : Math.max(0.15, 1 + ctVal / 120);
  const hiBoost = (dp.highlights ?? 0) / 140;
  const shBoost = (dp.shadows ?? 0) / 140;

  // Build base height field 0..1
  const height = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const idx = i * 4;
      let v: number;
      if (customData) {
        v = (0.299 * customData[idx] + 0.587 * customData[idx + 1] + 0.114 * customData[idx + 2]) / 255;
      } else {
        const lum = (0.299 * p[idx] + 0.587 * p[idx + 1] + 0.114 * p[idx + 2]) / 255;
        v = lum;
        if (dp.src === 2) {
          const nx = (x / w - 0.5) * 2;
          const ny = (y / h - 0.5) * 2;
          const radial = Math.max(0, 1 - Math.sqrt(nx * nx + ny * ny) * 0.85);
          const satBoost =
            (Math.max(p[idx], p[idx + 1], p[idx + 2]) - Math.min(p[idx], p[idx + 1], p[idx + 2])) /
            255;
          v = Math.min(1, radial * 0.58 + satBoost * 0.44 + (1 - lum) * 0.24);
        }
      }

      // Level clipping
      const lo = dp.lo / 100;
      const hi = Math.max(lo + 0.05, dp.hi / 100);
      v = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));

      // Brightness & Contrast
      v = (v - 0.5) * ctFactor + 0.5 + brShift;

      // Highlights (upper tonal range) & Shadows (lower tonal range)
      if (hiBoost !== 0 && v > 0.5) {
        v += hiBoost * ((v - 0.5) * 2);
      }
      if (shBoost !== 0 && v < 0.5) {
        v += shBoost * ((0.5 - v) * 2);
      }

      v = Math.max(0, Math.min(1, v));

      if (dp.inv) v = 1 - v;
      height[i] = Math.max(0, Math.min(1, v));
    }
  }

  // Apply sculpt brush strokes (lighten / darken / flatten with hardness)
  for (const d of dp.dots) {
    const cx = d.nx * w;
    const cy = d.ny * h;
    const rad = Math.max(3, d.r * w);
    const x0 = Math.max(0, Math.floor(cx - rad));
    const x1 = Math.min(w - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad));
    const y1 = Math.min(h - 1, Math.ceil(cy + rad));
    const brushMode = d.mode ?? (d.lower ? 'darken' : 'lighten');
    const hard = (d.hardness ?? 50) / 100;
    const power = (d.strength / 100) * 0.42;

    let avgH = 0.5;
    if (brushMode === 'flatten') {
      let sum = 0;
      let cnt = 0;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (Math.hypot(x - cx, y - cy) <= rad) {
            sum += height[y * w + x];
            cnt++;
          }
        }
      }
      if (cnt > 0) avgH = sum / cnt;
    }

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dist = Math.hypot(x - cx, y - cy);
        if (dist <= rad) {
          const normDist = dist / rad;
          const softEdge = Math.max(0, 1 - normDist);
          const falloff = hard > 0.85 ? (normDist < 0.85 ? 1 : softEdge * 6) : Math.pow(softEdge, 1.8 - hard * 1.4);
          const pos = y * w + x;
          if (brushMode === 'flatten') {
            height[pos] = height[pos] + (avgH - height[pos]) * Math.min(1, power * 1.6 * falloff);
          } else {
            const sign = brushMode === 'darken' ? -1 : 1;
            height[pos] = Math.max(0, Math.min(1, height[pos] + sign * power * falloff));
          }
        }
      }
    }
  }

  if (mode === 'grayscale') {
    for (let i = 0; i < w * h; i++) {
      const v = Math.round(height[i] * 255);
      const idx = i * 4;
      p[idx] = v;
      p[idx + 1] = v;
      p[idx + 2] = v;
      p[idx + 3] = 255;
    }
    ctx.putImageData(src, 0, 0);
    if (dp.sm > 2) {
      ctx.save();
      ctx.filter = `blur(${(dp.sm / 14).toFixed(1)}px)`;
      ctx.drawImage(canvas, 0, 0);
      ctx.restore();
    }
  } else {
    // 3D raking-light normal shading + relief thickness depth rim blended over artwork colors
    const lightX = ((tiltAngle - 50) / 50) * 1.4 - 0.35;
    const lightY = -0.68;
    const lightZ = 0.85;
    const lLen = Math.hypot(lightX, lightY, lightZ);
    const lx = lightX / lLen;
    const ly = lightY / lLen;
    const lz = lightZ / lLen;
    const strength = dp.th * 3.8;

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const dx = (height[i + 1] - height[i - 1]) * strength;
        const dy = (height[i + w] - height[i - w]) * strength;
        const nLen = Math.hypot(-dx, -dy, 1);
        const dot = Math.max(0.26, (-dx * lx - dy * ly + lz) / nLen);
        const spec = Math.pow(Math.max(0, dot), 10) * 58;
        const idx = i * 4;
        p[idx] = Math.min(255, Math.round(p[idx] * dot + spec));
        p[idx + 1] = Math.min(255, Math.round(p[idx + 1] * dot + spec));
        p[idx + 2] = Math.min(255, Math.round(p[idx + 2] * dot + spec));
      }
    }
    ctx.putImageData(src, 0, 0);
  }
}

/**
 * Generates an interleaved lenticular composite canvas from multiple image frames.
 */
export async function renderLenticularComposite(
  frameUrls: string[],
  canvas: HTMLCanvasElement,
  direction: 'vertical' | 'horizontal',
  lpi: number
) {
  if (frameUrls.length === 0) return;
  const imgs = await Promise.all(frameUrls.map((u) => loadImage(u)));
  const w = 420;
  const h = Math.round((w * 76) / 120);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const n = imgs.length;
  const stripPx = Math.max(1, Math.round(120 / Math.max(25, lpi)));
  const pitch = stripPx * n;

  // Prepare offscreen frames
  const frameCanvases = imgs.map((im) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cctx = c.getContext('2d')!;
    // Cover fit
    const scale = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const dw = im.naturalWidth * scale;
    const dh = im.naturalHeight * scale;
    cctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
    return c;
  });

  ctx.clearRect(0, 0, w, h);
  if (direction === 'horizontal') {
    for (let x = 0; x < w; x += stripPx) {
      const fIdx = Math.floor((x % pitch) / stripPx) % n;
      ctx.drawImage(frameCanvases[fIdx], x, 0, stripPx, h, x, 0, stripPx, h);
    }
  } else {
    for (let y = 0; y < h; y += stripPx) {
      const fIdx = Math.floor((y % pitch) / stripPx) % n;
      ctx.drawImage(frameCanvases[fIdx], 0, y, w, stripPx, 0, y, w, stripPx);
    }
  }
}

/** B.3: Fast coverage area % estimator for selection zone list rows */
export function estimateLayerAreaPct(layer: EffectLayer): number {
  if (typeof layer.areaPct === 'number') return layer.areaPct;
  if (layer.autoMode === 'full') return layer.inverted ? 0 : 100;
  let pct = 0;
  const posSeeds = layer.seeds.filter((s) => !s.erase);
  const negSeeds = layer.seeds.filter((s) => s.erase);
  pct += posSeeds.reduce((acc, s) => acc + Math.min(28, 7 + s.tolerance * 0.28), 0);
  pct -= negSeeds.length * 6;
  const posDots = layer.dots.filter((d) => !d.erase);
  const negDots = layer.dots.filter((d) => d.erase);
  pct += posDots.reduce((acc, d) => acc + d.r * d.r * 165, 0);
  pct -= negDots.reduce((acc, d) => acc + d.r * d.r * 120, 0);
  if (layer.rects) {
    for (const r of layer.rects) {
      pct += (r.erase ? -1 : 1) * r.w * r.h * 100;
    }
  }
  if (layer.lassos) {
    pct += layer.lassos.reduce((acc, l) => acc + (l.erase ? -8 : 14), 0);
  }
  if (layer.channelMapUrl && pct === 0) pct = 38;
  pct = Math.max(0, Math.min(98, Math.round(pct)));
  if (layer.inverted) pct = Math.max(1, 100 - pct);
  return pct;
}

/**
 * Lightbox Painting (灯光画) Layer 1: Extract crisp dark ink lineart on transparent background
 * using Sobel edge magnitude + dark-line preservation.
 * Lights OFF shows ONLY this lineart; Lights ON composites this lineart over the backlit color layer.
 */
export async function extractLightboxLineartDataUrl(
  srcUrl: string,
  threshold = 52
): Promise<string> {
  const img = await loadImage(srcUrl);
  const maxDim = 420;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(64, Math.round((img.naturalWidth || 256) * ratio));
  const h = Math.max(64, Math.round((img.naturalHeight || 256) * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcUrl;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const a = data[idx + 3] / 255;
    const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    gray[i] = lum * a + 255 * (1 - a);
  }

  const out = ctx.createImageData(w, h);
  const od = out.data;
  // Higher threshold -> bolder/more lines (threshold 20..85 -> edgeCut 85..18)
  const edgeCut = Math.max(16, 104 - threshold);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const gx =
        -gray[p - w - 1] +
        gray[p - w + 1] -
        2 * gray[p - 1] +
        2 * gray[p + 1] -
        gray[p + w - 1] +
        gray[p + w + 1];
      const gy =
        -gray[p - w - 1] -
        2 * gray[p - w] -
        gray[p - w + 1] +
        gray[p + w - 1] +
        2 * gray[p + w] +
        gray[p + w + 1];
      const mag = Math.sqrt(gx * gx + gy * gy) * 0.42;
      const darkBoost = gray[p] < 65 ? (65 - gray[p]) * 0.85 : 0;
      const strength = mag + darkBoost;

      const idx = p * 4;
      if (strength > edgeCut) {
        const inkAlpha = Math.min(255, Math.round(((strength - edgeCut) / (edgeCut * 0.9 + 18)) * 255));
        od[idx] = 24;
        od[idx + 1] = 26;
        od[idx + 2] = 32;
        od[idx + 3] = Math.min(255, Math.max(80, inkAlpha));
      } else {
        od[idx] = 24;
        od[idx + 1] = 26;
        od[idx + 2] = 32;
        od[idx + 3] = 0;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Quicksand Painting (流沙画) Foreground Layer: Remove outer background from corners
 * with soft alpha feathering, keeping ONLY the subject cutout for front-plate printing.
 */
export async function extractQuicksandForegroundDataUrl(
  srcUrl: string,
  tolerance = 44
): Promise<string> {
  const img = await loadImage(srcUrl);
  const maxDim = 420;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(64, Math.round((img.naturalWidth || 256) * ratio));
  const h = Math.max(64, Math.round((img.naturalHeight || 256) * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return srcUrl;
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Flood-fill outer background from 4 corners + edge midpoints
  const bgMask = new Uint8Array(w * h);
  const edgeSeeds: Array<[number, number]> = [
    [1, 1],
    [w - 2, 1],
    [1, h - 2],
    [w - 2, h - 2],
    [Math.floor(w / 2), 1],
    [1, Math.floor(h / 2)],
    [w - 2, Math.floor(h / 2)],
  ];
  for (const [sx, sy] of edgeSeeds) {
    floodFillInto(data, w, h, sx, sy, tolerance, bgMask, 1);
  }

  let removedCount = 0;
  for (let i = 0; i < bgMask.length; i++) {
    if (bgMask[i]) removedCount++;
  }

  // Fallback for rich photographic scenes where corners vary wildly:
  // use soft vignette/center-subject ellipse mask so the foreground cutout still clearly separates from background
  const removedRatio = removedCount / (w * h);
  if (removedRatio < 0.08 || removedRatio > 0.92) {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const rx = w * 0.36;
    const ry = h * 0.4;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * w + x) * 4;
        if (dist > 1.0) {
          data[idx + 3] = 0;
        } else if (dist > 0.86) {
          const feather = (1.0 - dist) / 0.14;
          data[idx + 3] = Math.round(data[idx + 3] * feather);
        }
      }
    }
  } else {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const idx = p * 4;
        if (bgMask[p]) {
          data[idx + 3] = 0;
        } else if (x > 0 && x < w - 1 && y > 0 && y < h - 1) {
          // Soft 1px edge feathering on boundary pixels
          const borderBg =
            bgMask[p - 1] + bgMask[p + 1] + bgMask[p - w] + bgMask[p + w];
          if (borderBg > 0) {
            data[idx + 3] = Math.round(data[idx + 3] * (1 - borderBg * 0.16));
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Procedural AI Woodgrain Texture + Matched Grayscale Relief Heightmap Generator
 * Produces realistic walnut / oak / brushed timber textures + paired depth map PNGs.
 */
export function generateWoodTexturePack(
  style: 'walnut' | 'oak' | 'brushed',
  seed = 1
): { colorUrl: string; depthUrl: string } {
  const size = 384;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d');

  const depCanvas = document.createElement('canvas');
  depCanvas.width = size;
  depCanvas.height = size;
  const dCtx = depCanvas.getContext('2d');

  if (!cCtx || !dCtx) return { colorUrl: '', depthUrl: '' };

  const colImg = cCtx.createImageData(size, size);
  const depImg = dCtx.createImageData(size, size);
  const cd = colImg.data;
  const dd = depImg.data;

  const palettes = {
    walnut: { base: [104, 68, 44], dark: [56, 34, 20], hi: [148, 102, 66] },
    oak: { base: [188, 145, 96], dark: [132, 92, 52], hi: [222, 186, 136] },
    brushed: { base: [142, 114, 88], dark: [78, 60, 44], hi: [186, 160, 132] },
  };
  const pal = palettes[style];
  const ph = seed * 1.73;

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      // Organic low-frequency warp + fine grain fibers
      const warp =
        Math.sin(ny * 7.5 + ph) * 0.14 +
        Math.sin(ny * 17 + nx * 3.5 + ph * 1.3) * 0.05 +
        Math.cos(nx * 5.2 - ny * 4.1 + ph * 0.7) * 0.06;

      let grain = 0;
      if (style === 'oak') {
        // Cathedral mountain-like growth rings
        const cx = (nx - 0.5 + Math.sin(ph) * 0.12) * 1.5;
        const cy = (ny - 0.52) * 0.42;
        const r = Math.sqrt(cx * cx + cy * cy) + warp * 0.55;
        grain = 0.5 + 0.5 * Math.sin(r * 58);
      } else if (style === 'brushed') {
        // Fine dense wire-brushed fibers
        const line = Math.sin((nx * 36 + warp * 6) * Math.PI) * 0.5 + 0.5;
        const micro = Math.sin(nx * 240 + Math.sin(ny * 30 + ph) * 3) * 0.5 + 0.5;
        grain = line * 0.55 + micro * 0.45;
      } else {
        // Straight rich walnut grain with subtle pores
        const ring = Math.sin((nx * 22 + warp * 8) * Math.PI) * 0.5 + 0.5;
        const fine = Math.sin((nx * 96 + warp * 14) * Math.PI) * 0.5 + 0.5;
        grain = ring * 0.72 + fine * 0.28;
      }

      // Subtle wood pores along fibers
      const poreNoise =
        Math.sin(nx * 190 + ph) * Math.cos(ny * 38 + nx * 24 + ph * 2);
      const pore = poreNoise > 0.84 ? 0.28 : 0;
      const t = Math.max(0, Math.min(1, grain - pore));

      const r =
        t < 0.5
          ? pal.dark[0] + (pal.base[0] - pal.dark[0]) * (t * 2)
          : pal.base[0] + (pal.hi[0] - pal.base[0]) * ((t - 0.5) * 2);
      const g =
        t < 0.5
          ? pal.dark[1] + (pal.base[1] - pal.dark[1]) * (t * 2)
          : pal.base[1] + (pal.hi[1] - pal.base[1]) * ((t - 0.5) * 2);
      const b =
        t < 0.5
          ? pal.dark[2] + (pal.base[2] - pal.dark[2]) * (t * 2)
          : pal.base[2] + (pal.hi[2] - pal.base[2]) * ((t - 0.5) * 2);

      const idx = (y * size + x) * 4;
      cd[idx] = Math.round(r);
      cd[idx + 1] = Math.round(g);
      cd[idx + 2] = Math.round(b);
      cd[idx + 3] = 255;

      // Heightmap: raised latewood fibers = brighter, recessed pores = darker
      const depVal = Math.max(18, Math.min(248, Math.round(45 + t * 195)));
      dd[idx] = depVal;
      dd[idx + 1] = depVal;
      dd[idx + 2] = depVal;
      dd[idx + 3] = 255;
    }
  }

  cCtx.putImageData(colImg, 0, 0);
  dCtx.putImageData(depImg, 0, 0);
  return {
    colorUrl: colCanvas.toDataURL('image/png'),
    depthUrl: depCanvas.toDataURL('image/png'),
  };
}

/**
 * Procedural AI Stonegrain Texture + Matched Grayscale Relief Heightmap Generator
 * Produces realistic slate / travertine / marble textures + paired depth map PNGs.
 */
export function generateStoneTexturePack(
  style: 'slate' | 'travertine' | 'marble',
  seed = 1
): { colorUrl: string; depthUrl: string } {
  const size = 384;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d');

  const depCanvas = document.createElement('canvas');
  depCanvas.width = size;
  depCanvas.height = size;
  const dCtx = depCanvas.getContext('2d');

  if (!cCtx || !dCtx) return { colorUrl: '', depthUrl: '' };

  const colImg = cCtx.createImageData(size, size);
  const depImg = dCtx.createImageData(size, size);
  const cd = colImg.data;
  const dd = depImg.data;

  const ph = seed * 2.17;
  const hash2 = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + ph * 19.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const smoothNoise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (x: number, y: number) =>
    smoothNoise(x, y) * 0.52 +
    smoothNoise(x * 2.1, y * 2.1) * 0.28 +
    smoothNoise(x * 4.3, y * 4.3) * 0.14 +
    smoothNoise(x * 8.7, y * 8.7) * 0.06;

  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const n = fbm(nx * 6.5, ny * 6.5);
      const n2 = fbm(nx * 14 + n * 1.8, ny * 14 - n * 1.4);

      let r = 128;
      let g = 128;
      let b = 128;
      let hVal = 128;

      if (style === 'marble') {
        // White/ivory marble with sharp mineral & warm gold veins
        const veinRaw = Math.abs(Math.sin((nx * 3.4 + ny * 2.2 + n * 2.6 + ph * 0.4) * Math.PI));
        const primaryVein = Math.pow(1 - veinRaw, 9);
        const subVeinRaw = Math.abs(Math.sin((nx * 6.1 - ny * 4.5 + n2 * 2.1) * Math.PI));
        const goldVein = Math.pow(1 - subVeinRaw, 14);

        const base = 232 + (n - 0.5) * 20;
        r = base - primaryVein * 96 + goldVein * 18;
        g = base - primaryVein * 92 - goldVein * 12;
        b = base - primaryVein * 82 - goldVein * 48;
        hVal = 205 - primaryVein * 125 - goldVein * 65 + (n2 - 0.5) * 28;
      } else if (style === 'travertine') {
        // Warm sedimentary travertine with horizontal micro-pores
        const strata = Math.sin((ny * 12 + n * 1.4) * Math.PI) * 0.5 + 0.5;
        const cavity = n2 < 0.24 ? (0.24 - n2) * 3.6 : 0;
        r = 216 - strata * 26 - cavity * 62;
        g = 198 - strata * 28 - cavity * 58;
        b = 170 - strata * 26 - cavity * 52;
        hVal = 185 + strata * 32 - cavity * 145;
      } else {
        // Natural dark layered slate with cleaved ridges
        const ledge = Math.floor((n * 3.2 + ny * 0.9) * 3.5) / 3.5;
        const grit = (n2 - 0.5) * 36;
        const base = 66 + ledge * 52 + grit;
        r = base * 0.96;
        g = base * 1.01;
        b = base * 1.08;
        hVal = 55 + ledge * 145 + grit * 1.3;
      }

      const idx = (y * size + x) * 4;
      cd[idx] = Math.max(0, Math.min(255, Math.round(r)));
      cd[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      cd[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      cd[idx + 3] = 255;

      const dv = Math.max(12, Math.min(248, Math.round(hVal)));
      dd[idx] = dv;
      dd[idx + 1] = dv;
      dd[idx + 2] = dv;
      dd[idx + 3] = 255;
    }
  }

  cCtx.putImageData(colImg, 0, 0);
  dCtx.putImageData(depImg, 0, 0);
  return {
    colorUrl: colCanvas.toDataURL('image/png'),
    depthUrl: depCanvas.toDataURL('image/png'),
  };
}

/**
 * Procedural AI Oil Painting Artwork + Matched Impasto Grayscale Heightmap Generator.
 * Synthesizes thick impasto brush strokes and a paired grayscale relief map.
 */
export function generateOilPaintingPack(seed = 1): { colorUrl: string; depthUrl: string } {
  const size = 384;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d');

  const depCanvas = document.createElement('canvas');
  depCanvas.width = size;
  depCanvas.height = size;
  const dCtx = depCanvas.getContext('2d');

  if (!cCtx || !dCtx) return { colorUrl: '', depthUrl: '' };

  let s = (seed * 9301 + 49297) % 233280;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  // Painterly base sky & meadow gradient (impressionist palette variants by seed)
  const palettes = [
    ['#1d3557', '#457b9d', '#f4a261', '#e76f51', '#f6bd60', '#2a9d8f', '#fff3b0'],
    ['#2b2d42', '#5e548e', '#e09f3e', '#d62828', '#fcbf49', '#386641', '#fefae0'],
    ['#0f4c5c', '#2b9348', '#f9c74f', '#f3722c', '#90be6d', '#43aa8b', '#fff8d6'],
  ];
  const pal = palettes[Math.abs(seed) % palettes.length];

  const bgGrad = cCtx.createLinearGradient(0, 0, 0, size);
  bgGrad.addColorStop(0, pal[0]);
  bgGrad.addColorStop(0.46, pal[1]);
  bgGrad.addColorStop(0.68, pal[2]);
  bgGrad.addColorStop(1, pal[5]);
  cCtx.fillStyle = bgGrad;
  cCtx.fillRect(0, 0, size, size);

  dCtx.fillStyle = '#383838';
  dCtx.fillRect(0, 0, size, size);

  // Layered thick impasto brush dabs across sky, horizon, sun, and florals
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 34;
    const wid = 5 + rand() * 11;
    const ny = y / size;

    let color = pal[1];
    let angle = -0.2 + (rand() - 0.5) * 0.45;
    let lum = 110 + Math.round(rand() * 75);

    if (ny < 0.42) {
      // Swirling sky clouds
      color = rand() > 0.65 ? pal[6] : rand() > 0.4 ? pal[1] : pal[0];
      angle = Math.sin(x * 0.025 + seed) * 0.55;
      lum = color === pal[6] ? 215 : 120;
    } else if (ny < 0.64) {
      // Horizon mountains / sunlit glow
      color = rand() > 0.55 ? pal[2] : rand() > 0.25 ? pal[4] : pal[3];
      angle = (rand() - 0.5) * 0.4;
      lum = 155 + Math.round(rand() * 65);
    } else {
      // Foreground floral impasto strokes
      color = rand() > 0.62 ? pal[3] : rand() > 0.3 ? pal[4] : pal[5];
      angle = -Math.PI / 2 + (rand() - 0.5) * 0.85;
      lum = 165 + Math.round(rand() * 82);
    }

    cCtx.save();
    cCtx.translate(x, y);
    cCtx.rotate(angle);
    cCtx.fillStyle = color;
    cCtx.globalAlpha = 0.72 + rand() * 0.25;
    cCtx.beginPath();
    cCtx.roundRect(-len / 2, -wid / 2, len, wid, wid * 0.45);
    cCtx.fill();
    // Subtle paint ridge highlight on top edge
    cCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    cCtx.lineWidth = 1.2;
    cCtx.stroke();
    cCtx.restore();

    dCtx.save();
    dCtx.translate(x, y);
    dCtx.rotate(angle);
    const g = Math.max(40, Math.min(250, lum));
    dCtx.fillStyle = `rgb(${g},${g},${g})`;
    dCtx.globalAlpha = 0.78;
    dCtx.beginPath();
    dCtx.roundRect(-len / 2, -wid / 2, len, wid, wid * 0.45);
    dCtx.fill();
    dCtx.restore();
  }

  // Sun / focal impasto bloom with highest relief ridge
  const sunX = size * (0.28 + (Math.abs(seed * 17) % 44) / 100);
  const sunY = size * 0.34;
  for (let r = 56; r >= 8; r -= 7) {
    cCtx.save();
    cCtx.strokeStyle = r < 24 ? pal[6] : pal[4];
    cCtx.lineWidth = 5;
    cCtx.globalAlpha = 0.82;
    cCtx.setLineDash([12, 5]);
    cCtx.beginPath();
    cCtx.arc(sunX, sunY, r, 0, Math.PI * 2);
    cCtx.stroke();
    cCtx.restore();

    dCtx.save();
    const g = Math.min(252, 185 + (56 - r));
    dCtx.strokeStyle = `rgb(${g},${g},${g})`;
    dCtx.lineWidth = 5;
    dCtx.setLineDash([12, 5]);
    dCtx.beginPath();
    dCtx.arc(sunX, sunY, r, 0, Math.PI * 2);
    dCtx.stroke();
    dCtx.restore();
  }

  return {
    colorUrl: colCanvas.toDataURL('image/png'),
    depthUrl: depCanvas.toDataURL('image/png'),
  };
}

/**
 * Procedural AI Cloisonné / Imitation Enamel Artwork + Concave-Convex Grayscale Heightmap Generator.
 * Metallic raised wire partitions + jewel-toned enamel glaze cells with paired elevation map.
 */
export function generateEnamelPack(seed = 1): { colorUrl: string; depthUrl: string } {
  const size = 384;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d');

  const depCanvas = document.createElement('canvas');
  depCanvas.width = size;
  depCanvas.height = size;
  const dCtx = depCanvas.getContext('2d');

  if (!cCtx || !dCtx) return { colorUrl: '', depthUrl: '' };

  const cx = size / 2;
  const cy = size / 2;

  const themes = [
    { bg: '#0f2942', c1: '#1d4ed8', c2: '#0ea5e9', c3: '#e11d48', c4: '#f59e0b', wire: '#eab308' },
    { bg: '#1e1b4b', c1: '#7c3aed', c2: '#ec4899', c3: '#14b8a6', c4: '#fbbf24', wire: '#facc15' },
    { bg: '#132a13', c1: '#059669', c2: '#0284c7', c3: '#dc2626', c4: '#fb923c', wire: '#e5b84b' },
  ];
  const th = themes[Math.abs(seed) % themes.length];

  // Recessed enamel base plate
  cCtx.fillStyle = th.bg;
  cCtx.fillRect(0, 0, size, size);
  dCtx.fillStyle = '#282828';
  dCtx.fillRect(0, 0, size, size);

  const drawPetal = (
    ctx: CanvasRenderingContext2D,
    angle: number,
    innerR: number,
    outerR: number,
    spread: number
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(innerR, 0);
    ctx.quadraticCurveTo(
      (innerR + outerR) * 0.55,
      -spread,
      outerR,
      0
    );
    ctx.quadraticCurveTo(
      (innerR + outerR) * 0.55,
      spread,
      innerR,
      0
    );
    ctx.closePath();
    ctx.restore();
  };

  // Outer ornamental enamel medallion ring
  cCtx.beginPath();
  cCtx.arc(cx, cy, 168, 0, Math.PI * 2);
  cCtx.fillStyle = th.c1;
  cCtx.fill();
  cCtx.lineWidth = 8;
  cCtx.strokeStyle = th.wire;
  cCtx.stroke();

  dCtx.beginPath();
  dCtx.arc(cx, cy, 168, 0, Math.PI * 2);
  dCtx.fillStyle = '#808080';
  dCtx.fill();
  dCtx.lineWidth = 8;
  dCtx.strokeStyle = '#fafafa';
  dCtx.stroke();

  // Outer 12 lotus petals (domed enamel cells with raised gold wire rims)
  const petalCount = 12;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2 + (seed % 3) * 0.14;
    const fillCol = i % 2 === 0 ? th.c2 : th.c3;
    drawPetal(cCtx, a, 52, 158, 36);
    cCtx.fillStyle = fillCol;
    cCtx.fill();
    cCtx.lineWidth = 4.5;
    cCtx.strokeStyle = th.wire;
    cCtx.stroke();

    // Recessed cell center -> slightly domed fill, crisp bright wire boundary for tactile bump
    drawPetal(dCtx, a, 52, 158, 36);
    dCtx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#c0c0c0';
    dCtx.fill();
    dCtx.lineWidth = 4.5;
    dCtx.strokeStyle = '#ffffff';
    dCtx.stroke();
  }

  // Inner 8 petals
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    drawPetal(cCtx, a, 24, 102, 26);
    cCtx.fillStyle = i % 2 === 0 ? th.c4 : th.c3;
    cCtx.fill();
    cCtx.lineWidth = 4;
    cCtx.strokeStyle = th.wire;
    cCtx.stroke();

    drawPetal(dCtx, a, 24, 102, 26);
    dCtx.fillStyle = '#cfcfcf';
    dCtx.fill();
    dCtx.lineWidth = 4;
    dCtx.strokeStyle = '#ffffff';
    dCtx.stroke();
  }

  // Center domed enamel cabochon + wire bezel
  const centerGrad = cCtx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, 38);
  centerGrad.addColorStop(0, '#ffffff');
  centerGrad.addColorStop(0.32, th.c4);
  centerGrad.addColorStop(1, th.c3);
  cCtx.beginPath();
  cCtx.arc(cx, cy, 38, 0, Math.PI * 2);
  cCtx.fillStyle = centerGrad;
  cCtx.fill();
  cCtx.lineWidth = 5;
  cCtx.strokeStyle = th.wire;
  cCtx.stroke();

  const dGrad = dCtx.createRadialGradient(cx, cy, 4, cx, cy, 38);
  dGrad.addColorStop(0, '#ffffff');
  dGrad.addColorStop(0.82, '#c8c8c8');
  dGrad.addColorStop(1, '#ffffff');
  dCtx.beginPath();
  dCtx.arc(cx, cy, 38, 0, Math.PI * 2);
  dCtx.fillStyle = dGrad;
  dCtx.fill();
  dCtx.lineWidth = 5;
  dCtx.strokeStyle = '#ffffff';
  dCtx.stroke();

  return {
    colorUrl: colCanvas.toDataURL('image/png'),
    depthUrl: depCanvas.toDataURL('image/png'),
  };
}

/**
 * Real-time UV Faux Enamel (仿珐琅 = 透明基材 + 透明光油浮雕 + CMYK 变色渐变) processor.
 * Renders luminous translucent CMYK color-shifting gradients with sculpted 3D transparent
 * clear-varnish relief highlights (zero opaque white backing), plus paired relief heightmap.
 */
export async function renderFauxEnamelEffect(
  srcUrl: string,
  glazeStyle: 'original_prism' | 'aurora_shift' | 'amber_glaze' = 'original_prism'
): Promise<{ colorUrl: string; depthUrl: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 440;
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = size;
      srcCanvas.height = size;
      const sCtx = srcCanvas.getContext('2d');
      if (!sCtx) {
        resolve({ colorUrl: srcUrl, depthUrl: '' });
        return;
      }

      const side = Math.min(img.naturalWidth || size, img.naturalHeight || size);
      const sx = ((img.naturalWidth || size) - side) / 2;
      const sy = ((img.naturalHeight || size) - side) / 2;
      sCtx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

      const srcData = sCtx.getImageData(0, 0, size, size);
      const d = srcData.data;

      // 1. Compute luminance + relief height field (contours & bright petals rise smoothly in clear varnish)
      const lum = new Float32Array(size * size);
      for (let i = 0; i < size * size; i++) {
        const o = i * 4;
        lum[i] = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
      }

      // Smooth height field for sculptural transparent varnish relief
      const height = new Float32Array(size * size);
      for (let y = 1; y < size - 1; y++) {
        for (let x = 1; x < size - 1; x++) {
          const i = y * size + x;
          const gx =
            -lum[i - size - 1] + lum[i - size + 1]
            - 2 * lum[i - 1] + 2 * lum[i + 1]
            - lum[i + size - 1] + lum[i + size + 1];
          const gy =
            -lum[i - size - 1] - 2 * lum[i - size] - lum[i - size + 1]
            + lum[i + size - 1] + 2 * lum[i + size] + lum[i + size + 1];
          const edge = Math.min(1, Math.hypot(gx, gy) / 240);
          // Raised clear varnish along contours + gentle domed volume on colored subject regions
          const o = i * 4;
          const maxC = Math.max(d[o], d[o + 1], d[o + 2]);
          const minC = Math.min(d[o], d[o + 1], d[o + 2]);
          const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
          height[i] = Math.min(255, Math.round(edge * 165 + sat * 75 + (lum[i] / 255) * 35));
        }
      }

      const outCanvas = document.createElement('canvas');
      outCanvas.width = size;
      outCanvas.height = size;
      const oCtx = outCanvas.getContext('2d');
      const depCanvas = document.createElement('canvas');
      depCanvas.width = size;
      depCanvas.height = size;
      const depCtx = depCanvas.getContext('2d');

      if (!oCtx || !depCtx) {
        resolve({ colorUrl: srcUrl, depthUrl: '' });
        return;
      }

      const outImg = oCtx.createImageData(size, size);
      const depImg = depCtx.createImageData(size, size);
      const od = outImg.data;
      const dd = depImg.data;

      // 2. Render translucent CMYK color-shift gradient + crystal-clear 3D varnish specular relief
      for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const p = y * size + x;
          const o = p * 4;

          // Base luminous translucent CMYK tint (high clarity over sunlit clear acrylic)
          let r = d[o];
          let g = d[o + 1];
          let b = d[o + 2];

          // Lift dark shadows slightly like backlit translucent CMYK without white ink
          const avg = (r + g + b) / 3;
          r = avg + (r - avg) * 1.32;
          g = avg + (g - avg) * 1.32;
          b = avg + (b - avg) * 1.32;

          // CMYK diagonal color-shift gradient blend
          const t = (u * 0.65 + v * 0.35);
          let gr = 255, gg = 255, gb = 255;
          let blend = 0.24;
          if (glazeStyle === 'aurora_shift') {
            // Cyan -> Electric Violet -> Magenta-Gold CMYK gradient
            gr = t < 0.5 ? 60 + t * 2 * 155 : 215 + (t - 0.5) * 2 * 35;
            gg = t < 0.5 ? 225 - t * 2 * 105 : 120 + (t - 0.5) * 2 * 70;
            gb = t < 0.5 ? 255 : 255 - (t - 0.5) * 2 * 115;
            blend = 0.36;
          } else if (glazeStyle === 'amber_glaze') {
            // Turquoise -> Rose Coral -> Warm Amber CMYK gradient
            gr = 95 + t * 158;
            gg = 215 - Math.abs(t - 0.45) * 90;
            gb = 235 - t * 175;
            blend = 0.34;
          } else {
            // Original prism translucent CMYK sheen (subtle cyan-violet-amber shift)
            gr = 140 + t * 110;
            gg = 225 - t * 35;
            gb = 250 - t * 80;
            blend = 0.18;
          }

          // Blend translucent tint strongly on midtones, keep crisp whites crystal-clear
          const clearFactor = Math.max(0.18, 1 - (avg / 255) * 0.55);
          r = r * (1 - blend * clearFactor) + gr * (blend * clearFactor);
          g = g * (1 - blend * clearFactor) + gg * (blend * clearFactor);
          b = b * (1 - blend * clearFactor) + gb * (blend * clearFactor);

          // 3D clear-varnish relief normal shading (specular highlight + subtle refractive shadow)
          let dhx = 0;
          let dhy = 0;
          if (x > 0 && x < size - 1 && y > 0 && y < size - 1) {
            dhx = (height[p + 1] - height[p - 1]) / 255;
            dhy = (height[p + size] - height[p - size]) / 255;
          }
          // Light from top-left (-0.7, -0.7)
          const bevel = -(dhx * 0.72 + dhy * 0.72);
          const spec = bevel > 0 ? Math.pow(Math.min(1, bevel * 2.2), 1.6) * 118 : 0;
          const refractShade = bevel < 0 ? Math.max(-36, bevel * 58) : 0;

          od[o] = Math.max(0, Math.min(255, Math.round(r * 0.94 + 14 + spec + refractShade)));
          od[o + 1] = Math.max(0, Math.min(255, Math.round(g * 0.94 + 16 + spec + refractShade)));
          od[o + 2] = Math.max(0, Math.min(255, Math.round(b * 0.94 + 18 + spec + refractShade)));
          od[o + 3] = 255;

          const hv = Math.max(0, Math.min(255, Math.round(height[p])));
          dd[o] = hv;
          dd[o + 1] = hv;
          dd[o + 2] = hv;
          dd[o + 3] = 255;
        }
      }

      oCtx.putImageData(outImg, 0, 0);
      depCtx.putImageData(depImg, 0, 0);

      resolve({
        colorUrl: outCanvas.toDataURL('image/png'),
        depthUrl: depCanvas.toDataURL('image/png'),
      });
    };
    img.onerror = () => resolve({ colorUrl: srcUrl, depthUrl: '' });
    img.src = srcUrl;
  });
}

/**
 * Procedural AI Background-Free (Transparent Alpha) Embroidery Artwork Generator.
 * Produces a clean cutout stitched motif with directional satin threads & zero background.
 */
export function generateEmbroideryCutoutUrl(seed = 1): string {
  const size = 384;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Strictly transparent background (无底刺绣图)
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  const palettes = [
    { petalA: '#e11d48', petalB: '#fb7185', leaf: '#15803d', leafHi: '#4ade80', core: '#f59e0b', rim: '#fde047' },
    { petalA: '#2563eb', petalB: '#60a5fa', leaf: '#0f766e', leafHi: '#2dd4bf', core: '#f97316', rim: '#fed7aa' },
    { petalA: '#9333ea', petalB: '#e879f9', leaf: '#166534', leafHi: '#86efac', core: '#eab308', rim: '#fef08a' },
  ];
  const pal = palettes[Math.abs(seed) % palettes.length];

  // Helper: draw directional silk satin threads clipped inside a path
  const fillStitchedShape = (
    drawPath: () => void,
    baseCol: string,
    hiCol: string,
    angleRad: number
  ) => {
    ctx.save();
    drawPath();
    ctx.fillStyle = baseCol;
    ctx.fill();
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(angleRad);
    for (let y = -size; y <= size; y += 3.2) {
      ctx.beginPath();
      ctx.moveTo(-size, y);
      ctx.lineTo(size, y);
      ctx.strokeStyle = Math.round(y) % 2 === 0 ? hiCol : 'rgba(0,0,0,0.22)';
      ctx.globalAlpha = Math.round(y) % 2 === 0 ? 0.58 : 0.34;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();

    // Embroidered merrow / satin outline stitches
    ctx.save();
    drawPath();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.setLineDash([4, 2]);
    ctx.strokeStyle = hiCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  };

  // 1. Stitched botanical leaves radiating outward (transparent outside)
  const leafAngles = [-2.4, -0.75, 0.75, 2.4];
  leafAngles.forEach((ang, idx) => {
    const a = ang + (seed % 3) * 0.08;
    fillStitchedShape(
      () => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(42, 0);
        ctx.quadraticCurveTo(106, -42, 164, 0);
        ctx.quadraticCurveTo(106, 42, 42, 0);
        ctx.closePath();
        ctx.restore();
      },
      pal.leaf,
      pal.leafHi,
      a + (idx % 2 === 0 ? 0.55 : -0.55)
    );
  });

  // 2. Layered embroidered flower petals (6 petals)
  const petals = 6;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 - Math.PI / 2 + (seed % 4) * 0.1;
    fillStitchedShape(
      () => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.bezierCurveTo(56, -54, 138, -48, 148, 0);
        ctx.bezierCurveTo(138, 48, 56, 54, 22, 0);
        ctx.closePath();
        ctx.restore();
      },
      i % 2 === 0 ? pal.petalA : pal.petalB,
      '#ffffff',
      a + Math.PI / 2
    );
  }

  // 3. Stitched golden flower core (French knot cluster)
  fillStitchedShape(
    () => {
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, Math.PI * 2);
      ctx.closePath();
    },
    pal.core,
    pal.rim,
    0.4
  );

  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rad = i % 2 === 0 ? 22 : 11;
    const kx = cx + Math.cos(a) * rad;
    const ky = cy + Math.sin(a) * rad;
    ctx.beginPath();
    ctx.arc(kx, ky, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = pal.rim;
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,53,15,0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  return canvas.toDataURL('image/png');
}



