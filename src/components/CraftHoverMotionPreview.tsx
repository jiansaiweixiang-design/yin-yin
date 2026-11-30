import React, { useEffect, useRef, useState } from 'react';

interface CraftHoverMotionPreviewProps {
  craftId: string;
  title: string;
  coverUrl: string;
  sourceUrl?: string;
  hovered?: boolean;
  compact?: boolean;
  className?: string;
}

const CYCLE_MS = 3800;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

// Draw an image into canvas using CSS object-cover math
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
}

// Draw a 4-point sparkle star glint
function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
  color = '#ffffff'
) {
  if (alpha <= 0.01 || size <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const ox = Math.cos(a) * size;
    const oy = Math.sin(a) * size;
    const ix = Math.cos(a + Math.PI / 4) * (size * 0.22);
    const iy = Math.sin(a + Math.PI / 4) * (size * 0.22);
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Deterministic particle seed for quicksand glitter & stars
const SAND_PARTICLES = Array.from({ length: 44 }, (_, i) => {
  const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const seed3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
  const r1 = seed1 - Math.floor(seed1);
  const r2 = seed2 - Math.floor(seed2);
  const r3 = seed3 - Math.floor(seed3);
  return {
    x0: 0.08 + r1 * 0.84,
    y0: r2,
    speed: 0.35 + r3 * 0.65,
    size: 1.6 + r3 * 2.8,
    phase: r1 * Math.PI * 2,
    isStar: i % 5 === 0,
    color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#fbcfe8' : '#ffffff',
  };
});

// Organic impasto brushstroke bloom centers for oilpaint
const BRUSH_BLOOMS = [
  { x: 0.5, y: 0.55, delay: 0.0, r: 0.52 },
  { x: 0.24, y: 0.68, delay: 0.1, r: 0.44 },
  { x: 0.78, y: 0.46, delay: 0.16, r: 0.46 },
  { x: 0.48, y: 0.24, delay: 0.22, r: 0.52 },
  { x: 0.18, y: 0.25, delay: 0.28, r: 0.45 },
  { x: 0.84, y: 0.78, delay: 0.32, r: 0.46 },
  { x: 0.84, y: 0.18, delay: 0.36, r: 0.46 },
];

// Diagonal curl/peel film effect (for foil, nacre, crystal)
function renderFilmPeelAnimation(
  ctx: CanvasRenderingContext2D,
  beforeImg: HTMLImageElement,
  afterImg: HTMLImageElement,
  w: number,
  h: number,
  p: number,
  variant: 'foil' | 'nacre' | 'crystal'
) {
  // Timeline:
  // 0.00-0.14: Flat original
  // 0.14-0.58: Diagonal film curls & peels away revealing finished craft
  // 0.58-0.88: Finished craft specular light sweep + sparkle glints
  // 0.88-1.00: Smooth return to original
  if (p < 0.14) {
    drawImageCover(ctx, beforeImg, w, h);
    return;
  }

  if (p >= 0.88) {
    const fade = easeInOutCubic((p - 0.88) / 0.12);
    drawImageCover(ctx, afterImg, w, h);
    ctx.save();
    ctx.globalAlpha = fade;
    drawImageCover(ctx, beforeImg, w, h);
    ctx.restore();
    return;
  }

  const peelT = p < 0.58 ? easeInOutCubic((p - 0.14) / 0.44) : 1;

  // Draw flat original as base
  drawImageCover(ctx, beforeImg, w, h);

  // Diagonal peel line: x + y * 0.72 = diagPos
  const maxDiag = w + h * 0.72;
  const diagPos = peelT * (maxDiag + w * 0.22) - w * 0.06;

  // Clip revealed region (top-left of diagonal line) and draw finished craft
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(diagPos, 0);
  ctx.lineTo(diagPos - h * 0.72, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.clip();
  drawImageCover(ctx, afterImg, w, h);

  // Specular metallic / iridescent / crystal light sweep across revealed craft
  const shineT = p < 0.58 ? peelT * 0.45 : 0.45 + ((p - 0.58) / 0.3) * 0.85;
  const sx = -w * 0.35 + shineT * (w * 1.7);
  const sheen = ctx.createLinearGradient(sx - w * 0.24, 0, sx + w * 0.24, h * 0.65);
  if (variant === 'foil') {
    sheen.addColorStop(0, 'rgba(255, 245, 180, 0)');
    sheen.addColorStop(0.45, 'rgba(255, 250, 210, 0.36)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.65)');
    sheen.addColorStop(0.56, 'rgba(250, 204, 21, 0.32)');
    sheen.addColorStop(1, 'rgba(255, 245, 180, 0)');
  } else if (variant === 'nacre') {
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.28, 'rgba(253, 230, 138, 0.28)');
    sheen.addColorStop(0.46, 'rgba(249, 168, 212, 0.36)');
    sheen.addColorStop(0.62, 'rgba(165, 243, 252, 0.42)');
    sheen.addColorStop(0.78, 'rgba(196, 181, 253, 0.3)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  } else {
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.47, 'rgba(255, 255, 255, 0.25)');
    sheen.addColorStop(0.52, 'rgba(255, 255, 255, 0.62)');
    sheen.addColorStop(0.58, 'rgba(255, 255, 255, 0.16)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  }
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Draw the physical curling film roll along the diagonal peel edge while peeling
  if (p < 0.58 && peelT > 0.01 && peelT < 0.99) {
    const angle = Math.atan2(h, -h * 0.72); // parallel to peel line
    const rollW = Math.max(18, w * 0.11);
    const mx = diagPos - h * 0.36;
    const my = h * 0.5;
    const len = Math.hypot(w, h) * 1.4;

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(angle);

    // Cast shadow onto the unpeeled side
    const shadowGrad = ctx.createLinearGradient(0, -rollW * 1.4, 0, rollW * 0.8);
    shadowGrad.addColorStop(0, 'rgba(0,0,0,0)');
    shadowGrad.addColorStop(0.45, 'rgba(0,0,0,0.34)');
    shadowGrad.addColorStop(0.55, 'rgba(0,0,0,0.12)');
    shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(-len / 2, -rollW * 1.4, len, rollW * 2.2);

    // Curled foil / pearl / crystal transfer film cylinder
    const curlGrad = ctx.createLinearGradient(0, -rollW * 0.55, 0, rollW * 0.55);
    if (variant === 'foil') {
      curlGrad.addColorStop(0, 'rgba(133, 77, 14, 0.88)');
      curlGrad.addColorStop(0.32, 'rgba(250, 204, 21, 0.96)');
      curlGrad.addColorStop(0.52, 'rgba(255, 253, 232, 0.98)');
      curlGrad.addColorStop(0.76, 'rgba(202, 138, 4, 0.92)');
      curlGrad.addColorStop(1, 'rgba(113, 63, 18, 0.65)');
    } else if (variant === 'nacre') {
      curlGrad.addColorStop(0, 'rgba(125, 211, 252, 0.75)');
      curlGrad.addColorStop(0.32, 'rgba(249, 168, 212, 0.88)');
      curlGrad.addColorStop(0.54, 'rgba(255, 255, 255, 0.96)');
      curlGrad.addColorStop(0.76, 'rgba(196, 181, 253, 0.85)');
      curlGrad.addColorStop(1, 'rgba(165, 243, 252, 0.5)');
    } else {
      curlGrad.addColorStop(0, 'rgba(226, 232, 240, 0.2)');
      curlGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.55)');
      curlGrad.addColorStop(0.52, 'rgba(255, 255, 255, 0.92)');
      curlGrad.addColorStop(0.72, 'rgba(203, 213, 225, 0.45)');
      curlGrad.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
    }
    ctx.fillStyle = curlGrad;
    ctx.fillRect(-len / 2, -rollW * 0.55, len, rollW * 1.1);
    ctx.restore();
  }

  // Sparkling star glints on revealed metallic/crystal highlights
  if (p >= 0.42 && p < 0.88) {
    const gPhase = (p - 0.42) / 0.46;
    const spots = [
      { x: 0.48, y: 0.34, t0: 0.1 },
      { x: 0.62, y: 0.52, t0: 0.35 },
      { x: 0.36, y: 0.6, t0: 0.58 },
      { x: 0.54, y: 0.72, t0: 0.75 },
    ];
    for (const sp of spots) {
      const dist = Math.abs(gPhase - sp.t0);
      if (dist < 0.22) {
        const a = Math.cos((dist / 0.22) * (Math.PI / 2));
        drawSparkle(
          ctx,
          sp.x * w,
          sp.y * h,
          (6 + a * 7) * (w / 320),
          a * 0.92,
          variant === 'foil' ? '#fef9c3' : '#ffffff'
        );
      }
    }
  }
}

function renderCraftFrame(
  ctx: CanvasRenderingContext2D,
  craftId: string,
  beforeImg: HTMLImageElement,
  afterImg: HTMLImageElement,
  w: number,
  h: number,
  p: number
) {
  ctx.clearRect(0, 0, w, h);

  // 1. Foil / Nacre / Crystal: Diagonal Curling Film Transfer Peel
  if (craftId === 'foil' || craftId === 'nacre' || craftId === 'crystal') {
    renderFilmPeelAnimation(ctx, beforeImg, afterImg, w, h, p, craftId);
    return;
  }

  // 2. Fluorescent (荧光霓虹画): Circular 365nm UV Flashlight Torch sweeping across daylight print
  if (craftId === 'fluo') {
    drawImageCover(ctx, beforeImg, w, h);
    if (p < 0.1) return;

    if (p >= 0.88) {
      const fade = 1 - easeInOutCubic((p - 0.88) / 0.12);
      ctx.save();
      ctx.globalAlpha = fade;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
      return;
    }

    let cx = w * 0.5;
    let cy = h * 0.5;
    let rad = w * 0.26;
    if (p < 0.58) {
      // S-curve UV torch inspection sweep over the artwork
      const st = (p - 0.1) / 0.48;
      cx = w * (0.22 + st * 0.58);
      cy = h * (0.48 + Math.sin(st * Math.PI * 2) * 0.22);
      rad = Math.min(w, h) * (0.28 + Math.sin(st * Math.PI) * 0.08);
    } else if (p < 0.72) {
      // Torch expands outward to illuminate entire canvas
      const et = easeOutQuart((p - 0.58) / 0.14);
      cx = w * (0.8 - et * 0.3);
      cy = h * 0.5;
      rad = Math.min(w, h) * 0.28 + et * Math.hypot(w, h) * 0.82;
    } else {
      rad = Math.hypot(w, h);
    }

    // Clip to moving circular UV torch spotlight and draw fluorescent photo
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.clip();
    drawImageCover(ctx, afterImg, w, h);
    ctx.restore();

    // Soft 365nm violet UV flashlight beam edge halo
    if (rad < Math.hypot(w, h) * 0.9) {
      const halo = ctx.createRadialGradient(cx, cy, rad * 0.72, cx, cy, rad * 1.12);
      halo.addColorStop(0, 'rgba(168, 85, 247, 0)');
      halo.addColorStop(0.75, 'rgba(192, 132, 252, 0.48)');
      halo.addColorStop(0.92, 'rgba(139, 92, 246, 0.22)');
      halo.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    return;
  }

  // 3. Lightbox (灯光画): Unlit B&W lineart -> LED Switch-On Radial Warm Backlight Ignition
  if (craftId === 'lightbox') {
    drawImageCover(ctx, beforeImg, w, h);
    if (p < 0.14) return;
    if (p >= 0.88) {
      const fade = 1 - easeInOutCubic((p - 0.88) / 0.12);
      ctx.save();
      ctx.globalAlpha = fade;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
      return;
    }

    // Brief realistic LED ignition flicker at 0.14-0.22, then smooth radial warm bloom
    const t = clamp01((p - 0.14) / 0.34);
    let intensity = easeOutQuart(t);
    if (p >= 0.14 && p < 0.21) {
      intensity *= 0.55 + 0.45 * Math.abs(Math.sin((p - 0.14) * 95));
    }

    ctx.save();
    ctx.globalAlpha = intensity;
    drawImageCover(ctx, afterImg, w, h);
    ctx.restore();

    // Warm LED backlight bloom expanding from frame center
    if (p < 0.65) {
      const bloomT = clamp01((p - 0.14) / 0.45);
      const bRad = Math.hypot(w, h) * (0.2 + bloomT * 0.65);
      const glow = ctx.createRadialGradient(w * 0.52, h * 0.5, 0, w * 0.52, h * 0.5, bRad);
      const a = Math.sin(bloomT * Math.PI) * 0.45;
      glow.addColorStop(0, `rgba(254, 240, 138, ${a.toFixed(3)})`);
      glow.addColorStop(0.55, `rgba(251, 191, 36, ${(a * 0.45).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    return;
  }

  // 4. Glow-in-the-dark (夜光打印画): Daylight room dims into darkroom -> luminescent afterglow blooms
  if (craftId === 'glow') {
    drawImageCover(ctx, beforeImg, w, h);
    if (p < 0.14) return;
    if (p >= 0.88) {
      const fade = 1 - easeInOutCubic((p - 0.88) / 0.12);
      ctx.save();
      ctx.globalAlpha = fade;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
      return;
    }

    // Phase A (0.14-0.36): Room lights turn off smoothly
    const darkT = easeInOutCubic((p - 0.14) / 0.24);
    ctx.save();
    ctx.fillStyle = `rgba(4, 10, 22, ${(darkT * 0.72).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Phase B (0.24-0.60): Nocturnal glow radiates outward into full darkroom photo
    if (p >= 0.22) {
      const glowT = easeInOutCubic((p - 0.22) / 0.36);
      ctx.save();
      ctx.globalAlpha = glowT;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();

      // Gentle breathing luminescent aura
      const pulse = 0.14 + 0.12 * Math.sin(((p - 0.22) / 0.66) * Math.PI * 3);
      const aura = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.06, w * 0.5, h * 0.48, w * 0.48);
      aura.addColorStop(0, `rgba(52, 211, 153, ${(pulse * glowT).toFixed(3)})`);
      aura.addColorStop(0.6, `rgba(56, 189, 248, ${(pulse * 0.45 * glowT).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    return;
  }

  // 5. Quicksand (流沙画): Flat artwork -> acrylic frame gently tilts while real glitter sequins cascade
  if (craftId === 'quicksand') {
    const enterT = p < 0.14 ? 0 : p < 0.34 ? easeInOutCubic((p - 0.14) / 0.2) : p >= 0.88 ? 1 - easeInOutCubic((p - 0.88) / 0.12) : 1;
    const tiltAngle = enterT > 0.2 ? Math.sin(((p - 0.14) / 0.74) * Math.PI * 2) * 0.045 * enterT : 0;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(tiltAngle);
    ctx.scale(1 + Math.abs(tiltAngle) * 1.4, 1 + Math.abs(tiltAngle) * 1.4);
    ctx.translate(-w / 2, -h / 2);

    drawImageCover(ctx, beforeImg, w, h);
    if (enterT > 0.01) {
      ctx.save();
      ctx.globalAlpha = enterT;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
    }

    // Physics-simulated cascading metallic glitter & star sequins inside the frame
    if (enterT > 0.15) {
      const flowT = p;
      const driftX = Math.sin(tiltAngle * 14) * 0.09;
      ctx.save();
      ctx.globalAlpha = enterT;
      for (const sp of SAND_PARTICLES) {
        const py = ((sp.y0 + flowT * sp.speed * 1.35) % 1.08) - 0.04;
        const px = sp.x0 + driftX + Math.sin(flowT * Math.PI * 4 + sp.phase) * 0.025;
        const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(flowT * Math.PI * 6 + sp.phase));
        const x = px * w;
        const y = py * h;
        const sz = sp.size * (w / 320);
        if (sp.isStar) {
          drawSparkle(ctx, x, y, sz * 1.8, twinkle, sp.color);
        } else {
          ctx.fillStyle = sp.color;
          ctx.globalAlpha = enterT * twinkle * 0.9;
          ctx.beginPath();
          ctx.arc(x, y, sz * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // 6. Gem (仿宝石画): UV-LED printhead curing pass sweeps down depositing glossy 3D crystal domes
  if (craftId === 'gem') {
    drawImageCover(ctx, beforeImg, w, h);
    if (p < 0.12) return;
    if (p >= 0.88) {
      const fade = 1 - easeInOutCubic((p - 0.88) / 0.12);
      ctx.save();
      ctx.globalAlpha = fade;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
      return;
    }

    const scanT = p < 0.54 ? easeInOutCubic((p - 0.12) / 0.42) : 1;
    const scanY = scanT * h;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, scanY);
    ctx.clip();
    drawImageCover(ctx, afterImg, w, h);
    ctx.restore();

    // UV-LED curing light bar while depositing glossy resin domes
    if (p < 0.54) {
      const barH = Math.max(14, h * 0.09);
      const uvBar = ctx.createLinearGradient(0, scanY - barH, 0, scanY + barH * 0.6);
      uvBar.addColorStop(0, 'rgba(99, 102, 241, 0)');
      uvBar.addColorStop(0.55, 'rgba(129, 140, 248, 0.58)');
      uvBar.addColorStop(0.7, 'rgba(255, 255, 255, 0.92)');
      uvBar.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = uvBar;
      ctx.fillRect(0, scanY - barH, w, barH * 1.6);
      ctx.restore();
    }

    // Crystal glass specular glints across the domed butterfly facets
    if (p >= 0.36) {
      const gt = (p - 0.36) / 0.52;
      const gx = -w * 0.25 + gt * (w * 1.5);
      const glint = ctx.createLinearGradient(gx - w * 0.18, 0, gx + w * 0.18, h);
      glint.addColorStop(0, 'rgba(255,255,255,0)');
      glint.addColorStop(0.5, 'rgba(255,255,255,0.42)');
      glint.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = glint;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();

      const gemPoints = [
        { x: 0.33, y: 0.36, t0: 0.18 },
        { x: 0.67, y: 0.38, t0: 0.42 },
        { x: 0.5, y: 0.5, t0: 0.6 },
        { x: 0.4, y: 0.66, t0: 0.76 },
      ];
      for (const gp of gemPoints) {
        const d = Math.abs(gt - gp.t0);
        if (d < 0.2) {
          const a = Math.cos((d / 0.2) * (Math.PI / 2));
          drawSparkle(ctx, gp.x * w, gp.y * h, (5 + a * 6) * (w / 320), a * 0.95);
        }
      }
    }
    return;
  }

  // 7. Enamel (仿玻璃珐琅): Flat illustration -> diagonal backlit window sunbeams awaken translucent glass relief
  if (craftId === 'enamel') {
    drawImageCover(ctx, beforeImg, w, h);
    if (p < 0.12) return;
    if (p >= 0.88) {
      const fade = 1 - easeInOutCubic((p - 0.88) / 0.12);
      ctx.save();
      ctx.globalAlpha = fade;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
      return;
    }

    const revealT = easeInOutCubic((p - 0.12) / 0.38);
    ctx.save();
    ctx.globalAlpha = revealT;
    drawImageCover(ctx, afterImg, w, h);
    ctx.restore();

    // Warm sunlit glass rays drifting slowly behind the translucent stained-glass facets
    const rayShift = ((p - 0.12) / 0.76) * w * 1.3 - w * 0.25;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const ray = ctx.createLinearGradient(rayShift - w * 0.22, 0, rayShift + w * 0.28, h);
    ray.addColorStop(0, 'rgba(255, 255, 255, 0)');
    ray.addColorStop(0.35, 'rgba(254, 240, 138, 0.22)');
    ray.addColorStop(0.5, 'rgba(255, 255, 255, 0.44)');
    ray.addColorStop(0.68, 'rgba(125, 211, 252, 0.24)');
    ray.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = ray;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }

  // 8. Lenticular (光栅变画卡): Physical left-right 3D tilt-flip with micro-prism lenticular bands
  if (craftId === 'lent') {
    if (p < 0.12) {
      drawImageCover(ctx, beforeImg, w, h);
      return;
    }
    const activeT = p >= 0.88 ? 1 - easeInOutCubic((p - 0.88) / 0.12) : clamp01((p - 0.12) / 0.18);
    const wave = Math.sin(((p - 0.12) / 0.76) * Math.PI * 2);
    const shiftX = wave * w * 0.045 * activeT;

    drawImageCover(ctx, beforeImg, w, h);

    // Draw interlaced vertical lenticular prism strips transitioning cleanly as card rocks
    ctx.save();
    ctx.globalAlpha = activeT;
    ctx.translate(shiftX, 0);
    ctx.scale(1.06, 1.03);
    ctx.translate(-w * 0.03, -h * 0.015);
    drawImageCover(ctx, afterImg, w, h);
    ctx.restore();

    // Subtle vertical micro-lens prism specular shimmer moving with card tilt
    const prismX = w * (0.5 + wave * 0.36);
    const prism = ctx.createLinearGradient(prismX - w * 0.18, 0, prismX + w * 0.18, 0);
    prism.addColorStop(0, 'rgba(255,255,255,0)');
    prism.addColorStop(0.5, `rgba(255,255,255,${(0.32 * activeT).toFixed(3)})`);
    prism.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = prism;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }

  // 9. Oilpaint (立体油画): Organic radial impasto brushstroke blooms + warm gallery raking spotlight
  if (craftId === 'oilpaint') {
    drawImageCover(ctx, beforeImg, w, h);
    if (p < 0.12) return;
    if (p >= 0.88) {
      const fade = 1 - easeInOutCubic((p - 0.88) / 0.12);
      ctx.save();
      ctx.globalAlpha = fade;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
      return;
    }

    const buildT = clamp01((p - 0.12) / 0.44);
    ctx.save();
    ctx.beginPath();
    for (const b of BRUSH_BLOOMS) {
      const bt = easeOutQuart((buildT - b.delay) / (1 - b.delay));
      if (bt <= 0.01) continue;
      const rad = bt * b.r * Math.hypot(w, h);
      ctx.moveTo(b.x * w + rad, b.y * h);
      ctx.arc(b.x * w, b.y * h, rad, 0, Math.PI * 2);
    }
    ctx.clip();
    drawImageCover(ctx, afterImg, w, h);
    ctx.restore();

    // Moving warm gallery raking light highlighting impasto brushstrokes
    const lx = w * (0.15 + ((p - 0.12) / 0.76) * 0.7);
    const spot = ctx.createRadialGradient(lx, h * 0.32, 0, lx, h * 0.32, w * 0.55);
    spot.addColorStop(0, 'rgba(255, 250, 230, 0.24)');
    spot.addColorStop(1, 'rgba(255, 250, 230, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    return;
  }

  // 10. Embroidery (仿刺绣徽章): Stitch rows weave smoothly upward with moving shuttle needle glint
  if (craftId === 'embroidery') {
    drawImageCover(ctx, beforeImg, w, h);
    if (p < 0.12) return;
    if (p >= 0.88) {
      const fade = 1 - easeInOutCubic((p - 0.88) / 0.12);
      ctx.save();
      ctx.globalAlpha = fade;
      drawImageCover(ctx, afterImg, w, h);
      ctx.restore();
      return;
    }

    const stitchT = p < 0.58 ? easeInOutCubic((p - 0.12) / 0.46) : 1;
    const stitchTopY = h * (1 - stitchT);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, stitchTopY, w, h - stitchTopY);
    ctx.clip();
    drawImageCover(ctx, afterImg, w, h);
    ctx.restore();

    // Rapid zigzagging embroidery needle shuttle highlight along the active stitch row
    if (p < 0.58 && stitchT > 0.02 && stitchT < 0.98) {
      const nx = w * (0.18 + 0.64 * (0.5 + 0.5 * Math.sin(p * 110)));
      drawSparkle(ctx, nx, stitchTopY, 6.5 * (w / 320), 0.95, '#fffbeb');
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, stitchTopY);
      ctx.lineTo(w, stitchTopY);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // Default fallback: smooth reveal
  const t = p < 0.14 ? 0 : p < 0.56 ? easeInOutCubic((p - 0.14) / 0.42) : p >= 0.88 ? 1 - easeInOutCubic((p - 0.88) / 0.12) : 1;
  drawImageCover(ctx, beforeImg, w, h);
  ctx.save();
  ctx.globalAlpha = t;
  drawImageCover(ctx, afterImg, w, h);
  ctx.restore();
}

export const CraftHoverMotionPreview: React.FC<CraftHoverMotionPreviewProps> = ({
  craftId,
  title,
  coverUrl,
  sourceUrl,
  hovered: hoveredProp,
  className = '',
}) => {
  const [selfHovered, setSelfHovered] = useState(false);
  const hovered = hoveredProp ?? selfHovered;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const beforeImgRef = useRef<HTMLImageElement | null>(null);
  const afterImgRef = useRef<HTMLImageElement | null>(null);
  const [imagesReady, setImagesReady] = useState(false);

  const beforeSrc = sourceUrl || coverUrl;

  // Preload paired before & after images
  useEffect(() => {
    let cancelled = false;
    setImagesReady(false);

    const loadOne = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    Promise.all([loadOne(beforeSrc), loadOne(coverUrl)])
      .then(([bImg, aImg]) => {
        if (cancelled) return;
        beforeImgRef.current = bImg;
        afterImgRef.current = aImg;
        setImagesReady(true);
      })
      .catch(() => {
        if (!cancelled) setImagesReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [beforeSrc, coverUrl]);

  // Run 60fps physical craft animation loop ONLY while hovered
  useEffect(() => {
    if (!hovered || !imagesReady) return;
    const canvas = canvasRef.current;
    const box = containerRef.current;
    const bImg = beforeImgRef.current;
    const aImg = afterImgRef.current;
    if (!canvas || !box || !bImg || !aImg) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = box.getBoundingClientRect();
    const cw = Math.max(64, Math.round(rect.width * dpr));
    const ch = Math.max(48, Math.round(rect.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let startMs: number | null = null;

    const loop = (now: number) => {
      if (startMs === null) startMs = now;
      const p = ((now - startMs) % CYCLE_MS) / CYCLE_MS;
      renderCraftFrame(ctx, craftId, bImg, aImg, cw, ch, p);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [hovered, imagesReady, craftId]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={hoveredProp === undefined ? () => setSelfHovered(true) : undefined}
      onMouseLeave={hoveredProp === undefined ? () => setSelfHovered(false) : undefined}
      className={`relative w-full h-full overflow-hidden bg-[var(--sub)] select-none ${className}`}
    >
      {/* Crisp static finished craft photo when idle */}
      <img
        src={coverUrl}
        alt={title}
        referrerPolicy="no-referrer"
        draggable={false}
        className="w-full h-full object-cover block"
      />

      {/* Live 60fps physical craft animation canvas when hovered */}
      {hovered && imagesReady && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />
      )}
    </div>
  );
};
