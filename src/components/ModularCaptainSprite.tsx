import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getRarityVisual } from '../data/rarityEffects';
import { getCaptainId, getCaptainPoseSrc } from '../utils/spriteSheetCombat';
import type { CaptainPoseKey } from '../utils/spriteSheetCombat';
import { CharacterAvatar } from './CharacterAvatar';

interface CaptainBankai24GridConfig {
  releaseSrc: string;
  attackSrc: string;
  endSrc: string;
  topPct: number;
  attackCols?: number;
  attackCellW?: number;
  attackCellH?: number;
  rangedAttackPoseMap?: ReadonlyArray<number>;
}

const CAPTAIN_BANKAI_24_GRIDS: Readonly<Record<number, CaptainBankai24GridConfig>> = {
  1: {
    releaseSrc: '/sprites/attacks/captain_01_bankai_24_norm_grid.png?v=7',
    attackSrc: '/sprites/attacks/captain_01_bankai_attack_24_norm_grid.png?v=11',
    endSrc: '/sprites/attacks/captain_01_bankai_end_24_norm_grid.png?v=7',
    topPct: -77.4,
    attackCols: 3,
    attackCellW: 1280,
    attackCellH: 480,
  },
  2: {
    releaseSrc: '/sprites/attacks/captain_02_bankai_24_norm_grid.png?v=6',
    attackSrc: '/sprites/attacks/captain_02_bankai_attack_24_norm_grid.png?v=6',
    endSrc: '/sprites/attacks/captain_02_bankai_end_24_norm_grid.png?v=6',
    topPct: -83.2,
  },
};

const CAPTAIN_01_IDLE_8_GRID_SRC = '/sprites/attacks/captain_01_idle_8_norm_grid.png?v=1';
const CAPTAIN_01_IDLE_8_COLS = 4;
const CAPTAIN_01_IDLE_8_COUNT = 8;
const CAPTAIN_01_MASK_24_GRID_SRC = '/sprites/attacks/captain_01_mask_24_norm_grid.png?v=4';
const CAPTAIN_01_MASK_END_24_GRID_SRC = '/sprites/attacks/captain_01_mask_end_24_norm_grid.png?v=2';
const CAPTAIN_01_MASK_ATTACK_24_GRID_SRC = '/sprites/attacks/captain_01_mask_cero_beam_24_norm_grid.png?v=1';
const CAPTAIN_01_MASK_CERO_24_GRID_SRC = '/sprites/attacks/captain_01_mask_cero_24_norm_grid.png?v=4';
const CAPTAIN_01_MASK_CERO_COLS = 3;
const CAPTAIN_01_MASK_CERO_CELL_W = 1280;
const CAPTAIN_01_MASK_CERO_CELL_H = 480;
const CAPTAIN_01_BANKAI_24_COLS = 6;
const CAPTAIN_01_BANKAI_24_CELL = 480;
const CAPTAIN_01_BANKAI_24_COUNT = 24;
const captainBankai24GridCache = new Map<string, HTMLImageElement>();

function getCaptainBankai24GridImage(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !src) return null;
  const cached = captainBankai24GridCache.get(src);
  if (cached) return cached;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  img.decode?.().catch(() => {});
  captainBankai24GridCache.set(src, img);
  return img;
}

interface CaptainShikai30GridConfig {
  src: string;
  climaxStart: number;
  climaxEnd: number;
  baseTopPct: number;
}

const CAPTAIN_SHIKAI_30_GRIDS: Readonly<Record<number, CaptainShikai30GridConfig>> = {
  1: {
    src: '/sprites/attacks/captain_01_shikai_30_hd_grid.png?v=4',
    climaxStart: 25,
    climaxEnd: 27,
    baseTopPct: -38,
  },
  2: {
    src: '/sprites/attacks/captain_02_shikai_30_hd_grid.png',
    climaxStart: 22,
    climaxEnd: 23,
    baseTopPct: -26,
  },
};
const CAPTAIN_SHIKAI_30_COLS = 6;
const CAPTAIN_SHIKAI_30_CELL = 400;
const CAPTAIN_SHIKAI_30_COUNT = 30;
const captainShikai30GridCache = new Map<string, HTMLImageElement>();

function getCaptainShikai30GridImage(captainId: number): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const cfg = CAPTAIN_SHIKAI_30_GRIDS[captainId];
  if (!cfg) return null;
  const cached = captainShikai30GridCache.get(cfg.src);
  if (cached) return cached;
  const img = new Image();
  img.decoding = 'async';
  img.src = cfg.src;
  img.decode?.().catch(() => {});
  captainShikai30GridCache.set(cfg.src, img);
  return img;
}

interface NativeCaptain24GridConfig {
  src: string;
  cols: number;
  cellSize: number;
  frameCount: number;
  sizePct: number;
  leftPct: number;
  topPct: number;
}

const DEFAULT_CAPTAIN_24_LAYOUT = {
  cols: 6,
  cellSize: 200,
  frameCount: 24,
  sizePct: 124,
  leftPct: -12,
  topPct: -10.5,
};

const NATIVE_CAPTAIN_24_HD_GRIDS: Readonly<Record<number, NativeCaptain24GridConfig>> = {
  1: {
    src: '/sprites/attacks/captain_01_basic_24_native_hd_grid.png',
    cols: 6,
    cellSize: 416,
    frameCount: 24,
    sizePct: 108,
    leftPct: -4,
    topPct: -5.2,
  },
};
const CAPTAIN_BASIC_24_HD_BODY_GRID_SRC = '/sprites/attacks/captain_basic_24_hd_body_grid.png';
const CAPTAIN_BASIC_24_GRID_COLS = 6;
const CAPTAIN_BASIC_24_CELL = 200;
const CAPTAIN_BASIC_24_COUNT = 24;
const CAPTAIN_HEAD_SIZE = 220;
const CAPTAIN_HEAD_ANCHOR_X = 110 / CAPTAIN_HEAD_SIZE;
const CAPTAIN_HEAD_ANCHOR_Y = 168 / CAPTAIN_HEAD_SIZE;

// Per-frame neck anchor (in 200x200 HD cell coordinates), head rotation (deg), scale, and alpha for Captains #2-#15
const CAPTAIN_BASIC_24_HEAD_RIG: ReadonlyArray<{
  nx: number;
  ny: number;
  rot: number;
  scale: number;
  alpha: number;
}> = [
  { nx: 97, ny: 96, rot: 0, scale: 1.0, alpha: 1.0 },    // F1: Idle ready
  { nx: 108, ny: 101, rot: 0, scale: 1.0, alpha: 1.0 },  // F2: Hand on hilt
  { nx: 114, ny: 112, rot: 6, scale: 0.98, alpha: 1.0 }, // F3: Crouch spark
  { nx: 114, ny: 114, rot: 6, scale: 0.98, alpha: 1.0 }, // F4: Purple reiatsu charge
  { nx: 128, ny: 108, rot: 14, scale: 0.98, alpha: 1.0 },// F5: Dash forward
  { nx: 134, ny: 108, rot: 14, scale: 0.98, alpha: 0.85 },// F6: Shunpo speed blur
  { nx: 100, ny: 100, rot: 0, scale: 0, alpha: 0 },      // F7: Pure warp portal (no head)
  { nx: 106, ny: 98, rot: 4, scale: 0.98, alpha: 1.0 },  // F8: Reappear in purple aura
  { nx: 108, ny: 99, rot: 4, scale: 0.98, alpha: 1.0 },  // F9: High jump raise
  { nx: 104, ny: 106, rot: 6, scale: 0.98, alpha: 1.0 }, // F10: Slash windup
  { nx: 96, ny: 116, rot: 8, scale: 0.98, alpha: 1.0 },  // F11: Heavy overhead slash (HIT 1)
  { nx: 98, ny: 114, rot: 6, scale: 0.98, alpha: 1.0 },  // F12: Follow-through stance
  { nx: 96, ny: 104, rot: -4, scale: 0.98, alpha: 1.0 }, // F13: Spin windup
  { nx: 104, ny: 106, rot: 4, scale: 0.98, alpha: 1.0 }, // F14: Horizontal crescent (HIT 2)
  { nx: 112, ny: 117, rot: 8, scale: 0.98, alpha: 1.0 }, // F15: Low crouch recovery
  { nx: 82, ny: 104, rot: -10, scale: 0.98, alpha: 1.0 },// F16: Upward crescent (HIT 3)
  { nx: 112, ny: 98, rot: 142, scale: 0.96, alpha: 1.0 },// F17: Mid-air somersault flip
  { nx: 108, ny: 122, rot: 10, scale: 0.98, alpha: 1.0 },// F18: Low crouch dust landing
  { nx: 108, ny: 122, rot: 10, scale: 0.98, alpha: 1.0 },// F19: Rising from crouch
  { nx: 108, ny: 104, rot: 4, scale: 0.98, alpha: 1.0 }, // F20: Purple sword flick
  { nx: 106, ny: 100, rot: 0, scale: 1.0, alpha: 1.0 },  // F21: Step back to guard
  { nx: 106, ny: 100, rot: 0, scale: 1.0, alpha: 1.0 },  // F22: Sheathing sword
  { nx: 106, ny: 100, rot: 0, scale: 1.0, alpha: 1.0 },  // F23: Purple sheathe glint
  { nx: 104, ny: 98, rot: 0, scale: 1.0, alpha: 1.0 },   // F24: Idle finish
];

const nativeCaptain24GridCache = new Map<string, HTMLImageElement>();
let captainBasic24HdBodyGridImg: HTMLImageElement | null = null;
const captainHeadImgCache = new Map<string, HTMLImageElement>();

function getNativeCaptain24HdGridImage(captainId: number): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const cfg = NATIVE_CAPTAIN_24_HD_GRIDS[captainId];
  if (!cfg) return null;
  const cached = nativeCaptain24GridCache.get(cfg.src);
  if (cached) return cached;
  const img = new Image();
  img.decoding = 'async';
  img.src = cfg.src;
  img.decode?.().catch(() => {});
  nativeCaptain24GridCache.set(cfg.src, img);
  return img;
}

function getCaptainBasic24HdBodyGridImage(): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (captainBasic24HdBodyGridImg) return captainBasic24HdBodyGridImg;
  const img = new Image();
  img.src = CAPTAIN_BASIC_24_HD_BODY_GRID_SRC;
  captainBasic24HdBodyGridImg = img;
  return img;
}

function getCaptainHeadImage(captainId: number): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const safeId = Math.max(1, Math.min(15, captainId));
  const src = `/sprites/captain_heads/captain_head_${String(safeId).padStart(2, '0')}.png?v=2`;
  const cached = captainHeadImgCache.get(src);
  if (cached) return cached;
  const img = new Image();
  img.src = src;
  captainHeadImgCache.set(src, img);
  return img;
}

const preloadedCaptainSrcs = new Set<string>();
const captainArmedImgCache = new Map<string, HTMLImageElement>();

function getCaptainArmedImage(captainId: number): HTMLImageElement | null {
  if (typeof Image === 'undefined' || captainId < 1 || captainId > 15) return null;
  const src = `/sprites/captain_armed/captain_${String(captainId).padStart(2, '0')}.png`;
  const cached = captainArmedImgCache.get(src);
  if (cached) return cached;
  const img = new Image();
  img.src = src;
  captainArmedImgCache.set(src, img);
  return img;
}

function preloadCaptainPoses(captainId: number): void {
  if (typeof Image === 'undefined') return;
  const list = captainId === 1
    ? (['basic', 'skill', 'bankai', 'bankai_step_1', 'bankai_step_2', 'bankai_step_3', 'bankai_step_4', 'bankai_step_5', 'bankai_step_6', 'bankai_step_7'] as const)
    : (['basic', 'skill', 'bankai'] as const);

  list.forEach((poseOrStep) => {
    let src = '';
    if (poseOrStep.startsWith('bankai_step_') && captainId === 1) {
      const stepNum = Number(poseOrStep.replace('bankai_step_', ''));
      src = getCaptainPoseSrc(1, 'bankai', stepNum);
    } else {
      src = getCaptainPoseSrc(captainId, poseOrStep as CaptainPoseKey);
    }
    if (preloadedCaptainSrcs.has(src)) return;
    preloadedCaptainSrcs.add(src);
    const img = new Image();
    img.src = src;
  });
}

export interface ModularCaptainSpriteProps {
  unit: {
    faction?: string;
    image?: string;
    templateId?: number | string;
    id?: number | string;
    name?: string;
    rarity?: string;
    hp?: number;
    bankaiTurnsLeft?: number;
    equippedMask?: unknown;
    isMasked?: boolean;
    equippedWeapon?: unknown;
  };
  facing?: 'right' | 'left';
  poseOverride?: CaptainPoseKey | null;
  bankaiStepOverride?: number | null;
  bankaiAttackStep?: number | null;
  bankaiEndStep?: number | null;
  mask24Step?: number | null;
  maskEnd24Step?: number | null;
  maskAttack24Step?: number | null;
  maskCero24Step?: number | null;
  basicComboStep?: number | null;
  shikaiComboStep?: number | null;
  speedFactor?: number;
  animStage?: 'idle' | 'move' | 'vfx' | 'impact' | 'return';
  isActiveActor?: boolean;
  isTakingHit?: boolean;
  actionType?: string | null;
  alpha?: number;
  animated?: boolean;
}

function resolveCaptainCombatPose({
  poseOverride,
  animStage = 'idle',
  isActiveActor = false,
  actionType = null,
  bankaiTurnsLeft = 0,
}: {
  poseOverride?: CaptainPoseKey | null;
  animStage?: 'idle' | 'move' | 'vfx' | 'impact' | 'return';
  isActiveActor?: boolean;
  isTakingHit?: boolean;
  actionType?: string | null;
  bankaiTurnsLeft?: number;
}): CaptainPoseKey {
  if (poseOverride && poseOverride !== 'hit') return poseOverride;
  if (!isActiveActor || animStage === 'idle') return 'idle';

  const isBankaiMove =
    actionType === 'bankai' ||
    actionType === 'ultimate' ||
    actionType === 'forbiddenChant' ||
    actionType === 'releaseChant';

  if (animStage === 'move') {
    if (isBankaiMove || bankaiTurnsLeft > 0) return 'bankai';
    return actionType === 'skill' ? 'skill' : 'basic';
  }

  if (animStage === 'vfx' || animStage === 'impact') {
    if (isBankaiMove || bankaiTurnsLeft > 0) return 'bankai';
    if (actionType === 'skill') return 'skill';
    return 'basic';
  }

  return bankaiTurnsLeft > 0 ? 'bankai' : 'basic';
}

export function ModularCaptainSprite({
  unit,
  facing = 'right',
  poseOverride = null,
  bankaiStepOverride = null,
  bankaiAttackStep = null,
  bankaiEndStep = null,
  mask24Step = null,
  maskEnd24Step = null,
  maskAttack24Step = null,
  maskCero24Step = null,
  basicComboStep = null,
  shikaiComboStep = null,
  speedFactor: _speedFactor = 1,
  animStage = 'idle',
  isActiveActor = false,
  isTakingHit = false,
  actionType = null,
  alpha = 1,
  animated = true,
}: ModularCaptainSpriteProps) {
  const captainId = useMemo(() => getCaptainId(unit) ?? 1, [unit]);
  const rarityVis = useMemo(() => getRarityVisual(unit?.rarity), [unit?.rarity]);
  const [bankaiStep, setBankaiStep] = useState<number>(1);
  const [maskLoopStep, setMaskLoopStep] = useState<number>(20);
  const [idle8Step, setIdle8Step] = useState<number>(1);
  const comboCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    preloadCaptainPoses(captainId);
    getCaptainArmedImage(captainId);
    const bankaiCfg = CAPTAIN_BANKAI_24_GRIDS[captainId];
    if (bankaiCfg) {
      getCaptainBankai24GridImage(bankaiCfg.releaseSrc);
      getCaptainBankai24GridImage(bankaiCfg.attackSrc);
      getCaptainBankai24GridImage(bankaiCfg.endSrc);
    }
    if (captainId === 1) {
      getCaptainBankai24GridImage(CAPTAIN_01_IDLE_8_GRID_SRC);
      getCaptainBankai24GridImage(CAPTAIN_01_MASK_24_GRID_SRC);
      getCaptainBankai24GridImage(CAPTAIN_01_MASK_END_24_GRID_SRC);
      getCaptainBankai24GridImage(CAPTAIN_01_MASK_ATTACK_24_GRID_SRC);
      getCaptainBankai24GridImage(CAPTAIN_01_MASK_CERO_24_GRID_SRC);
    }
    if (CAPTAIN_SHIKAI_30_GRIDS[captainId]) {
      getCaptainShikai30GridImage(captainId);
    }
    if (NATIVE_CAPTAIN_24_HD_GRIDS[captainId]) {
      getNativeCaptain24HdGridImage(captainId);
    } else {
      getCaptainBasic24HdBodyGridImage();
      getCaptainHeadImage(captainId);
    }
  }, [captainId]);

  const shikaiCfg = CAPTAIN_SHIKAI_30_GRIDS[captainId];
  const isShikaiComboActive =
    Boolean(shikaiCfg) &&
    shikaiComboStep !== null &&
    shikaiComboStep >= 1 &&
    shikaiComboStep <= CAPTAIN_SHIKAI_30_COUNT;

  const isBasicComboActive =
    !isShikaiComboActive &&
    basicComboStep !== null &&
    basicComboStep >= 1 &&
    basicComboStep <= CAPTAIN_BASIC_24_COUNT;

  // Captain 30-Frame 6x5 Shikai HD Renderer (Captain #1, #2, ...)
  useEffect(() => {
    if (!isShikaiComboActive || shikaiComboStep === null) return undefined;
    const canvas = comboCanvasRef.current;
    const gridImg = getCaptainShikai30GridImage(captainId);
    if (!canvas || !gridImg) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const frameIdx = Math.max(0, Math.min(CAPTAIN_SHIKAI_30_COUNT - 1, Math.round(shikaiComboStep) - 1));
    const gridCol = frameIdx % CAPTAIN_SHIKAI_30_COLS;
    const gridRow = Math.floor(frameIdx / CAPTAIN_SHIKAI_30_COLS);

    const drawShikaiFrame = () => {
      if (!gridImg.complete || gridImg.naturalWidth === 0) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      if (facing === 'left') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        gridImg,
        gridCol * CAPTAIN_SHIKAI_30_CELL,
        gridRow * CAPTAIN_SHIKAI_30_CELL,
        CAPTAIN_SHIKAI_30_CELL,
        CAPTAIN_SHIKAI_30_CELL,
        0,
        0,
        canvas.width,
        canvas.height
      );
      ctx.restore();
    };

    drawShikaiFrame();
    if (!gridImg.complete) {
      gridImg.addEventListener('load', drawShikaiFrame);
      return () => gridImg.removeEventListener('load', drawShikaiFrame);
    }
    return undefined;
  }, [isShikaiComboActive, shikaiComboStep, facing, captainId]);

  // True 6x4 HD 24-Frame Captain Basic Attack Renderer:
  // - Captains with dedicated native 24-frame HD sheets render directly (100% untouched original art)
  // - Other Captains render surgical headless 200x200 HD body + each Captain's matching HD head
  useEffect(() => {
    if (!isBasicComboActive || basicComboStep === null) return undefined;
    const canvas = comboCanvasRef.current;
    const nativeCfg = NATIVE_CAPTAIN_24_HD_GRIDS[captainId];
    const hasNativeSheet = Boolean(nativeCfg);
    const bodyImg = hasNativeSheet
      ? getNativeCaptain24HdGridImage(captainId)
      : getCaptainBasic24HdBodyGridImage();
    const headImg = hasNativeSheet ? null : getCaptainHeadImage(captainId);
    if (!canvas || !bodyImg) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const rawStepIdx = Math.max(0, Math.min(CAPTAIN_BASIC_24_COUNT - 1, Math.round(basicComboStep) - 1));
    const gridCols = nativeCfg ? nativeCfg.cols : CAPTAIN_BASIC_24_GRID_COLS;
    const cellSize = nativeCfg ? nativeCfg.cellSize : CAPTAIN_BASIC_24_CELL;
    const frameCount = nativeCfg ? nativeCfg.frameCount : CAPTAIN_BASIC_24_COUNT;
    const frameIdx =
      frameCount === CAPTAIN_BASIC_24_COUNT
        ? rawStepIdx
        : Math.min(frameCount - 1, Math.floor((rawStepIdx / CAPTAIN_BASIC_24_COUNT) * frameCount));
    const gridCol = frameIdx % gridCols;
    const gridRow = Math.floor(frameIdx / gridCols);
    const rig = CAPTAIN_BASIC_24_HEAD_RIG[rawStepIdx] || CAPTAIN_BASIC_24_HEAD_RIG[0];
    const scaleToCanvas = canvas.width / CAPTAIN_BASIC_24_CELL;

    const drawFrame = () => {
      if (!bodyImg.complete || bodyImg.naturalWidth === 0) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      if (facing === 'left') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }

      // 1) Crisp native HD grid frame (6x4 or 4x4 -> 512x512 HiDPI)
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        bodyImg,
        gridCol * cellSize,
        gridRow * cellSize,
        cellSize,
        cellSize,
        0,
        0,
        canvas.width,
        canvas.height
      );

      // 2) For Captains without a dedicated native sheet yet, composite each Captain's matching HD head
      if (!hasNativeSheet && rig.scale > 0 && headImg && headImg.complete && headImg.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = rig.alpha;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.translate(rig.nx * scaleToCanvas, rig.ny * scaleToCanvas);
        if (rig.rot !== 0) {
          ctx.rotate((rig.rot * Math.PI) / 180);
        }
        const drawSize = canvas.width * 0.74 * rig.scale;
        ctx.drawImage(
          headImg,
          -CAPTAIN_HEAD_ANCHOR_X * drawSize,
          -CAPTAIN_HEAD_ANCHOR_Y * drawSize,
          drawSize,
          drawSize
        );
        ctx.restore();
      }

      ctx.restore();
    };

    drawFrame();
    const cleanups: Array<() => void> = [];
    if (!bodyImg.complete) {
      bodyImg.addEventListener('load', drawFrame);
      cleanups.push(() => bodyImg.removeEventListener('load', drawFrame));
    }
    if (headImg && !headImg.complete) {
      headImg.addEventListener('load', drawFrame);
      cleanups.push(() => headImg.removeEventListener('load', drawFrame));
    }
    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [isBasicComboActive, basicComboStep, facing, captainId]);

  const activePose = resolveCaptainCombatPose({
    poseOverride,
    animStage,
    isActiveActor,
    isTakingHit,
    actionType,
    bankaiTurnsLeft: Number(unit?.bankaiTurnsLeft ?? 0),
  });

  // Captain 24-Frame Bankai (Captain #1 & Captain #2):
  // - During Bankai cast: bankaiStepOverride drives frames 1..24
  // - During 3-Turn Sustained Awakening (idle with bankaiTurnsLeft > 0): ping-pong loops frames 22..24
  //   so the Captain stays locked in two-handed ready-sword stance while the Spirit & flames animate
  const capBankaiCfg = CAPTAIN_BANKAI_24_GRIDS[captainId];
  const hasCapBankai24 = Boolean(capBankaiCfg);

  const isCap1BankaiEndActive =
    hasCapBankai24 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    bankaiEndStep !== null &&
    bankaiEndStep >= 1 &&
    bankaiEndStep <= CAPTAIN_01_BANKAI_24_COUNT;

  const isCap1BankaiAttackActive =
    hasCapBankai24 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1BankaiEndActive &&
    bankaiAttackStep !== null &&
    bankaiAttackStep >= 1 &&
    bankaiAttackStep <= CAPTAIN_01_BANKAI_24_COUNT;

  const isCap1BankaiRelease =
    hasCapBankai24 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1BankaiEndActive &&
    !isCap1BankaiAttackActive &&
    bankaiStepOverride !== null &&
    bankaiStepOverride >= 1 &&
    bankaiStepOverride <= CAPTAIN_01_BANKAI_24_COUNT;

  const isCap1BankaiSustainedLoop =
    hasCapBankai24 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1BankaiEndActive &&
    !isCap1BankaiAttackActive &&
    !isCap1BankaiRelease &&
    activePose === 'idle' &&
    Number(unit?.bankaiTurnsLeft ?? 0) > 0;

  const isCap1Bankai24Active =
    isCap1BankaiEndActive || isCap1BankaiAttackActive || isCap1BankaiRelease || isCap1BankaiSustainedLoop;

  // Captain #1 24-Frame Native HD Hollow Mask End (F01..F24) + Cero Blast + Sword Attack + Mask Release + Sustained Loop (F20..F24)
  const isCap1MaskEnd =
    captainId === 1 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1Bankai24Active &&
    maskEnd24Step !== null &&
    maskEnd24Step >= 1 &&
    maskEnd24Step <= CAPTAIN_01_BANKAI_24_COUNT;

  const isCap1MaskCero =
    captainId === 1 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1Bankai24Active &&
    !isCap1MaskEnd &&
    maskCero24Step !== null &&
    maskCero24Step >= 1 &&
    maskCero24Step <= CAPTAIN_01_BANKAI_24_COUNT;

  const isCap1MaskAttack =
    captainId === 1 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1Bankai24Active &&
    !isCap1MaskEnd &&
    !isCap1MaskCero &&
    maskAttack24Step !== null &&
    maskAttack24Step >= 1 &&
    maskAttack24Step <= CAPTAIN_01_BANKAI_24_COUNT;

  const isCap1MaskRelease =
    captainId === 1 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1Bankai24Active &&
    !isCap1MaskEnd &&
    !isCap1MaskCero &&
    !isCap1MaskAttack &&
    mask24Step !== null &&
    mask24Step >= 1 &&
    mask24Step <= CAPTAIN_01_BANKAI_24_COUNT;

  const isCap1MaskSustainedLoop =
    captainId === 1 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1Bankai24Active &&
    !isCap1MaskEnd &&
    !isCap1MaskCero &&
    !isCap1MaskAttack &&
    !isCap1MaskRelease &&
    activePose === 'idle' &&
    Boolean(unit?.isMasked);

  const isCap1Mask24Active =
    isCap1MaskEnd || isCap1MaskCero || isCap1MaskAttack || isCap1MaskRelease || isCap1MaskSustainedLoop;

  useEffect(() => {
    if (!isCap1MaskSustainedLoop) return undefined;
    // Frames 20..24 keep Captain #1 completely still while the crimson-black flames & lightning behind him animate
    const cycle = [20, 21, 22, 23, 24, 23, 22, 21];
    let idx = 0;
    const kickOff = setTimeout(() => {
      setMaskLoopStep(cycle[0]);
    }, 0);
    const interval = setInterval(() => {
      idx = (idx + 1) % cycle.length;
      setMaskLoopStep(cycle[idx]);
    }, 95);
    return () => {
      clearTimeout(kickOff);
      clearInterval(interval);
    };
  }, [isCap1MaskSustainedLoop]);

  const activeCap1MaskFrame = isCap1MaskEnd
    ? Math.max(1, Math.min(CAPTAIN_01_BANKAI_24_COUNT, Math.round(maskEnd24Step || 1)))
    : isCap1MaskCero
      ? Math.max(1, Math.min(CAPTAIN_01_BANKAI_24_COUNT, Math.round(maskCero24Step || 1)))
      : isCap1MaskAttack
        ? Math.max(1, Math.min(CAPTAIN_01_BANKAI_24_COUNT, Math.round(maskAttack24Step || 1)))
        : isCap1MaskRelease
          ? Math.max(1, Math.min(CAPTAIN_01_BANKAI_24_COUNT, Math.round(mask24Step || 1)))
          : Math.max(20, Math.min(24, maskLoopStep));

  const isCap1Idle8 =
    captainId === 1 &&
    !isShikaiComboActive &&
    !isBasicComboActive &&
    !isCap1Bankai24Active &&
    !isCap1Mask24Active &&
    activePose === 'idle';

  useEffect(() => {
    if (!isCap1Idle8 || !animated) return undefined;
    let step = 1;
    const kickOff = setTimeout(() => {
      setIdle8Step(1);
    }, 0);
    const interval = setInterval(() => {
      step = (step % CAPTAIN_01_IDLE_8_COUNT) + 1;
      setIdle8Step(step);
    }, 220);
    return () => {
      clearTimeout(kickOff);
      clearInterval(interval);
    };
  }, [isCap1Idle8, animated]);

  const activeCap1IdleFrame = animated
    ? Math.max(1, Math.min(CAPTAIN_01_IDLE_8_COUNT, idle8Step))
    : 1;

  const isCap480GridActive = (isCap1Bankai24Active && Boolean(capBankaiCfg)) || isCap1Mask24Active || isCap1Idle8;

  // Ping-pong loop frames 23 -> 24 -> 23 -> 22 while in 3-Turn Sustained Bankai form
  useEffect(() => {
    if (!isCap1BankaiSustainedLoop) return undefined;
    const sustainedCycle = [23, 24, 23, 22];
    let idx = 0;
    const kickOff = setTimeout(() => {
      setBankaiStep(sustainedCycle[0]);
    }, 0);
    const interval = setInterval(() => {
      idx = (idx + 1) % sustainedCycle.length;
      setBankaiStep(sustainedCycle[idx]);
    }, 105);
    return () => {
      clearTimeout(kickOff);
      clearInterval(interval);
    };
  }, [isCap1BankaiSustainedLoop]);

  const activeCap1BankaiFrame = isCap1BankaiEndActive
    ? Math.max(1, Math.min(CAPTAIN_01_BANKAI_24_COUNT, Math.round(bankaiEndStep || 1)))
    : isCap1BankaiAttackActive
      ? capBankaiCfg?.rangedAttackPoseMap
        ? capBankaiCfg.rangedAttackPoseMap[
            Math.max(0, Math.min(CAPTAIN_01_BANKAI_24_COUNT - 1, Math.round(bankaiAttackStep || 1) - 1))
          ]
        : Math.max(1, Math.min(CAPTAIN_01_BANKAI_24_COUNT, Math.round(bankaiAttackStep || 1)))
      : isCap1BankaiRelease
        ? Math.max(1, Math.min(CAPTAIN_01_BANKAI_24_COUNT, Math.round(bankaiStepOverride || 1)))
        : Math.max(22, Math.min(24, bankaiStep));

  useEffect(() => {
    if (!isCap480GridActive) return undefined;
    const canvas = comboCanvasRef.current;
    const src = isCap1Idle8
      ? CAPTAIN_01_IDLE_8_GRID_SRC
      : isCap1Mask24Active
        ? isCap1MaskEnd
          ? CAPTAIN_01_MASK_END_24_GRID_SRC
          : isCap1MaskCero
            ? CAPTAIN_01_MASK_CERO_24_GRID_SRC
            : isCap1MaskAttack
              ? CAPTAIN_01_MASK_ATTACK_24_GRID_SRC
              : CAPTAIN_01_MASK_24_GRID_SRC
        : isCap1BankaiEndActive
          ? capBankaiCfg!.endSrc
          : isCap1BankaiAttackActive
            ? capBankaiCfg!.attackSrc
            : capBankaiCfg!.releaseSrc;
    const gridImg = getCaptainBankai24GridImage(src);
    if (!canvas || !gridImg) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const frameIdx =
      (isCap1Idle8 ? activeCap1IdleFrame : isCap1Mask24Active ? activeCap1MaskFrame : activeCap1BankaiFrame) - 1;
    const isWideMaskSheet = isCap1Mask24Active && (isCap1MaskCero || isCap1MaskAttack);
    const isWideBankaiAttack =
      !isCap1Idle8 &&
      !isCap1Mask24Active &&
      isCap1BankaiAttackActive &&
      Boolean(capBankaiCfg?.attackCellW && capBankaiCfg.attackCellW > CAPTAIN_01_BANKAI_24_CELL);
    const cols = isCap1Idle8
      ? CAPTAIN_01_IDLE_8_COLS
      : isWideMaskSheet
        ? CAPTAIN_01_MASK_CERO_COLS
        : isWideBankaiAttack
          ? capBankaiCfg!.attackCols || CAPTAIN_01_BANKAI_24_COLS
          : CAPTAIN_01_BANKAI_24_COLS;
    const cellW = isWideMaskSheet
      ? CAPTAIN_01_MASK_CERO_CELL_W
      : isWideBankaiAttack
        ? capBankaiCfg!.attackCellW || CAPTAIN_01_BANKAI_24_CELL
        : CAPTAIN_01_BANKAI_24_CELL;
    const cellH = isWideMaskSheet
      ? CAPTAIN_01_MASK_CERO_CELL_H
      : isWideBankaiAttack
        ? capBankaiCfg!.attackCellH || CAPTAIN_01_BANKAI_24_CELL
        : CAPTAIN_01_BANKAI_24_CELL;
    const gridCol = frameIdx % cols;
    const gridRow = Math.floor(frameIdx / cols);

    const drawBankaiFrame = () => {
      if (!gridImg.complete || gridImg.naturalWidth === 0) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      if (facing === 'left') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      // Smooth high-quality anti-aliased blit for crisp non-pixel HD anime illustration rendering
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        gridImg,
        gridCol * cellW,
        gridRow * cellH,
        cellW,
        cellH,
        0,
        0,
        canvas.width,
        canvas.height
      );
      ctx.restore();
    };

    drawBankaiFrame();
    if (!gridImg.complete) {
      gridImg.addEventListener('load', drawBankaiFrame);
      return () => gridImg.removeEventListener('load', drawBankaiFrame);
    }
    return undefined;
  }, [
    isCap480GridActive,
    isCap1Idle8,
    activeCap1IdleFrame,
    isCap1Mask24Active,
    isCap1MaskEnd,
    isCap1MaskCero,
    isCap1MaskAttack,
    activeCap1MaskFrame,
    capBankaiCfg,
    isCap1BankaiEndActive,
    isCap1BankaiAttackActive,
    activeCap1BankaiFrame,
    facing,
  ]);

  if (isCap480GridActive) {
    // Normalized 480x480 (and 1280x480 wide Cero / Bankai Ultimate) cells share exact Captain height and feet anchor (240, 397):
    // keeping constant heightPct/leftPct/topPct eliminates any mid-animation pop or scale jump!
    const isWideMaskSheet = isCap1Mask24Active && (isCap1MaskCero || isCap1MaskAttack);
    const isWideBankaiAttack =
      !isCap1Idle8 &&
      !isCap1Mask24Active &&
      isCap1BankaiAttackActive &&
      Boolean(capBankaiCfg?.attackCellW && capBankaiCfg.attackCellW > CAPTAIN_01_BANKAI_24_CELL);
    const canvasW = isWideMaskSheet
      ? CAPTAIN_01_MASK_CERO_CELL_W
      : isWideBankaiAttack
        ? capBankaiCfg!.attackCellW || CAPTAIN_01_BANKAI_24_CELL
        : CAPTAIN_01_BANKAI_24_CELL;
    const canvasH = isWideMaskSheet
      ? CAPTAIN_01_MASK_CERO_CELL_H
      : isWideBankaiAttack
        ? capBankaiCfg!.attackCellH || CAPTAIN_01_BANKAI_24_CELL
        : CAPTAIN_01_BANKAI_24_CELL;
    const heightPct = 211;
    const widthPct = (heightPct * canvasW) / canvasH;
    const leftPct = -55.5;
    const topPct = isCap1Mask24Active || isCap1Idle8 ? -77.4 : capBankaiCfg!.topPct;
    return (
      <div
        style={alpha < 1 ? { opacity: alpha } : undefined}
        className="relative w-full h-full overflow-visible select-none"
      >
        <canvas
          ref={comboCanvasRef}
          width={canvasW}
          height={canvasH}
          aria-label={`${unit?.name || `Captain #${captainId}`} Bankai`}
          style={{
            position: 'absolute',
            left: `${leftPct}%`,
            top: `${topPct}%`,
            width: `${widthPct}%`,
            height: `${heightPct}%`,
            maxWidth: 'none',
            willChange: 'contents',
            filter:
              isCap1Idle8 && isTakingHit && animStage === 'impact'
                ? 'contrast(1.06) saturate(1.08) drop-shadow(0 0 10px rgba(244,63,94,0.88)) brightness(1.12)'
                : 'contrast(1.06) saturate(1.08) drop-shadow(0 4px 8px rgba(0,0,0,0.85))',
          }}
          className="pointer-events-none select-none z-30"
        />
      </div>
    );
  }

  if (isShikaiComboActive && shikaiComboStep !== null && shikaiCfg) {
    // Expand Climax Cross-Burst explosion frames for maximum cinematic impact
    const isClimaxExplosion =
      shikaiComboStep >= shikaiCfg.climaxStart && shikaiComboStep <= shikaiCfg.climaxEnd;
    const sizePct = isClimaxExplosion ? 186 : 144;
    const leftPct = isClimaxExplosion ? -30 : -22;
    const topPct = isClimaxExplosion ? shikaiCfg.baseTopPct - 16 : shikaiCfg.baseTopPct;
    return (
      <div
        style={alpha < 1 ? { opacity: alpha } : undefined}
        className="relative w-full h-full overflow-visible select-none"
      >
        <canvas
          ref={comboCanvasRef}
          width={512}
          height={512}
          aria-label={unit?.name || `Captain #${captainId} Shikai`}
          style={{
            position: 'absolute',
            left: `${leftPct}%`,
            top: `${topPct}%`,
            width: `${sizePct}%`,
            height: `${sizePct}%`,
            maxWidth: 'none',
            filter: isClimaxExplosion
              ? 'contrast(1.08) saturate(1.18) drop-shadow(0 0 18px rgba(168,85,247,0.92))'
              : 'contrast(1.04) saturate(1.08) drop-shadow(0 4px 8px rgba(0,0,0,0.82))',
          }}
          className="pointer-events-none select-none z-30"
        />
      </div>
    );
  }

  if (isBasicComboActive) {
    const gridLayout = NATIVE_CAPTAIN_24_HD_GRIDS[captainId] || DEFAULT_CAPTAIN_24_LAYOUT;
    return (
      <div
        style={alpha < 1 ? { opacity: alpha } : undefined}
        className="relative w-full h-full overflow-visible select-none"
      >
        <canvas
          ref={comboCanvasRef}
          width={512}
          height={512}
          aria-label={unit?.name || `Captain #${captainId}`}
          style={{
            position: 'absolute',
            left: `${gridLayout.leftPct}%`,
            top: `${gridLayout.topPct}%`,
            width: `${gridLayout.sizePct}%`,
            height: `${gridLayout.sizePct}%`,
            maxWidth: 'none',
            filter:
              'contrast(1.04) saturate(1.06) drop-shadow(0 4px 8px rgba(0,0,0,0.82))',
          }}
          className="pointer-events-none select-none z-30"
        />
      </div>
    );
  }

  if (activePose === 'idle') {
    // Armed idle stance: each captain holds their own signature sword (sprite sheet cut-outs), facing right when `facing="right"`
    const armedSrc =
      captainId >= 1 && captainId <= 15
        ? `/sprites/captain_armed/captain_${String(captainId).padStart(2, '0')}.png?v=5`
        : null;

    if (armedSrc) {
      return (
        <div
          style={alpha < 1 ? { opacity: alpha } : undefined}
          className={`${facing === 'left' ? '-scale-x-100' : ''} relative w-full h-full overflow-visible select-none`}
        >
          <img
            src={armedSrc}
            alt={unit?.name || `Captain #${captainId}`}
            referrerPolicy="no-referrer"
            draggable={false}
            style={{
              left: '-50%',
              top: '-50%',
              width: '200%',
              height: '200%',
              filter:
                isTakingHit && animStage === 'impact'
                  ? 'drop-shadow(0 0 10px rgba(244,63,94,0.88)) brightness(1.12)'
                  : 'drop-shadow(0 4px 8px rgba(0,0,0,0.85))',
            }}
            className={`absolute max-w-none pointer-events-none object-contain ${
              animated ? 'animate-char-idle-bob' : ''
            }`}
          />
        </div>
      );
    }

    return (
      <div
        style={alpha < 1 ? { opacity: alpha } : undefined}
        className={`${facing === 'right' ? '-scale-x-100' : ''} w-full h-full`}
      >
        <CharacterAvatar
          char={{
            ...unit,
            equippedMask: unit?.isMasked ? unit?.equippedMask : null,
          }}
          animated={animated}
          sizeClass="w-full h-full"
          noMargin
          autoSignatureWeapon
        />
      </div>
    );
  }

  const effectiveBankaiStep =
    bankaiStepOverride !== null ? bankaiStepOverride : 1;
  const isCaptainOneBankai = captainId === 1 && activePose === 'bankai';
  const poseSrc = isCaptainOneBankai
    ? getCaptainPoseSrc(1, 'bankai', effectiveBankaiStep)
    : getCaptainPoseSrc(captainId, activePose);

  const flipAction = facing === 'left';

  return (
    <div
      style={alpha < 1 ? { opacity: alpha } : undefined}
      className="relative w-full h-full select-none overflow-visible"
    >
      {(rarityVis.hasGlow || activePose === 'bankai' || activePose === 'skill') && (
        <div
          style={{
            background:
              activePose === 'bankai'
                ? 'radial-gradient(circle, rgba(250,204,21,0.62) 0%, rgba(168,85,247,0.4) 55%, transparent 84%)'
                : rarityVis.isRainbow
                  ? 'radial-gradient(circle, rgba(244,114,182,0.56) 0%, rgba(34,211,238,0.38) 48%, transparent 84%)'
                  : `radial-gradient(circle, ${rarityVis.auraColor || '#38bdf8'}48 0%, transparent 74%)`,
          }}
          className="absolute left-1/2 top-1/2 w-[165%] h-[165%] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none animate-pulse"
        />
      )}

      <img
        src={poseSrc}
        alt={`${unit?.name || `Captain #${captainId}`} ${activePose}`}
        referrerPolicy="no-referrer"
        style={{
          left: isCaptainOneBankai ? '-93.5%' : '-32%',
          top: '-45.5%',
          width: isCaptainOneBankai ? '287%' : '164%',
          height: '164%',
          filter:
            activePose === 'hit'
              ? 'drop-shadow(0 0 8px rgba(244,63,94,0.85))'
              : activePose === 'bankai'
                ? 'drop-shadow(0 0 12px rgba(168,85,247,0.85)) drop-shadow(0 0 5px rgba(250,204,21,0.75))'
                : rarityVis.hasGlow
                  ? rarityVis.avatarShadow
                  : 'drop-shadow(0 4px 8px rgba(0,0,0,0.8))',
        }}
        className={`absolute max-w-none pointer-events-none object-contain [image-rendering:pixelated] ${
          flipAction ? '-scale-x-100' : ''
        }`}
      />
    </div>
  );
}
