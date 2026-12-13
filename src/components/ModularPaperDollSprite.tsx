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

interface BaseBodyAsset {
  image: HTMLImageElement;
  frames: SpriteFrameMeta[];
}

let baseBodyCache: BaseBodyAsset | null = null;
let baseBodyPromise: Promise<BaseBodyAsset> | null = null;
const headImgCache = new Map<string, HTMLImageElement>();
const maskImgCache = new Map<string, HTMLImageElement>();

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
  onLoaded: () => void
): HTMLImageElement | null {
  if (!src || typeof Image === 'undefined') return null;
  const existing = cache.get(src);
  if (existing) {
    if (existing.complete && existing.naturalWidth > 0) return existing;
    return null;
  }
  const img = new Image();
  img.onload = () => onLoaded();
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
  className = '',
}: ModularPaperDollSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [baseAsset, setBaseAsset] = useState<BaseBodyAsset | null>(() => baseBodyCache);
  const [, setImageTick] = useState(0);
  const [subFrameIndex, setSubFrameIndex] = useState<number>(0);

  const headInfo = useMemo(() => getReaperModularHeadInfo(unit), [unit]);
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
    frameOverride !== null && frameOverride !== undefined
      ? frameOverride
      : isActiveActor && animStage !== 'idle'
        ? subFrameIndex
        : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseAsset) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const headImg = headInfo
      ? getOrLoadCachedImage(headImgCache, headInfo.headSrc, bumpImageTick)
      : null;
    const maskImg = activeMask?.image
      ? getOrLoadCachedImage(maskImgCache, activeMask.image, bumpImageTick)
      : null;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Canvas overlays the container at left:-45% top:-45% width:190% height:190%
    // -> Container's bottom-center foot line (89% height) maps to canvas (0.50 * w, 0.705 * h)
    const footX = w * 0.5;
    const footY = h * 0.705;
    const charHeightPx = h * 0.442;
    const showSlashArc =
      resolvedFrameIndex === 2 && actionKind === 'SWORD' && (isActiveActor || frameOverride === 2);

    drawModularPaperDollFrame(
      ctx,
      baseAsset.image,
      baseAsset.frames,
      resolvedFrameIndex,
      footX,
      footY,
      charHeightPx,
      facing,
      headImg,
      headInfo ? [headInfo.faceX, headInfo.faceY] : [0.448, 0.394],
      alpha,
      {
        drawSlashArc: showSlashArc,
        slashProgress: 0.45,
      }
    );

    // Optional Hollow Mask overlay positioned accurately at the swapped head's face anchor
    if (maskImg && headImg && headInfo) {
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

        const maskId = Number(activeMask.templateId ?? activeMask.id ?? 1);
        const geom =
          (MASK_GEOMETRY as Record<number, { eyeY: number; wScale: number; hScale: number }>)[
            maskId
          ] || { eyeY: 0.46, wScale: 1.38, hScale: 1.12 };
        const widthRatio = Math.min(0.46, 0.266 * geom.wScale);
        const heightRatio = Math.min(0.44, Math.max(0.244 * geom.hScale, widthRatio * 0.8));
        const mw = widthRatio * headDrawW;
        const mh = heightRatio * headDrawH;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(footX, footY);
        if (shouldFlip) ctx.scale(-1, 1);
        ctx.translate(anchorCanvasX, anchorCanvasY);
        if (ha.headFlipInCell) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(
          maskImg,
          0.002 * headDrawW - mw / 2,
          0.015 * headDrawH - mh * geom.eyeY,
          mw,
          mh
        );
        ctx.restore();
      }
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
    isActiveActor,
    resolvedFrameIndex,
  ]);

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
