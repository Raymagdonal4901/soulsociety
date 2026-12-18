import React, { useEffect, useRef, useState } from 'react';

const SPRITE_SIZE = 128;
const OUT_SIZE = 256;
const IS_LITTLE_ENDIAN =
  typeof Uint32Array !== 'undefined'
    ? new Uint8Array(new Uint32Array([0x11223344]).buffer)[0] === 0x44
    : true;

function packRGBA(r, g, b, a) {
  const cr = r & 255;
  const cg = g & 255;
  const cb = b & 255;
  const ca = a & 255;
  return IS_LITTLE_ENDIAN
    ? ((ca << 24) | (cb << 16) | (cg << 8) | cr) >>> 0
    : ((cr << 24) | (cg << 16) | (cb << 8) | ca) >>> 0;
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || 'unit');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

const spriteAnalysisCache = new Map();

function analyzeSpriteImage(img, cxNorm, cyNorm) {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  ctx.drawImage(img, 0, 0, SPRITE_SIZE, SPRITE_SIZE);

  const imgData = ctx.getImageData(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  const bytes = imgData.data;
  const srcU32 = new Uint32Array(bytes.buffer.slice(0));

  const cx = cxNorm * SPRITE_SIZE;
  const cy = cyNorm * SPRITE_SIZE;

  const isSkinPixel = (r, g, b, a) =>
    a > 205 &&
    r >= 165 &&
    g >= 120 &&
    b >= 95 &&
    r >= g - 4 &&
    g >= b - 14 &&
    r - b <= 92 &&
    !(r > 246 && g > 246 && b > 246);

  // 1. Sample skin tone in the wider face region (handles lower-set Arrancar & Captain faces)
  const skinSamples = [];
  const sxMin = Math.max(0, Math.floor(cx - 18));
  const sxMax = Math.min(SPRITE_SIZE - 1, Math.ceil(cx + 18));
  const syMin = Math.max(0, Math.floor(cy - 6));
  const syMax = Math.min(SPRITE_SIZE - 1, Math.ceil(cy + 20));

  let skinSumX = 0;
  let skinSumY = 0;
  for (let y = syMin; y <= syMax; y++) {
    for (let x = sxMin; x <= sxMax; x++) {
      const idx = (y * SPRITE_SIZE + x) * 4;
      const r = bytes[idx];
      const g = bytes[idx + 1];
      const b = bytes[idx + 2];
      const a = bytes[idx + 3];
      if (isSkinPixel(r, g, b, a)) {
        skinSamples.push([r, g, b]);
        skinSumX += x;
        skinSumY += y;
      }
    }
  }

  let skinR = 244;
  let skinG = 208;
  let skinB = 186;
  if (skinSamples.length >= 4) {
    skinSamples.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    const mid = skinSamples[Math.floor(skinSamples.length * 0.55)];
    skinR = mid[0];
    skinG = mid[1];
    skinB = mid[2];
  }

  // Refine horizontal face center if we found a clear skin cluster
  const faceCx =
    skinSamples.length >= 16
      ? Math.max(cx - 8, Math.min(cx + 8, skinSumX / skinSamples.length))
      : cx;
  const faceCy =
    skinSamples.length >= 16
      ? Math.max(cy - 4, Math.min(cy + 12, skinSumY / skinSamples.length - 2))
      : cy;

  const skinU32 = packRGBA(skinR, skinG, skinB, 255);
  const lidCreaseU32 = packRGBA(
    Math.round(skinR * 0.86),
    Math.round(skinG * 0.82),
    Math.round(skinB * 0.8),
    255
  );
  const lashU32 = packRGBA(28, 20, 38, 255);

  // 2. Detect real eye irises & sclera (never locking onto dark hair, bangs, eyebrows, or white bone masks)
  const isIrisPixel = (r, g, b, a) => {
    if (a < 200) return false;
    if (isSkinPixel(r, g, b, a)) return false;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    // Colored anime iris (cyan, blue, red, amber, gold, emerald, violet) — excludes dark hair & grey/white mask
    return sat >= 42 && lum >= 36 && lum <= 228;
  };

  const isScleraNearDark = (x, y) => {
    const idx = (y * SPRITE_SIZE + x) * 4;
    const r = bytes[idx];
    const g = bytes[idx + 1];
    const b = bytes[idx + 2];
    const a = bytes[idx + 3];
    if (a < 210) return false;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    if (!(r > 218 && g > 218 && b > 218 && sat < 28)) return false;
    // Must be directly next to a dark pupil or colored iris AND have skin nearby (not a white forehead mask)
    let hasPupilOrIris = false;
    let hasSkinNeighbor = false;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= SPRITE_SIZE || ny < 0 || ny >= SPRITE_SIZE) continue;
        const nIdx = (ny * SPRITE_SIZE + nx) * 4;
        const nr = bytes[nIdx];
        const ng = bytes[nIdx + 1];
        const nb = bytes[nIdx + 2];
        const na = bytes[nIdx + 3];
        if (na < 190) continue;
        const nLum = nr * 0.299 + ng * 0.587 + nb * 0.114;
        if (isIrisPixel(nr, ng, nb, na) || (nLum < 85 && Math.abs(dx) <= 1 && Math.abs(dy) <= 1)) {
          hasPupilOrIris = true;
        }
        if (isSkinPixel(nr, ng, nb, na)) {
          hasSkinNeighbor = true;
        }
      }
    }
    return hasPupilOrIris && hasSkinNeighbor;
  };

  const detectEyeSide = (sideSign) => {
    // Search the true eye zone on this side of the face (left = -1, right = +1)
    const xStart = Math.max(
      2,
      Math.floor(sideSign < 0 ? faceCx - 16 : faceCx + 1)
    );
    const xEnd = Math.min(
      SPRITE_SIZE - 3,
      Math.ceil(sideSign < 0 ? faceCx - 1 : faceCx + 16)
    );
    const yStart = Math.max(2, Math.floor(faceCy - 7));
    const yEnd = Math.min(SPRITE_SIZE - 3, Math.ceil(faceCy + 11));

    const seeds = [];
    for (let y = yStart; y <= yEnd; y++) {
      for (let x = xStart; x <= xEnd; x++) {
        const idx = (y * SPRITE_SIZE + x) * 4;
        const r = bytes[idx];
        const g = bytes[idx + 1];
        const b = bytes[idx + 2];
        const a = bytes[idx + 3];
        if (isIrisPixel(r, g, b, a)) {
          seeds.push({ x, y, w: 2.2 });
        } else if (isScleraNearDark(x, y)) {
          seeds.push({ x, y, w: 1.0 });
        }
      }
    }

    // If we cannot confidently detect a real eye on this side (e.g. masked/visor/covered by bangs), skip blinking it
    if (seeds.length < 4) {
      return { ex: faceCx + sideSign * 7, ey: faceCy, rx: 0, ry: 0, maskPixels: [] };
    }

    // Find the densest 7x7 eye core (ignores stray hair accessories or collar pixels)
    let bestSeed = seeds[0];
    let bestScore = -1;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      let score = 0;
      for (let j = 0; j < seeds.length; j++) {
        const o = seeds[j];
        if (Math.abs(o.x - s.x) <= 4 && Math.abs(o.y - s.y) <= 3) {
          score += o.w;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestSeed = s;
      }
    }

    // Compute exact bounding box & weighted centroid strictly from pixels in the winning eye cluster
    let sumX = 0;
    let sumY = 0;
    let sumW = 0;
    let minX = SPRITE_SIZE;
    let maxX = 0;
    let minY = SPRITE_SIZE;
    let maxY = 0;
    let clusterCount = 0;

    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      if (Math.abs(s.x - bestSeed.x) <= 5 && Math.abs(s.y - bestSeed.y) <= 4) {
        sumX += s.x * s.w;
        sumY += s.y * s.w;
        sumW += s.w;
        clusterCount++;
        if (s.x < minX) minX = s.x;
        if (s.x > maxX) maxX = s.x;
        if (s.y < minY) minY = s.y;
        if (s.y > maxY) maxY = s.y;
      }
    }

    if (clusterCount < 3 || sumW <= 0) {
      return { ex: faceCx + sideSign * 7, ey: faceCy, rx: 0, ry: 0, maskPixels: [] };
    }

    const ex = sumX / sumW;
    const ey = sumY / sumW;
    const rx = Math.max(2.4, Math.min(4.6, (maxX - minX) * 0.55 + 0.8));
    const ry = Math.max(2.0, Math.min(3.8, (maxY - minY) * 0.55 + 0.6));

    // Collect ONLY true eye pixels (iris, sclera, and enclosed dark pupil inside the tight eye ellipse)
    // Never eat upward into eyebrows/bangs above (minY - 1)
    const maskPixels = [];
    const mx0 = Math.max(0, Math.floor(ex - rx));
    const mx1 = Math.min(SPRITE_SIZE - 1, Math.ceil(ex + rx));
    const my0 = Math.max(0, Math.floor(Math.max(minY - 1, ey - ry)));
    const my1 = Math.min(SPRITE_SIZE - 1, Math.ceil(Math.min(maxY + 1, ey + ry)));

    for (let y = my0; y <= my1; y++) {
      for (let x = mx0; x <= mx1; x++) {
        const normD = ((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2;
        if (normD > 1.0) continue;
        const idx = (y * SPRITE_SIZE + x) * 4;
        const r = bytes[idx];
        const g = bytes[idx + 1];
        const b = bytes[idx + 2];
        const a = bytes[idx + 3];
        if (a < 180) continue;
        if (isSkinPixel(r, g, b, a)) continue;
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const isSclera = r > 215 && g > 215 && b > 215 && sat < 30;
        const isPupil = lum < 95 && y >= minY && y <= maxY;
        if (isIrisPixel(r, g, b, a) || isSclera || isPupil) {
          maskPixels.push({ x, y, pos: y * SPRITE_SIZE + x });
        }
      }
    }

    return { ex, ey, rx, ry, maskPixels };
  };

  const leftEye = detectEyeSide(-1);
  const rightEye = detectEyeSide(1);

  return {
    srcU32,
    skinU32,
    lidCreaseU32,
    lashU32,
    leftEye,
    rightEye,
    cxNorm,
    cyNorm,
  };
}

export function AnimatedCharacterSprite({
  src,
  alt,
  faceAnchor = [0.46, 0.36],
  seedKey = 'hero',
  style,
  className = '',
}) {
  const canvasRef = useRef(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const cxNorm = faceAnchor?.[0] ?? 0.46;
  const cyNorm = faceAnchor?.[1] ?? 0.36;

  useEffect(() => {
    if (!src) return undefined;
    let cancelled = false;
    let rafId = null;

    const cacheKey = `${src}|${cxNorm.toFixed(3)}|${cyNorm.toFixed(3)}`;
    const seed = hashSeed(seedKey || src);
    const phase = seed * Math.PI * 2;
    const blinkPeriod = 3.1 + seed * 1.8;
    const blinkOffset = seed * 2.7;

    const startLoop = (spriteData) => {
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const outImgData = ctx.createImageData(OUT_SIZE, OUT_SIZE);
      const outU32 = new Uint32Array(outImgData.data.buffer);
      const workU32 = new Uint32Array(spriteData.srcU32.length);
      let lastFrameTs = 0;

      const renderFrame = (now) => {
        if (cancelled) return;
        rafId = requestAnimationFrame(renderFrame);

        // Cap at ~30fps for ultra-low CPU & smooth pixel motion
        if (now - lastFrameTs < 32) return;
        lastFrameTs = now;

        const t = now * 0.001;

        // 1. Compute blink factor (0 = open, 1 = closed)
        const cyclePos = (t + blinkOffset) % blinkPeriod;
        let blink = 0;
        if (cyclePos < 0.17) {
          blink = Math.sin((cyclePos / 0.17) * Math.PI);
        } else if (seed > 0.45 && cyclePos > 0.25 && cyclePos < 0.40) {
          // Occasional natural double-blink
          blink = Math.sin(((cyclePos - 0.25) / 0.15) * Math.PI);
        }

        // Copy base pixels into work buffer and apply eye blink
        workU32.set(spriteData.srcU32);
        if (blink > 0.06) {
          const applyBlink = (eye) => {
            const topY = eye.ey - eye.ry;
            const lidY = topY + blink * (eye.ry * 1.92);
            const curveAmp = 0.75 * blink;
            for (let i = 0; i < eye.maskPixels.length; i++) {
              const p = eye.maskPixels[i];
              const dxNorm = (p.x - eye.ex) / eye.rx;
              const curvedLidY = lidY - (dxNorm * dxNorm) * curveAmp;
              if (p.y < curvedLidY - 1.15) {
                workU32[p.pos] = p.y < topY + 1.0 ? spriteData.lidCreaseU32 : spriteData.skinU32;
              } else if (p.y <= curvedLidY + 0.85) {
                workU32[p.pos] = spriteData.lashU32;
              }
            }
          };
          applyBlink(spriteData.leftEye);
          applyBlink(spriteData.rightEye);
        }

        // 2. Apply clean whole-body vertical up-and-down bob (no hair sway/warping)
        outU32.fill(0);
        const tLocal = t + phase;
        const bobY = Math.sin(tLocal * 2.6) * 2.8;

        for (let dy = 0; dy < OUT_SIZE; dy++) {
          const sy = Math.floor((dy - bobY) * 0.5);
          if (sy < 0 || sy >= SPRITE_SIZE) continue;
          const rowOffset = dy * OUT_SIZE;
          const srcRowOffset = sy * SPRITE_SIZE;

          for (let dx = 0; dx < OUT_SIZE; dx++) {
            const sx = dx >> 1;
            outU32[rowOffset + dx] = workU32[srcRowOffset + sx];
          }
        }

        ctx.putImageData(outImgData, 0, 0);
      };

      rafId = requestAnimationFrame(renderFrame);
    };

    const cached = spriteAnalysisCache.get(cacheKey);
    if (cached) {
      startLoop(cached);
    } else {
      const img = new Image();
      if (src.startsWith('http')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (cancelled) return;
        try {
          const analyzed = analyzeSpriteImage(img, cxNorm, cyNorm);
          spriteAnalysisCache.set(cacheKey, analyzed);
          startLoop(analyzed);
        } catch {
          setFallbackMode(true);
        }
      };
      img.onerror = () => {
        if (!cancelled) setFallbackMode(true);
      };
      img.src = src;
    }

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [src, cxNorm, cyNorm, seedKey]);

  if (fallbackMode) {
    return (
      <img
        src={src}
        alt={alt}
        style={style}
        className={`relative w-full h-full object-contain ${className}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={OUT_SIZE}
      height={OUT_SIZE}
      aria-label={alt}
      style={style}
      className={`relative w-full h-full object-contain [image-rendering:pixelated] ${className}`}
    />
  );
}
