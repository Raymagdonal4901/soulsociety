// โปรเจกต์หน้ากากฮอลโลว์ทั้ง 50 แบบให้เนียนสมูท รักษาสีและลวดลายต้นฉบับ 100% พร้อมกลับทิศและหมุนมุม 3/4 ตามใบหน้าตัวละคร

export const MASK_GEOMETRY = {
  1: { eyeY: 0.454, wScale: 1.39, hScale: 1.11 },
  2: { eyeY: 0.56, wScale: 1.7, hScale: 1.39 },
  3: { eyeY: 0.434, wScale: 1.34, hScale: 1.18 },
  4: { eyeY: 0.453, wScale: 1.34, hScale: 1.1 },
  5: { eyeY: 0.502, wScale: 1.5, hScale: 1.32 },
  6: { eyeY: 0.531, wScale: 1.88, hScale: 1.36 },
  7: { eyeY: 0.42, wScale: 1.49, hScale: 1.21 },
  8: { eyeY: 0.464, wScale: 1.38, hScale: 1.11 },
  9: { eyeY: 0.517, wScale: 1.45, hScale: 1.28 },
  10: { eyeY: 0.429, wScale: 1.47, hScale: 1.18 },
  11: { eyeY: 0.461, wScale: 1.37, hScale: 1.12 },
  12: { eyeY: 0.52, wScale: 1.58, hScale: 1.22 },
  13: { eyeY: 0.46, wScale: 1.36, hScale: 1.1 },
  14: { eyeY: 0.457, wScale: 1.33, hScale: 1.11 },
  15: { eyeY: 0.52, wScale: 1.3, hScale: 1.31 },
  16: { eyeY: 0.457, wScale: 1.31, hScale: 1.11 },
  17: { eyeY: 0.505, wScale: 1.46, hScale: 1.23 },
  18: { eyeY: 0.553, wScale: 1.66, hScale: 1.37 },
  19: { eyeY: 0.457, wScale: 1.3, hScale: 1.11 },
  20: { eyeY: 0.477, wScale: 1.67, hScale: 1.77 },
  21: { eyeY: 0.498, wScale: 1.52, hScale: 1.17 },
  22: { eyeY: 0.454, wScale: 1.44, hScale: 1.11 },
  23: { eyeY: 0.457, wScale: 1.31, hScale: 1.11 },
  24: { eyeY: 0.524, wScale: 1.7, hScale: 1.45 },
  25: { eyeY: 0.503, wScale: 2.15, hScale: 1.25 },
  26: { eyeY: 0.461, wScale: 1.28, hScale: 1.12 },
  27: { eyeY: 0.508, wScale: 1.43, hScale: 1.32 },
  28: { eyeY: 0.563, wScale: 1.71, hScale: 1.43 },
  29: { eyeY: 0.46, wScale: 1.27, hScale: 1.1 },
  30: { eyeY: 0.455, wScale: 1.46, hScale: 1.15 },
  31: { eyeY: 0.431, wScale: 1.28, hScale: 1.37 },
  32: { eyeY: 0.454, wScale: 1.42, hScale: 1.12 },
  33: { eyeY: 0.603, wScale: 1.68, hScale: 1.53 },
  34: { eyeY: 0.536, wScale: 1.68, hScale: 1.36 },
  35: { eyeY: 0.516, wScale: 1.26, hScale: 1.22 },
  36: { eyeY: 0.559, wScale: 1.75, hScale: 1.37 },
  37: { eyeY: 0.556, wScale: 1.64, hScale: 1.37 },
  38: { eyeY: 0.46, wScale: 1.3, hScale: 1.1 },
  39: { eyeY: 0.457, wScale: 1.32, hScale: 1.11 },
  40: { eyeY: 0.464, wScale: 1.48, hScale: 1.11 },
  41: { eyeY: 0.623, wScale: 1.84, hScale: 1.64 },
  42: { eyeY: 0.454, wScale: 1.43, hScale: 1.13 },
  43: { eyeY: 0.378, wScale: 1.36, hScale: 1.36 },
  44: { eyeY: 0.454, wScale: 1.35, hScale: 1.12 },
  45: { eyeY: 0.479, wScale: 1.14, hScale: 1.25 },
  46: { eyeY: 0.457, wScale: 1.33, hScale: 1.11 },
  47: { eyeY: 0.534, wScale: 1.33, hScale: 1.6 },
  48: { eyeY: 0.457, wScale: 1.35, hScale: 1.11 },
  49: { eyeY: 0.433, wScale: 1.67, hScale: 1.2 },
  50: { eyeY: 0.577, wScale: 1.83, hScale: 1.4 },
};

// หน้ากากที่ภาพต้นฉบับหันไปทางขวา -> พลิกหันซ้ายให้เข้ากับใบหน้าตัวละคร
const RIGHT_FACING_MASKS = new Set([2, 4, 12, 15, 16, 22, 23, 26, 27, 30, 34, 38, 40, 44, 48]);

const srcImageCache = new Map();
const srcBufferCache = new Map();
const renderedCanvasCache = new Map();
const renderedDataUrlCache = new Map();

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

export function extractMaskId(srcOrMask) {
  if (!srcOrMask) return 0;
  if (typeof srcOrMask === 'object') {
    const idNum = Number(srcOrMask.templateId ?? srcOrMask.id ?? 0);
    if (idNum > 0) return idNum;
    return extractMaskId(srcOrMask.image);
  }
  const m = String(srcOrMask).match(/mask_(\d+)\.png/i);
  return m ? Number(m[1]) : 0;
}

function getSourceImageData(img, srcKey) {
  if (srcBufferCache.has(srcKey)) return srcBufferCache.get(srcKey);
  const w = img.naturalWidth || img.width || 144;
  const h = img.naturalHeight || img.height || 144;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const raw = ctx.getImageData(0, 0, w, h);
  const d = raw.data;
  // ทำความสะอาดเฉพาะขอบฟ้าจางๆ รอบนอกที่ติดมาเล็กน้อย โดยคงขอบแอนติเอเลียสเนียนกริบ
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const a = d[i + 3];
    if (a > 0 && a < 185 && b - r > 22 && r > 135) {
      d[i + 3] = 0;
    } else if (a > 0 && a < 255 && r < 45 && g < 45 && b < 45) {
      // ทำให้ขอบเส้นหมึกเนียนเรียบไม่มีขอบสว่างแทรก
      d[i] = 24;
      d[i + 1] = 16;
      d[i + 2] = 28;
    }
  }
  const entry = { w, h, data: d };
  srcBufferCache.set(srcKey, entry);
  return entry;
}

// สุ่มอ่านค่าสีแบบ Bilinear Premultiplied Alpha เพื่อให้ขอบและเส้นสีแดง/ทอง/กระดูกเนียนเรียบ 100%
function sampleBilinearPremul(data, w, h, fx, fy) {
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = x0 + 1;
  const y1 = y0 + 1;
  const tx = fx - x0;
  const ty = fy - y0;

  let pr = 0;
  let pg = 0;
  let pb = 0;
  let pa = 0;

  const tap = (sx, sy, weight) => {
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
    const idx = (sy * w + sx) * 4;
    const a = data[idx + 3] / 255;
    pr += data[idx] * a * weight;
    pg += data[idx + 1] * a * weight;
    pb += data[idx + 2] * a * weight;
    pa += a * weight;
  };

  tap(x0, y0, (1 - tx) * (1 - ty));
  tap(x1, y0, tx * (1 - ty));
  tap(x0, y1, (1 - tx) * ty);
  tap(x1, y1, tx * ty);

  if (pa <= 0.015) return [0, 0, 0, 0];
  return [
    clampByte(pr / pa),
    clampByte(pg / pa),
    clampByte(pb / pa),
    clampByte(pa * 255),
  ];
}

function renderSmoothMaskCanvas(img, srcKey, maskId, faceYaw = -0.21) {
  const yawBucket = Math.round(faceYaw * 20) / 20;
  const cacheKey = `smooth_${srcKey}|${maskId}|${yawBucket.toFixed(2)}`;
  if (renderedCanvasCache.has(cacheKey)) {
    return renderedCanvasCache.get(cacheKey);
  }

  const { w: srcW, h: srcH, data: src } = getSourceImageData(img, srcKey);
  const outSize = 112; // ความละเอียดสูงเนียนกริบ ไม่มีรอยหยักพิกเซลแตก
  const isNativeRight = RIGHT_FACING_MASKS.has(maskId);
  const shouldFlip = yawBucket < -0.04 && isNativeRight;
  const effectiveYaw = Math.max(-0.32, Math.min(0.32, yawBucket * 0.42));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outSize;
  outCanvas.height = outSize;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(outSize, outSize);
  const out = outImg.data;
  const midShift = effectiveYaw * 0.18;

  for (let py = 0; py < outSize; py++) {
    const ny = ((py + 0.5) / outSize) * 2 - 1;
    for (let px = 0; px < outSize; px++) {
      const nx = ((px + 0.5) / outSize) * 2 - 1;

      // บิดทรงหน้ากากโค้ง 3 มิติแบบเนียนละเอียดตามมุม yaw ของตัวละคร
      let su;
      if (Math.abs(effectiveYaw) < 0.02) {
        su = nx;
      } else if (nx < midShift) {
        const span = Math.max(0.5, 1 + midShift);
        const t = (nx + 1) / span;
        su = -1 + Math.pow(Math.max(0, Math.min(1, t)), 1 - effectiveYaw * 0.16);
      } else {
        const span = Math.max(0.5, 1 - midShift);
        const t = (nx - midShift) / span;
        su = Math.pow(Math.max(0, Math.min(1, t)), 1 + effectiveYaw * 0.14);
      }
      if (shouldFlip) su = -su;

      const yScale = 1 - effectiveYaw * nx * 0.045;
      const sv = ny / yScale;
      if (su < -1 || su > 1 || sv < -1 || sv > 1) continue;

      const fx = ((su + 1) * 0.5) * (srcW - 1);
      const fy = ((sv + 1) * 0.5) * (srcH - 1);
      const [r, g, b, a] = sampleBilinearPremul(src, srcW, srcH, fx, fy);
      if (a < 6) continue;

      // เติมแสงเงาโค้งบางเบาตามมุมหน้า พร้อมคงความคมชัดของแถบสีแดง/ทอง/ม่วงต้นฉบับ
      const lightMul = 1.01 - effectiveYaw * nx * 0.05;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const isCrimson = r > g * 1.8 && r > b * 1.5 && r > 70;
      const outR = isCrimson ? clampByte(r * 1.18 * lightMul) : clampByte(r * lightMul);
      const outG = isCrimson ? clampByte(g * lightMul) : clampByte(g * lightMul);
      const outB = sat > 35 && !isCrimson ? clampByte(b * 1.05 * lightMul) : clampByte(b * lightMul);
      const idx = (py * outSize + px) * 4;
      out[idx] = outR;
      out[idx + 1] = outG;
      out[idx + 2] = outB;
      out[idx + 3] = a;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  renderedCanvasCache.set(cacheKey, outCanvas);
  return outCanvas;
}

/**
 * สำหรับ Canvas (IsometricWorld / ModularCharacter): คืน HTMLCanvasElement แบบเนียนสมูทที่หันตามหน้า
 */
export function getPixelMaskCanvas(src, maskOrId = null, faceYaw = -0.21, onReady = null) {
  if (!src || typeof document === 'undefined') return null;
  const maskId = extractMaskId(maskOrId) || extractMaskId(src);
  const yawBucket = Math.round(faceYaw * 20) / 20;
  const cacheKey = `smooth_${src}|${maskId}|${yawBucket.toFixed(2)}`;
  if (renderedCanvasCache.has(cacheKey)) {
    return renderedCanvasCache.get(cacheKey);
  }

  let rec = srcImageCache.get(src);
  if (!rec) {
    const img = new Image();
    rec = { img, loaded: false, listeners: new Set() };
    srcImageCache.set(src, rec);
    img.onload = () => {
      rec.loaded = true;
      for (const cb of rec.listeners) cb();
      rec.listeners.clear();
    };
    img.src = src;
  }

  if (rec.loaded && rec.img.complete && rec.img.naturalWidth > 0) {
    return renderSmoothMaskCanvas(rec.img, src, maskId, yawBucket);
  }

  if (onReady) rec.listeners.add(onReady);
  return null;
}

/**
 * สำหรับ DOM <img> (CharacterAvatar / MaskIcon): คืน Data URL เนียนละเอียด 112x112
 */
export function getPixelMaskDataUrl(src, maskOrId = null, faceYaw = -0.21, onReady = null) {
  if (!src || typeof document === 'undefined') return null;
  const maskId = extractMaskId(maskOrId) || extractMaskId(src);
  const yawBucket = Math.round(faceYaw * 20) / 20;
  const cacheKey = `smooth_${src}|${maskId}|${yawBucket.toFixed(2)}`;
  if (renderedDataUrlCache.has(cacheKey)) {
    return renderedDataUrlCache.get(cacheKey);
  }

  const canvas = getPixelMaskCanvas(src, maskId, yawBucket, onReady);
  if (!canvas) return null;

  const url = canvas.toDataURL('image/png');
  renderedDataUrlCache.set(cacheKey, url);
  return url;
}
