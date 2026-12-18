export const MASTER_SHINIGAMI_SHEET_SRC =
  '/assets/aistudio/Gemini_Generated_Image_2dtnb02dtnb02dtn_e8420299.png';

export const BASE_BODY_SHEET_SRC = '/sprites/shinigami_base_body_2x4.png';

export const SPRITE_GRID_ROWS = 2;
export const SPRITE_GRID_COLS = 4;

// Full-character idle height ratio measured on the 512x1024 cell (head top ~510px to feet ~952px = 442/1024)
export const STANDARD_SHINIGAMI_BODY_HEIGHT_RATIO = 0.432;

export type ActionType = 'SWORD' | 'KIDO';
export type AnimationKey = 'sword_slash' | 'kido_cast';
export type FrameNaturalFacing = 'left' | 'right' | 'center';

export interface SpriteFrameMeta {
  index: number;
  row: number;
  col: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  footYRatio: number;
  topYRatio: number;
  bodyHeightRatio: number;
  anchorXRatio: number;
  naturalFacing: FrameNaturalFacing;
  label: string;
}

export interface FrameHeadAnchor {
  ax: number; // Face center X in 512x1024 cell coordinates
  ay: number; // Face center Y in 512x1024 cell coordinates
  scale: number; // Scale of 128x128 head relative to 512x1024 cell
  headFlipInCell: boolean; // Flip naturally left-facing head inside right-facing pose cell
}

export interface ModularHeadInfo {
  reaperId: number;
  spriteKey: string;
  headSrc: string;
  faceX: number;
  faceY: number;
}

export interface CombatAnimationSpec {
  key: AnimationKey;
  actionType: ActionType;
  label: string;
  frames: readonly number[];
  hitFrame: number;
  frameDurationMs: number;
  dashToTarget: boolean;
}

export const FRAME_LABELS: Record<number, string> = {
  0: 'Idle Stance (ยืนเตรียมพร้อม)',
  1: 'Wind-up (ง้างดาบ)',
  2: 'Sword Slash Hit (พุ่งฟันคลื่นพลัง)',
  3: 'Slash Recovery (เก็บดาบ)',
  4: 'Hand Seal (ประสานมือวิถีมาร)',
  5: 'Charging Circle (ชาร์จวงเวทม่วง)',
  6: 'Kido Beam Hit (ปล่อยลำแสงวิถีมาร)',
  7: 'Kido Recovery (คลายท่า)',
};

const FRAME_NATURAL_FACING: Record<number, FrameNaturalFacing> = {
  0: 'left',
  1: 'left',
  2: 'right',
  3: 'right',
  4: 'center',
  5: 'right',
  6: 'right',
  7: 'right',
};

/**
 * Calibrated neck/face anchor coordinates inside each 512x1024 Base Body frame cell
 * for Paper Doll / Modular Head Swap across all 50 Soul Reapers.
 */
export const HEAD_ANCHOR_BY_FRAME: Record<number, FrameHeadAnchor> = {
  0: { ax: 281, ay: 668, scale: 3.65, headFlipInCell: false },
  1: { ax: 242, ay: 688, scale: 3.65, headFlipInCell: false },
  2: { ax: 258, ay: 678, scale: 3.65, headFlipInCell: true },
  3: { ax: 222, ay: 690, scale: 3.65, headFlipInCell: true },
  4: { ax: 281, ay: 215, scale: 3.65, headFlipInCell: false },
  5: { ax: 234, ay: 250, scale: 3.65, headFlipInCell: true },
  6: { ax: 202, ay: 248, scale: 3.65, headFlipInCell: true },
  7: { ax: 234, ay: 250, scale: 3.65, headFlipInCell: true },
};

/**
 * Face center ratios [cx, cy] measured on each 128x128 Soul Reaper head (reaper_01 .. reaper_50).
 */
export const REAPER_HEAD_FACE_ANCHORS: Record<string, readonly [number, number]> = {
  reaper_01: [0.446, 0.396],
  reaper_02: [0.448, 0.394],
  reaper_03: [0.455, 0.375],
  reaper_04: [0.453, 0.359],
  reaper_05: [0.448, 0.406],
  reaper_06: [0.423, 0.397],
  reaper_07: [0.415, 0.384],
  reaper_08: [0.395, 0.374],
  reaper_09: [0.455, 0.374],
  reaper_10: [0.478, 0.41],
  reaper_11: [0.457, 0.435],
  reaper_12: [0.446, 0.432],
  reaper_13: [0.454, 0.415],
  reaper_14: [0.476, 0.366],
  reaper_15: [0.434, 0.371],
  reaper_16: [0.467, 0.382],
  reaper_17: [0.405, 0.389],
  reaper_18: [0.443, 0.355],
  reaper_19: [0.479, 0.373],
  reaper_20: [0.405, 0.378],
  reaper_21: [0.461, 0.391],
  reaper_22: [0.455, 0.398],
  reaper_23: [0.469, 0.388],
  reaper_24: [0.418, 0.379],
  reaper_25: [0.461, 0.401],
  reaper_26: [0.469, 0.398],
  reaper_27: [0.419, 0.415],
  reaper_28: [0.446, 0.364],
  reaper_29: [0.478, 0.362],
  reaper_30: [0.467, 0.385],
  reaper_31: [0.477, 0.379],
  reaper_32: [0.444, 0.365],
  reaper_33: [0.448, 0.394],
  reaper_34: [0.45, 0.398],
  reaper_35: [0.429, 0.389],
  reaper_36: [0.462, 0.361],
  reaper_37: [0.432, 0.404],
  reaper_38: [0.43, 0.356],
  reaper_39: [0.424, 0.364],
  reaper_40: [0.405, 0.352],
  reaper_41: [0.476, 0.383],
  reaper_42: [0.42, 0.414],
  reaper_43: [0.444, 0.403],
  reaper_44: [0.423, 0.406],
  reaper_45: [0.443, 0.406],
  reaper_46: [0.469, 0.368],
  reaper_47: [0.427, 0.398],
  reaper_48: [0.405, 0.363],
  reaper_49: [0.453, 0.348],
  reaper_50: [0.482, 0.408],
};

export function getReaperHeadSrcById(reaperId: number): string {
  const clamped = Math.max(1, Math.min(50, Math.round(reaperId || 1)));
  return `/sprites/reaper_heads/reaper_${String(clamped).padStart(2, '0')}.png`;
}

export function getReaperModularHeadInfo(unit?: {
  faction?: string;
  image?: string;
  templateId?: number | string;
  id?: number | string;
} | null): ModularHeadInfo | null {
  if (!unit) return null;
  const imgMatch = typeof unit.image === 'string' ? unit.image.match(/reaper_(\d+)\.png/i) : null;
  const isReaperFaction = unit.faction === 'reaper' || Boolean(imgMatch);
  if (!isReaperFaction) return null;

  let reaperId = imgMatch ? Number(imgMatch[1]) : Number(unit.templateId ?? unit.id ?? 1);
  if (!Number.isFinite(reaperId) || reaperId < 1 || reaperId > 50) {
    reaperId = 1;
  }

  const spriteKey = `reaper_${String(reaperId).padStart(2, '0')}`;
  const anchor = REAPER_HEAD_FACE_ANCHORS[spriteKey] || [0.445, 0.385];
  return {
    reaperId,
    spriteKey,
    headSrc: `/sprites/reaper_heads/${spriteKey}.png`,
    faceX: anchor[0],
    faceY: anchor[1],
  };
}

export const COMBAT_ANIMATIONS: Record<AnimationKey, CombatAnimationSpec> = {
  sword_slash: {
    key: 'sword_slash',
    actionType: 'SWORD',
    label: 'ฟันดาบ (Sword Slash)',
    frames: [0, 1, 2, 3],
    hitFrame: 2,
    frameDurationMs: 95, // ~10.5 FPS (spec: 10-12 FPS / 90-100ms)
    dashToTarget: true,
  },
  kido_cast: {
    key: 'kido_cast',
    actionType: 'KIDO',
    label: 'ร่ายวิถีมาร (Kido Cast)',
    frames: [4, 5, 6, 7],
    hitFrame: 6,
    frameDurationMs: 95, // ~10.5 FPS (spec: 10-12 FPS / 90-100ms)
    dashToTarget: false,
  },
};

export interface CombatActor {
  id: string;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  frameIndex: number;
  facing: 'right' | 'left';
  hitFlashTimerMs: number;
  shakeTimerMs: number;
  knockbackOffsetX: number;
}

export interface FloatingDamageNumber {
  id: string;
  text: string;
  x: number;
  y: number;
  vy: number;
  lifeMs: number;
  maxLifeMs: number;
  color: string;
  accentColor: string;
  scale: number;
}

export interface CombatAfterimage {
  id: string;
  x: number;
  y: number;
  frameIndex: number;
  alpha: number;
}

export interface KidoBeamFx {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  lifeMs: number;
  maxLifeMs: number;
}

export interface ImpactParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  lifeMs: number;
  maxLifeMs: number;
}

export interface CombatActionCallbacks {
  signal?: AbortSignal;
  meleeStopOffsetX?: number;
  dashInDurationMs?: number;
  dashReturnDurationMs?: number;
  onFrameChange?: (frameIndex: number, spec: CombatAnimationSpec) => void;
  onHitImpact?: (payload: {
    attacker: CombatActor;
    target: CombatActor;
    actionType: ActionType;
    damageAmount: number;
    hitFrame: number;
    newTargetHp: number;
  }) => void;
  onAfterimage?: (ghost: CombatAfterimage) => void;
  onKidoBeam?: (beam: KidoBeamFx) => void;
  onStageLog?: (message: string) => void;
}

/**
 * Slices a 2x4 Master Sprite Sheet or Headless Base Body Sheet using uniform grid math:
 * frameWidth = image.width / 4, frameHeight = image.height / 2
 * and calibrates each frame's grounded foot baseline so all 8 poses lock onto the same floor tile.
 */
export function sliceSpriteSheetFrames(image: HTMLImageElement): SpriteFrameMeta[] {
  const frameWidth = image.width / SPRITE_GRID_COLS;
  const frameHeight = image.height / SPRITE_GRID_ROWS;
  const frames: SpriteFrameMeta[] = [];

  let probeCanvas: HTMLCanvasElement | null = null;
  let probeCtx: CanvasRenderingContext2D | null = null;

  if (typeof document !== 'undefined') {
    probeCanvas = document.createElement('canvas');
    probeCanvas.width = Math.max(1, Math.floor(frameWidth));
    probeCanvas.height = Math.max(1, Math.floor(frameHeight));
    probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });
  }

  for (let row = 0; row < SPRITE_GRID_ROWS; row += 1) {
    for (let col = 0; col < SPRITE_GRID_COLS; col += 1) {
      const index = row * SPRITE_GRID_COLS + col;
      const sx = col * frameWidth;
      const sy = row * frameHeight;

      let footYRatio = row === 0 ? 0.93 : 0.502;
      let topYRatio = row === 0 ? 0.498 : 0.068;
      let anchorXRatio = 0.5;

      if (probeCtx && probeCanvas) {
        probeCtx.clearRect(0, 0, probeCanvas.width, probeCanvas.height);
        probeCtx.drawImage(
          image,
          sx,
          sy,
          frameWidth,
          frameHeight,
          0,
          0,
          probeCanvas.width,
          probeCanvas.height
        );
        const { data, width, height } = probeCtx.getImageData(
          0,
          0,
          probeCanvas.width,
          probeCanvas.height
        );

        let minY = height;
        let maxY = 0;
        let hasSolid = false;

        for (let py = 0; py < height; py += 2) {
          for (let px = 0; px < width; px += 2) {
            const alpha = data[(py * width + px) * 4 + 3];
            if (alpha > 36) {
              hasSolid = true;
              if (py < minY) minY = py;
              if (py > maxY) maxY = py;
            }
          }
        }

        if (hasSolid && maxY > minY) {
          topYRatio = minY / height;
          footYRatio = maxY / height;

          const footBandStart = Math.max(minY, Math.floor(maxY - (maxY - minY) * 0.35));
          let sumX = 0;
          let countX = 0;
          for (let py = footBandStart; py <= maxY; py += 2) {
            for (let px = 0; px < width; px += 2) {
              const alpha = data[(py * width + px) * 4 + 3];
              if (alpha > 48) {
                sumX += px;
                countX += 1;
              }
            }
          }
          if (countX > 0) {
            anchorXRatio = sumX / countX / width;
          }
        }
      }

      // If slicing the Headless Base Body sheet, topYRatio sits at the collar instead of hair top.
      // Normalize bodyHeightRatio so headless base body + swapped head scales identically to the full sheet.
      const measuredSpan = footYRatio - topYRatio;
      const normalizedBodyRatio =
        measuredSpan < 0.34 ? STANDARD_SHINIGAMI_BODY_HEIGHT_RATIO : Math.max(0.38, measuredSpan);

      frames.push({
        index,
        row,
        col,
        sx,
        sy,
        sw: frameWidth,
        sh: frameHeight,
        footYRatio,
        topYRatio,
        bodyHeightRatio: normalizedBodyRatio,
        anchorXRatio,
        naturalFacing: FRAME_NATURAL_FACING[index] || 'right',
        label: FRAME_LABELS[index] || `Frame ${index}`,
      });
    }
  }

  return frames;
}

/**
 * Draws a dynamic anime cyan-purple crescent Zanpakuto slash wave on Hit Frame #2.
 */
export function drawSwordSlashWaveVfx(
  ctx: CanvasRenderingContext2D,
  footX: number,
  footY: number,
  facing: 'right' | 'left',
  characterHeightPx: number,
  progress = 0.45
): void {
  const dir = facing === 'right' ? 1 : -1;
  const cx = footX + dir * characterHeightPx * 0.36;
  const cy = footY - characterHeightPx * 0.42;
  const radius = characterHeightPx * (0.48 + progress * 0.14);
  const fade = Math.max(0.15, 1 - progress * 0.65);

  ctx.save();
  ctx.translate(cx, cy);
  if (dir < 0) ctx.scale(-1, 1);
  ctx.globalAlpha = fade;

  // Outer violet-cyan energy aura arc
  ctx.beginPath();
  ctx.arc(0, 0, radius, -Math.PI * 0.48, Math.PI * 0.42, false);
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
  ctx.lineWidth = Math.max(8, characterHeightPx * 0.11);
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
  ctx.shadowBlur = 18;
  ctx.stroke();

  // Mid bright cyan slash blade
  ctx.beginPath();
  ctx.arc(4, 0, radius * 0.96, -Math.PI * 0.44, Math.PI * 0.38, false);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.95)';
  ctx.lineWidth = Math.max(4, characterHeightPx * 0.055);
  ctx.stroke();

  // Razor white core edge
  ctx.beginPath();
  ctx.arc(7, 0, radius * 0.95, -Math.PI * 0.36, Math.PI * 0.32, false);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = Math.max(2, characterHeightPx * 0.022);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a single sliced frame onto an HTML5 Canvas with feet locked onto (footX, footY).
 */
export function drawSlicedSpriteFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  frames: readonly SpriteFrameMeta[],
  frameIndex: number,
  footX: number,
  footY: number,
  desiredCharacterHeightPx: number,
  facing: 'right' | 'left' = 'right',
  alpha = 1
): void {
  const frame = frames[frameIndex] || frames[0];
  if (!frame) return;

  const baseBodyRatio = STANDARD_SHINIGAMI_BODY_HEIGHT_RATIO;
  const fullCellDrawHeight = desiredCharacterHeightPx / baseBodyRatio;
  const fullCellDrawWidth = fullCellDrawHeight * (frame.sw / frame.sh);

  const shouldFlip =
    facing === 'right'
      ? frame.naturalFacing === 'left'
      : frame.naturalFacing === 'right';

  const anchorDx = (frame.anchorXRatio - 0.5) * fullCellDrawWidth;
  const drawLeft = -fullCellDrawWidth / 2 - anchorDx;
  const drawTop = -frame.footYRatio * fullCellDrawHeight;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(footX, footY);
  if (shouldFlip) {
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    image,
    frame.sx,
    frame.sy,
    frame.sw,
    frame.sh,
    drawLeft,
    drawTop,
    fullCellDrawWidth,
    fullCellDrawHeight
  );
  ctx.restore();
}

/**
 * Paper Doll / Modular Head Swap Renderer:
 * Draws the shared Headless Base Body (2x4 sheet) for the given frame index, then swaps & overlays
 * ANY of the 50 Soul Reaper heads at that frame's calibrated Anchor Point.
 */
export function drawModularPaperDollFrame(
  ctx: CanvasRenderingContext2D,
  baseBodyImage: HTMLImageElement,
  frames: readonly SpriteFrameMeta[],
  frameIndex: number,
  footX: number,
  footY: number,
  desiredCharacterHeightPx: number,
  facing: 'right' | 'left' = 'right',
  headImage: HTMLImageElement | HTMLCanvasElement | null = null,
  faceAnchorNorm: readonly [number, number] = [0.448, 0.394],
  alpha = 1,
  options?: {
    drawSlashArc?: boolean;
    slashProgress?: number;
  }
): void {
  const frame = frames[frameIndex] || frames[0];
  if (!frame) return;

  const baseBodyRatio = STANDARD_SHINIGAMI_BODY_HEIGHT_RATIO;
  const fullCellDrawHeight = desiredCharacterHeightPx / baseBodyRatio;
  const fullCellDrawWidth = fullCellDrawHeight * (frame.sw / frame.sh);

  const shouldFlip =
    facing === 'right'
      ? frame.naturalFacing === 'left'
      : frame.naturalFacing === 'right';

  const anchorDx = (frame.anchorXRatio - 0.5) * fullCellDrawWidth;
  const drawLeft = -fullCellDrawWidth / 2 - anchorDx;
  const drawTop = -frame.footYRatio * fullCellDrawHeight;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(footX, footY);
  if (shouldFlip) {
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingEnabled = false;

  // Layer 1: Shared Headless Shinigami Base Body
  ctx.drawImage(
    baseBodyImage,
    frame.sx,
    frame.sy,
    frame.sw,
    frame.sh,
    drawLeft,
    drawTop,
    fullCellDrawWidth,
    fullCellDrawHeight
  );

  // Layer 2: Modular Swapped Head anchored onto the frame's calibrated neck/face pivot
  const headSrcW =
    headImage && 'naturalWidth' in headImage
      ? headImage.naturalWidth
      : headImage
        ? headImage.width
        : 0;
  const headSrcH =
    headImage && 'naturalHeight' in headImage
      ? headImage.naturalHeight
      : headImage
        ? headImage.height
        : 0;
  const headReady = Boolean(
    headImage &&
      headSrcW > 0 &&
      headSrcH > 0 &&
      (!('complete' in headImage) || headImage.complete)
  );
  if (headImage && headReady) {
    const headAnchor = HEAD_ANCHOR_BY_FRAME[frame.index] || HEAD_ANCHOR_BY_FRAME[0];
    const cellScaleX = fullCellDrawWidth / frame.sw;
    const cellScaleY = fullCellDrawHeight / frame.sh;

    const anchorCanvasX = drawLeft + headAnchor.ax * cellScaleX;
    const anchorCanvasY = drawTop + headAnchor.ay * cellScaleY;

    const headDrawW = headSrcW * headAnchor.scale * cellScaleX;
    const headDrawH = headSrcH * headAnchor.scale * cellScaleY;
    const faceOffsetX = faceAnchorNorm[0] * headDrawW;
    const faceOffsetY = faceAnchorNorm[1] * headDrawH;

    ctx.save();
    ctx.translate(anchorCanvasX, anchorCanvasY);
    if (headAnchor.headFlipInCell) {
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      headImage,
      0,
      0,
      headSrcW,
      headSrcH,
      -faceOffsetX,
      -faceOffsetY,
      headDrawW,
      headDrawH
    );
    ctx.restore();
  }

  ctx.restore();

  if (options?.drawSlashArc && frame.index === 2) {
    drawSwordSlashWaveVfx(
      ctx,
      footX,
      footY,
      facing,
      desiredCharacterHeightPx,
      options.slashProgress ?? 0.42
    );
  }
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function waitMs(durationMs: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve(true);
    }, durationMs);

    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function tweenActorPosition(
  actor: CombatActor,
  toX: number,
  toY: number,
  durationMs: number,
  easing: (t: number) => number,
  signal?: AbortSignal,
  spawnAfterimage?: (x: number, y: number) => void
): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  const fromX = actor.x;
  const fromY = actor.y;

  if (durationMs <= 0 || (Math.abs(toX - fromX) < 0.5 && Math.abs(toY - fromY) < 0.5)) {
    actor.x = toX;
    actor.y = toY;
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const startTime = performance.now();
    let rafId = 0;
    let lastGhostAt = 0;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      signal?.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      cleanup();
      resolve(false);
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    const step = (now: number) => {
      if (signal?.aborted) {
        onAbort();
        return;
      }
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      const easedT = easing(rawT);
      actor.x = fromX + (toX - fromX) * easedT;
      actor.y = fromY + (toY - fromY) * easedT;

      if (spawnAfterimage && now - lastGhostAt >= 42 && rawT < 0.92) {
        lastGhostAt = now;
        spawnAfterimage(actor.x, actor.y);
      }

      if (rawT >= 1) {
        actor.x = toX;
        actor.y = toY;
        cleanup();
        resolve(true);
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  });
}

/**
 * Core Tactical Combat Animation Execution Pipeline:
 * - 'SWORD': Dash/Tween attacker to melee range -> play [0, 1, 2, 3] at 10-12 FPS (~95ms/frame) ->
 *   on Hit Frame 2 apply damage, spawn floating damage, trigger red Hit Flash + Knockback Shake ->
 *   tween attacker back to home tile and reset to Frame 0 (Idle).
 * - 'KIDO': Cast in place -> play [4, 5, 6, 7] at 10-12 FPS (~95ms/frame) ->
 *   on Hit Frame 6 fire purple-blue beam, apply damage, spawn floating damage, trigger red Hit Flash +
 *   Knockback Shake -> reset to Frame 0 (Idle).
 */
export async function playCombatAction(
  attacker: CombatActor,
  target: CombatActor,
  actionType: ActionType,
  damageAmount: number,
  callbacks: CombatActionCallbacks = {}
): Promise<boolean> {
  const {
    signal,
    meleeStopOffsetX = 112,
    dashInDurationMs = 190,
    dashReturnDurationMs = 210,
    onFrameChange,
    onHitImpact,
    onAfterimage,
    onKidoBeam,
    onStageLog,
  } = callbacks;

  const animKey: AnimationKey = actionType === 'SWORD' ? 'sword_slash' : 'kido_cast';
  const spec = COMBAT_ANIMATIONS[animKey];
  const originX = attacker.homeX;
  const originY = attacker.homeY;
  attacker.facing = target.x >= attacker.x ? 'right' : 'left';

  if (spec.dashToTarget) {
    onStageLog?.(`⚡ Shunpo Dash เข้าประชิดเป้าหมายเพื่อโจมตีระยะใกล้`);
    const dir = target.x >= attacker.homeX ? -1 : 1;
    const meleeX = target.x + dir * meleeStopOffsetX;
    const meleeY = target.y;
    attacker.frameIndex = 1;
    onFrameChange?.(1, spec);

    const dashed = await tweenActorPosition(
      attacker,
      meleeX,
      meleeY,
      dashInDurationMs,
      easeOutCubic,
      signal,
      (gx, gy) => {
        onAfterimage?.({
          id: `ghost_${performance.now()}_${Math.random()}`,
          x: gx,
          y: gy,
          frameIndex: attacker.frameIndex,
          alpha: 0.42,
        });
      }
    );
    if (!dashed) return false;
  } else {
    onStageLog?.(`🔮 ตั้งท่าร่ายวิถีมารจากตำแหน่งยืนเดิม (${spec.frames.join(' → ')})`);
  }

  for (const frameIndex of spec.frames) {
    if (signal?.aborted) return false;
    attacker.frameIndex = frameIndex;
    onFrameChange?.(frameIndex, spec);

    if (frameIndex === spec.hitFrame) {
      if (actionType === 'KIDO') {
        const dirSign = target.x >= attacker.x ? 1 : -1;
        onKidoBeam?.({
          id: `kido_beam_${performance.now()}`,
          startX: attacker.x + dirSign * 42,
          startY: attacker.y - 68,
          endX: target.x - dirSign * 14,
          endY: target.y - 68,
          lifeMs: 260,
          maxLifeMs: 260,
        });
      }

      target.hp = Math.max(0, target.hp - damageAmount);
      target.hitFlashTimerMs = 210;
      target.shakeTimerMs = 240;
      target.knockbackOffsetX = target.x >= attacker.x ? 18 : -18;

      onHitImpact?.({
        attacker,
        target,
        actionType,
        damageAmount,
        hitFrame: frameIndex,
        newTargetHp: target.hp,
      });

      onStageLog?.(
        `💥 Hit Frame #${frameIndex}: สร้างความเสียหาย ${damageAmount.toLocaleString()} (Target HP: ${target.hp.toLocaleString()}/${target.maxHp.toLocaleString()})`
      );
    }

    const ok = await waitMs(spec.frameDurationMs, signal);
    if (!ok) return false;
  }

  if (spec.dashToTarget) {
    const returned = await tweenActorPosition(
      attacker,
      originX,
      originY,
      dashReturnDurationMs,
      easeInOutQuad,
      signal,
      (gx, gy) => {
        onAfterimage?.({
          id: `ghost_ret_${performance.now()}_${Math.random()}`,
          x: gx,
          y: gy,
          frameIndex: 3,
          alpha: 0.3,
        });
      }
    );
    if (!returned) return false;
  }

  attacker.x = originX;
  attacker.y = originY;
  attacker.frameIndex = 0;
  onFrameChange?.(0, spec);
  onStageLog?.(`✓ จบคอมโบ กลับสู่ท่าเตรียมพร้อม (Frame 0: Idle Stance)`);

  return true;
}

// =====================================================================
// 15 CAPTAINS 5-POSE COMBAT ANIMATION SYSTEM (Idle / Basic / Skill / Bankai / Hit)
// =====================================================================

export type CaptainPoseKey = 'idle' | 'basic' | 'skill' | 'bankai' | 'hit';

export const CAPTAIN_POSE_ORDER: readonly CaptainPoseKey[] = [
  'idle',
  'basic',
  'skill',
  'bankai',
  'hit',
];

export const CAPTAIN_POSE_LABELS: Record<CaptainPoseKey, string> = {
  idle: 'ยืนเตรียมพร้อม (Idle)',
  basic: 'ฟันดาบปกติ (Basic Slash)',
  skill: 'ท่าไม้ตาย (Elemental Skill)',
  bankai: 'ปลดปล่อยสวัสดิกะ (Bankai)',
  hit: 'โดนโจมตีกระเด็น (Hit Recoil)',
};

export function getCaptainId(unit?: {
  faction?: string;
  image?: string;
  templateId?: number | string;
  id?: number | string;
  uid?: string;
} | null): number | null {
  if (!unit) return null;
  const imgMatch = typeof unit.image === 'string' ? unit.image.match(/captain_(\d+)/i) : null;
  const idMatch = String(unit.id ?? unit.uid ?? '').match(/captain_(\d+)/i);
  if (unit.faction !== 'captain' && !imgMatch && !idMatch) return null;
  const rawId = imgMatch
    ? Number(imgMatch[1])
    : idMatch
      ? Number(idMatch[1])
      : Number(unit.templateId ?? unit.id ?? 1);
  if (!Number.isFinite(rawId) || rawId < 1 || rawId > 15) return 1;
  return Math.round(rawId);
}

export function getCaptainPoseSrc(captainId: number, pose: CaptainPoseKey, stepIndex?: number): string {
  const clamped = Math.max(1, Math.min(15, Math.round(captainId || 1)));
  const padded = String(clamped).padStart(2, '0');
  if (pose === 'idle' || pose === 'hit') {
    return `/captains/captain_${padded}.png`;
  }
  if (clamped === 1 && pose === 'bankai' && stepIndex !== undefined && stepIndex >= 1 && stepIndex <= 7) {
    return `/sprites/captains/captain_01_bankai_step_${stepIndex}.png`;
  }
  return `/sprites/captains/captain_${padded}_${pose}.png`;
}

/**
 * Draws any of the 15 Captains in any of their 5 combat poses with feet locked onto (footX, footY)
 * and matching visual body height across Idle (128x128) and Action poses (256x256).
 */
export function drawCaptainPoseFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  pose: CaptainPoseKey,
  footX: number,
  footY: number,
  desiredCharacterHeightPx: number,
  facing: 'right' | 'left' = 'right',
  alpha = 1
): void {
  if (!image || !image.complete || image.naturalWidth <= 0) return;

  const isIdle = pose === 'idle';
  // Idle 128x128: body spans 0.875 of height, feet at 0.9375, faces LEFT naturally
  // Action 256x256: body spans 0.555 of height, feet at 0.867, faces RIGHT naturally
  const bodyRatio = isIdle ? 0.875 : 0.555;
  const footRatio = isIdle ? 0.9375 : 0.867;
  const drawHeight = desiredCharacterHeightPx / bodyRatio;
  const drawWidth = drawHeight * (image.naturalWidth / Math.max(1, image.naturalHeight));
  const shouldFlip = isIdle ? facing === 'right' : facing === 'left';

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(footX, footY);
  if (shouldFlip) {
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, -drawWidth / 2, -footRatio * drawHeight, drawWidth, drawHeight);
  ctx.restore();
}

