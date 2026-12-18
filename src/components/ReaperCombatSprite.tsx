import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getRarityVisual } from '../data/rarityEffects';
import { REAPER_HEAD_FACE_ANCHORS } from '../utils/spriteSheetCombat';

export type ReaperCombatAnimStage = 'idle' | 'move' | 'vfx' | 'impact' | 'return';
export type ReaperCombatActionKind = 'SWORD' | 'KIDO' | 'BUFF';

const BASIC_ATTACK_SHEET_SRC = '/sprites/attacks/asuka_basic_attack_sheet.png';
const BASIC_ATTACK_BODY_SHEET_SRC = '/sprites/attacks/basic_attack_body_sheet.png';
const BASIC_ATTACK_VFX_SHEET_SRC = '/sprites/attacks/basic_attack_vfx_sheet.png';
const BYAKURAI_SHEET_SRC = '/sprites/attacks/asuka_byakurai_sheet.png';
const BYAKURAI_BODY_SHEET_SRC = '/sprites/attacks/byakurai_body_sheet.png';
const BYAKURAI_VFX_SHEET_SRC = '/sprites/attacks/byakurai_vfx_sheet.png';
const BAKUDO1_SHEET_SRC = '/sprites/attacks/bakudo1_sheet.png';
const BAKUDO1_BODY_SHEET_SRC = '/sprites/attacks/bakudo1_body_sheet.png';
const BAKUDO1_VFX_SHEET_SRC = '/sprites/attacks/bakudo1_vfx_sheet.png';
const KAIDO_SHEET_SRC = '/sprites/attacks/kaido_sheet.png';
const KAIDO_BODY_SHEET_SRC = '/sprites/attacks/kaido_body_sheet.png?v=2';
const KAIDO_VFX_SHEET_SRC = '/sprites/attacks/kaido_vfx_sheet.png?v=2';
const SHEET_FRAME_SIZE = 512;
const BYAKURAI_FRAME_SIZE = 256;
const BAKUDO1_FRAME_W = 512;
const BAKUDO1_FRAME_H = 256;
const KAIDO_FRAME_SIZE = 256;
const SHEET_COLS = 5;

interface AttackHeadAnchor {
  ax: number;
  ay: number;
  rot: number;
  scale: number;
}

/**
 * Calibrated head face-center anchors (ax, ay), tilt angle (rad), and 128x128 head scale
 * for each active frame of the 5x5 Basic Attack sheet (512x512 per frame).
 */
const BASIC_ATTACK_HEAD_ANCHORS: Record<number, AttackHeadAnchor> = {
  0: { ax: 264, ay: 358, rot: 0, scale: 1.46 },
  5: { ax: 263, ay: 360, rot: 0, scale: 1.46 },
  6: { ax: 274, ay: 365, rot: 0.05, scale: 1.46 },
  7: { ax: 304, ay: 365, rot: 0.14, scale: 1.44 },
  8: { ax: 324, ay: 382, rot: 0.14, scale: 1.44 },
  9: { ax: 326, ay: 384, rot: 0.12, scale: 1.44 },
  10: { ax: 327, ay: 386, rot: 0.12, scale: 1.44 },
  11: { ax: 328, ay: 385, rot: 0.12, scale: 1.44 },
  12: { ax: 328, ay: 385, rot: 0.12, scale: 1.44 },
  13: { ax: 328, ay: 385, rot: 0.12, scale: 1.44 },
  14: { ax: 319, ay: 381, rot: 0.1, scale: 1.44 },
  15: { ax: 300, ay: 372, rot: 0.06, scale: 1.45 },
  16: { ax: 280, ay: 362, rot: 0.02, scale: 1.46 },
  17: { ax: 269, ay: 359, rot: 0, scale: 1.46 },
  18: { ax: 265, ay: 356, rot: 0, scale: 1.46 },
  19: { ax: 264, ay: 358, rot: 0, scale: 1.46 },
  20: { ax: 264, ay: 358, rot: 0, scale: 1.46 },
};

/**
 * Calibrated head anchor for all frames of the 5x5 Hadō #4: Byakurai sheet (256x256 per frame).
 */
const BYAKURAI_HEAD_ANCHOR: AttackHeadAnchor = {
  ax: 112,
  ay: 103,
  rot: 0,
  scale: 1.24,
};

/**
 * Calibrated head anchor for all frames of the 5x4 Bakudō #1: Sai sheet (512x256 per frame).
 */
const BAKUDO1_HEAD_ANCHOR: AttackHeadAnchor = {
  ax: 102,
  ay: 121,
  rot: 0,
  scale: 1.09,
};

/**
 * Calibrated head anchors for the 5x5 Kaidō (วิถีรักษา) healing sheet (256x256 per frame).
 * Frames 10..17 bow gently forward while channeling the emerald healing pillar.
 */
const KAIDO_HEAD_ANCHOR_UPRIGHT: AttackHeadAnchor = { ax: 127, ay: 113, rot: 0, scale: 1.15 };
const KAIDO_HEAD_ANCHOR_BOWED: AttackHeadAnchor = { ax: 128, ay: 119, rot: 0.03, scale: 1.15 };

function getKaidoHeadAnchor(frameIndex: number): AttackHeadAnchor {
  if (frameIndex >= 10 && frameIndex <= 15) {
    return KAIDO_HEAD_ANCHOR_BOWED;
  }
  return KAIDO_HEAD_ANCHOR_UPRIGHT;
}

/**
 * Active frame sequence from the 5x5 AutoSprite HD basic attack sheet (2560x2560):
 * - move   (5..8)  : wind-up crouch -> forward dash dust -> initiating blue crescent slash
 * - vfx    (9..12) : full crescent slash -> giant starburst impact -> radiating sparks
 * - impact (13..16): low-crouch follow-through -> blade settle -> rising recovery
 * - return (17..20): standing upright -> sheathing back to ready stance
 */
const BASIC_ATTACK_STAGE_FRAMES: Record<
  Exclude<ReaperCombatAnimStage, 'idle'>,
  readonly number[]
> = {
  move: [5, 6, 7, 8],
  vfx: [9, 10, 11, 12],
  impact: [13, 14, 15, 16],
  return: [17, 18, 19, 20],
};

const BASIC_ATTACK_STAGE_MS: Record<Exclude<ReaperCombatAnimStage, 'idle'>, number> = {
  move: 260,
  vfx: 260,
  impact: 240,
  return: 220,
};

/**
 * Active frame sequence from the 5x5 AutoSprite Hadō #4: Byakurai sheet (1280x1280):
 * - move   (2,4,12..15): raise hand & point fingertip -> charge crackling pale-blue orb
 * - vfx    (16..20)    : fire piercing pale-blue/white Byakurai lightning beam
 * - impact (21..24)    : sustain crackling beam while exploding on target
 * - return (4,3,2,1)   : lower arm smoothly back to ready stance
 */
const BYAKURAI_STAGE_FRAMES: Record<
  Exclude<ReaperCombatAnimStage, 'idle'>,
  readonly number[]
> = {
  move: [2, 4, 12, 13, 14, 15],
  vfx: [16, 17, 18, 19, 20],
  impact: [21, 22, 23, 24],
  return: [4, 3, 2, 1],
};

const BYAKURAI_STAGE_MS: Record<Exclude<ReaperCombatAnimStage, 'idle'>, number> = {
  move: 280,
  vfx: 300,
  impact: 340,
  return: 180,
};

/**
 * Active frame sequence from the 5x4 Bakudō #1: Sai sheet (2560x1024, 512x256 per frame):
 * - move   (2,3,5,7..11): raise palm -> charge golden spiral spiritual energy ring
 * - vfx    (12..17)     : coil figure-8 binding rope -> launch braided golden rope forward
 * - impact (18,19,18,19): full-length golden binding rope pulsing while sealing enemy
 * - return (6,4,2,0)    : lower arm smoothly back to ready stance
 */
const BAKUDO1_STAGE_FRAMES: Record<
  Exclude<ReaperCombatAnimStage, 'idle'>,
  readonly number[]
> = {
  move: [2, 3, 5, 7, 8, 9, 10, 11],
  vfx: [12, 13, 14, 15, 16, 17, 18, 19],
  impact: [19],
  return: [6, 4, 2, 0],
};

const BAKUDO1_STAGE_MS: Record<Exclude<ReaperCombatAnimStage, 'idle'>, number> = {
  move: 280,
  vfx: 300,
  impact: 340,
  return: 180,
};

/**
 * Active frame sequence from the 5x5 Kaidō (วิถีรักษา) sheet (1280x1280, 256x256 per frame):
 * - move   (1..9)  : clasp hands -> gather emerald healing orb & swirling aura
 * - vfx    (10..15): bow & channel rising emerald healing light pillar
 * - impact (16..20): peak healing radiance -> golden-mint sparkles settle
 * - return (21..24): return calmly to ready stance
 */
const KAIDO_STAGE_FRAMES: Record<
  Exclude<ReaperCombatAnimStage, 'idle'>,
  readonly number[]
> = {
  move: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  vfx: [10, 11, 12, 13, 14, 15],
  impact: [16, 17, 18, 19, 20],
  return: [21, 22, 23, 24],
};

const KAIDO_STAGE_MS: Record<Exclude<ReaperCombatAnimStage, 'idle'>, number> = {
  move: 300,
  vfx: 340,
  impact: 320,
  return: 180,
};

const cachedImageMap = new Map<string, HTMLImageElement>();

function getCachedImage(src: string): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = cachedImageMap.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    cachedImageMap.set(src, img);
  }
  return img;
}

function isImageLoaded(img: HTMLImageElement | null): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

function getReaperHeadImage(spriteKey: string): HTMLImageElement | null {
  return getCachedImage(`/sprites/reaper_heads/${spriteKey}.png`);
}

export interface ReaperCombatSpriteProps {
  unit: {
    faction?: string;
    image?: string;
    templateId?: number | string;
    id?: number | string;
    name?: string;
    rarity?: string;
    hp?: number;
    isMasked?: boolean;
    maskTurnsLeft?: number;
  };
  facing?: 'right' | 'left';
  animStage?: ReaperCombatAnimStage;
  isActiveActor?: boolean;
  actionKind?: ReaperCombatActionKind;
  isByakurai?: boolean;
  isBakudo1?: boolean;
  isKaidoHeal?: boolean;
  isTakingHit?: boolean;
  isKneelingKo?: boolean;
  hollowComboStep?: 1 | 2 | 3 | 4 | 5 | 6 | null;
  speedFactor?: number;
  maskTransformStep?: 1 | 2 | 3 | 4 | 5 | null;
  maskShardProgress?: number;
  className?: string;
}

function resolveReaperSpriteKey(unit?: {
  image?: string;
  templateId?: number | string;
  id?: number | string;
} | null): string {
  const imgMatch =
    typeof unit?.image === 'string' ? unit.image.match(/reaper_(\d+)\.png/i) : null;
  let reaperId = imgMatch
    ? Number(imgMatch[1])
    : Number(unit?.templateId ?? unit?.id ?? 1);
  if (!Number.isFinite(reaperId) || reaperId < 1 || reaperId > 50) {
    reaperId = 1;
  }
  return `reaper_${String(Math.round(reaperId)).padStart(2, '0')}`;
}

/**
 * Combat sprite renderer for all 50 Soul Reapers using the 3 aligned 50-type sprite sheets:
 * - Normal (unarmed) for Kido casting (`reaper_normal`)
 * - Armed (unique Zanpakuto/weapon per Reaper) for Idle & Sword attacks (`reaper_armed`)
 * - Hollow Mask (`reaper_masked`) & Masked-Armed (`reaper_masked_armed`) preserving original weapon
 * - 3-step Hollow Mask summoning animation:
 *   Step 1: Hand grabbing face while holding original weapon
 *   Step 2: Half-face mask fragments + bone shards snapping in + sword lightning
 *   Step 3: Standing with original weapon + complete Hollow Mask
 */
export function ReaperCombatSprite({
  unit,
  facing = 'right',
  animStage = 'idle',
  isActiveActor = false,
  actionKind = 'SWORD',
  isByakurai = false,
  isBakudo1 = false,
  isKaidoHeal = false,
  isTakingHit = false,
  isKneelingKo = false,
  hollowComboStep = null,
  speedFactor = 1,
  maskTransformStep = null,
  maskShardProgress = 0,
  className = '',
}: ReaperCombatSpriteProps) {
  const spriteKey = useMemo(() => resolveReaperSpriteKey(unit), [unit]);
  // Always composite the unit's own original head/hair (/sprites/reaper_heads/${spriteKey}.png)
  // so every Soul Reaper (including reaper_01) keeps their exact pre-attack face during every skill animation.
  const needsHeadSwap = true;
  const rarityVis = useMemo(() => getRarityVisual(unit?.rarity), [unit?.rarity]);
  const attackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hollowComboCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const checkBasicReady = () => {
    if (!needsHeadSwap) {
      return isImageLoaded(getCachedImage(BASIC_ATTACK_SHEET_SRC));
    }
    return (
      isImageLoaded(getCachedImage(BASIC_ATTACK_BODY_SHEET_SRC)) &&
      isImageLoaded(getCachedImage(BASIC_ATTACK_VFX_SHEET_SRC)) &&
      isImageLoaded(getReaperHeadImage(spriteKey))
    );
  };

  const checkByakuraiReady = () => {
    if (!needsHeadSwap) {
      return isImageLoaded(getCachedImage(BYAKURAI_SHEET_SRC));
    }
    return (
      isImageLoaded(getCachedImage(BYAKURAI_BODY_SHEET_SRC)) &&
      isImageLoaded(getCachedImage(BYAKURAI_VFX_SHEET_SRC)) &&
      isImageLoaded(getReaperHeadImage(spriteKey))
    );
  };

  const checkBakudo1Ready = () =>
    isImageLoaded(getCachedImage(BYAKURAI_BODY_SHEET_SRC)) &&
    isImageLoaded(getReaperHeadImage(spriteKey));

  const checkKaidoReady = () => {
    if (!needsHeadSwap) {
      return isImageLoaded(getCachedImage(KAIDO_SHEET_SRC));
    }
    return (
      isImageLoaded(getCachedImage(KAIDO_BODY_SHEET_SRC)) &&
      isImageLoaded(getCachedImage(KAIDO_VFX_SHEET_SRC)) &&
      isImageLoaded(getReaperHeadImage(spriteKey))
    );
  };

  const [sheetReady, setSheetReady] = useState<boolean>(checkBasicReady);
  const [byakuraiReady, setByakuraiReady] = useState<boolean>(checkByakuraiReady);
  const [, setBakudo1LoadTick] = useState<number>(0);
  const bakudo1Ready = checkBakudo1Ready();
  const kaidoReady = checkKaidoReady();

  useEffect(() => {
    setSheetReady(checkBasicReady());
    const imgs = needsHeadSwap
      ? [
          getCachedImage(BASIC_ATTACK_BODY_SHEET_SRC),
          getCachedImage(BASIC_ATTACK_VFX_SHEET_SRC),
          getReaperHeadImage(spriteKey),
        ]
      : [getCachedImage(BASIC_ATTACK_SHEET_SRC)];

    const handleLoad = () => {
      if (imgs.every((img) => isImageLoaded(img))) {
        setSheetReady(true);
      }
    };
    imgs.forEach((img) => {
      if (img && !isImageLoaded(img)) img.addEventListener('load', handleLoad);
    });
    return () => {
      imgs.forEach((img) => {
        if (img) img.removeEventListener('load', handleLoad);
      });
    };
  }, [spriteKey, needsHeadSwap]);

  useEffect(() => {
    setByakuraiReady(checkByakuraiReady());
    const imgs = needsHeadSwap
      ? [
          getCachedImage(BYAKURAI_BODY_SHEET_SRC),
          getCachedImage(BYAKURAI_VFX_SHEET_SRC),
          getReaperHeadImage(spriteKey),
        ]
      : [getCachedImage(BYAKURAI_SHEET_SRC)];

    const handleLoad = () => {
      if (imgs.every((img) => isImageLoaded(img))) {
        setByakuraiReady(true);
      }
    };
    imgs.forEach((img) => {
      if (img && !isImageLoaded(img)) img.addEventListener('load', handleLoad);
    });
    return () => {
      imgs.forEach((img) => {
        if (img) img.removeEventListener('load', handleLoad);
      });
    };
  }, [spriteKey, needsHeadSwap]);

  useEffect(() => {
    const imgs = [
      getCachedImage(BYAKURAI_BODY_SHEET_SRC),
      getReaperHeadImage(spriteKey),
    ];

    const handleLoad = () => {
      if (imgs.every((img) => isImageLoaded(img))) {
        setBakudo1LoadTick((n) => n + 1);
      }
    };
    imgs.forEach((img) => {
      if (img && !isImageLoaded(img)) img.addEventListener('load', handleLoad);
    });
    return () => {
      imgs.forEach((img) => {
        if (img) img.removeEventListener('load', handleLoad);
      });
    };
  }, [spriteKey]);

  useEffect(() => {
    const imgs = needsHeadSwap
      ? [
          getCachedImage(KAIDO_BODY_SHEET_SRC),
          getCachedImage(KAIDO_VFX_SHEET_SRC),
          getReaperHeadImage(spriteKey),
        ]
      : [getCachedImage(KAIDO_SHEET_SRC)];

    const handleLoad = () => {
      if (imgs.every((img) => isImageLoaded(img))) {
        setBakudo1LoadTick((n) => n + 1);
      }
    };
    imgs.forEach((img) => {
      if (img && !isImageLoaded(img)) img.addEventListener('load', handleLoad);
    });
    return () => {
      imgs.forEach((img) => {
        if (img) img.removeEventListener('load', handleLoad);
      });
    };
  }, [spriteKey, needsHeadSwap]);

  const isMaskedActive = Boolean(
    maskTransformStep === 5 ||
      (maskTransformStep === null &&
        unit?.isMasked &&
        (unit?.maskTurnsLeft ?? 1) > 0)
  );

  const isSwordPose = Boolean(
    maskTransformStep === null &&
      isActiveActor &&
      animStage !== 'idle' &&
      actionKind === 'SWORD'
  );
  const isBasicAttackSheetActive = Boolean(
    isSwordPose && !isMaskedActive && sheetReady
  );
  const isByakuraiSheetActive = Boolean(
    maskTransformStep === null &&
      isActiveActor &&
      animStage !== 'idle' &&
      actionKind === 'KIDO' &&
      isByakurai &&
      !isMaskedActive &&
      byakuraiReady
  );
  const isBakudo1SheetActive = Boolean(
    maskTransformStep === null &&
      isActiveActor &&
      animStage !== 'idle' &&
      actionKind === 'KIDO' &&
      isBakudo1 &&
      !isMaskedActive &&
      bakudo1Ready
  );
  const isKaidoSheetActive = Boolean(
    maskTransformStep === null &&
      isActiveActor &&
      animStage !== 'idle' &&
      actionKind === 'KIDO' &&
      isKaidoHeal &&
      !isMaskedActive &&
      kaidoReady
  );
  const activeSheetMode: 'basic' | 'byakurai' | 'bakudo1' | 'kaido' | null = isBasicAttackSheetActive
    ? 'basic'
    : isByakuraiSheetActive
      ? 'byakurai'
      : isBakudo1SheetActive
        ? 'bakudo1'
        : isKaidoSheetActive
          ? 'kaido'
          : null;
  const isHollowComboCanvasActive = Boolean(
    hollowComboStep !== null && isMaskedActive && maskTransformStep === null
  );

  // 60fps Canvas Renderer for the 6-Frame Hollow Masked 2-Hit Melee Combo:
  // 1: Wind-up Crouch + Red Lightning | 2: High-Speed Dash + Red Blur | 3: Ascending Slash (HIT 1)
  // 4: Mid-Air 360° Spin + Wind Rings | 5: Cross-Downward Finisher (HIT 2) | 6: Guard Recovery + Dust
  useEffect(() => {
    if (!isHollowComboCanvasActive || hollowComboStep === null) return undefined;
    const canvas = hollowComboCanvasRef.current;
    const maskedImg = getCachedImage(`/sprites/reaper_masked_armed/${spriteKey}.png`);
    if (!canvas || !maskedImg) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const CW = 380;
    const CH = 240;
    const FOOT_X = 110;
    const FOOT_Y = 208;
    const SPRITE_SIZE = 160;
    const stepDurMs: Record<number, number> = {
      1: 320,
      2: 280,
      3: 340,
      4: 260,
      5: 420,
      6: 300,
    };
    const dur = Math.max(80, Math.round((stepDurMs[hollowComboStep] || 300) * speedFactor));

    let rafId = 0;
    let startTs = 0;

    const drawDustCloud = (x: number, y: number, scale: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#e7dcc8';
      const puffs = [
        [0, 0, 14],
        [-14, -4, 10],
        [14, 2, 11],
        [-24, 3, 7],
        [-6, -10, 9],
      ];
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(x + px * scale, y + py * scale, pr * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawLightningBolt = (pts: number[][], outerColor: string, innerColor: string, width: number) => {
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
      ctx.shadowColor = outerColor;
      ctx.shadowBlur = 9;
      ctx.strokeStyle = outerColor;
      ctx.lineWidth = width;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = innerColor;
      ctx.lineWidth = Math.max(1.4, width * 0.44);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.restore();
    };

    // Draws a razor-sharp tapered crescent slash (pointed ends, zero blunt round caps)
    // layered with Crimson Outer Glow -> Pitch-Black Hollow Edge -> Sharp Crimson/White Core
    const drawTaperedHollowCrescent = (
      cx: number,
      cy: number,
      radius: number,
      maxThick: number,
      startAng: number,
      endAng: number
    ) => {
      const steps = 22;
      const buildCrescentPath = (thickScale: number) => {
        const outerPts: [number, number][] = [];
        const innerPts: [number, number][] = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const ang = startAng + (endAng - startAng) * t;
          const taper = Math.sin(t * Math.PI);
          const halfW = maxThick * 0.5 * taper * thickScale;
          outerPts.push([cx + Math.cos(ang) * (radius + halfW), cy + Math.sin(ang) * (radius + halfW)]);
          innerPts.push([cx + Math.cos(ang) * (radius - halfW * 1.35), cy + Math.sin(ang) * (radius - halfW * 1.35)]);
        }
        ctx.beginPath();
        outerPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        for (let i = innerPts.length - 1; i >= 0; i--) {
          ctx.lineTo(innerPts[i][0], innerPts[i][1]);
        }
        ctx.closePath();
      };

      ctx.save();
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#ef4444';
      buildCrescentPath(1.0);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#09020a';
      buildCrescentPath(0.68);
      ctx.fill();

      ctx.shadowColor = '#fb7185';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#fff1f2';
      buildCrescentPath(0.36);
      ctx.fill();
      ctx.restore();
    };

    const drawHollowSlashBolts = (baseX: number, baseY: number, scale: number) => {
      drawLightningBolt(
        [
          [baseX - 10 * scale, baseY - 46 * scale],
          [baseX + 18 * scale, baseY - 62 * scale],
          [baseX + 8 * scale, baseY - 78 * scale],
          [baseX + 42 * scale, baseY - 94 * scale],
        ],
        '#ef4444',
        '#09020a',
        4.6
      );
      drawLightningBolt(
        [
          [baseX + 18 * scale, baseY - 6 * scale],
          [baseX + 46 * scale, baseY - 18 * scale],
          [baseX + 38 * scale, baseY - 4 * scale],
          [baseX + 70 * scale, baseY - 16 * scale],
        ],
        '#f43f5e',
        '#09020a',
        4.2
      );
      drawLightningBolt(
        [
          [baseX + 6 * scale, baseY + 34 * scale],
          [baseX + 32 * scale, baseY + 46 * scale],
          [baseX + 24 * scale, baseY + 60 * scale],
          [baseX + 54 * scale, baseY + 72 * scale],
        ],
        '#ef4444',
        '#09020a',
        4.4
      );
    };

    const drawSpritePose = (
      dx: number,
      dy: number,
      rotDeg: number,
      sx: number,
      sy: number,
      alpha = 1,
      tintRed = false
    ) => {
      if (!isImageLoaded(maskedImg)) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(FOOT_X + dx, FOOT_Y + dy);
      if (rotDeg !== 0) ctx.rotate((rotDeg * Math.PI) / 180);
      ctx.scale(sx, sy);
      if (tintRed) {
        ctx.filter = 'sepia(1) hue-rotate(-50deg) saturate(4) brightness(1.1)';
      }
      ctx.drawImage(maskedImg, -SPRITE_SIZE * 0.43, -SPRITE_SIZE * 0.865, SPRITE_SIZE, SPRITE_SIZE);
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      if (startTs === 0) startTs = now;
      const p = Math.min(1, Math.max(0, (now - startTs) / dur));
      ctx.clearRect(0, 0, CW, CH);

      if (hollowComboStep === 1) {
        // FRAME 1: Wind-up Stance — low crouch + tan dust behind + crackling dark-red lightning
        const crouchDepth = 0.85 - 0.04 * Math.sin(p * Math.PI);
        drawDustCloud(FOOT_X - 42, FOOT_Y - 6, 1.1 + p * 0.25, 0.72);
        drawSpritePose(-4, 4, -8, 1.09, crouchDepth, 1);
        drawLightningBolt(
          [
            [FOOT_X - 38, FOOT_Y - 64],
            [FOOT_X - 58, FOOT_Y - 82],
            [FOOT_X - 48, FOOT_Y - 94],
            [FOOT_X - 70, FOOT_Y - 114],
          ],
          '#e11d48',
          '#18040b',
          4.2
        );
        drawLightningBolt(
          [
            [FOOT_X + 28, FOOT_Y - 54],
            [FOOT_X + 52, FOOT_Y - 70],
            [FOOT_X + 44, FOOT_Y - 84],
            [FOOT_X + 68, FOOT_Y - 102],
          ],
          '#ef4444',
          '#ffffff',
          3.6
        );
        drawLightningBolt(
          [
            [FOOT_X - 18, FOOT_Y - 22],
            [FOOT_X - 44, FOOT_Y - 14],
            [FOOT_X - 34, FOOT_Y - 4],
          ],
          '#ef4444',
          '#18040b',
          3.2
        );
      } else if (hollowComboStep === 2) {
        // FRAME 2: High-Speed Dash — deep forward lunge + black-and-red lightning speed streaks + afterimages
        ctx.save();
        for (let i = 0; i < 5; i++) {
          const ly = FOOT_Y - 32 - i * 19;
          const len = 105 + (i % 2) * 35;
          const grad = ctx.createLinearGradient(FOOT_X - len, ly, FOOT_X + 18, ly);
          grad.addColorStop(0, 'rgba(225, 29, 72, 0)');
          grad.addColorStop(0.65, 'rgba(239, 68, 68, 0.86)');
          grad.addColorStop(1, 'rgba(9, 2, 10, 0.95)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = i % 2 === 0 ? 5.5 : 3.2;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(FOOT_X - len, ly);
          ctx.lineTo(FOOT_X + 16, ly);
          ctx.stroke();
        }
        ctx.restore();
        drawDustCloud(FOOT_X - 48, FOOT_Y - 4, 1.0, 0.68);
        drawSpritePose(-26, -2, 22, 1.12, 0.92, 0.34, true);
        drawSpritePose(-12, -2, 22, 1.12, 0.92, 0.55, true);
        drawSpritePose(6, -2, 22, 1.12, 0.92, 1);
        drawLightningBolt(
          [
            [FOOT_X - 64, FOOT_Y - 76],
            [FOOT_X - 28, FOOT_Y - 84],
            [FOOT_X - 38, FOOT_Y - 68],
            [FOOT_X + 4, FOOT_Y - 74],
          ],
          '#ef4444',
          '#09020a',
          3.8
        );
      } else if (hollowComboStep === 3) {
        // FRAME 3: First Slash (Ascending Strike) — upward lunge + sharp tapered crimson-black crescent + red-black lightning
        const sweep = Math.min(1, p * 1.45);
        drawDustCloud(FOOT_X - 30, FOOT_Y - 3, 0.85, 0.52);
        drawSpritePose(10, -6 + (1 - sweep) * 10, -14, 1.06, 1.02, 1);

        drawTaperedHollowCrescent(
          FOOT_X + 24,
          FOOT_Y - 64,
          76,
          18,
          0.92,
          0.92 - 2.1 * sweep
        );
        drawHollowSlashBolts(FOOT_X + 68, FOOT_Y - 62, 0.9 * Math.max(0.4, sweep));
      } else if (hollowComboStep === 4) {
        // FRAME 4: Combo Spin Transition — mid-air 360° spinning tuck + swirling red-black lightning rings
        const spinPhase = Math.cos(p * Math.PI * 2);
        const sxSign = Math.abs(spinPhase) < 0.25 ? (spinPhase >= 0 ? 0.25 : -0.25) : spinPhase;
        const hopY = -22 * Math.sin(p * Math.PI);
        drawSpritePose(0, hopY, (p - 0.5) * 28, sxSign * 1.04, 0.94, 1);

        ctx.save();
        ctx.translate(FOOT_X + 4, FOOT_Y - 62 + hopY);
        ctx.rotate(-0.18 + p * 0.45);
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 70, 22, 0, 0.2, Math.PI * 1.65);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#09020a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 70, 22, 0, 0.2, Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      } else if (hollowComboStep === 5) {
        // FRAME 5: Second Slash (Finishing Cut) — matches 1st strike's sharp tapered crescent power + downward black-red lightning burst
        const strike = Math.min(1, p * 1.5);
        drawDustCloud(FOOT_X - 42, FOOT_Y - 4, 1.25, 0.78);
        drawSpritePose(18, 6, 18, 1.08, 0.94, 1);

        // Sharp downward-sweeping black-and-red tapered crescent (same power & style as 1st strike)
        drawTaperedHollowCrescent(
          FOOT_X + 34,
          FOOT_Y - 60,
          84,
          21,
          -1.02,
          -1.02 + 2.15 * strike
        );
        // Secondary cross-cut tapered slash + crackling black-and-red Hollow lightning arcs
        drawTaperedHollowCrescent(
          FOOT_X + 42,
          FOOT_Y - 62,
          68,
          14,
          0.88,
          0.88 - 1.85 * strike
        );
        drawHollowSlashBolts(FOOT_X + 76, FOOT_Y - 60, 1.08 * Math.max(0.45, strike));
      } else if (hollowComboStep === 6) {
        // FRAME 6: Follow-through / Guard Recovery — low guard stance + dissipating smoke clouds
        drawDustCloud(FOOT_X - 46, FOOT_Y - 5, 1.2 + p * 0.3, Math.max(0.15, 0.72 * (1 - p * 0.6)));
        drawDustCloud(FOOT_X + 30, FOOT_Y - 3, 0.8, Math.max(0.1, 0.45 * (1 - p * 0.7)));
        drawSpritePose(-4, 6, -4, 1.03, 0.93, 1);
      }

      if (p < 1) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onImgLoad = () => {
      rafId = requestAnimationFrame(renderFrame);
    };
    if (!isImageLoaded(maskedImg)) {
      maskedImg.addEventListener('load', onImgLoad);
    }
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      maskedImg.removeEventListener('load', onImgLoad);
    };
  }, [isHollowComboCanvasActive, hollowComboStep, spriteKey, speedFactor]);
  const isSwordDashStep = Boolean(isSwordPose && animStage === 'move');
  const isSwordSlashStep = Boolean(
    isSwordPose && (animStage === 'vfx' || animStage === 'impact')
  );

  // Smooth requestAnimationFrame playback for 5x5 AutoSprite HD Basic Attack & Hadō #4: Byakurai sheets
  // For reaper_02..reaper_50, composites the headless body + character's own head/hair + foreground VFX.
  useEffect(() => {
    if (!activeSheetMode || animStage === 'idle') return undefined;
    const canvas = attackCanvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const isByak = activeSheetMode === 'byakurai';
    const isBak1 = activeSheetMode === 'bakudo1';
    const isKaido = activeSheetMode === 'kaido';
    if (isBak1) {
      // Crisp 512x512 (2x HD) Finger-Pointing Kido Stance for Bakudō #1: Sai
      // Uses BYAKURAI_BODY_SHEET_SRC (pointing finger) + character's own HD head + crisp golden casting seal at fingertip.
      // The single continuous braided golden rope is emitted directly from this exact fingertip (left: 92%, top: 53%) in TacticalCombatArena.
      const pointBody = getCachedImage(BYAKURAI_BODY_SHEET_SRC);
      const headImg = getReaperHeadImage(spriteKey);
      if (!isImageLoaded(pointBody) || !isImageLoaded(headImg)) return undefined;

      const CW = 512;
      const CH = 512;
      const stageFrames = BYAKURAI_STAGE_FRAMES[animStage];
      const baseMs = BAKUDO1_STAGE_MS[animStage];
      const durationMs = Math.max(80, Math.round(baseMs * speedFactor));
      const faceAnchor = REAPER_HEAD_FACE_ANCHORS[spriteKey] || [0.446, 0.396];
      let rafId = 0;
      let startTime = 0;

      const renderBakudo1 = (now: number) => {
        if (startTime === 0) startTime = now;
        const elapsed = now - startTime;
        const t = Math.min(0.9999, Math.max(0, elapsed / durationMs));
        const framePos = Math.min(
          stageFrames.length - 1,
          Math.floor(t * stageFrames.length)
        );
        const frameIndex = stageFrames[framePos];
        const col = frameIndex % SHEET_COLS;
        const row = Math.floor(frameIndex / SHEET_COLS);
        const sx = col * BYAKURAI_FRAME_SIZE;
        const sy = row * BYAKURAI_FRAME_SIZE;
        const phase = elapsed * 0.015;

        ctx.clearRect(0, 0, CW, CH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // 1. Draw finger-pointing Kido body at 2x HD resolution
        ctx.drawImage(
          pointBody,
          sx,
          sy,
          BYAKURAI_FRAME_SIZE,
          BYAKURAI_FRAME_SIZE,
          0,
          0,
          CW,
          CH
        );

        // 2. Draw character's own HD head & hair at calibrated 2x Byakurai anchor
        const anchor = BYAKURAI_HEAD_ANCHOR;
        const dw = headImg.naturalWidth * anchor.scale * 2;
        const dh = headImg.naturalHeight * anchor.scale * 2;
        ctx.save();
        ctx.translate(anchor.ax * 2, anchor.ay * 2);
        ctx.scale(-1, 1);
        ctx.drawImage(headImg, -faceAnchor[0] * dw, -faceAnchor[1] * dh, dw, dh);
        ctx.restore();

        // 3. Draw crisp golden Kido casting ring + diamond star right at the pointing fingertip (aligns with left: 92%, top: 53%)
        const tipX = 386;
        const tipY = 266;
        const ringAlpha =
          animStage === 'return' ? Math.max(0, 1 - t) : Math.min(1, t * 2.5 + 0.45);
        const ringR =
          animStage === 'move' ? 14 + t * 22 : 34 + Math.sin(phase * 1.8) * 4;

        ctx.save();
        ctx.globalAlpha = ringAlpha;
        ctx.translate(tipX, tipY);
        ctx.rotate(phase * 0.8);
        ctx.strokeStyle = '#facc15';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR * 0.68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bright golden star core at fingertip
        const sr = animStage === 'move' ? 10 + t * 8 : 16;
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath();
        ctx.moveTo(0, -sr);
        ctx.lineTo(sr * 0.35, -sr * 0.35);
        ctx.lineTo(sr, 0);
        ctx.lineTo(sr * 0.35, sr * 0.35);
        ctx.lineTo(0, sr);
        ctx.lineTo(-sr * 0.35, sr * 0.35);
        ctx.lineTo(-sr, 0);
        ctx.lineTo(-sr * 0.35, -sr * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (elapsed < durationMs) {
          rafId = requestAnimationFrame(renderBakudo1);
        }
      };

      renderBakudo1(performance.now());
      return () => cancelAnimationFrame(rafId);
    }

    const bodySheet = needsHeadSwap
      ? getCachedImage(
          isKaido
            ? KAIDO_BODY_SHEET_SRC
            : isBak1
              ? BAKUDO1_BODY_SHEET_SRC
              : isByak
                ? BYAKURAI_BODY_SHEET_SRC
                : BASIC_ATTACK_BODY_SHEET_SRC
        )
      : getCachedImage(
          isKaido
            ? KAIDO_SHEET_SRC
            : isBak1
              ? BAKUDO1_SHEET_SRC
              : isByak
                ? BYAKURAI_SHEET_SRC
                : BASIC_ATTACK_SHEET_SRC
        );
    const vfxSheet = needsHeadSwap
      ? getCachedImage(
          isKaido
            ? KAIDO_VFX_SHEET_SRC
            : isBak1
              ? BAKUDO1_VFX_SHEET_SRC
              : isByak
                ? BYAKURAI_VFX_SHEET_SRC
                : BASIC_ATTACK_VFX_SHEET_SRC
        )
      : null;
    const headImg = needsHeadSwap ? getReaperHeadImage(spriteKey) : null;

    if (!isImageLoaded(bodySheet)) return undefined;
    if (needsHeadSwap && (!isImageLoaded(headImg) || !isImageLoaded(vfxSheet))) return undefined;

    const frameW = isBak1
      ? BAKUDO1_FRAME_W
      : isKaido
        ? KAIDO_FRAME_SIZE
        : isByak
          ? BYAKURAI_FRAME_SIZE
          : SHEET_FRAME_SIZE;
    const frameH = isBak1
      ? BAKUDO1_FRAME_H
      : isKaido
        ? KAIDO_FRAME_SIZE
        : isByak
          ? BYAKURAI_FRAME_SIZE
          : SHEET_FRAME_SIZE;
    const stageFrames = isKaido
      ? KAIDO_STAGE_FRAMES[animStage]
      : isBak1
        ? BAKUDO1_STAGE_FRAMES[animStage]
        : isByak
          ? BYAKURAI_STAGE_FRAMES[animStage]
          : BASIC_ATTACK_STAGE_FRAMES[animStage];
    const baseMs = isKaido
      ? KAIDO_STAGE_MS[animStage]
      : isBak1
        ? BAKUDO1_STAGE_MS[animStage]
        : isByak
          ? BYAKURAI_STAGE_MS[animStage]
          : BASIC_ATTACK_STAGE_MS[animStage];
    const durationMs = Math.max(80, Math.round(baseMs * speedFactor));
    const faceAnchor = REAPER_HEAD_FACE_ANCHORS[spriteKey] || [0.446, 0.396];
    let rafId = 0;
    let startTime = 0;
    let lastFrameIdx = -1;

    const drawFrame = (frameIndex: number) => {
      if (frameIndex === lastFrameIdx) return;
      lastFrameIdx = frameIndex;
      const col = frameIndex % SHEET_COLS;
      const row = Math.floor(frameIndex / SHEET_COLS);
      const sx = col * frameW;
      const sy = row * frameH;

      ctx.clearRect(0, 0, frameW, frameH);
      // 1. Draw body (or full Asuka sheet if reaper_01)
      ctx.drawImage(bodySheet, sx, sy, frameW, frameH, 0, 0, frameW, frameH);

      // 2. For all other Soul Reapers (reaper_02..reaper_50), swap in their own face & hair + foreground VFX
      if (needsHeadSwap && headImg && vfxSheet) {
        const anchor = isKaido
          ? getKaidoHeadAnchor(frameIndex)
          : isBak1
            ? BAKUDO1_HEAD_ANCHOR
            : isByak
              ? BYAKURAI_HEAD_ANCHOR
              : BASIC_ATTACK_HEAD_ANCHORS[frameIndex] || BASIC_ATTACK_HEAD_ANCHORS[0];
        const dw = headImg.naturalWidth * anchor.scale;
        const dh = headImg.naturalHeight * anchor.scale;

        ctx.save();
        ctx.translate(anchor.ax, anchor.ay);
        if (anchor.rot !== 0) {
          ctx.rotate(anchor.rot);
        }
        // reaper_heads naturally face left; flip horizontally to face right inside the attack sheet
        ctx.scale(-1, 1);
        ctx.drawImage(headImg, -faceAnchor[0] * dw, -faceAnchor[1] * dh, dw, dh);
        ctx.restore();

        // 3. Draw foreground slash / sparks / lightning / golden rope VFX on top of head
        ctx.drawImage(vfxSheet, sx, sy, frameW, frameH, 0, 0, frameW, frameH);
      }

      // 4. Softly feather the right edge of Byakurai firing frames (16..24) or Bakudō #1 full rope (19) in a SINGLE destination-in pass
      if ((isByak && frameIndex >= 16) || (isBak1 && frameIndex === 19)) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        const fadeWidth = isBak1 ? 48 : 38;
        const fadeGrad = ctx.createLinearGradient(0, 0, frameW, 0);
        const fadeStartStop = (frameW - fadeWidth) / frameW;
        fadeGrad.addColorStop(0, 'rgba(255,255,255,1)');
        fadeGrad.addColorStop(fadeStartStop, 'rgba(255,255,255,1)');
        fadeGrad.addColorStop(fadeStartStop + (1 - fadeStartStop) * 0.65, 'rgba(255,255,255,0.65)');
        fadeGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = fadeGrad;
        ctx.fillRect(0, 0, frameW, frameH);
        ctx.restore();
      }
    };

    // Draw first frame immediately so there is zero blank frame on stage change
    drawFrame(stageFrames[0]);

    const tick = (now: number) => {
      if (startTime === 0) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(0.9999, Math.max(0, elapsed / durationMs));
      const framePos = Math.min(
        stageFrames.length - 1,
        Math.floor(progress * stageFrames.length)
      );
      drawFrame(stageFrames[framePos]);
      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeSheetMode, animStage, speedFactor, spriteKey, needsHeadSwap]);

  // Always keep sword-holding sprites throughout the entire combat scene (5-step Hollow Mask + 6-frame Masked 2-Hit Combo + Armed/Dash/Slash)
  // Never alpha-blend two different poses on top of each other (prevents floating ghost double-head).
  let spriteSrc = `/sprites/reaper_armed/${spriteKey}.png`;
  if (maskTransformStep === 1) {
    // Step 1: Prepare (armed ready stance holding unique Zanpakutō)
    spriteSrc = `/sprites/reaper_armed/${spriteKey}.png`;
  } else if (maskTransformStep === 2 || maskTransformStep === 3) {
    // Step 2: First Touch, Step 3: Half Mask
    spriteSrc = `/sprites/reaper_half_mask/${spriteKey}.png`;
  } else if (maskTransformStep === 4) {
    // Step 4: Spreading — crisp solid swap from half-mask -> full-mask right at the peak energy flash (zero ghosting)
    spriteSrc =
      maskShardProgress >= 0.45
        ? `/sprites/reaper_masked_armed/${spriteKey}.png`
        : `/sprites/reaper_half_mask/${spriteKey}.png`;
  } else if (hollowComboStep !== null && isMaskedActive) {
    // 6-Frame Hollow Masked 2-Hit Melee Combo:
    // 1: Wind-up crouch | 2: High-Speed Dash | 3: Ascending Slash 1 | 4: Combo Spin | 5: Cross-Downward Slash 2 | 6: Guard Recovery
    if (hollowComboStep === 2 || hollowComboStep === 4) {
      spriteSrc = `/sprites/reaper_masked_dash/${spriteKey}.png`;
    } else if (hollowComboStep === 3 || hollowComboStep === 5) {
      spriteSrc = `/sprites/reaper_masked_slash/${spriteKey}.png`;
    } else {
      spriteSrc = `/sprites/reaper_masked_armed/${spriteKey}.png`;
    }
  } else if (isMaskedActive) {
    if (isSwordDashStep) {
      spriteSrc = `/sprites/reaper_masked_dash/${spriteKey}.png`;
    } else if (isSwordSlashStep) {
      spriteSrc = `/sprites/reaper_masked_slash/${spriteKey}.png`;
    } else {
      spriteSrc = `/sprites/reaper_masked_armed/${spriteKey}.png`;
    }
  } else if (isSwordDashStep) {
    spriteSrc = `/sprites/reaper_dash/${spriteKey}.png`;
  } else if (isSwordSlashStep) {
    spriteSrc = `/sprites/reaper_slash/${spriteKey}.png`;
  }

  // Keep body scale/position rock-steady during 5-step Mask Summoning and 6-frame Hollow Canvas Combo
  let poseMotionClass = '';
  if (maskTransformStep === null && !isHollowComboCanvasActive && isActiveActor && !activeSheetMode) {
    if (actionKind === 'SWORD') {
      if (animStage === 'move') poseMotionClass = 'translate-x-1 scale-[1.03]';
      else if (animStage === 'vfx') poseMotionClass = 'translate-x-2 scale-[1.06]';
      else if (animStage === 'impact') poseMotionClass = 'translate-x-1 scale-[1.03]';
    } else {
      if (animStage === 'move') poseMotionClass = '-translate-y-0.5 scale-[1.02]';
      else if (animStage === 'vfx' || animStage === 'impact') poseMotionClass = 'translate-x-1 scale-[1.05]';
    }
  }

  const p = Math.max(0, Math.min(1, maskShardProgress));
  const showKidoSeal = Boolean(
    maskTransformStep === null &&
      isActiveActor &&
      actionKind === 'KIDO' &&
      !isByakuraiSheetActive &&
      !isBakudo1SheetActive &&
      !isKaidoSheetActive &&
      (animStage === 'move' || animStage === 'vfx')
  );

  return (
    <div
      className={`relative w-full h-full select-none overflow-visible ${
        facing === 'left' ? '-scale-x-100' : ''
      } ${className}`}
    >
      {/* Subtle Rarity Glow Backdrop */}
      {rarityVis.hasGlow && (
        <div
          style={{
            background: rarityVis.isRainbow
              ? 'radial-gradient(circle, rgba(244,114,182,0.52) 0%, rgba(34,211,238,0.34) 50%, transparent 82%)'
              : `radial-gradient(circle, ${rarityVis.auraColor}48 0%, transparent 74%)`,
          }}
          className="absolute left-[44%] top-[54%] w-[115%] h-[115%] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none animate-pulse"
        />
      )}

      {/* Grounded 2.5D Contact Shadow & Perspective Dojo Cast Shadow under feet */}
      <div
        aria-hidden="true"
        className="absolute pointer-events-none"
        style={{
          left: '43%',
          top: '86.5%',
          width: '44%',
          height: '12%',
          transform: 'translate(-50%, -50%)',
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(5,3,10,0.86) 0%, rgba(10,6,18,0.52) 48%, transparent 78%)',
          filter: 'blur(2px)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute pointer-events-none"
        style={{
          left: '37%',
          top: '87%',
          width: '56%',
          height: '15%',
          transform: 'translate(-50%, -50%) skewX(-16deg)',
          background:
            'radial-gradient(ellipse at 54% 50%, rgba(4,2,8,0.54) 0%, rgba(8,4,14,0.22) 55%, transparent 80%)',
          filter: 'blur(4px)',
        }}
      />

      {/* Main Aligned Chibi Soul Reaper Sprite OR Smooth 5x5 AutoSprite Canvas / 6-Frame Hollow Combo Canvas */}
      <div
        className={`relative w-full h-full ${
          activeSheetMode || isHollowComboCanvasActive
            ? ''
            : `transition-transform duration-150 ease-out ${poseMotionClass}`
        }`}
      >
        {isHollowComboCanvasActive ? (
          <canvas
            ref={hollowComboCanvasRef}
            width={380}
            height={240}
            aria-label={unit?.name || spriteKey}
            style={{
              position: 'absolute',
              left: '-26%',
              top: '-43.5%',
              width: '237.5%',
              height: '150%',
              maxWidth: 'none',
              imageRendering: 'auto',
            }}
            className="pointer-events-none select-none z-30"
          />
        ) : activeSheetMode ? (
          <canvas
            key={activeSheetMode}
            ref={attackCanvasRef}
            width={
              activeSheetMode === 'bakudo1'
                ? 512
                : activeSheetMode === 'kaido'
                  ? KAIDO_FRAME_SIZE
                  : activeSheetMode === 'byakurai'
                    ? BYAKURAI_FRAME_SIZE
                    : SHEET_FRAME_SIZE
            }
            height={
              activeSheetMode === 'bakudo1'
                ? 512
                : activeSheetMode === 'kaido'
                  ? KAIDO_FRAME_SIZE
                  : activeSheetMode === 'byakurai'
                    ? BYAKURAI_FRAME_SIZE
                    : SHEET_FRAME_SIZE
            }
            aria-label={unit?.name || spriteKey}
            style={
              activeSheetMode === 'kaido'
                ? {
                    position: 'absolute',
                    left: '-19%',
                    top: '-17.3%',
                    width: '123%',
                    height: '123%',
                    maxWidth: 'none',
                    imageRendering: 'auto',
                    filter:
                      'contrast(1.05) saturate(1.08) drop-shadow(0 1px 2px rgba(10,6,14,0.92)) drop-shadow(0 0 12px rgba(52,211,153,0.62)) drop-shadow(-3px 6px 10px rgba(0,0,0,0.78))',
                  }
                : activeSheetMode === 'bakudo1'
                  ? {
                      position: 'absolute',
                      left: '4.5%',
                      top: '-7.3%',
                      width: '116%',
                      height: '116%',
                      maxWidth: 'none',
                      imageRendering: 'auto',
                      filter:
                        'contrast(1.06) saturate(1.08) drop-shadow(0 1px 2px rgba(10,6,14,0.92)) drop-shadow(0 0 10px rgba(250,204,21,0.5))',
                    }
                  : activeSheetMode === 'byakurai'
                    ? {
                        position: 'absolute',
                        left: '4.5%',
                        top: '-7.3%',
                        width: '116%',
                        height: '116%',
                        maxWidth: 'none',
                        imageRendering: 'auto',
                        filter:
                          'contrast(1.05) saturate(1.08) drop-shadow(0 1px 2px rgba(10,6,14,0.92)) drop-shadow(0 0 10px rgba(125,211,252,0.55)) drop-shadow(-3px 6px 10px rgba(0,0,0,0.78))',
                      }
                    : {
                        position: 'absolute',
                        left: '-61.8%',
                        top: '-110.4%',
                        width: '215%',
                        height: '215%',
                        maxWidth: 'none',
                        imageRendering: 'auto',
                        filter:
                          'contrast(1.05) saturate(1.08) drop-shadow(0 1px 2px rgba(10,6,14,0.92)) drop-shadow(-3px 6px 10px rgba(0,0,0,0.78))',
                      }
            }
            className="pointer-events-none select-none"
          />
        ) : (
          <img
            src={spriteSrc}
            alt={unit?.name || spriteKey}
            referrerPolicy="no-referrer"
            style={{
              imageRendering: 'auto',
              filter:
                maskTransformStep === 2
                  ? 'contrast(1.06) saturate(1.08) drop-shadow(0 1px 2px rgba(10,4,16,0.95)) drop-shadow(0 0 10px rgba(192,132,252,0.82)) drop-shadow(-3px 7px 11px rgba(0,0,0,0.85))'
                  : maskTransformStep === 3 || maskTransformStep === 4
                    ? 'contrast(1.06) saturate(1.08) drop-shadow(0 1px 2px rgba(10,4,16,0.95)) drop-shadow(0 0 11px rgba(147,51,234,0.78)) drop-shadow(-3px 7px 11px rgba(0,0,0,0.85))'
                    : isMaskedActive
                      ? 'contrast(1.05) saturate(1.06) drop-shadow(0 1px 2px rgba(10,4,12,0.94)) drop-shadow(0 0 10px rgba(225,29,72,0.68)) drop-shadow(-3px 6px 10px rgba(0,0,0,0.85))'
                      : rarityVis.hasGlow
                        ? `contrast(1.04) saturate(1.04) drop-shadow(0 1px 2px rgba(10,6,14,0.92)) ${rarityVis.avatarShadow}`
                        : 'contrast(1.04) saturate(1.05) drop-shadow(0 1px 2px rgba(10,6,14,0.94)) drop-shadow(1px -1px 3px rgba(251,191,36,0.18)) drop-shadow(-3px 7px 11px rgba(0,0,0,0.82))',
            }}
            className={`w-full h-full object-contain pointer-events-none select-none ${
              animStage === 'idle' && maskTransformStep === null ? 'animate-char-idle-bob' : ''
            }`}
          />
        )}
      </div>

      {/* 5-Step Hollow Mask Summoning VFX: focused tightly around the head & mask so transition feels seamless */}
      {maskTransformStep !== null && maskTransformStep >= 2 && (
        <svg
          viewBox="0 0 160 160"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none z-30"
          aria-hidden="true"
        >
          {/* STEP 2: FIRST TOUCH — Crisp white-violet starburst flash right on the face touch point */}
          {maskTransformStep === 2 && (
            <g style={{ filter: 'drop-shadow(0 0 9px rgba(192,132,252,0.98))' }}>
              <circle cx="74" cy="56" r="16" fill="rgba(192,132,252,0.44)" />
              <polygon
                points="74,28 78,51 102,56 78,61 74,84 70,61 46,56 70,51"
                fill="#d8b4fe"
                opacity="0.95"
              />
              <polygon
                points="74,38 77,53 92,56 77,59 74,74 71,59 56,56 71,53"
                fill="#ffffff"
              />
            </g>
          )}

          {/* STEP 3: HALF MASK — Tight dark-purple Reiatsu wisps clinging to the forming half-mask edge */}
          {maskTransformStep === 3 && (
            <g
              className="animate-hollow-lightning"
              style={{ filter: 'drop-shadow(0 0 7px rgba(147,51,234,0.95))' }}
            >
              <path
                d="M 80 44 Q 92 38, 98 28 M 84 56 Q 98 54, 106 46 M 80 68 Q 92 72, 98 80"
                fill="none"
                stroke="#9333ea"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M 80 44 Q 92 38, 98 28 M 84 56 Q 98 54, 106 46 M 80 68 Q 92 72, 98 80"
                fill="none"
                stroke="#09020f"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* STEP 4: SPREADING — Tight swirling violet-white energy sealing across the head & mask */}
          {maskTransformStep === 4 && (
            <g
              className="animate-hollow-lightning"
              style={{
                opacity: 0.72 + 0.28 * Math.sin(p * Math.PI),
                filter: 'drop-shadow(0 0 9px rgba(168,85,247,0.98))',
              }}
            >
              {/* Brief bright sealing flash right at the p=0.45 mask-lock moment */}
              {p >= 0.32 && p <= 0.62 && (
                <circle
                  cx="72"
                  cy="56"
                  r={18 + Math.sin(((p - 0.32) / 0.3) * Math.PI) * 10}
                  fill="rgba(233, 213, 255, 0.52)"
                />
              )}
              <path
                d="M 46 58 C 44 38, 62 28, 84 32 C 100 36, 104 56, 94 72 C 84 82, 62 82, 50 72"
                fill="none"
                stroke="#a855f7"
                strokeWidth="3.2"
                strokeDasharray="18 10"
                strokeLinecap="round"
              />
              <path
                d="M 64 40 L 74 32 L 72 24 M 84 52 L 96 46 L 94 38 M 54 62 L 42 56 L 44 48"
                fill="none"
                stroke="#e9d5ff"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* STEP 5: FULL MASK — Crisp red lightning spark confirming mask lock */}
          {maskTransformStep === 5 && (
            <g
              className="animate-hollow-lightning"
              style={{ filter: 'drop-shadow(0 0 7px rgba(239,68,68,0.95))' }}
            >
              <path
                d="M 86 44 L 96 38 L 93 32 M 88 64 L 98 68 L 95 75"
                fill="none"
                stroke="#ef4444"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 86 44 L 96 38 L 93 32 M 88 64 L 98 68 L 95 75"
                fill="none"
                stroke="#fecdd3"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}
        </svg>
      )}

      {/* Kido Magic Casting Circle VFX when casting Skill */}
      {showKidoSeal && (
        <svg
          viewBox="0 0 160 160"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none z-30"
          aria-hidden="true"
        >
          <circle
            cx="104"
            cy="92"
            r="16"
            fill={isMaskedActive ? 'rgba(225,29,72,0.22)' : 'rgba(168,85,247,0.24)'}
            stroke={isMaskedActive ? '#fb7185' : '#d8b4fe'}
            strokeWidth="2"
            strokeDasharray="5 3"
            className="animate-spin"
            style={{ transformOrigin: '104px 92px' }}
          />
          <circle
            cx="104"
            cy="92"
            r="7"
            fill={isMaskedActive ? '#f43f5e' : '#e879f9'}
            style={{
              filter: isMaskedActive
                ? 'drop-shadow(0 0 10px #e11d48)'
                : 'drop-shadow(0 0 10px #c084fc)',
            }}
          />
        </svg>
      )}

      {/* Hit / Damaged Impact Sparks & Foot Skid Dust when struck by enemy */}
      {isTakingHit && (
        <svg
          viewBox="0 0 160 160"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none z-40"
          aria-hidden="true"
        >
          <g style={{ filter: 'drop-shadow(0 0 8px rgba(244,63,94,0.95))' }}>
            <circle cx="82" cy="84" r="22" fill="rgba(244,63,94,0.28)" />
            <polygon
              points="82,48 89,76 118,84 89,92 82,120 75,92 46,84 75,76"
              fill="#fb7185"
              opacity="0.92"
            />
            <polygon
              points="82,60 86,79 106,84 86,89 82,108 78,89 58,84 78,79"
              fill="#ffffff"
            />
            <path
              d="M 52 54 L 34 38 M 106 52 L 126 36 M 56 112 L 38 128 M 108 112 L 124 126"
              stroke="#fde047"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          {/* Skid dust puffs behind feet */}
          <ellipse cx="42" cy="138" rx="14" ry="5" fill="rgba(226,232,240,0.45)" />
          <ellipse cx="28" cy="134" rx="9" ry="4" fill="rgba(226,232,240,0.32)" />
        </svg>
      )}

      {/* KO Kneeling Ground Dust & Exhausted Spirit Wisps when HP reaches 0 */}
      {isKneelingKo && (
        <svg
          viewBox="0 0 160 160"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none z-35"
          aria-hidden="true"
        >
          <ellipse cx="70" cy="142" rx="34" ry="8" fill="rgba(244,63,94,0.24)" />
          <ellipse cx="44" cy="140" rx="13" ry="5" fill="rgba(226,232,240,0.38)" />
          <ellipse cx="96" cy="140" rx="13" ry="5" fill="rgba(226,232,240,0.38)" />
          <path
            d="M 48 64 Q 42 52, 50 42 M 94 58 Q 102 46, 94 36"
            fill="none"
            stroke="#fda4af"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.82"
          />
        </svg>
      )}
    </div>
  );
}
