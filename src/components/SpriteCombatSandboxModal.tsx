import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTER_POOL } from '../data/characters';
import { REAPER_POOL } from '../data/reapers';
import {
  BASE_BODY_SHEET_SRC,
  CAPTAIN_POSE_LABELS,
  CAPTAIN_POSE_ORDER,
  COMBAT_ANIMATIONS,
  FRAME_LABELS,
  REAPER_HEAD_FACE_ANCHORS,
  drawCaptainPoseFrame,
  drawModularPaperDollFrame,
  getCaptainPoseSrc,
  getReaperHeadSrcById,
  playCombatAction,
  sliceSpriteSheetFrames,
} from '../utils/spriteSheetCombat';
import type {
  ActionType,
  CaptainPoseKey,
  CombatActor,
  CombatAfterimage,
  FloatingDamageNumber,
  ImpactParticle,
  KidoBeamFx,
  SpriteFrameMeta,
} from '../utils/spriteSheetCombat';

interface HollowOption {
  id: string;
  name: string;
  subtitle: string;
  imageSrc: string;
  maxHp: number;
}

interface ReaperHeadOption {
  id: number;
  name: string;
  squad: string;
  rarity: string;
  headSrc: string;
  spriteKey: string;
  faceAnchor: readonly [number, number];
}

interface CaptainOption {
  id: number;
  name: string;
  squad: string;
  rarity: string;
  skillName: string;
  kidoType: string;
  idleSrc: string;
}

const SORTED_REAPER_HEADS: ReaperHeadOption[] = [...(REAPER_POOL as Array<{
  id: number;
  name: string;
  squad: string;
  rarity: string;
}>)]
  .sort((a, b) => Number(a.id) - Number(b.id))
  .map((r) => {
    const numId = Number(r.id);
    const spriteKey = `reaper_${String(numId).padStart(2, '0')}`;
    return {
      id: numId,
      name: r.name,
      squad: r.squad,
      rarity: r.rarity,
      headSrc: getReaperHeadSrcById(numId),
      spriteKey,
      faceAnchor: REAPER_HEAD_FACE_ANCHORS[spriteKey] || [0.448, 0.394],
    };
  });

const SORTED_CAPTAINS: CaptainOption[] = [...(CHARACTER_POOL as Array<{
  id: number;
  name: string;
  squad: string;
  rarity: string;
  skillName: string;
  kidoType: string;
}>)]
  .sort((a, b) => Number(a.id) - Number(b.id))
  .map((c) => {
    const numId = Number(c.id);
    return {
      id: numId,
      name: c.name,
      squad: c.squad,
      rarity: c.rarity,
      skillName: c.skillName,
      kidoType: c.kidoType,
      idleSrc: getCaptainPoseSrc(numId, 'idle'),
    };
  });

const HOLLOW_TARGETS: HollowOption[] = [
  {
    id: 'hollow_boss',
    name: 'เมโนส กรันเด้',
    subtitle: 'Gillian Class Hollow',
    imageSrc: '/monsters/boss_01.png',
    maxHp: 2400,
  },
  {
    id: 'hollow_stalker',
    name: 'ฮอลโลว์นักล่าหน้ากาก',
    subtitle: 'Stalker Hollow',
    imageSrc: '/monsters/monster_05.png',
    maxHp: 1800,
  },
  {
    id: 'hollow_phantom',
    name: 'ปีศาจเงาฮูเอโกมุนโด',
    subtitle: 'Shadow Hollow',
    imageSrc: '/monsters/monster_10.png',
    maxHp: 2000,
  },
];

const CANVAS_WIDTH = 920;
const CANVAS_HEIGHT = 430;
const HERO_HOME_X = 235;
const HERO_HOME_Y = 322;
const ENEMY_HOME_X = 685;
const ENEMY_HOME_Y = 322;

function playActionWebAudio(type: ActionType | 'hit' | 'bankai', muted: boolean): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;
    const ctx = new AudioContextCtor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'SWORD') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.start(now);
      osc.stop(now + 0.18);
      setTimeout(() => ctx.close().catch(() => {}), 260);
    } else if (type === 'KIDO' || type === 'bankai') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'bankai' ? 180 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'bankai' ? 920 : 840, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.34);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.37);
      setTimeout(() => ctx.close().catch(() => {}), 440);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
      setTimeout(() => ctx.close().catch(() => {}), 240);
    }
  } catch {
    // Ignore browser audio lock
  }
}

function drawIsometricDiamondTile(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  stroke: string,
  glow: string
): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function SpriteFrameThumbnail({
  baseBodyImg,
  frames,
  frameIndex,
  headImg,
  faceAnchor,
}: {
  baseBodyImg: HTMLImageElement | null;
  frames: readonly SpriteFrameMeta[];
  frameIndex: number;
  headImg: HTMLImageElement | null;
  faceAnchor: readonly [number, number];
}) {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = thumbRef.current;
    if (!canvas || !baseBodyImg || frames.length !== 8) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawModularPaperDollFrame(
      ctx,
      baseBodyImg,
      frames,
      frameIndex,
      canvas.width * 0.46,
      canvas.height * 0.92,
      canvas.height * 0.78,
      'right',
      headImg,
      faceAnchor,
      1,
      { drawSlashArc: frameIndex === 2, slashProgress: 0.4 }
    );
  }, [baseBodyImg, faceAnchor, frameIndex, frames, headImg]);

  return (
    <canvas
      ref={thumbRef}
      width={52}
      height={52}
      className="w-12 h-12 block [image-rendering:pixelated]"
    />
  );
}

export interface SpriteCombatSandboxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SpriteCombatSandboxModal({
  isOpen,
  onClose,
}: SpriteCombatSandboxModalProps) {
  const [unitMode, setUnitMode] = useState<'reapers' | 'captains'>('captains');
  const [selectedHollowIdx, setSelectedHollowIdx] = useState(0);
  const selectedHollow = HOLLOW_TARGETS[selectedHollowIdx] || HOLLOW_TARGETS[0];

  const [selectedReaperId, setSelectedReaperId] = useState(1);
  const selectedReaper = useMemo(
    () => SORTED_REAPER_HEADS.find((r) => r.id === selectedReaperId) || SORTED_REAPER_HEADS[0],
    [selectedReaperId]
  );

  const [selectedCaptainId, setSelectedCaptainId] = useState(1);
  const selectedCaptain = useMemo(
    () => SORTED_CAPTAINS.find((c) => c.id === selectedCaptainId) || SORTED_CAPTAINS[0],
    [selectedCaptainId]
  );

  const [isBusy, setIsBusy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const [activeCaptainPose, setActiveCaptainPose] = useState<CaptainPoseKey>('idle');
  const [bankaiStepOverride, setBankaiStepOverride] = useState<number | null>(null);
  const [activeActionLabel, setActiveActionLabel] = useState('ยืนเตรียมพร้อม (Idle)');
  const [enemyHp, setEnemyHp] = useState(selectedHollow.maxHp);
  const [enemyMaxHp, setEnemyMaxHp] = useState(selectedHollow.maxHp);
  const [sheetDimensions, setSheetDimensions] = useState<{ w: number; h: number } | null>(null);
  const [loadedSheetState, setLoadedSheetState] = useState<{
    img: HTMLImageElement;
    slices: SpriteFrameMeta[];
  } | null>(null);
  const [loadedHeadImg, setLoadedHeadImg] = useState<HTMLImageElement | null>(null);
  const [actionLog, setActionLog] = useState<string>(
    'เลือกหัวหน้าหน่วยทั้ง 15 ตัว หรือยมทูต 50 ตัว เพื่อทดสอบอนิเมชันต่อสู้บน Canvas'
  );
  const [assetLoadError, setAssetLoadError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mutedRef = useRef(muted);
  const unitModeRef = useRef(unitMode);
  const selectedReaperRef = useRef(selectedReaper);
  const selectedCaptainRef = useRef(selectedCaptain);
  const activeCaptainPoseRef = useRef<CaptainPoseKey>(activeCaptainPose);
  const bankaiStepOverrideRef = useRef<number | null>(bankaiStepOverride);
  const captainPoseImgsRef = useRef<Partial<Record<string, HTMLImageElement>>>({});
  const headImgRef = useRef<HTMLImageElement | null>(null);
  const activeActionTypeRef = useRef<ActionType>('SWORD');

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    unitModeRef.current = unitMode;
  }, [unitMode]);

  useEffect(() => {
    selectedReaperRef.current = selectedReaper;
  }, [selectedReaper]);

  useEffect(() => {
    selectedCaptainRef.current = selectedCaptain;
  }, [selectedCaptain]);

  useEffect(() => {
    activeCaptainPoseRef.current = activeCaptainPose;
  }, [activeCaptainPose]);

  useEffect(() => {
    bankaiStepOverrideRef.current = bankaiStepOverride;
  }, [bankaiStepOverride]);

  const sheetImgRef = useRef<HTMLImageElement | null>(null);
  const frameSlicesRef = useRef<SpriteFrameMeta[]>([]);
  const enemyImgRef = useRef<HTMLImageElement | null>(null);
  const backdropImgRef = useRef<HTMLImageElement | null>(null);
  const flashBufferRef = useRef<HTMLCanvasElement | null>(null);

  const heroActorRef = useRef<CombatActor>({
    id: 'shinigami_hero',
    name: selectedCaptain.name,
    x: HERO_HOME_X,
    y: HERO_HOME_Y,
    homeX: HERO_HOME_X,
    homeY: HERO_HOME_Y,
    hp: 1500,
    maxHp: 1500,
    frameIndex: 0,
    facing: 'right',
    hitFlashTimerMs: 0,
    shakeTimerMs: 0,
    knockbackOffsetX: 0,
  });

  const enemyActorRef = useRef<CombatActor>({
    id: selectedHollow.id,
    name: selectedHollow.name,
    x: ENEMY_HOME_X,
    y: ENEMY_HOME_Y,
    homeX: ENEMY_HOME_X,
    homeY: ENEMY_HOME_Y,
    hp: selectedHollow.maxHp,
    maxHp: selectedHollow.maxHp,
    frameIndex: 0,
    facing: 'left',
    hitFlashTimerMs: 0,
    shakeTimerMs: 0,
    knockbackOffsetX: 0,
  });

  const floatingDamagesRef = useRef<FloatingDamageNumber[]>([]);
  const afterimagesRef = useRef<CombatAfterimage[]>([]);
  const beamsRef = useRef<KidoBeamFx[]>([]);
  const particlesRef = useRef<ImpactParticle[]>([]);
  const impactFxImgsRef = useRef<Partial<Record<number, HTMLImageElement>>>({});
  const activeEnemyHitFxRef = useRef<{
    step: number;
    x: number;
    y: number;
    lifeMs: number;
    maxLifeMs: number;
    scale: number;
  } | null>(null);

  const resetStageActors = useCallback(() => {
    abortRef.current?.abort();
    setIsBusy(false);
    setActiveFrameIndex(0);
    setActiveCaptainPose('idle');
    setBankaiStepOverride(null);
    setActiveActionLabel('ยืนเตรียมพร้อม (Idle)');

    heroActorRef.current.x = HERO_HOME_X;
    heroActorRef.current.y = HERO_HOME_Y;
    heroActorRef.current.frameIndex = 0;
    heroActorRef.current.hitFlashTimerMs = 0;
    heroActorRef.current.shakeTimerMs = 0;
    heroActorRef.current.knockbackOffsetX = 0;

    enemyActorRef.current.x = ENEMY_HOME_X;
    enemyActorRef.current.y = ENEMY_HOME_Y;
    enemyActorRef.current.hitFlashTimerMs = 0;
    enemyActorRef.current.shakeTimerMs = 0;
    enemyActorRef.current.knockbackOffsetX = 0;

    floatingDamagesRef.current = [];
    afterimagesRef.current = [];
    beamsRef.current = [];
    particlesRef.current = [];
    activeEnemyHitFxRef.current = null;
  }, []);

  const handleSelectHollow = useCallback(
    (idx: number) => {
      const nextHollow = HOLLOW_TARGETS[idx] || HOLLOW_TARGETS[0];
      resetStageActors();
      setSelectedHollowIdx(idx);
      enemyActorRef.current.id = nextHollow.id;
      enemyActorRef.current.name = nextHollow.name;
      enemyActorRef.current.hp = nextHollow.maxHp;
      enemyActorRef.current.maxHp = nextHollow.maxHp;
      setEnemyHp(nextHollow.maxHp);
      setEnemyMaxHp(nextHollow.maxHp);
    },
    [resetStageActors]
  );

  const handleSwitchMode = useCallback(
    (nextMode: 'reapers' | 'captains') => {
      resetStageActors();
      setUnitMode(nextMode);
      setActionLog(
        nextMode === 'captains'
          ? `เลือกหัวหน้าหน่วย #${String(selectedCaptainRef.current.id).padStart(2, '0')} ${selectedCaptainRef.current.name} (ครบ 5 ท่าต่อสู้)`
          : `โหมดยมทูต 50 หัว (Paper Doll 2×4) · กำลังสวม #${String(selectedReaperRef.current.id).padStart(2, '0')} ${selectedReaperRef.current.name}`
      );
    },
    [resetStageActors]
  );

  const handleSelectReaper = useCallback((reaper: ReaperHeadOption) => {
    setSelectedReaperId(reaper.id);
    heroActorRef.current.name = reaper.name;
    setActionLog(`สวมหัว "${reaper.name}" (#${String(reaper.id).padStart(2, '0')}) ลงบน Base Body 2×4`);
  }, []);

  const handleSelectCaptain = useCallback(
    (captain: CaptainOption) => {
      resetStageActors();
      setSelectedCaptainId(captain.id);
      heroActorRef.current.name = captain.name;
      setActionLog(
        `เลือกหัวหน้าหน่วย #${String(captain.id).padStart(2, '0')} ${captain.name} (${captain.squad}) — ${captain.skillName}`
      );
    },
    [resetStageActors]
  );

  // Load selected Reaper head PNG
  useEffect(() => {
    if (!isOpen || !selectedReaper) return undefined;
    let cancelled = false;
    const hImg = new Image();
    hImg.onload = () => {
      if (!cancelled) {
        headImgRef.current = hImg;
        setLoadedHeadImg(hImg);
      }
    };
    hImg.src = selectedReaper.headSrc;
    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedReaper]);

  // Load all pose PNGs for selected Captain (including 7 bankai steps for Captain #1)
  useEffect(() => {
    if (!isOpen || !selectedCaptain) return undefined;
    let cancelled = false;
    const nextMap: Partial<Record<string, HTMLImageElement>> = {};
    const posesToLoad: string[] = ['idle', 'basic', 'skill', 'bankai', 'hit'];
    if (selectedCaptain.id === 1) {
      for (let s = 1; s <= 7; s++) {
        posesToLoad.push(`bankai_step_${s}`);
      }
    }
    posesToLoad.forEach((poseOrStep) => {
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          nextMap[poseOrStep] = img;
          captainPoseImgsRef.current = { ...nextMap };
        }
      };
      if (poseOrStep.startsWith('bankai_step_') && selectedCaptain.id === 1) {
        const stepNum = Number(poseOrStep.replace('bankai_step_', ''));
        img.src = getCaptainPoseSrc(1, 'bankai', stepNum);
      } else {
        img.src = getCaptainPoseSrc(selectedCaptain.id, poseOrStep as CaptainPoseKey);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedCaptain]);

  // Load selected Hollow sprite image when target changes
  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    const enemyImg = new Image();
    enemyImg.onload = () => {
      if (!cancelled) enemyImgRef.current = enemyImg;
    };
    enemyImg.src = selectedHollow.imageSrc;
    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedHollow.imageSrc]);

  // Load Headless Base Body 2x4 Sheet & Arena Backdrop once when open
  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;

    const sheet = new Image();
    sheet.onload = () => {
      if (cancelled) return;
      const slices = sliceSpriteSheetFrames(sheet);
      sheetImgRef.current = sheet;
      frameSlicesRef.current = slices;
      setLoadedSheetState({ img: sheet, slices });
      setSheetDimensions({ w: sheet.width, h: sheet.height });
      setAssetLoadError(null);
    };
    sheet.onerror = () => {
      if (!cancelled) {
        setAssetLoadError('ไม่สามารถโหลดไฟล์ Headless Base Body Sprite Sheet ได้');
      }
    };
    sheet.src = BASE_BODY_SHEET_SRC;

    const bg = new Image();
    bg.onload = () => {
      if (!cancelled) backdropImgRef.current = bg;
    };
    bg.src = '/assets/aistudio/seireitei_courtyard_clean.jpg';

    [1, 2, 3].forEach((stepNum) => {
      const fxImg = new Image();
      fxImg.onload = () => {
        if (!cancelled) {
          impactFxImgsRef.current[stepNum] = fxImg;
        }
      };
      fxImg.src = `/sprites/impact_fx/hit_fx_${stepNum}.png`;
    });

    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, [isOpen]);

  // Main 60fps HTML5 Canvas Render Loop
  useEffect(() => {
    if (!isOpen) return undefined;
    let rafId = 0;
    let prevTs = performance.now();

    const drawLoop = (now: number) => {
      rafId = requestAnimationFrame(drawLoop);
      const dtMs = Math.min(48, Math.max(1, now - prevTs));
      prevTs = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const hero = heroActorRef.current;
      const enemy = enemyActorRef.current;
      const mode = unitModeRef.current;
      const reaperMeta = selectedReaperRef.current;
      const captainMeta = selectedCaptainRef.current;
      const headImg = headImgRef.current;

      if (hero.hitFlashTimerMs > 0) hero.hitFlashTimerMs = Math.max(0, hero.hitFlashTimerMs - dtMs);
      if (hero.shakeTimerMs > 0) hero.shakeTimerMs = Math.max(0, hero.shakeTimerMs - dtMs);
      hero.knockbackOffsetX *= Math.pow(0.84, dtMs / 16);
      if (Math.abs(hero.knockbackOffsetX) < 0.2) hero.knockbackOffsetX = 0;

      if (enemy.hitFlashTimerMs > 0) enemy.hitFlashTimerMs = Math.max(0, enemy.hitFlashTimerMs - dtMs);
      if (enemy.shakeTimerMs > 0) enemy.shakeTimerMs = Math.max(0, enemy.shakeTimerMs - dtMs);
      enemy.knockbackOffsetX *= Math.pow(0.84, dtMs / 16);
      if (Math.abs(enemy.knockbackOffsetX) < 0.2) enemy.knockbackOffsetX = 0;

      // Clear & Draw Arena Backdrop
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      const gradBg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      gradBg.addColorStop(0, '#120d24');
      gradBg.addColorStop(0.55, '#1d1638');
      gradBg.addColorStop(1, '#100c1d');
      ctx.fillStyle = gradBg;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      if (backdropImgRef.current) {
        ctx.save();
        ctx.globalAlpha = 0.56;
        const img = backdropImgRef.current;
        const scale = Math.max(CANVAS_WIDTH / img.width, CANVAS_HEIGHT / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (CANVAS_WIDTH - dw) / 2, (CANVAS_HEIGHT - dh) / 2, dw, dh);
        ctx.restore();

        const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        scrim.addColorStop(0, 'rgba(14, 10, 28, 0.52)');
        scrim.addColorStop(0.55, 'rgba(20, 16, 36, 0.28)');
        scrim.addColorStop(1, 'rgba(12, 9, 24, 0.72)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      // Subtle perspective grid lines
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 80; gx < CANVAS_WIDTH; gx += 75) {
        ctx.beginPath();
        ctx.moveTo(gx, 225);
        ctx.lineTo(gx + (gx - CANVAS_WIDTH / 2) * 0.45, CANVAS_HEIGHT);
        ctx.stroke();
      }
      ctx.restore();

      // Isometric Tactical Grid Tiles under Hero and Enemy
      drawIsometricDiamondTile(
        ctx,
        HERO_HOME_X,
        HERO_HOME_Y + 6,
        74,
        24,
        mode === 'captains' ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.18)',
        mode === 'captains' ? '#FACC15' : '#38bdf8',
        mode === 'captains' ? 'rgba(250, 204, 21, 0.75)' : 'rgba(56, 189, 248, 0.75)'
      );
      drawIsometricDiamondTile(
        ctx,
        ENEMY_HOME_X,
        ENEMY_HOME_Y + 6,
        78,
        25,
        'rgba(244, 63, 94, 0.2)',
        '#f43f5e',
        'rgba(244, 63, 94, 0.8)'
      );

      // Ground Contact Shadows
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(hero.x + hero.knockbackOffsetX, hero.y + 4, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(enemy.x, enemy.y + 4, 54, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const sheetImg = sheetImgRef.current;
      const slices = frameSlicesRef.current;

      // Draw Shunpo Dash Afterimages
      afterimagesRef.current = afterimagesRef.current.filter((ghost) => {
        ghost.alpha -= dtMs * 0.0024;
        if (ghost.alpha <= 0.02) return false;
        if (mode === 'captains') {
          const capPose = activeCaptainPoseRef.current;
          const stepNum = bankaiStepOverrideRef.current;
          const capPoseImg =
            selectedCaptainRef.current.id === 1 && capPose === 'bankai' && stepNum !== null
              ? captainPoseImgsRef.current[`bankai_step_${stepNum}`] || captainPoseImgsRef.current.bankai
              : captainPoseImgsRef.current[capPose] ||
                captainPoseImgsRef.current.basic ||
                captainPoseImgsRef.current.idle;
          if (capPoseImg) {
            drawCaptainPoseFrame(
              ctx,
              capPoseImg,
              capPose === 'idle' ? 'basic' : capPose,
              ghost.x,
              ghost.y,
              154,
              hero.facing,
              ghost.alpha
            );
          }
        } else if (sheetImg && slices.length === 8) {
          drawModularPaperDollFrame(
            ctx,
            sheetImg,
            slices,
            ghost.frameIndex,
            ghost.x,
            ghost.y,
            154,
            hero.facing,
            headImg,
            reaperMeta.faceAnchor,
            ghost.alpha
          );
        }
        return true;
      });

      // Draw Hollow Enemy (with Red Hit Flash + Knockback Shake)
      const enemyImg = enemyImgRef.current;
      const shakeAmp = enemy.shakeTimerMs > 0 ? (enemy.shakeTimerMs / 240) * 11 : 0;
      const shakeX = shakeAmp > 0 ? Math.sin(now * 0.09) * shakeAmp : 0;
      const shakeY = shakeAmp > 0 ? Math.cos(now * 0.13) * (shakeAmp * 0.35) : 0;
      const idleBob = enemy.hp > 0 ? Math.sin(now * 0.004) * 3.5 : 0;
      const enemyDrawX = enemy.x + enemy.knockbackOffsetX + shakeX;
      const enemyDrawY = enemy.y + shakeY + idleBob;
      const enemyDrawSize = 152;

      if (enemyImg) {
        ctx.save();
        ctx.globalAlpha = enemy.hp <= 0 ? 0.32 : 1;
        ctx.translate(enemyDrawX, enemyDrawY);
        ctx.imageSmoothingEnabled = false;
        const dx = -enemyDrawSize / 2;
        const dy = -enemyDrawSize + 8;

        ctx.drawImage(enemyImg, dx, dy, enemyDrawSize, enemyDrawSize);

        if (enemy.hitFlashTimerMs > 0) {
          if (!flashBufferRef.current) {
            flashBufferRef.current = document.createElement('canvas');
            flashBufferRef.current.width = enemyDrawSize;
            flashBufferRef.current.height = enemyDrawSize;
          }
          const fb = flashBufferRef.current;
          const fbCtx = fb.getContext('2d');
          if (fbCtx) {
            fbCtx.clearRect(0, 0, fb.width, fb.height);
            fbCtx.imageSmoothingEnabled = false;
            fbCtx.globalCompositeOperation = 'source-over';
            fbCtx.drawImage(enemyImg, 0, 0, fb.width, fb.height);
            fbCtx.globalCompositeOperation = 'source-atop';
            const flashAlpha = Math.min(0.82, (enemy.hitFlashTimerMs / 210) * 0.85);
            fbCtx.fillStyle = `rgba(239, 68, 68, ${flashAlpha})`;
            fbCtx.fillRect(0, 0, fb.width, fb.height);
            ctx.drawImage(fb, dx, dy, enemyDrawSize, enemyDrawSize);
          }
        }
        ctx.restore();
      }

      // Draw 3-Step Enemy Hit Impact FX Overlay (Purple Lightning / Dragon Roar)
      const activeFx = activeEnemyHitFxRef.current;
      if (activeFx) {
        activeFx.lifeMs -= dtMs;
        if (activeFx.lifeMs <= 0) {
          activeEnemyHitFxRef.current = null;
        } else {
          const fxImg = impactFxImgsRef.current[activeFx.step];
          if (fxImg && fxImg.complete && fxImg.naturalWidth > 0) {
            const progress = 1 - activeFx.lifeMs / activeFx.maxLifeMs;
            const alpha = progress < 0.72 ? 1 : Math.max(0, (1 - progress) / 0.28);
            const popScale = progress < 0.18 ? 0.72 + (progress / 0.18) * 0.38 : 1.08;
            const drawSize = 186 * activeFx.scale * popScale;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(enemyDrawX, enemyDrawY - enemyDrawSize * 0.5);
            ctx.drawImage(fxImg, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
            ctx.restore();
          }
        }
      }

      // Draw Enemy Overhead HP Bar on Canvas
      const barW = 148;
      const barH = 11;
      const barX = enemy.x - barW / 2;
      const barY = enemy.y - 166;
      const hpRatio = Math.max(0, Math.min(1, enemy.hp / Math.max(1, enemy.maxHp)));

      ctx.save();
      ctx.fillStyle = 'rgba(15, 11, 30, 0.88)';
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(barX - 4, barY - 22, barW + 8, 40);
      ctx.strokeRect(barX - 4, barY - 22, barW + 8, 40);

      ctx.font = 'bold 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#fecdd3';
      ctx.textAlign = 'center';
      ctx.fillText(enemy.name, enemy.x, barY - 6);

      ctx.fillStyle = '#090714';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = hpRatio > 0.35 ? '#e11d48' : '#f97316';
      ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * hpRatio), barH - 2);

      ctx.font = 'bold 10px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(
        `${enemy.hp.toLocaleString()} / ${enemy.maxHp.toLocaleString()}`,
        enemy.x,
        barY + 9
      );
      ctx.restore();

      // Draw Hero: either 15 Captains (5 poses) OR 50 Reapers (2x4 Paper Doll)
      const heroShakeAmp = hero.shakeTimerMs > 0 ? (hero.shakeTimerMs / 240) * 9 : 0;
      const heroShakeX = heroShakeAmp > 0 ? Math.sin(now * 0.09) * heroShakeAmp : 0;
      const heroDrawX = hero.x + hero.knockbackOffsetX + heroShakeX;

      if (mode === 'captains') {
        const capPose = activeCaptainPoseRef.current;
        const currentStep = bankaiStepOverrideRef.current;
        const capImg =
          selectedCaptainRef.current.id === 1 && capPose === 'bankai' && currentStep !== null
            ? captainPoseImgsRef.current[`bankai_step_${currentStep}`] || captainPoseImgsRef.current.bankai
            : captainPoseImgsRef.current[capPose] || captainPoseImgsRef.current.idle;
        const heroIdleFloat = capPose === 'idle' ? Math.sin(now * 0.005) * 1.5 : 0;
        if (capImg) {
          drawCaptainPoseFrame(
            ctx,
            capImg,
            capPose,
            heroDrawX,
            hero.y + heroIdleFloat,
            156,
            hero.facing,
            1
          );
          if (hero.hitFlashTimerMs > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.45, (hero.hitFlashTimerMs / 210) * 0.5);
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.ellipse(heroDrawX, hero.y - 72, 54, 72, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      } else if (sheetImg && slices.length === 8) {
        const heroIdleFloat = hero.frameIndex === 0 ? Math.sin(now * 0.005) * 1.5 : 0;
        drawModularPaperDollFrame(
          ctx,
          sheetImg,
          slices,
          hero.frameIndex,
          heroDrawX,
          hero.y + heroIdleFloat,
          156,
          hero.facing,
          headImg,
          reaperMeta.faceAnchor,
          1,
          {
            drawSlashArc: hero.frameIndex === 2 && activeActionTypeRef.current === 'SWORD',
            slashProgress: 0.44,
          }
        );
      }

      // Draw Hero Nameplate above Hero
      ctx.save();
      const plateW = 208;
      ctx.fillStyle = 'rgba(15, 11, 30, 0.86)';
      ctx.strokeStyle = mode === 'captains' ? 'rgba(250, 204, 21, 0.85)' : 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(HERO_HOME_X - plateW / 2, HERO_HOME_Y - 196, plateW, 24);
      ctx.strokeRect(HERO_HOME_X - plateW / 2, HERO_HOME_Y - 196, plateW, 24);
      ctx.font = 'bold 11px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = mode === 'captains' ? '#fef08a' : '#bae6fd';
      ctx.textAlign = 'center';
      ctx.fillText(
        mode === 'captains'
          ? `👑 #${String(captainMeta.id).padStart(2, '0')} ${captainMeta.name} · ${activeCaptainPoseRef.current.toUpperCase()}`
          : `#${String(reaperMeta.id).padStart(2, '0')} ${reaperMeta.name} · F${hero.frameIndex}`,
        HERO_HOME_X,
        HERO_HOME_Y - 180
      );
      ctx.restore();

      // Draw Kido Beam Projectile (Frame 6)
      beamsRef.current = beamsRef.current.filter((beam) => {
        beam.lifeMs -= dtMs;
        if (beam.lifeMs <= 0) return false;
        const alpha = Math.min(1, beam.lifeMs / beam.maxLifeMs);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';

        ctx.strokeStyle = 'rgba(147, 51, 234, 0.55)';
        ctx.lineWidth = 26 * alpha;
        ctx.beginPath();
        ctx.moveTo(beam.startX, beam.startY);
        ctx.lineTo(beam.endX, beam.endY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 11 * alpha;
        ctx.beginPath();
        ctx.moveTo(beam.startX, beam.startY);
        ctx.lineTo(beam.endX, beam.endY);
        ctx.stroke();

        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.moveTo(beam.startX, beam.startY);
        ctx.lineTo(beam.endX, beam.endY);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Draw Impact Burst Particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.lifeMs -= dtMs;
        if (p.lifeMs <= 0) return false;
        p.x += p.vx * (dtMs / 16);
        p.y += p.vy * (dtMs / 16);
        const alpha = Math.max(0, p.lifeMs / p.maxLifeMs);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * alpha + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return true;
      });

      // Draw Rising Floating Damage Numbers
      floatingDamagesRef.current = floatingDamagesRef.current.filter((dmg) => {
        dmg.lifeMs -= dtMs;
        if (dmg.lifeMs <= 0) return false;
        dmg.y += dmg.vy * (dtMs / 16);
        dmg.vy *= 0.97;
        const progress = 1 - dmg.lifeMs / dmg.maxLifeMs;
        const alpha = progress < 0.65 ? 1 : Math.max(0, (1 - progress) / 0.35);
        const popScale = progress < 0.14 ? 0.8 + (progress / 0.14) * 0.38 : 1.05;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(dmg.x, dmg.y);
        ctx.scale(popScale * dmg.scale, popScale * dmg.scale);
        ctx.font = '900 28px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#090612';
        ctx.strokeText(dmg.text, 0, 0);
        ctx.shadowColor = dmg.accentColor;
        ctx.shadowBlur = 12;
        ctx.fillStyle = dmg.color;
        ctx.fillText(dmg.text, 0, 0);
        ctx.restore();
        return true;
      });
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen]);

  const spawnImpactBurst = useCallback(
    (x: number, y: number, kind: 'SWORD' | 'KIDO' | 'BANKAI' | 'HIT') => {
      const palette =
        kind === 'BANKAI'
          ? ['#fde047', '#f97316', '#38bdf8', '#c084fc']
          : kind === 'HIT'
            ? ['#fb7185', '#f43f5e', '#fecdd3', '#ffffff']
            : kind === 'SWORD'
              ? ['#67e8f9', '#38bdf8', '#c084fc', '#ffffff']
              : ['#c084fc', '#a855f7', '#67e8f9', '#e879f9'];
      for (let i = 0; i < 18; i += 1) {
        const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
        const speed = 2.8 + Math.random() * 4.8;
        particlesRef.current.push({
          id: `pt_${performance.now()}_${i}`,
          x,
          y: y - 70,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          radius: 3.2 + Math.random() * 4.2,
          color: palette[i % palette.length],
          lifeMs: 360 + Math.random() * 140,
          maxLifeMs: 500,
        });
      }
    },
    []
  );

  // Trigger 50 Soul Reapers 2x4 action
  const triggerCombatMove = useCallback(
    async (actionType: ActionType) => {
      if (isBusy) return;
      const enemy = enemyActorRef.current;
      const hero = heroActorRef.current;
      activeActionTypeRef.current = actionType;

      if (enemy.hp <= 0) {
        enemy.hp = enemy.maxHp;
        setEnemyHp(enemy.maxHp);
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsBusy(true);
      const baseDamage = actionType === 'SWORD' ? 420 : 680;
      const variance = Math.floor(Math.random() * 65);
      const damageAmount = baseDamage + variance;

      await playCombatAction(hero, enemy, actionType, damageAmount, {
        signal: controller.signal,
        meleeStopOffsetX: 118,
        dashInDurationMs: 185,
        dashReturnDurationMs: 210,
        onFrameChange: (frameIdx, spec) => {
          setActiveFrameIndex(frameIdx);
          setActiveActionLabel(FRAME_LABELS[frameIdx] || spec.label);
        },
        onAfterimage: (ghost) => {
          afterimagesRef.current.push(ghost);
        },
        onKidoBeam: (beam) => {
          beamsRef.current.push(beam);
          playActionWebAudio('KIDO', mutedRef.current);
        },
        onHitImpact: ({ target, damageAmount: dmg, newTargetHp, actionType: kind }) => {
          setEnemyHp(newTargetHp);
          playActionWebAudio(kind === 'SWORD' ? 'SWORD' : 'hit', mutedRef.current);
          spawnImpactBurst(target.x, target.y, kind);
          floatingDamagesRef.current.push({
            id: `dmg_${performance.now()}_${Math.random()}`,
            text: `-${dmg.toLocaleString()}`,
            x: target.x + (Math.random() * 24 - 12),
            y: target.y - 128,
            vy: -1.85,
            lifeMs: 920,
            maxLifeMs: 920,
            color: kind === 'SWORD' ? '#67e8f9' : '#e879f9',
            accentColor: kind === 'SWORD' ? 'rgba(56,189,248,0.9)' : 'rgba(192,132,252,0.95)',
            scale: 1,
          });
        },
        onStageLog: (msg) => setActionLog(msg),
      });

      if (!controller.signal.aborted) {
        setIsBusy(false);
        setActiveFrameIndex(0);
        setActiveActionLabel('ยืนเตรียมพร้อม (Idle)');
      }
    },
    [isBusy, spawnImpactBurst]
  );

  // Trigger 15 Captains 5-Pose Combat Action (Basic / Skill / Bankai / Hit Recoil)
  const triggerCaptainPoseAction = useCallback(
    async (pose: Exclude<CaptainPoseKey, 'idle'>) => {
      if (isBusy) return;
      const enemy = enemyActorRef.current;
      const hero = heroActorRef.current;
      const cap = selectedCaptainRef.current;

      if (enemy.hp <= 0) {
        enemy.hp = enemy.maxHp;
        setEnemyHp(enemy.maxHp);
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsBusy(true);

      const wait = (ms: number) =>
        new Promise<boolean>((resolve) => {
          const t = setTimeout(() => resolve(!controller.signal.aborted), ms);
          controller.signal.addEventListener(
            'abort',
            () => {
              clearTimeout(t);
              resolve(false);
            },
            { once: true }
          );
        });

      if (pose === 'hit') {
        setActiveCaptainPose('hit');
        setActiveActionLabel(CAPTAIN_POSE_LABELS.hit);
        setActionLog(`💥 ${enemy.name} โจมตีสวนกลับ! ${cap.name} แสดงท่ากระเด็น (Hit Recoil)`);

        hero.hitFlashTimerMs = 240;
        hero.shakeTimerMs = 260;
        hero.knockbackOffsetX = -26;
        playActionWebAudio('hit', mutedRef.current);
        spawnImpactBurst(hero.x, hero.y, 'HIT');
        const takenDmg = 180 + Math.floor(Math.random() * 55);
        floatingDamagesRef.current.push({
          id: `dmg_cap_${performance.now()}`,
          text: `-${takenDmg}`,
          x: hero.x,
          y: hero.y - 128,
          vy: -1.8,
          lifeMs: 900,
          maxLifeMs: 900,
          color: '#fb7185',
          accentColor: 'rgba(244,63,94,0.95)',
          scale: 1,
        });

        await wait(520);
        if (!controller.signal.aborted) {
          hero.knockbackOffsetX = 0;
          setActiveCaptainPose('idle');
          setActiveActionLabel(CAPTAIN_POSE_LABELS.idle);
          setIsBusy(false);
        }
        return;
      }

      // Captain #1: 7-Step Bankai Sequence + 3-Hit Combo Impact FX on Enemy
      if (cap.id === 1 && pose === 'bankai') {
        setActiveCaptainPose('bankai');
        setActiveActionLabel('ปลดปล่อยสวัสดิกะ 7 สเตป (Bankai)');

        // Step 1: Gather Reiatsu
        setBankaiStepOverride(1);
        setActionLog(`⚡ [1/7] ${cap.name} ปิดตารวบรวมแรงดันวิญญาณ...`);
        if (!(await wait(140))) return;

        // Step 2: Swirling Aura Wind-up
        setBankaiStepOverride(2);
        setActionLog(`⚡ [2/7] ${cap.name} ปลดผนึกดาบฟันวิญญาณ!`);
        if (!(await wait(140))) return;

        // Step 3: Burst Awakening + Dash Forward
        setBankaiStepOverride(3);
        setActionLog(`🔥 [3/7] ${cap.name} พุ่งชุนโปพร้อมจิตสังหารมังกรสายฟ้า!`);
        const targetX = ENEMY_HOME_X - 165;
        const dashSteps = 9;
        for (let i = 1; i <= dashSteps; i += 1) {
          const t = 1 - Math.pow(1 - i / dashSteps, 3);
          hero.x = HERO_HOME_X + (targetX - HERO_HOME_X) * t;
          if (i % 2 === 1) {
            afterimagesRef.current.push({
              id: `cghost_b_${i}_${performance.now()}`,
              x: hero.x,
              y: hero.y,
              frameIndex: 0,
              alpha: 0.42,
            });
          }
          if (!(await wait(16))) return;
        }

        // Step 4: Summon Purple Thunder Dragon
        setBankaiStepOverride(4);
        playActionWebAudio('bankai', mutedRef.current);
        setActionLog(`🐉 [4/7] อัญเชิญมังกรอัสนีม่วง! เตรียมฟาดฟัน 3 คอมโบ!`);
        if (!(await wait(170))) return;

        // Steps 5, 6, 7: 3-Hit Combo with Enemy Impact FX Steps 1, 2, 3
        const comboHits = [
          { step: 5, fxStep: 1, dmg: 420 + Math.floor(Math.random() * 45), scale: 0.92, duration: 220, tag: 'HIT 1!' },
          { step: 6, fxStep: 2, dmg: 540 + Math.floor(Math.random() * 55), scale: 1.06, duration: 220, tag: 'HIT 2!' },
          { step: 7, fxStep: 3, dmg: 880 + Math.floor(Math.random() * 90), scale: 1.24, duration: 360, tag: 'BANKAI FINISH!' },
        ];

        for (const hit of comboHits) {
          setBankaiStepOverride(hit.step);
          playActionWebAudio(hit.fxStep === 3 ? 'bankai' : 'SWORD', mutedRef.current);

          enemy.hp = Math.max(0, enemy.hp - hit.dmg);
          enemy.hitFlashTimerMs = hit.fxStep === 3 ? 280 : 180;
          enemy.shakeTimerMs = hit.fxStep === 3 ? 340 : 200;
          enemy.knockbackOffsetX = hit.fxStep === 3 ? 28 : 14;
          setEnemyHp(enemy.hp);

          activeEnemyHitFxRef.current = {
            step: hit.fxStep,
            x: enemy.x,
            y: enemy.y,
            lifeMs: hit.duration + 60,
            maxLifeMs: hit.duration + 60,
            scale: hit.scale,
          };
          spawnImpactBurst(enemy.x, enemy.y, hit.fxStep === 3 ? 'BANKAI' : 'KIDO');

          floatingDamagesRef.current.push({
            id: `dmg_b_${hit.step}_${performance.now()}`,
            text: `${hit.tag} -${hit.dmg.toLocaleString()}`,
            x: enemy.x + (hit.fxStep === 2 ? -18 : hit.fxStep === 1 ? 16 : 0),
            y: enemy.y - (118 + hit.fxStep * 16),
            vy: -1.9,
            lifeMs: 920,
            maxLifeMs: 920,
            color: hit.fxStep === 3 ? '#fde047' : '#e879f9',
            accentColor: hit.fxStep === 3 ? 'rgba(250,204,21,0.95)' : 'rgba(168,85,247,0.95)',
            scale: hit.fxStep === 3 ? 1.18 : 0.94,
          });

          setActionLog(
            `💥 [${hit.step}/7] คอมโบครั้งที่ ${hit.fxStep}/3 (${hit.tag}) สร้างความเสียหาย ${hit.dmg.toLocaleString()}!`
          );
          if (!(await wait(hit.duration))) return;
        }

        // Return to home tile
        for (let i = 1; i <= dashSteps; i += 1) {
          const t = i / dashSteps;
          hero.x = targetX + (HERO_HOME_X - targetX) * t;
          if (!(await wait(16))) return;
        }

        hero.x = HERO_HOME_X;
        hero.y = HERO_HOME_Y;
        if (!controller.signal.aborted) {
          setBankaiStepOverride(null);
          setActiveCaptainPose('idle');
          setActiveActionLabel(CAPTAIN_POSE_LABELS.idle);
          setIsBusy(false);
        }
        return;
      }

      setBankaiStepOverride(null);
      const isBankai = pose === 'bankai';
      const isSkill = pose === 'skill';
      const dmg = (isBankai ? 1480 : isSkill ? 960 : 540) + Math.floor(Math.random() * 90);

      // Step 1: Dash forward with Shunpo ghosts
      setActiveCaptainPose(isBankai ? 'bankai' : 'basic');
      setActiveActionLabel(CAPTAIN_POSE_LABELS[pose]);
      setActionLog(`⚡ ${cap.name} พุ่งชุนโปเข้าประชิดเป้าหมาย (${CAPTAIN_POSE_LABELS[pose]})`);

      const targetX = ENEMY_HOME_X - 126;
      const steps = 10;
      for (let i = 1; i <= steps; i += 1) {
        const t = 1 - Math.pow(1 - i / steps, 3);
        hero.x = HERO_HOME_X + (targetX - HERO_HOME_X) * t;
        if (i % 2 === 1) {
          afterimagesRef.current.push({
            id: `cghost_${i}_${performance.now()}`,
            x: hero.x,
            y: hero.y,
            frameIndex: 0,
            alpha: 0.45,
          });
        }
        if (!(await wait(18))) return;
      }

      // Step 2: Unleash Attack Pose + Impact
      setActiveCaptainPose(pose);
      playActionWebAudio(isBankai ? 'bankai' : isSkill ? 'KIDO' : 'SWORD', mutedRef.current);

      enemy.hp = Math.max(0, enemy.hp - dmg);
      enemy.hitFlashTimerMs = isBankai ? 280 : 210;
      enemy.shakeTimerMs = isBankai ? 320 : 240;
      enemy.knockbackOffsetX = isBankai ? 26 : 18;
      setEnemyHp(enemy.hp);

      spawnImpactBurst(enemy.x, enemy.y, isBankai ? 'BANKAI' : isSkill ? 'KIDO' : 'SWORD');
      floatingDamagesRef.current.push({
        id: `dmg_c_${performance.now()}`,
        text: isBankai ? `BANKAI -${dmg.toLocaleString()}!` : `-${dmg.toLocaleString()}`,
        x: enemy.x + (Math.random() * 20 - 10),
        y: enemy.y - 134,
        vy: -1.9,
        lifeMs: 980,
        maxLifeMs: 980,
        color: isBankai ? '#fde047' : isSkill ? '#e879f9' : '#67e8f9',
        accentColor: isBankai
          ? 'rgba(250,204,21,0.95)'
          : isSkill
            ? 'rgba(192,132,252,0.95)'
            : 'rgba(56,189,248,0.9)',
        scale: isBankai ? 1.15 : 1,
      });

      setActionLog(
        `💥 ${cap.name} ปล่อยท่า "${isSkill ? cap.skillName : CAPTAIN_POSE_LABELS[pose]}" สร้างความเสียหาย ${dmg.toLocaleString()}!`
      );

      if (!(await wait(isBankai ? 460 : 340))) return;

      // Step 3: Return to home tile
      setActiveCaptainPose(isBankai ? 'bankai' : 'basic');
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        hero.x = targetX + (HERO_HOME_X - targetX) * t;
        if (!(await wait(18))) return;
      }

      hero.x = HERO_HOME_X;
      hero.y = HERO_HOME_Y;
      if (!controller.signal.aborted) {
        setActiveCaptainPose('idle');
        setActiveActionLabel(CAPTAIN_POSE_LABELS.idle);
        setIsBusy(false);
      }
    },
    [isBusy, spawnImpactBurst]
  );

  const handleResetEnemyHp = useCallback(() => {
    enemyActorRef.current.hp = enemyActorRef.current.maxHp;
    enemyActorRef.current.hitFlashTimerMs = 0;
    enemyActorRef.current.shakeTimerMs = 0;
    enemyActorRef.current.knockbackOffsetX = 0;
    setEnemyHp(enemyActorRef.current.maxHp);
    floatingDamagesRef.current = [];
    setActionLog(
      `รีเซ็ตพลังชีวิตของ ${enemyActorRef.current.name} เต็ม ${enemyActorRef.current.maxHp.toLocaleString()} HP`
    );
  }, []);

  const previewCells = useMemo(
    () => [
      { index: 0, hit: false },
      { index: 1, hit: false },
      { index: 2, hit: true },
      { index: 3, hit: false },
      { index: 4, hit: false },
      { index: 5, hit: false },
      { index: 6, hit: true },
      { index: 7, hit: false },
    ],
    []
  );

  if (!isOpen) return null;

  const hpPct = Math.max(0, Math.min(100, Math.round((enemyHp / Math.max(1, enemyMaxHp)) * 100)));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-2xl bg-[#141024] border-2 border-[#FACC15]/85 shadow-[0_0_48px_rgba(0,0,0,0.92)] p-4 sm:p-5 space-y-3 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FACC15]/25 pb-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-[#FACC15] flex items-center gap-2">
              <Swords className="w-5 h-5 shrink-0" />
              <span>ระบบอนิเมชันต่อสู้ 15 หัวหน้าหน่วย &amp; ยมทูต 50 ตัว</span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
              {unitMode === 'captains'
                ? 'หัวหน้าหน่วยทั้ง 15 ตัว · ครบ 5 ท่าเฉพาะตัว (Idle · Basic Slash · Skill · Bankai · Hit Recoil)'
                : `ยมทูต 50 หัว Paper Doll 2×4${
                    sheetDimensions ? ` (${sheetDimensions.w}×${sheetDimensions.h}px)` : ''
                  } · สวมหัวตาม Anchor Point ทั้ง 8 เฟรม`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg bg-[#231D3B] border border-[#FACC15]/50 hover:border-[#FACC15] text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title={muted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
              <span>{muted ? 'ปิดเสียง' : 'เสียงเอฟเฟกต์'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#231D3B] border border-[#FACC15]/50 hover:border-[#FACC15] text-slate-200 hover:text-white cursor-pointer"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Switcher: 15 Captains vs 50 Reapers */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleSwitchMode('captains')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border-2 transition cursor-pointer whitespace-nowrap ${
              unitMode === 'captains'
                ? 'bg-[#FACC15] text-[#141024] border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.35)]'
                : 'bg-[#1b1530] text-slate-200 border-white/15 hover:border-[#FACC15]/60'
            }`}
          >
            <Crown className="w-4 h-4 shrink-0" />
            <span>หัวหน้าหน่วยทั้ง 15 ตัว (5 ท่าเฉพาะตัว)</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleSwitchMode('reapers')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-2 border-2 transition cursor-pointer whitespace-nowrap ${
              unitMode === 'reapers'
                ? 'bg-cyan-400 text-[#0f172a] border-cyan-300 shadow-[0_0_14px_rgba(56,189,248,0.35)]'
                : 'bg-[#1b1530] text-slate-200 border-white/15 hover:border-cyan-400/60'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>ยมทูต 50 ตัว (Paper Doll 2×4 Head Swap)</span>
          </button>
        </div>

        {/* Character Selector Strip (15 Captains OR 50 Reapers) */}
        {unitMode === 'captains' ? (
          <div className="bg-[#1b1530] border border-[#FACC15]/30 rounded-xl px-3 py-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#FACC15] flex items-center gap-1.5 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5" />
                <span>เลือกหัวหน้าหน่วย (1–15):</span>
              </span>
              <span className="text-amber-100 font-bold tabular-nums whitespace-nowrap">
                #{String(selectedCaptain.id).padStart(2, '0')} {selectedCaptain.name} ({selectedCaptain.squad} · ระดับ {selectedCaptain.rarity})
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {SORTED_CAPTAINS.map((cap) => {
                const active = cap.id === selectedCaptain.id;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSelectCaptain(cap)}
                    title={`#${cap.id} ${cap.name} (${cap.squad})`}
                    className={`shrink-0 w-11 h-11 rounded-lg border transition relative overflow-hidden bg-[#110d20] cursor-pointer ${
                      active
                        ? 'border-[#FACC15] ring-2 ring-[#FACC15]/50 scale-105'
                        : 'border-white/15 hover:border-[#FACC15]/60'
                    } ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <img
                      src={cap.idleSrc}
                      alt={cap.name}
                      className="w-full h-full object-contain [image-rendering:pixelated]"
                      referrerPolicy="no-referrer"
                    />
                    <span
                      className={`absolute bottom-0 right-0 px-1 text-[9px] font-black tabular-nums leading-tight rounded-tl ${
                        cap.rarity === 'S'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-black/80 text-slate-200'
                      }`}
                    >
                      {cap.id}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-[#1b1530] border border-cyan-400/25 rounded-xl px-3 py-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-cyan-300 flex items-center gap-1.5 whitespace-nowrap">
                <Users className="w-3.5 h-3.5" />
                <span>เลือกหัวยมทูตเพื่อสลับสวมทับ (50 แบบ):</span>
              </span>
              <span className="text-amber-200 font-bold tabular-nums whitespace-nowrap">
                กำลังสวม: #{String(selectedReaper.id).padStart(2, '0')} {selectedReaper.name} ({selectedReaper.squad})
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {SORTED_REAPER_HEADS.map((r) => {
                const active = r.id === selectedReaper.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSelectReaper(r)}
                    title={`#${r.id} ${r.name} (${r.squad})`}
                    className={`shrink-0 w-10 h-10 rounded-lg border transition relative overflow-hidden bg-[#110d20] cursor-pointer ${
                      active
                        ? 'border-[#FACC15] ring-2 ring-[#FACC15]/50 scale-105'
                        : 'border-white/15 hover:border-cyan-300/60'
                    } ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <img
                      src={r.headSrc}
                      alt={r.name}
                      className="w-full h-full object-contain [image-rendering:pixelated]"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute bottom-0 right-0 px-1 text-[9px] font-black bg-black/75 text-slate-200 tabular-nums leading-tight rounded-tl">
                      {r.id}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Target Enemy Switcher & Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#1b1530] border border-white/10 rounded-xl px-3.5 py-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-300 whitespace-nowrap">เลือกศัตรูฮอลโลว์:</span>
            {HOLLOW_TARGETS.map((target, idx) => {
              const active = idx === selectedHollowIdx;
              return (
                <button
                  key={target.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleSelectHollow(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#FACC15] text-[#141024] shadow-sm'
                      : 'bg-[#231D3B] text-slate-200 border border-white/15 hover:border-[#FACC15]/60'
                  } ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  {target.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span className="text-slate-300">
              HP ศัตรู:{' '}
              <strong className={hpPct <= 30 ? 'text-rose-400' : 'text-emerald-300'}>
                {enemyHp.toLocaleString()} / {enemyMaxHp.toLocaleString()}
              </strong>
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={handleResetEnemyHp}
              className="px-2.5 py-1 rounded-lg bg-[#231D3B] border border-emerald-400/50 hover:border-emerald-300 text-emerald-200 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>รีเซ็ต HP</span>
            </button>
          </div>
        </div>

        {/* HTML5 Canvas Tactical Combat Stage */}
        <div className="relative rounded-xl overflow-hidden border-2 border-[#FACC15]/70 bg-[#0d0919] shadow-inner">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-auto block select-none"
          />

          <div className="bg-[#0e0a1b]/95 border-t border-white/10 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span className="text-amber-100 font-semibold truncate">{actionLog}</span>
            </div>
            <span className="text-cyan-300 font-bold tabular-nums whitespace-nowrap">
              {unitMode === 'captains'
                ? `${activeCaptainPose.toUpperCase()} · ${activeActionLabel}`
                : `Frame #${activeFrameIndex} · ${activeActionLabel}`}
            </span>
          </div>

          {assetLoadError && (
            <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-4 text-sm font-bold text-rose-300">
              {assetLoadError}
            </div>
          )}
        </div>

        {/* Interactive Combat Action Controls */}
        {unitMode === 'captains' ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => triggerCaptainPoseAction('basic')}
              className={`py-2.5 px-3 rounded-xl border-2 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition whitespace-nowrap ${
                isBusy
                  ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-600 to-blue-700 hover:brightness-110 border-cyan-300 text-white shadow-[0_0_16px_rgba(56,189,248,0.35)] cursor-pointer'
              }`}
            >
              <Swords className="w-4 h-4 shrink-0" />
              <span>ฟันดาบปกติ (Basic)</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => triggerCaptainPoseAction('skill')}
              className={`py-2.5 px-3 rounded-xl border-2 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition whitespace-nowrap ${
                isBusy
                  ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-700 to-fuchsia-700 hover:brightness-110 border-fuchsia-300 text-white shadow-[0_0_16px_rgba(192,132,252,0.35)] cursor-pointer'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>ท่าไม้ตาย (Skill)</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => triggerCaptainPoseAction('bankai')}
              className={`py-2.5 px-3 rounded-xl border-2 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition whitespace-nowrap ${
                isBusy
                  ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 border-[#FACC15] text-slate-950 shadow-[0_0_18px_rgba(250,204,21,0.45)] cursor-pointer'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span>สวัสดิกะ (Bankai)</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => triggerCaptainPoseAction('hit')}
              className={`py-2.5 px-3 rounded-xl border-2 font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition whitespace-nowrap ${
                isBusy
                  ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-rose-700 to-red-800 hover:brightness-110 border-rose-400 text-white shadow-[0_0_16px_rgba(244,63,94,0.35)] cursor-pointer'
              }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>โดนโจมตี (Hit)</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => triggerCombatMove('SWORD')}
              className={`py-2.5 px-5 rounded-xl border-2 font-black text-sm flex items-center justify-center gap-2.5 transition whitespace-nowrap ${
                isBusy
                  ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-600 to-blue-700 hover:brightness-110 border-cyan-300 text-white shadow-[0_0_20px_rgba(56,189,248,0.4)] cursor-pointer'
              }`}
            >
              <Swords className="w-5 h-5 shrink-0" />
              <span>ฟันดาบ (Sword Slash)</span>
              <span className="text-xs font-bold text-cyan-100/90 tabular-nums">
                พุ่งประชิด · Hit Frame #2
              </span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => triggerCombatMove('KIDO')}
              className={`py-2.5 px-5 rounded-xl border-2 font-black text-sm flex items-center justify-center gap-2.5 transition whitespace-nowrap ${
                isBusy
                  ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-700 to-fuchsia-700 hover:brightness-110 border-fuchsia-300 text-white shadow-[0_0_20px_rgba(192,132,252,0.4)] cursor-pointer'
              }`}
            >
              <Sparkles className="w-5 h-5 shrink-0" />
              <span>ร่ายวิถีมาร (Kido Cast)</span>
              <span className="text-xs font-bold text-fuchsia-100/90 tabular-nums">
                ยืนร่ายยิงลำแสง · Hit Frame #6
              </span>
            </button>
          </div>
        )}

        {/* Inspector Strip (5 Captain Poses OR 8 Reaper Frames) */}
        {unitMode === 'captains' ? (
          <div className="rounded-xl bg-[#1b1530] border border-white/10 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-200">
                {selectedCaptain.id === 1
                  ? 'ท่าต่อสู้พื้นฐาน & ปลดปล่อยสวัสดิกะทั้ง 7 สเตป (หัวหน้าหน่วย #01)'
                  : `สไปรท์ทั้ง 5 ท่าของหัวหน้าหน่วย #${String(selectedCaptain.id).padStart(2, '0')} ${selectedCaptain.name}`}
              </span>
              <span className="text-slate-400 whitespace-nowrap">
                สกิลประจำตัว: {selectedCaptain.skillName}
              </span>
            </div>

            {selectedCaptain.id === 1 ? (
              <div className="space-y-3">
                {/* 4 Base Combat Poses */}
                <div>
                  <div className="text-[11px] font-bold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>4 ท่าต่อสู้พื้นฐาน (Base Combat Poses)</span>
                    <span className="text-slate-400 text-[10px]">Idle · Basic · Skill · Hit</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { key: 'idle', pose: 'idle' as CaptainPoseKey, label: 'ยืนเตรียมพร้อม (Idle)', src: getCaptainPoseSrc(1, 'idle') },
                      { key: 'basic', pose: 'basic' as CaptainPoseKey, label: 'ฟันดาบปกติ (Basic)', src: getCaptainPoseSrc(1, 'basic') },
                      { key: 'skill', pose: 'skill' as CaptainPoseKey, label: 'ท่าไม้ตาย (Skill)', src: getCaptainPoseSrc(1, 'skill') },
                      { key: 'hit', pose: 'hit' as CaptainPoseKey, label: 'โดนโจมตี (Hit)', src: getCaptainPoseSrc(1, 'hit') },
                    ].map((item) => {
                      const isCurrent = activeCaptainPose === item.pose && bankaiStepOverride === null;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setActiveCaptainPose(item.pose);
                            setBankaiStepOverride(null);
                            setActiveActionLabel(item.label);
                          }}
                          className={`rounded-lg p-2 border flex items-center gap-2.5 text-left transition cursor-pointer ${
                            isCurrent
                              ? 'bg-[#2c214d] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                              : 'bg-[#141024] border-white/10 hover:border-[#FACC15]/50'
                          }`}
                        >
                          <div className="w-11 h-11 rounded bg-[#0b0814] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                            <img
                              src={item.src}
                              alt={item.key}
                              className="w-10 h-10 object-contain [image-rendering:pixelated]"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className={`text-[11px] font-black uppercase ${isCurrent ? 'text-[#FACC15]' : 'text-white'}`}>
                              {item.pose}
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">{item.label}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 7 Bankai Steps */}
                <div>
                  <div className="text-[11px] font-bold text-amber-300 mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      สวัสดิกะทั้ง 7 สเตป (Bankai 7 Steps)
                    </span>
                    <span className="text-amber-200/70 text-[10px]">คลิกเลือกดูแต่ละสเตปบนแคนวาส</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                    {[
                      { s: 1, name: 'สมาธิพลัง', label: '1. รวบรวมพลังวิญญาณ' },
                      { s: 2, name: 'ปลดดาบ', label: '2. ปลดผนึกดาบฟันวิญญาณ' },
                      { s: 3, name: 'ชุนโปพุ่ง', label: '3. พุ่งชุนโปอัสนี' },
                      { s: 4, name: 'มังกรคำราม', label: '4. อัญเชิญมังกรสายฟ้า' },
                      { s: 5, name: 'คอมโบ 1', label: '5. ฟันคลื่นอัสนี 1' },
                      { s: 6, name: 'คอมโบ 2', label: '6. ฟันคลื่นอัสนี 2' },
                      { s: 7, name: 'เผด็จศึก', label: '7. มังกรทะลวงเผด็จศึก' },
                    ].map((st) => {
                      const isCurrent = activeCaptainPose === 'bankai' && bankaiStepOverride === st.s;
                      return (
                        <button
                          key={st.s}
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setActiveCaptainPose('bankai');
                            setBankaiStepOverride(st.s);
                            setActiveActionLabel(`สวัสดิกะ สเตป #${st.s}: ${st.label}`);
                          }}
                          className={`rounded-lg p-1.5 border flex flex-col items-center text-center transition cursor-pointer ${
                            isCurrent
                              ? 'bg-[#2c214d] border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.5)] scale-[1.02]'
                              : 'bg-[#141024] border-white/10 hover:border-amber-400/50'
                          }`}
                        >
                          <div className="w-12 h-12 rounded bg-[#0b0814] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center mb-1">
                            <img
                              src={getCaptainPoseSrc(1, 'bankai', st.s)}
                              alt={`Step ${st.s}`}
                              className="w-11 h-11 object-contain [image-rendering:pixelated]"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="w-full">
                            <div className={`text-[11px] font-black uppercase ${isCurrent ? 'text-[#FACC15]' : 'text-amber-200'}`}>
                              Step #{st.s}
                            </div>
                            <div className="text-[9.5px] text-slate-300 truncate w-full px-0.5">{st.name}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {CAPTAIN_POSE_ORDER.map((pose) => {
                  const isCurrent = activeCaptainPose === pose;
                  return (
                    <button
                      key={pose}
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setActiveCaptainPose(pose);
                        setActiveActionLabel(CAPTAIN_POSE_LABELS[pose]);
                      }}
                      className={`rounded-lg p-2 border flex items-center gap-2 text-left transition cursor-pointer ${
                        isCurrent
                          ? 'bg-[#2c214d] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                          : 'bg-[#141024] border-white/10 hover:border-[#FACC15]/50'
                      }`}
                    >
                      <div className="w-12 h-12 rounded bg-[#0b0814] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                        <img
                          src={getCaptainPoseSrc(selectedCaptain.id, pose)}
                          alt={pose}
                          className="w-11 h-11 object-contain [image-rendering:pixelated]"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-[11px] font-black uppercase ${
                            isCurrent ? 'text-[#FACC15]' : 'text-white'
                          }`}
                        >
                          {pose}
                        </div>
                        <div className="text-[10px] text-slate-300 truncate">
                          {CAPTAIN_POSE_LABELS[pose]}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-[#1b1530] border border-white/10 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-200">
                พรีวิวประกอบ Base Body + หัว #{String(selectedReaper.id).padStart(2, '0')} ทั้ง 8 เฟรม (0–3 ดาบ · 4–7 วิถีมาร)
              </span>
              <span className="text-slate-400 tabular-nums">
                อัตราเฟรม: {Math.round(1000 / COMBAT_ANIMATIONS.sword_slash.frameDurationMs)} FPS (
                {COMBAT_ANIMATIONS.sword_slash.frameDurationMs}ms/เฟรม)
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {previewCells.map((cell) => {
                const isCurrent = activeFrameIndex === cell.index;
                return (
                  <div
                    key={cell.index}
                    className={`rounded-lg p-1.5 border flex items-center gap-2 transition ${
                      isCurrent
                        ? 'bg-[#2c214d] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                        : cell.hit
                          ? 'bg-[#141024] border-rose-400/45'
                          : 'bg-[#141024] border-white/10'
                    }`}
                  >
                    <div className="w-12 h-12 rounded bg-[#0b0814] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                      <SpriteFrameThumbnail
                        baseBodyImg={loadedSheetState?.img || null}
                        frames={loadedSheetState?.slices || []}
                        frameIndex={cell.index}
                        headImg={loadedHeadImg}
                        faceAnchor={selectedReaper.faceAnchor}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 text-[11px] font-black tabular-nums">
                        <span className={isCurrent ? 'text-[#FACC15]' : 'text-white'}>
                          F{cell.index}
                        </span>
                        {cell.hit && (
                          <span className="text-[10px] font-black text-rose-300">HIT</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-300 truncate">
                        {FRAME_LABELS[cell.index]}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
