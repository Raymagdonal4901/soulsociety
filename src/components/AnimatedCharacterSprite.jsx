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

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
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

  // 1. Sample skin tone around the cheeks / nose bridge (just below & between eyes)
  const skinSamples = [];
  const sxMin = Math.max(0, Math.floor(cx - 12));
  const sxMax = Math.min(SPRITE_SIZE - 1, Math.ceil(cx + 12));
  const syMin = Math.max(0, Math.floor(cy - 3));
  const syMax = Math.min(SPRITE_SIZE - 1, Math.ceil(cy + 8));

  for (let y = syMin; y <= syMax; y++) {
    for (let x = sxMin; x <= sxMax; x++) {
      const idx = (y * SPRITE_SIZE + x) * 4;
      const r = bytes[idx];
      const g = bytes[idx + 1];
      const b = bytes[idx + 2];
      const a = bytes[idx + 3];
      if (a > 210 && r >= 175 && g >= 135 && b >= 115 && r >= g - 4 && r - b <= 85 && !(r > 249 && g > 249 && b > 249)) {
        skinSamples.push([r, g, b]);
      }
    }
  }

  let skinR = 247;
  let skinG = 213;
  let skinB = 191;
  if (skinSamples.length >= 4) {
    skinSamples.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    const mid = skinSamples[Math.floor(skinSamples.length * 0.55)];
    skinR = mid[0];
    skinG = mid[1];
    skinB = mid[2];
  }

  const skinU32 = packRGBA(skinR, skinG, skinB, 255);
  const lidCreaseU32 = packRGBA(Math.round(skinR * 0.87), Math.round(skinG * 0.84), Math.round(skinB * 0.82), 255);
  const lashU32 = packRGBA(30, 22, 40, 255);

  // 2. Refine left & right eye positions tightly around expected chibi proportions
  const detectEye = (defaultEx, defaultEy) => {
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    let minX = SPRITE_SIZE;
    let maxX = 0;
    let minY = SPRITE_SIZE;
    let maxY = 0;

    const x0 = Math.max(0, Math.floor(defaultEx - 4));
    const x1 = Math.min(SPRITE_SIZE - 1, Math.ceil(defaultEx + 4));
    const y0 = Math.max(0, Math.floor(defaultEy - 4));
    const y1 = Math.min(SPRITE_SIZE - 1, Math.ceil(defaultEy + 4));

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const idx = (y * SPRITE_SIZE + x) * 4;
        const r = bytes[idx];
        const g = bytes[idx + 1];
        const b = bytes[idx + 2];
        const a = bytes[idx + 3];
        if (a < 200) continue;
        const dist = colorDist(r, g, b, skinR, skinG, skinB);
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (dist > 42 && (lum < 135 || sat > 36)) {
          sumX += x;
          sumY += y;
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const ex = count >= 4 ? Math.max(defaultEx - 2, Math.min(defaultEx + 2, sumX / count)) : defaultEx;
    const ey = count >= 4 ? Math.max(defaultEy - 2, Math.min(defaultEy + 2, sumY / count)) : defaultEy;
    const rx = count >= 4 ? Math.max(3.2, Math.min(4.3, (maxX - minX) * 0.52 + 0.6)) : 3.6;
    const ry = count >= 4 ? Math.max(2.6, Math.min(3.5, (maxY - minY) * 0.52 + 0.5)) : 3.0;

    const maskPixels = [];
    const mx0 = Math.max(0, Math.floor(ex - rx - 1));
    const mx1 = Math.min(SPRITE_SIZE - 1, Math.ceil(ex + rx + 1));
    const my0 = Math.max(0, Math.floor(ey - ry - 1));
    const my1 = Math.min(SPRITE_SIZE - 1, Math.ceil(ey + ry + 1));

    for (let y = my0; y <= my1; y++) {
      for (let x = mx0; x <= mx1; x++) {
        const normD = ((x - ex) / rx) ** 2 + ((y - ey) / ry) ** 2;
        if (normD > 1.05) continue;
        const idx = (y * SPRITE_SIZE + x) * 4;
        const r = bytes[idx];
        const g = bytes[idx + 1];
        const b = bytes[idx + 2];
        const a = bytes[idx + 3];
        if (a < 150) continue;
        const dist = colorDist(r, g, b, skinR, skinG, skinB);
        const isSclera = r > 232 && g > 232 && b > 232 && dist > 12;
        if (dist > 26 || isSclera) {
          maskPixels.push({ x, y, pos: y * SPRITE_SIZE + x });
        }
      }
    }

    return { ex, ey, rx, ry, maskPixels };
  };

  const leftEye = detectEye(cx - 0.068 * SPRITE_SIZE, cy);
  const rightEye = detectEye(cx + 0.064 * SPRITE_SIZE, cy);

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

        // 2. Apply wind-blown hair sway & gentle chest breathing (feet anchored)
        outU32.fill(0);
        const tLocal = t + phase;
        const breatheOsc = Math.sin(tLocal * 2.1);
        const gustGlobal = 0.45 + Math.sin(tLocal * 2.5) * 0.65 + Math.sin(tLocal * 4.7 + 0.7) * 0.35;
        const cx = spriteData.cxNorm;
        const crownLine = Math.max(0.28, spriteData.cyNorm - 0.032);

        for (let dy = 0; dy < OUT_SIZE; dy++) {
          const ny = dy / OUT_SIZE;
          const breatheWeight = ny >= 0.64 ? 0 : Math.min(1, (0.64 - ny) / 0.28);
          const breatheY = breatheOsc * 0.65 * breatheWeight;

          const crownWeight = ny < crownLine ? Math.pow((crownLine - ny) / crownLine, 1.05) : 0;
          const crownWind =
            crownWeight > 0
              ? (gustGlobal * 5.6 + Math.sin(tLocal * 5.2 + ny * 11.0) * 1.8) * crownWeight
              : 0;
          const bottomAnchor = ny > 0.52 ? Math.max(0, (0.62 - ny) / 0.10) : 1;
          const rowWave = Math.sin(tLocal * 3.1 - ny * 6.5) * 0.6 + gustGlobal * 0.45;

          const rowOffset = dy * OUT_SIZE;

          for (let dx = 0; dx < OUT_SIZE; dx++) {
            const nx = dx / OUT_SIZE;
            const distFromFace = Math.abs(nx - cx);
            const sideRatio = distFromFace > 0.115 ? Math.min(1, (distFromFace - 0.115) / 0.15) : 0;
            const sideWind = sideRatio > 0 ? rowWave * 5.4 * sideRatio * bottomAnchor : 0;

            const flutterWeight = Math.max(crownWeight * 0.9, sideRatio * bottomAnchor);
            const tipFlutterY =
              flutterWeight > 0.15
                ? Math.sin(tLocal * 4.2 + nx * 12.0 - ny * 5.0) * 1.35 * flutterWeight
                : 0;

            const sx = Math.floor((dx - (crownWind + sideWind)) * 0.5);
            if (sx < 0 || sx >= SPRITE_SIZE) continue;
            const sy = Math.floor((dy - breatheY - tipFlutterY) * 0.5);
            if (sy < 0 || sy >= SPRITE_SIZE) continue;

            outU32[rowOffset + dx] = workU32[sy * SPRITE_SIZE + sx];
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
        className={`relative w-full h-full object-contain [image-rendering:pixelated] ${className}`}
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
