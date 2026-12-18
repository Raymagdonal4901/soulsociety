import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BASE_BODY_SHEET_SRC,
  HEAD_ANCHOR_BY_FRAME,
  drawModularPaperDollFrame,
  getReaperModularHeadInfo,
  sliceSpriteSheetFrames,
} from '../utils/spriteSheetCombat';
import type { SpriteFrameMeta } from '../utils/spriteSheetCombat';
import { MASK_GEOMETRY } from '../utils/pixelMask';
import { getRarityVisual } from '../data/rarityEffects';
import { CharacterAvatar } from './CharacterAvatar';

interface BaseBodyAsset {
  image: HTMLImageElement;
  frames: SpriteFrameMeta[];
}

let baseBodyCache: BaseBodyAsset | null = null;
let baseBodyPromise: Promise<BaseBodyAsset> | null = null;
const headImgCache = new Map<string, HTMLImageElement>();
const maskedRawImgCache = new Map<string, HTMLImageElement>();
const maskedHeadCanvasCache = new Map<string, HTMLCanvasElement>();
const maskImgCache = new Map<string, HTMLImageElement>();

/**
 * Extracts a 128x128 masked head canvas from a 160x160 `/sprites/reaper_masked/reaper_XX.png`
 * aligned 1:1 to `headImg` (`/sprites/reaper_heads/reaper_XX.png`) with the empty-handed torso
 * removed so the fighter keeps their sword-holding Shinigami base body underneath.
 */
function getOrBuildMaskedHeadCanvas(
  spriteKey: string,
  maskedImg: HTMLImageElement | null,
  headImg: HTMLImageElement | null
): HTMLCanvasElement | null {
  if (!spriteKey || !maskedImg || !maskedImg.complete || maskedImg.naturalWidth === 0) {
    return null;
  }
  const existing = maskedHeadCanvasCache.get(spriteKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  const size = 128;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!outCtx) return null;

  // reaper_masked (160x160, bbox [14..141]) maps to reaper_heads (128x128, bbox [5..122]) at 118/128 scale
  const scale = 118 / 128;
  const dx = 63 - 80 * scale;
  const dy = 5 - 14 * scale;
  const dw = maskedImg.naturalWidth * scale;
  const dh = maskedImg.naturalHeight * scale;

  outCtx.imageSmoothingEnabled = false;
  outCtx.drawImage(maskedImg, dx, dy, dw, dh);

  try {
    const outData = outCtx.getImageData(0, 0, size, size);
    const px = outData.data;

    let headData: Uint8ClampedArray | null = null;
    if (headImg && headImg.complete && headImg.naturalWidth === size && headImg.naturalHeight === size) {
      const hCanvas = document.createElement('canvas');
      hCanvas.width = size;
      hCanvas.height = size;
      const hCtx = hCanvas.getContext('2d', { willReadFrequently: true });
      if (hCtx) {
        hCtx.drawImage(headImg, 0, 0, size, size);
        headData = hCtx.getImageData(0, 0, size, size).data;
      }
    }

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4;
        if (px[idx + 3] === 0) continue;

        if (y > 96) {
          px[idx + 3] = 0;
          continue;
        }
        // Below chin/neck (y >= 76): strip kimono torso & collar, keep long hair matching headImg
        if (y >= 76) {
          const inCenterTorso = x >= 47 && x <= 81;
          const headAlpha = headData ? headData[idx + 3] : 0;
          if (inCenterTorso || (y >= 79 && headAlpha < 24)) {
            px[idx + 3] = 0;
          }
        }
      }
    }
    outCtx.putImageData(outData, 0, 0);
  } catch {
    // Fallback if pixel readback is restricted: clip cleanly below neck line
    outCtx.clearRect(0, 77, size, size - 77);
  }

  maskedHeadCanvasCache.set(spriteKey, outCanvas);
  return outCanvas;
}

/**
 * Draws the raised Shinigami sleeve & 5-fingered hand clutching the front half of the face
 * (Step 1 & Step 2 of Hollow Mask summoning) in calibrated face-centered coordinates.
 */
function drawMaskGrabHandOverlay(
  ctx: CanvasRenderingContext2D,
  headDrawW: number,
  headDrawH: number,
  step: 1 | 2,
  shardProgress = 0
): void {
  const s = headDrawW;
  const sy = headDrawH;
  const openShift = step === 2 ? shardProgress * 0.035 * s : 0;

  ctx.save();
  ctx.translate(-openShift, openShift * 0.6);

  // Shinigami sleeve & forearm coming up from lower shoulder/chest toward the front half of the face
  ctx.beginPath();
  ctx.moveTo(-0.08 * s, 0.44 * sy);
  ctx.lineTo(-0.22 * s, 0.36 * sy);
  ctx.lineTo(-0.18 * s, 0.14 * sy);
  ctx.lineTo(-0.03 * s, 0.16 * sy);
  ctx.lineTo(0.03 * s, 0.36 * sy);
  ctx.closePath();
  ctx.fillStyle = '#181424';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, s * 0.018);
  ctx.strokeStyle = '#09060e';
  ctx.stroke();

  // White juban inner sleeve cuff highlight
  ctx.beginPath();
  ctx.moveTo(-0.175 * s, 0.155 * sy);
  ctx.lineTo(-0.04 * s, 0.17 * sy);
  ctx.lineTo(-0.05 * s, 0.21 * sy);
  ctx.lineTo(-0.165 * s, 0.195 * sy);
  ctx.closePath();
  ctx.fillStyle = '#0f0c18';
  ctx.fill();

  // Wrist & Palm pressed across the front cheek/eye
  ctx.fillStyle = '#f2c6af';
  ctx.strokeStyle = '#1a0e16';
  ctx.lineWidth = Math.max(1.4, s * 0.015);
  ctx.beginPath();
  ctx.moveTo(-0.15 * s, 0.15 * sy);
  ctx.quadraticCurveTo(-0.19 * s, 0.05 * sy, -0.15 * s, -0.02 * sy);
  ctx.lineTo(-0.02 * s, -0.02 * sy);
  ctx.quadraticCurveTo(0.01 * s, 0.08 * sy, -0.05 * s, 0.16 * sy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Five splayed fingers clutching up over the forehead/brow
  const fingers: ReadonlyArray<[number, number, number, number]> = [
    [-0.16 * s, -0.01 * sy, -0.21 * s, -0.11 * sy],
    [-0.125 * s, -0.02 * sy, -0.15 * s, -0.165 * sy],
    [-0.085 * s, -0.02 * sy, -0.085 * s, -0.175 * sy],
    [-0.045 * s, -0.01 * sy, -0.025 * s, -0.155 * sy],
    [-0.015 * s, 0.04 * sy, 0.04 * s, -0.04 * sy],
  ];
  fingers.forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1a0e16';
    ctx.lineWidth = Math.max(3.4, s * 0.046);
    ctx.stroke();
    ctx.strokeStyle = '#f2c6af';
    ctx.lineWidth = Math.max(1.8, s * 0.026);
    ctx.stroke();
  });

  ctx.restore();
}

/**
 * Draws half-face Hollow Mask fragments gradually snapping onto the front ~50% of the face (Step 2)
 * plus crackling violet/crimson Hollow lightning on the mask & sword.
 */
function drawHalfMaskFragmentsOverlay(
  ctx: CanvasRenderingContext2D,
  maskedHeadCanvas: HTMLCanvasElement | null,
  faceOffsetX: number,
  faceOffsetY: number,
  headDrawW: number,
  headDrawH: number,
  progress: number
): void {
  const s = headDrawW;
  const sy = headDrawH;
  const clamped = Math.max(0, Math.min(1, progress));
  const spread = (1 - clamped) * 0.14 * s;

  // Clip & draw ~50% (front half) of the character's actual Hollow-masked head with jagged seam
  if (maskedHeadCanvas) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-0.01 * s, -0.48 * sy);
    ctx.lineTo(0.03 * s, -0.22 * sy);
    ctx.lineTo(-0.02 * s, -0.08 * sy);
    ctx.lineTo(0.02 * s, 0.04 * sy);
    ctx.lineTo(-0.03 * s, 0.16 * sy);
    ctx.lineTo(0.01 * s, 0.34 * sy);
    ctx.lineTo(-0.48 * s, 0.34 * sy);
    ctx.lineTo(-0.48 * s, -0.48 * sy);
    ctx.closePath();
    ctx.clip();

    ctx.globalAlpha *= 0.45 + 0.55 * clamped;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      maskedHeadCanvas,
      -faceOffsetX - spread * 0.35,
      -faceOffsetY,
      headDrawW,
      headDrawH
    );
    ctx.restore();
  }

  // Jagged glowing red crack line & crimson eye flare along the forming mask seam
  ctx.save();
  ctx.strokeStyle = '#fb7185';
  ctx.shadowColor = '#e11d48';
  ctx.shadowBlur = 8;
  ctx.lineWidth = Math.max(1.4, s * 0.014);
  ctx.beginPath();
  ctx.moveTo(0.01 * s, -0.24 * sy);
  ctx.lineTo(-0.02 * s, -0.08 * sy);
  ctx.lineTo(0.02 * s, 0.04 * sy);
  ctx.lineTo(-0.03 * s, 0.16 * sy);
  ctx.stroke();

  // Glowing red Hollow eye on the masked half
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(-0.085 * s, 0.015 * sy, 0.034 * s, 0.022 * sy, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-0.085 * s, 0.015 * sy, 0.012 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Converging bone-white mask shards snapping inward onto the face
  const shards: ReadonlyArray<{ x: number; y: number; dx: number; dy: number; rot: number; w: number; h: number }> = [
    { x: -0.07 * s, y: -0.18 * sy, dx: -0.16 * s, dy: -0.24 * sy, rot: -0.35, w: 0.08 * s, h: 0.06 * sy },
    { x: -0.17 * s, y: -0.04 * sy, dx: -0.24 * s, dy: -0.06 * sy, rot: 0.4, w: 0.075 * s, h: 0.055 * sy },
    { x: -0.12 * s, y: 0.10 * sy, dx: -0.20 * s, dy: 0.15 * sy, rot: -0.25, w: 0.07 * s, h: 0.05 * sy },
    { x: 0.02 * s, y: -0.12 * sy, dx: 0.13 * s, dy: -0.20 * sy, rot: 0.3, w: 0.065 * s, h: 0.05 * sy },
  ];
  shards.forEach((sh) => {
    const px = sh.x + (sh.dx - sh.x) * (1 - clamped);
    const py = sh.y + (sh.dy - sh.y) * (1 - clamped);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(sh.rot * (1 - clamped));
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = Math.max(1.2, s * 0.012);
    ctx.beginPath();
    ctx.moveTo(-sh.w * 0.5, 0);
    ctx.lineTo(0, -sh.h * 0.6);
    ctx.lineTo(sh.w * 0.55, 0.1 * sh.h);
    ctx.lineTo(-sh.w * 0.1, sh.h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Crackling purple/crimson Hollow lightning around the face
  ctx.save();
  ctx.shadowColor = '#c084fc';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#e879f9';
  ctx.lineWidth = Math.max(1.6, s * 0.016);
  ctx.beginPath();
  ctx.moveTo(-0.04 * s, -0.10 * sy);
  ctx.lineTo(-0.18 * s, -0.19 * sy);
  ctx.lineTo(-0.14 * s, -0.27 * sy);
  ctx.lineTo(-0.28 * s, -0.34 * sy);
  ctx.moveTo(-0.05 * s, 0.04 * sy);
  ctx.lineTo(-0.21 * s, 0.08 * sy);
  ctx.lineTo(-0.17 * s, 0.16 * sy);
  ctx.lineTo(-0.30 * s, 0.20 * sy);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws crackling purple/crimson Hollow lightning along the standing katana blade
 * during Step 2 & Step 3 transformation burst.
 */
function drawHollowSwordLightning(
  ctx: CanvasRenderingContext2D,
  footX: number,
  footY: number,
  charHeightPx: number,
  facing: 'right' | 'left',
  step: 2 | 3
): void {
  const dir = facing === 'right' ? 1 : -1;
  ctx.save();
  ctx.translate(footX, footY);
  if (dir < 0) ctx.scale(-1, 1);
  ctx.shadowColor = step === 3 ? '#f43f5e' : '#c084fc';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = step === 3 ? '#fb7185' : '#e879f9';
  ctx.lineWidth = Math.max(1.8, charHeightPx * 0.016);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(charHeightPx * 0.14, -charHeightPx * 0.25);
  ctx.lineTo(charHeightPx * 0.24, -charHeightPx * 0.18);
  ctx.lineTo(charHeightPx * 0.21, -charHeightPx * 0.14);
  ctx.lineTo(charHeightPx * 0.34, -charHeightPx * 0.08);
  ctx.lineTo(charHeightPx * 0.42, -charHeightPx * 0.03);
  ctx.stroke();

  ctx.strokeStyle = '#fef2f2';
  ctx.lineWidth = Math.max(0.9, charHeightPx * 0.007);
  ctx.stroke();
  ctx.restore();
}

function loadBaseBodyAsset(): Promise<BaseBodyAsset> {
  if (baseBodyCache) return Promise.resolve(baseBodyCache);
  if (baseBodyPromise) return baseBodyPromise;

  baseBodyPromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const asset: BaseBodyAsset = {
        image: img,
        frames: sliceSpriteSheetFrames(img),
      };
      baseBodyCache = asset;
      resolve(asset);
    };
    img.onerror = (err) => {
      baseBodyPromise = null;
      reject(err);
    };
    img.src = BASE_BODY_SHEET_SRC;
  });

  return baseBodyPromise;
}

function getOrLoadCachedImage(
  cache: Map<string, HTMLImageElement>,
  src: string | null | undefined,
  onLoaded: () => void,
  onError?: () => void
): HTMLImageElement | null {
  if (!src || typeof Image === 'undefined') return null;
  const existing = cache.get(src);
  if (existing) {
    if (existing.complete) {
      if (existing.naturalWidth > 0) return existing;
      onError?.();
      return null;
    }
    existing.addEventListener('load', onLoaded, { once: true });
    if (onError) existing.addEventListener('error', onError, { once: true });
    return null;
  }
  const img = new Image();
  img.addEventListener('load', onLoaded, { once: true });
  if (onError) img.addEventListener('error', onError, { once: true });
  img.src = src;
  cache.set(src, img);
  return null;
}

export type ZoneCombatAnimStage = 'idle' | 'move' | 'vfx' | 'impact' | 'return';
export type ZoneCombatActionKind = 'SWORD' | 'KIDO' | 'BUFF';

export interface ModularPaperDollSpriteProps {
  unit: {
    faction?: string;
    image?: string;
    templateId?: number | string;
    id?: number | string;
    rarity?: string;
    hp?: number;
    equippedMask?: {
      id?: number | string;
      templateId?: number | string;
      image?: string;
    } | null;
    isMasked?: boolean;
  };
  facing?: 'right' | 'left';
  frameOverride?: number | null;
  animStage?: ZoneCombatAnimStage;
  isActiveActor?: boolean;
  actionKind?: ZoneCombatActionKind;
  speedFactor?: number;
  alpha?: number;
  maskTransformStep?: 1 | 2 | 3 | null;
  maskShardProgress?: number;
  className?: string;
}

export function ModularPaperDollSprite({
  unit,
  facing = 'right',
  frameOverride = null,
  animStage = 'idle',
  isActiveActor = false,
  actionKind = 'SWORD',
  speedFactor = 1,
  alpha = 1,
  maskTransformStep = null,
  maskShardProgress = 0,
  className = '',
}: ModularPaperDollSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [baseAsset, setBaseAsset] = useState<BaseBodyAsset | null>(() => baseBodyCache);
  const [imageTick, setImageTick] = useState(0);
  const [failedHeadSrc, setFailedHeadSrc] = useState<string | null>(null);
  const [subFrameIndex, setSubFrameIndex] = useState<number>(0);

  const headInfo = useMemo(() => getReaperModularHeadInfo(unit), [unit]);
  const headLoadFailed = Boolean(headInfo?.headSrc && failedHeadSrc === headInfo.headSrc);
  const activeMask = unit?.isMasked !== false && unit?.equippedMask?.image ? unit.equippedMask : null;
  const rarityVis = useMemo(() => getRarityVisual(unit?.rarity), [unit?.rarity]);

  const bumpImageTick = useCallback(() => {
    setImageTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (baseAsset) return undefined;
    let cancelled = false;
    loadBaseBodyAsset()
      .then((asset) => {
        if (!cancelled) setBaseAsset(asset);
      })
      .catch(() => {
        // Ignore transient asset load failure; CharacterAvatar fallback handles non-reapers
      });
    return () => {
      cancelled = true;
    };
  }, [baseAsset]);

  // Sequence sub-frames cleanly during active combat stages (10-12 FPS rhythm)
  useEffect(() => {
    if (frameOverride !== null && frameOverride !== undefined) {
      return undefined;
    }
    if (!isActiveActor || animStage === 'idle') {
      return undefined;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (actionKind === 'KIDO') {
      if (animStage === 'move') {
        timers.push(setTimeout(() => setSubFrameIndex(4), 0));
      } else if (animStage === 'vfx') {
        timers.push(setTimeout(() => setSubFrameIndex(5), 0));
        timers.push(setTimeout(() => setSubFrameIndex(6), Math.max(70, Math.round(105 * speedFactor))));
      } else if (animStage === 'impact') {
        timers.push(setTimeout(() => setSubFrameIndex(6), 0));
        timers.push(setTimeout(() => setSubFrameIndex(7), Math.max(75, Math.round(120 * speedFactor))));
      } else if (animStage === 'return') {
        timers.push(setTimeout(() => setSubFrameIndex(7), 0));
      }
    } else if (actionKind === 'BUFF') {
      if (animStage === 'move') {
        timers.push(setTimeout(() => setSubFrameIndex(4), 0));
      } else if (animStage === 'vfx') {
        timers.push(setTimeout(() => setSubFrameIndex(5), 0));
      } else if (animStage === 'impact' || animStage === 'return') {
        timers.push(setTimeout(() => setSubFrameIndex(7), 0));
      }
    } else {
      // 'SWORD' melee sequence: 1 (Wind-up) -> 2 (Slash Hit + Arc) -> 3 (Recovery)
      if (animStage === 'move') {
        timers.push(setTimeout(() => setSubFrameIndex(1), 0));
      } else if (animStage === 'vfx') {
        timers.push(setTimeout(() => setSubFrameIndex(2), 0));
      } else if (animStage === 'impact' || animStage === 'return') {
        timers.push(setTimeout(() => setSubFrameIndex(3), 0));
      }
    }

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [actionKind, animStage, frameOverride, isActiveActor, speedFactor]);

  const resolvedFrameIndex =
    maskTransformStep !== null && maskTransformStep !== undefined
      ? 0
      : frameOverride !== null && frameOverride !== undefined
        ? frameOverride
        : isActiveActor && animStage !== 'idle'
          ? subFrameIndex
          : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseAsset || !headInfo) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const src = headInfo.headSrc;
    const headImg = getOrLoadCachedImage(
      headImgCache,
      src,
      bumpImageTick,
      () => setFailedHeadSrc(src)
    );
    const wantsFullMask = Boolean(
      maskTransformStep === 3 || (maskTransformStep === null && unit?.isMasked)
    );
    const wantsMaskedAsset = Boolean(wantsFullMask || maskTransformStep === 2);
    const maskedRawImg = wantsMaskedAsset
      ? getOrLoadCachedImage(
          maskedRawImgCache,
          `/sprites/reaper_masked/${headInfo.spriteKey}.png`,
          bumpImageTick
        )
      : null;
    const maskImg =
      activeMask?.image && !wantsMaskedAsset
        ? getOrLoadCachedImage(maskImgCache, activeMask.image, bumpImageTick)
        : null;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Wait for modular head before drawing so a headless body never renders
    if (!headImg || !headImg.complete || headImg.naturalWidth === 0) {
      return;
    }

    const maskedHeadCanvas = wantsMaskedAsset
      ? getOrBuildMaskedHeadCanvas(headInfo.spriteKey, maskedRawImg, headImg)
      : null;

    // Canvas overlays the container at left:-45% top:-45% width:190% height:190%
    // -> Container's bottom-center foot line (89% height) maps to canvas (0.50 * w, 0.705 * h)
    const footX = w * 0.5;
    const footY = h * 0.705;
    const charHeightPx = h * 0.442;
    const showSlashArc =
      resolvedFrameIndex === 2 && actionKind === 'SWORD' && (isActiveActor || frameOverride === 2);

    const primaryHeadSource = wantsFullMask && maskedHeadCanvas ? maskedHeadCanvas : headImg;

    drawModularPaperDollFrame(
      ctx,
      baseAsset.image,
      baseAsset.frames,
      resolvedFrameIndex,
      footX,
      footY,
      charHeightPx,
      facing,
      primaryHeadSource,
      headInfo ? [headInfo.faceX, headInfo.faceY] : [0.448, 0.394],
      alpha,
      {
        drawSlashArc: showSlashArc,
        slashProgress: 0.45,
      }
    );

    const needsFaceAnchorOverlay = Boolean(
      maskTransformStep === 1 || maskTransformStep === 2 || (maskImg && !wantsMaskedAsset)
    );

    if (needsFaceAnchorOverlay && headImg && headInfo) {
      const frame = baseAsset.frames[resolvedFrameIndex] || baseAsset.frames[0];
      if (frame) {
        const fullCellDrawHeight = charHeightPx / 0.432;
        const fullCellDrawWidth = fullCellDrawHeight * (frame.sw / frame.sh);
        const shouldFlip =
          facing === 'right'
            ? frame.naturalFacing === 'left'
            : frame.naturalFacing === 'right';
        const anchorDx = (frame.anchorXRatio - 0.5) * fullCellDrawWidth;
        const drawLeft = -fullCellDrawWidth / 2 - anchorDx;
        const drawTop = -frame.footYRatio * fullCellDrawHeight;
        const ha = HEAD_ANCHOR_BY_FRAME[frame.index] || HEAD_ANCHOR_BY_FRAME[0];
        const cellScaleX = fullCellDrawWidth / frame.sw;
        const cellScaleY = fullCellDrawHeight / frame.sh;
        const anchorCanvasX = drawLeft + ha.ax * cellScaleX;
        const anchorCanvasY = drawTop + ha.ay * cellScaleY;
        const headDrawW = headImg.naturalWidth * ha.scale * cellScaleX;
        const headDrawH = headImg.naturalHeight * ha.scale * cellScaleY;
        const faceOffsetX = headInfo.faceX * headDrawW;
        const faceOffsetY = headInfo.faceY * headDrawH;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(footX, footY);
        if (shouldFlip) ctx.scale(-1, 1);
        ctx.translate(anchorCanvasX, anchorCanvasY);
        if (ha.headFlipInCell) ctx.scale(-1, 1);

        if (maskTransformStep === 1) {
          drawMaskGrabHandOverlay(ctx, headDrawW, headDrawH, 1, 0);
        } else if (maskTransformStep === 2) {
          drawHalfMaskFragmentsOverlay(
            ctx,
            maskedHeadCanvas,
            faceOffsetX,
            faceOffsetY,
            headDrawW,
            headDrawH,
            maskShardProgress
          );
          drawMaskGrabHandOverlay(ctx, headDrawW, headDrawH, 2, maskShardProgress);
        } else if (maskImg) {
          const maskId = Number(activeMask.templateId ?? activeMask.id ?? 1);
          const geom =
            (MASK_GEOMETRY as Record<number, { eyeY: number; wScale: number; hScale: number }>)[
              maskId
            ] || { eyeY: 0.46, wScale: 1.38, hScale: 1.12 };
          const widthRatio = Math.min(0.46, 0.266 * geom.wScale);
          const heightRatio = Math.min(0.44, Math.max(0.244 * geom.hScale, widthRatio * 0.8));
          const mw = widthRatio * headDrawW;
          const mh = heightRatio * headDrawH;

          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(
            maskImg,
            0.002 * headDrawW - mw / 2,
            0.015 * headDrawH - mh * geom.eyeY,
            mw,
            mh
          );
        }

        ctx.restore();
      }
    }

    if (maskTransformStep === 2 || maskTransformStep === 3) {
      drawHollowSwordLightning(ctx, footX, footY, charHeightPx, facing, maskTransformStep);
    }
  }, [
    actionKind,
    activeMask,
    alpha,
    baseAsset,
    bumpImageTick,
    facing,
    frameOverride,
    headInfo,
    imageTick,
    isActiveActor,
    maskShardProgress,
    maskTransformStep,
    resolvedFrameIndex,
    unit?.isMasked,
  ]);

  if (!headInfo || headLoadFailed) {
    return (
      <div
        style={alpha < 1 ? { opacity: alpha } : undefined}
        className={`relative w-full h-full select-none ${
          facing === 'right' ? '-scale-x-100' : ''
        } ${className}`}
      >
        <CharacterAvatar
          char={{
            ...unit,
            equippedMask: unit?.isMasked ? unit?.equippedMask : null,
          }}
          sizeClass="w-full h-full"
          noMargin
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full select-none overflow-visible ${className}`}>
      {rarityVis.hasGlow && (
        <div
          style={{
            background: rarityVis.isRainbow
              ? 'radial-gradient(circle, rgba(244,114,182,0.58) 0%, rgba(34,211,238,0.36) 50%, transparent 86%)'
              : `radial-gradient(circle, ${rarityVis.auraColor}52 0%, transparent 74%)`,
          }}
          className="absolute left-1/2 top-1/2 w-[125%] h-[125%] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none animate-pulse"
        />
      )}
      <canvas
        ref={canvasRef}
        width={304}
        height={304}
        style={{
          left: '-45%',
          top: '-45%',
          width: '190%',
          height: '190%',
          filter: rarityVis.hasGlow ? rarityVis.avatarShadow : undefined,
        }}
        className="absolute pointer-events-none [image-rendering:pixelated]"
      />
    </div>
  );
}
