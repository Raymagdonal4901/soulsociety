import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Swords,
  Zap,
  Flame,
  Snowflake,
  Moon,
  Volume2,
  VolumeX,
  FastForward,
  Bot,
  LogOut,
  AlertTriangle,
  Trophy,
  Skull,
  Sparkles,
  RotateCcw,
  PackageOpen,
  ArrowRight,
  PauseCircle,
} from 'lucide-react';
import { getRarityVisual } from '../data/rarityEffects';
import {
  computeShunpoTimeline,
  executeEnemyTurn,
  executePlayerAction,
  getEffectiveActorSpeed,
  isOverdriveWindow,
  pickBestAutoAction,
} from '../utils/turnBasedEngine';
import { CharacterAvatar } from './CharacterAvatar';
import { CombatBackdrop } from './CombatBackdrop';
import {
  PixelCoinIcon,
  PixelTicketIcon,
  PixelShardIcon,
  PixelOreIcon,
  PixelSkullIcon,
  PixelScrollIcon,
  PixelGiftIcon,
  PixelMaskIcon,
  PixelSwordIcon,
} from './PixelIcons';

function playCombatSfx(sfx, muted) {
  if (muted || !sfx || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    const map = {
      hit: { freq: 240, end: 110, type: 'triangle', dur: 0.11 },
      crit: { freq: 540, end: 180, type: 'sawtooth', dur: 0.16 },
      skill: { freq: 440, end: 680, type: 'sine', dur: 0.18 },
      parry: { freq: 780, end: 980, type: 'triangle', dur: 0.15 },
      bankai: { freq: 210, end: 660, type: 'sawtooth', dur: 0.28 },
      mask: { freq: 180, end: 380, type: 'square', dur: 0.16 },
      ultimate: { freq: 300, end: 880, type: 'sawtooth', dur: 0.32 },
      overdrive: { freq: 160, end: 920, type: 'sawtooth', dur: 0.36 },
      enemyHit: { freq: 150, end: 70, type: 'square', dur: 0.12 },
      enemyUlt: { freq: 110, end: 55, type: 'sawtooth', dur: 0.25 },
      warning: { freq: 620, end: 420, type: 'triangle', dur: 0.18 },
      stun: { freq: 200, end: 130, type: 'sine', dur: 0.12 },
      berserk: { freq: 190, end: 480, type: 'sawtooth', dur: 0.2 },
    };
    const cfg = map[sfx] || map.hit;
    osc.type = cfg.type;
    osc.frequency.setValueAtTime(cfg.freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, cfg.end), now + cfg.dur);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.dur);
    osc.start(now);
    osc.stop(now + cfg.dur + 0.02);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, Math.round((cfg.dur + 0.08) * 1000));
  } catch {
    // Ignore browser audio autoplay lock
  }
}

function ElementIcon({ element, className = 'w-3.5 h-3.5' }) {
  switch (element) {
    case 'fire':
      return <Flame className={`${className} text-rose-400`} title="ธาตุเพลิง" />;
    case 'ice':
      return <Snowflake className={`${className} text-sky-400`} title="ธาตุเหมันต์" />;
    case 'lightning':
      return <Zap className={`${className} text-amber-300`} title="ธาตุอัสนี" />;
    case 'shadow':
    default:
      return <Moon className={`${className} text-purple-400`} title="ธาตุอนธการ" />;
  }
}

// ตำแหน่งยืน 2 แถวเยื้องบนพื้นสนามรบด้านล่าง 2.5D (หน้า 3 ตัว / หลัง 2 ตัว) ฝั่งซ้ายสนามรบ (หน่วยเป็น % จากซ้าย/บน)
const ALLY_FORMATION_SLOTS = [
  { x: 37, y: 70, row: 'front' },
  { x: 31, y: 78, row: 'front' },
  { x: 24, y: 85, row: 'front' },
  { x: 17, y: 71, row: 'back' },
  { x: 10, y: 84, row: 'back' },
];

// ตำแหน่งยืนบนพื้นสนามรบด้านล่าง ฝั่งขวา (รองรับ 2, 3, 4, 5 ตัว และวางบอสไว้ด้านหลังสุดเสมอ)
function getEnemyFormationSlot(enemies = [], idx = 0) {
  const count = enemies.length;
  if (count <= 2) {
    const slots2 = [
      { x: 72, y: 74 },
      { x: 84, y: 81 },
    ];
    return slots2[idx] || slots2[0];
  }
  if (count === 3) {
    const slots3 = [
      { x: 70, y: 71 },
      { x: 74, y: 84 },
      { x: 87, y: 77 },
    ];
    return slots3[idx] || slots3[0];
  }
  if (count === 4) {
    const slots4 = [
      { x: 68, y: 71 },
      { x: 73, y: 84 },
      { x: 85, y: 70 },
      { x: 89, y: 83 },
    ];
    return slots4[idx] || slots4[0];
  }
  // 5 ตัว (เช่น 1-10 หรือโซน 2-10): idx 0 (Boss / จ่าฝูง) ยืนอยู่ด้านหลังสุด (x=91) ส่วนอีก 4 ตัวยืนแถวหน้า-กลาง
  const slots5 = [
    { x: 91, y: 76 },
    { x: 66, y: 72 },
    { x: 69, y: 85 },
    { x: 78, y: 70 },
    { x: 81, y: 84 },
  ];
  return slots5[idx] || slots5[0];
}

export function TacticalCombatArena({
  initialState,
  onExitWithoutClaim,
  onCompleteCombat,
  onAdvanceNextStage,
  onRestartDemo,
}) {
  const [combat, setCombat] = useState(() => initialState);
  const [muted, setMuted] = useState(false);
  const [animStage, setAnimStage] = useState('idle'); // 'idle' | 'move' | 'vfx' | 'impact' | 'return'
  const [activeAnim, setActiveAnim] = useState(null);
  const [actorMotion, setActorMotion] = useState(null);
  const [floatingHits, setFloatingHits] = useState([]);
  const [swapOriginUid, setSwapOriginUid] = useState(null);
  const [showBossBanner, setShowBossBanner] = useState(() =>
    Boolean(initialState?.enemies?.some((e) => e.isBoss))
  );

  const arenaRef = useRef(null);
  const combatRef = useRef(combat);
  const completedReportedRef = useRef(false);
  const timersRef = useRef([]);

  useEffect(() => {
    if (!showBossBanner) return undefined;
    const hideDelay = Math.round(1800 * Math.max(0.65, 1 / (initialState?.speedMult || 1)));
    const timer = setTimeout(() => {
      setShowBossBanner(false);
    }, hideDelay);
    return () => clearTimeout(timer);
  }, [showBossBanner, initialState?.speedMult]);

  useEffect(() => {
    combatRef.current = combat;
  }, [combat]);

  const clearAllTimers = useCallback(() => {
    for (const t of timersRef.current) {
      clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const speedFactor = combat.speedMult === 3 ? 0.42 : combat.speedMult === 2 ? 0.65 : 1;

  // Animation Queue: Move to Target -> Strike / VFX -> Impact Flash + Floating Numbers -> Return to Formation
  const runAnimationSequence = useCallback(
    (nextState, sfx, animEvent) => {
      if (!animEvent) {
        setCombat(nextState);
        return;
      }

      const currCombat = combatRef.current;
      const arenaW = arenaRef.current?.clientWidth || 900;
      const arenaH = arenaRef.current?.clientHeight || 400;

      // หาพิกัดผู้โจมตีและเป้าหมายจากตำแหน่งปัจจุบันบนสนามรบ
      let ax = 26;
      let ay = 50;
      if (animEvent.isEnemy) {
        const eIdx = (currCombat.enemies || []).findIndex((e) => e.uid === animEvent.attackerUid);
        const slot = getEnemyFormationSlot(currCombat.enemies || [], Math.max(0, eIdx));
        ax = slot.x;
        ay = slot.y;
      } else {
        const aIdx = (currCombat.allies || []).findIndex((a) => a.uid === animEvent.attackerUid);
        const slot = ALLY_FORMATION_SLOTS[Math.max(0, aIdx)] || ALLY_FORMATION_SLOTS[0];
        ax = slot.x;
        ay = slot.y;
      }

      const firstTargetUid = animEvent.targetUids?.[0];
      let tx = animEvent.isEnemy ? 28 : 72;
      let ty = ay;
      if (firstTargetUid) {
        if (animEvent.isEnemy) {
          const tAllyIdx = (currCombat.allies || []).findIndex((a) => a.uid === firstTargetUid);
          if (tAllyIdx >= 0) {
            const tSlot = ALLY_FORMATION_SLOTS[tAllyIdx] || ALLY_FORMATION_SLOTS[0];
            tx = tSlot.x;
            ty = tSlot.y;
          }
        } else {
          const tEnemyIdx = (currCombat.enemies || []).findIndex((e) => e.uid === firstTargetUid);
          if (tEnemyIdx >= 0) {
            const tSlot = getEnemyFormationSlot(currCombat.enemies || [], tEnemyIdx);
            tx = tSlot.x;
            ty = tSlot.y;
          }
        }
      }

      const isBuffInPlace = ['bankai', 'toggleMask', 'parry', 'skip', 'stun', 'warning'].includes(
        animEvent.actionType
      );
      const isRangedCast =
        !isBuffInPlace && (animEvent.vfxType === 'cero' || animEvent.actionType === 'ultimate');
      const mode = isBuffInPlace ? 'buff' : isRangedCast ? 'ranged' : 'melee';

      let destX = ax;
      let destY = ay;
      if (mode === 'buff') {
        destX = animEvent.isEnemy ? ax - 2.5 : ax + 3;
        destY = ay;
      } else if (mode === 'ranged') {
        destX = animEvent.isEnemy ? Math.max(54, ax - 18) : Math.min(48, ax + 18);
        destY = ty;
      } else {
        // พุ่งข้ามสนามไปยืนชิดหน้าเป้าหมาย!
        destX = animEvent.isEnemy ? tx + 10 : tx - 10;
        destY = ty;
      }

      const dx = Math.round(((destX - ax) / 100) * arenaW);
      const dy = Math.round(((destY - ay) / 100) * arenaH);

      const tMove = Math.round(260 * speedFactor);
      const tVfx = Math.round(230 * speedFactor);
      const tImpact = Math.round(280 * speedFactor);
      const tReturn = Math.round(220 * speedFactor);

      setSwapOriginUid(null);
      setActiveAnim(animEvent);
      setActorMotion({
        uid: animEvent.attackerUid,
        isEnemy: animEvent.isEnemy,
        dx,
        dy,
        mode,
        targetX: tx,
        targetY: ty,
      });
      setAnimStage('move');

      const timer1 = setTimeout(() => {
        setAnimStage('vfx');
        playCombatSfx(sfx, muted);
      }, tMove);

      const timer2 = setTimeout(() => {
        setAnimStage('impact');
        setCombat(nextState);
        if (animEvent.hits?.length) {
          setFloatingHits(
            animEvent.hits.map((h, i) => ({
              ...h,
              key: `${animEvent.id}_${h.targetUid}_${i}`,
            }))
          );
        }
      }, tMove + tVfx);

      const timer3 = setTimeout(() => {
        setAnimStage('return');
        setActorMotion(null);
      }, tMove + tVfx + tImpact);

      const timer4 = setTimeout(() => {
        setAnimStage('idle');
        setActiveAnim(null);
        setFloatingHits([]);
      }, tMove + tVfx + tImpact + tReturn);

      timersRef.current.push(timer1, timer2, timer3, timer4);
    },
    [muted, speedFactor]
  );

  // Auto-Battle Only Driver (Allies & Enemies alternate by SPD automatically)
  useEffect(() => {
    if (!combat || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return undefined;
    if (showBossBanner || animStage !== 'idle') return undefined;

    const waitMs = Math.round(320 * speedFactor);
    const timer = setTimeout(() => {
      if (combat.phase === 'ENEMY_TURN') {
        const { nextState, sfx, animEvent } = executeEnemyTurn(combat);
        runAnimationSequence(nextState, sfx, animEvent);
        return;
      }
      const curr = combat.allies.find((a) => a.uid === combat.activeUid);
      if (!curr) return;
      const aiChoice =
        curr.stunTurns > 0 || curr.isBerserk
          ? { actionType: 'basic', targetUid: combat.selectedTargetUid }
          : pickBestAutoAction(combat);
      const { nextState, sfx, animEvent } = executePlayerAction(combat, aiChoice.actionType, aiChoice.targetUid);
      runAnimationSequence(nextState, sfx, animEvent);
    }, waitMs);

    return () => clearTimeout(timer);
  }, [combat, animStage, speedFactor, showBossBanner, runAnimationSequence]);

  const hasBossInStage = Boolean(
    (combat?.enemies || []).some((e) => e.isBoss) || combat?.enemy?.isBoss
  );
  const isZoneSubStageProgress =
    combat?.encounterType === 'zone' &&
    combat?.zoneStage >= 1 &&
    combat?.zoneStage <= 3 &&
    (combat?.subStage || 1) < 10 &&
    !hasBossInStage;

  // Auto-advance เฉพาะช่วงด่านย่อยภายในโซน 1–3 (X-1 ถึง X-9) เท่านั้น
  // เมื่อผ่านโซน (X-10 หรือ โซน 4+) หรือปราบบอสได้ หรือตายทั้งทีม ให้หยุดอัตโนมัติและแสดงของที่ดรอปได้
  const shouldAutoAdvance = Boolean(
    combat?.phase === 'VICTORY' &&
      onAdvanceNextStage &&
      !combat?.isDemo &&
      isZoneSubStageProgress
  );
  useEffect(() => {
    if (!shouldAutoAdvance || animStage !== 'idle') return undefined;

    const advanceDelayMs = Math.round(1350 * speedFactor);
    const timer = setTimeout(() => {
      if (completedReportedRef.current) return;
      completedReportedRef.current = true;
      onAdvanceNextStage(combat);
    }, advanceDelayMs);

    return () => clearTimeout(timer);
  }, [shouldAutoAdvance, animStage, speedFactor, onAdvanceNextStage, combat]);

  // คลิกตัวละครฝั่งเรา เพื่อสลับตำแหน่งยืน (แถวหน้า <-> แถวหลัง) บนสนามรบ
  const handleRepositionAlly = (allyUid) => {
    if (animStage !== 'idle' || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
    if (!swapOriginUid) {
      setSwapOriginUid(allyUid);
      return;
    }
    if (swapOriginUid === allyUid) {
      setSwapOriginUid(null);
      return;
    }
    setCombat((prev) => {
      const idxA = prev.allies.findIndex((a) => a.uid === swapOriginUid);
      const idxB = prev.allies.findIndex((a) => a.uid === allyUid);
      if (idxA < 0 || idxB < 0) return prev;
      const nextAllies = [...prev.allies];
      [nextAllies[idxA], nextAllies[idxB]] = [nextAllies[idxB], nextAllies[idxA]];
      return { ...prev, allies: nextAllies };
    });
    setSwapOriginUid(null);
  };

  const timeline = computeShunpoTimeline(combat, 7);
  const overdriveOpen = isOverdriveWindow(combat);
  const canUseUlt = combat.reiatsuGauge >= 100 || overdriveOpen;

  const activeTheme = combat.terrain?.bgTheme || 'seireitei';
  const encounterLabel = combat.isDemo
    ? 'โหมดทดสอบปาร์ตี้ 5 ตัวละคร'
    : combat.encounterType === 'raid'
      ? `Raid Boss • Lv.${combat.enemy?.level || 30}`
      : combat.encounterType === 'dungeon'
        ? 'High-Risk Dungeon • ประตูนรก'
        : combat.zoneStage >= 1 && combat.zoneStage <= 3
          ? `เซเรเทย์ โซน ${combat.zoneStage}-${combat.subStage || 1}`
          : `เซเรเทย์ โซน ${combat.zoneStage}`;

  const handleFinishAndClaim = () => {
    if (completedReportedRef.current) return;
    completedReportedRef.current = true;
    onCompleteCombat(combat);
  };

  const handleManualAdvanceNextZone = () => {
    if (completedReportedRef.current || !onAdvanceNextStage) return;
    completedReportedRef.current = true;
    onAdvanceNextStage(combat, { claimBeforeAdvance: true });
  };

  const handleRestartCombat = () => {
    if (completedReportedRef.current || !onRestartDemo) return;
    completedReportedRef.current = true;
    onRestartDemo(combat);
  };

  return (
    <div className="pixel-frame bg-[#09070f] text-slate-100 overflow-hidden select-none">
      {/* ===================================================================== */}
      {/* 1. TOP HUD: Turn Order Action Bar | Center Reiatsu Gauge | Controls    */}
      {/* ===================================================================== */}
      <div className="px-3 py-2.5 bg-[#120d1b] border-b-2 border-[#352a48] grid grid-cols-1 xl:grid-cols-12 gap-3 items-center">
        {/* Left (5 cols): Turn Order / Action Bar + NEXT */}
        <div className="xl:col-span-5 flex items-center gap-2 overflow-x-auto pb-0.5">
          <div className="shrink-0 pr-2 border-r-2 border-[#352a48]">
            <div className="font-pixel text-[10px] font-bold text-amber-300 uppercase">Turn Order</div>
            <div className="text-[11px] font-pixel tabular-nums text-slate-300">T.{combat.turnNumber}</div>
          </div>

          <div className="flex items-center gap-1.5 min-w-0">
            {timeline.map((slot, idx) => (
              <div
                key={`${slot.uid}_${idx}`}
                className={`relative shrink-0 w-10 h-10 overflow-hidden flex items-center justify-center transition ${
                  slot.isCurrent
                    ? 'pixel-slot-active scale-105'
                    : slot.isEnemy
                      ? 'bg-rose-950/70 border-2 border-rose-500/70'
                      : 'pixel-slot'
                }`}
                title={`${slot.name} (SPD ${slot.speed})`}
              >
                <img
                  src={slot.image}
                  alt={slot.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 object-contain [image-rendering:pixelated]"
                />
                <span
                  className={`absolute bottom-0 inset-x-0 text-[10px] font-bold text-center leading-tight ${
                    slot.isCurrent
                      ? 'bg-amber-400 text-slate-950'
                      : slot.isEnemy
                        ? 'bg-rose-950/95 text-rose-200'
                        : 'bg-slate-900/95 text-slate-200'
                  }`}
                >
                  {slot.isCurrent ? 'TURN' : `#${slot.order}`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Center (3 cols): Shared Reiatsu Gauge (0-100%) */}
        <div className="xl:col-span-3 flex flex-col justify-center">
          <div className="flex items-center justify-between text-[11px] mb-1 tabular-nums">
            <span className="font-bold text-cyan-300 flex items-center gap-1 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" /> แรงดันวิญญาณ
            </span>
            <span className="font-pixel font-bold text-white">
              {combat.reiatsuGauge}%{overdriveOpen ? ' · OD' : ''}
            </span>
          </div>
          <div
            className={`relative pixel-meter h-6 w-full overflow-hidden transition text-left ${
              canUseUlt ? 'border-cyan-400' : ''
            }`}
          >
            <div
              className={`h-full transition-all duration-300 ${
                combat.reiatsuGauge >= 100
                  ? 'bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300'
                  : overdriveOpen
                    ? 'bg-gradient-to-r from-rose-500 to-amber-400'
                    : 'bg-gradient-to-r from-cyan-600 to-sky-400'
              }`}
              style={{ width: `${Math.min(100, combat.reiatsuGauge)}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] whitespace-nowrap">
              {canUseUlt
                ? overdriveOpen
                  ? 'AUTO OVERDRIVE READY!'
                  : 'AUTO REIATSU READY!'
                : `REIATSU ${combat.reiatsuGauge}/100%`}
            </span>
          </div>
        </div>

        {/* Right (4 cols): Controls (Backdrop, Auto Only Badge, Speed x1-x3, Mute, Retreat) */}
        <div className="xl:col-span-4 flex items-center justify-start xl:justify-end gap-1.5 flex-wrap">
          <div className="pixel-slot px-2 py-1.5 text-emerald-300 font-pixel text-[10px] font-bold flex items-center gap-1 whitespace-nowrap">
            <Bot className="w-3.5 h-3.5" /> AUTO
          </div>

          <div className="flex items-center gap-1 tabular-nums">
            {[1, 2, 3].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setCombat((p) => ({ ...p, speedMult: spd }))}
                className={`px-2 py-1 font-pixel text-[10px] font-bold flex items-center gap-0.5 whitespace-nowrap cursor-pointer ${
                  combat.speedMult === spd ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                }`}
              >
                <FastForward className="w-3 h-3" /> x{spd}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="pixel-btn p-1.5 text-slate-200 cursor-pointer"
            aria-label={muted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {combat.isDemo && onRestartDemo && (
            <button
              type="button"
              onClick={onRestartDemo}
              className="pixel-btn-violet px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ต
            </button>
          )}

          <button
            type="button"
            onClick={onExitWithoutClaim}
            className="pixel-btn-crimson px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> ออก
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. CENTER: 2D Side-Scrolling Battlefield Arena                         */}
      {/* ===================================================================== */}
      <div ref={arenaRef} className="relative h-[380px] sm:h-[420px] w-full overflow-hidden border-b-2 border-slate-800">
        <CombatBackdrop theme={activeTheme} destroyed={combat.terrain?.destroyed} />

        {/* Top Arena Info Strip */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-950/65 backdrop-blur-[2px] border-b border-white/10 text-[11px]">
          <div className="flex items-center gap-2 text-slate-200 font-bold">
            <Swords className="w-3.5 h-3.5 text-amber-400" />
            <span>{encounterLabel}</span>
            <span className="text-slate-400">·</span>
            <span className="text-amber-300 tabular-nums">
              ดาเมจรวม {(combat.totalDamageDealt ?? 0).toLocaleString()}
            </span>
            {swapOriginUid && (
              <span className="text-cyan-300 font-bold">· คลิกตัวละครอีกตัวเพื่อสลับตำแหน่งยืน</span>
            )}
          </div>
          <div className={`font-semibold ${combat.terrain?.destroyed ? 'text-orange-300' : 'text-emerald-300'}`}>
            {combat.terrain?.name} — {combat.terrain?.buffSummary}
          </div>
        </div>

        {/* Left Side: Player 5-Character Staggered 2.5D Ground Formation */}
        {combat.allies.map((ally, idx) => {
          const pos = ALLY_FORMATION_SLOTS[idx] || ALLY_FORMATION_SLOTS[0];
          const isTurn = ally.uid === combat.activeUid && combat.phase === 'PLAYER_INPUT';
          const isMovingActor = actorMotion && !actorMotion.isEnemy && actorMotion.uid === ally.uid;
          const isDashing = isMovingActor && animStage === 'move';
          const isStriking = isMovingActor && animStage === 'vfx';
          const isSwapSelected = swapOriginUid === ally.uid;
          const hitInfo =
            animStage === 'impact' ? floatingHits.find((h) => h.targetUid === ally.uid) : null;
          const hpPct = Math.max(0, Math.min(100, Math.round((ally.hp / ally.maxHp) * 100)));

          const activeTransform = isMovingActor
            ? `translate(-50%, -50%) translate3d(${actorMotion.dx}px, ${actorMotion.dy}px, 0) scale(1.12)`
            : isTurn && animStage === 'idle' && ally.hp > 0
              ? 'translate(-50%, -50%) translate3d(14px, 0, 0) scale(1.04)'
              : 'translate(-50%, -50%) translate3d(0, 0, 0)';

          return (
            <button
              key={ally.uid}
              type="button"
              onClick={() => handleRepositionAlly(ally.uid)}
              title="คลิกเพื่อสลับตำแหน่งแถวหน้า-หลัง"
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                zIndex: isMovingActor ? 95 : Math.round(pos.y),
                transform: activeTransform,
                transition: `transform ${Math.round(240 * speedFactor)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
              className={`absolute flex flex-col items-center cursor-pointer bg-transparent border-0 p-0 ${
                ally.hp <= 0 ? 'opacity-35 grayscale' : ''
              }`}
            >
              {/* Slim Overhead Green HP Bar + Element Icon */}
              <div
                className={`mb-0.5 flex flex-col items-center gap-0.5 bg-slate-950/80 px-1 py-0.5 rounded border shadow-sm ${
                  isSwapSelected ? 'border-cyan-400' : 'border-slate-800/90'
                }`}
              >
                <div className="flex items-center gap-1">
                  <ElementIcon element={ally.element} className="w-2.5 h-2.5 shrink-0" />
                  <div className="w-14 sm:w-16 h-1.5 rounded-[2px] bg-slate-900 border border-black/80 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        hpPct <= 30 ? 'bg-rose-500' : 'bg-emerald-400'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>
                <span className="text-[9px] font-bold text-slate-200 tabular-nums leading-none whitespace-nowrap">
                  {(ally.hp ?? 0).toLocaleString()}/{(ally.maxHp ?? 100).toLocaleString()}
                </span>
              </div>

              {/* Sprite + Foot Ground Shadow + Turn Halo + Running/Strike/Hit Motion */}
              <div
                style={!isDashing && !isStriking && ally.hp > 0 ? { animationDelay: `${idx * 0.28}s` } : undefined}
                className={`relative ${
                  hitInfo && !hitInfo.isHeal && hitInfo.damage > 0
                    ? 'animate-combat-hit'
                    : isDashing
                      ? 'animate-combat-dash'
                      : isStriking
                        ? 'animate-combat-strike'
                        : ally.hp > 0
                          ? 'animate-combat-idle'
                          : ''
                }`}
              >

                {/* Shunpo Speed Trail Shadow when dashing */}
                {isDashing && (
                  <div className="absolute -left-5 top-1 opacity-40 blur-[1px] pointer-events-none scale-95">
                    <div className="-scale-x-100">
                      <CharacterAvatar
                        char={{
                          ...ally,
                          equippedMask: ally.isMasked ? ally.equippedMask : null,
                          releaseStage: ally.bankaiTurnsLeft > 0 && ally.faction === 'arrancar' ? 2 : 1,
                        }}
                        sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                      />
                    </div>
                  </div>
                )}

                {isTurn && ally.hp > 0 && (
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-14 sm:w-16 h-3.5 rounded-full bg-amber-400/35 border border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.75)] pointer-events-none" />
                )}
                {ally.parryReady && (
                  <div className="absolute -inset-1 rounded-full border-2 border-emerald-400/80 pointer-events-none" />
                )}
                <div className="-scale-x-100">
                  <CharacterAvatar
                    char={{
                      ...ally,
                      equippedMask: ally.isMasked ? ally.equippedMask : null,
                      releaseStage: ally.bankaiTurnsLeft > 0 && ally.faction === 'arrancar' ? 2 : 1,
                    }}
                    animated={ally.hp > 0}
                    sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                  />
                </div>
              </div>

              {/* Status Micro-Tags */}
              {(ally.bankaiTurnsLeft > 0 || ally.isMasked || ally.stunTurns > 0 || ally.isBerserk) && (
                <span
                  className={`mt-0.5 px-1.5 py-0.5 rounded-[3px] border border-black/60 text-[10px] font-bold tracking-wide uppercase leading-none ${
                    ally.isBerserk
                      ? 'bg-rose-600 text-white'
                      : ally.stunTurns > 0
                        ? 'bg-slate-600 text-white'
                        : ally.bankaiTurnsLeft > 0
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-purple-500 text-white'
                  }`}
                >
                  {ally.isBerserk
                    ? 'BERSERK'
                    : ally.stunTurns > 0
                      ? 'STUN'
                      : ally.bankaiTurnsLeft > 0
                        ? 'BANKAI'
                        : `MASK ${ally.maskTurnsWorn}/3`}
                </span>
              )}

              {/* Floating Damage / Buff Popup on Ally */}
              {hitInfo && (
                <div
                  key={hitInfo.key}
                  className="absolute -top-6 left-1/2 z-40 pointer-events-none text-center animate-combat-float whitespace-nowrap"
                >
                  {hitInfo.tags?.map((tg, i) => (
                    <div key={i} className="text-[10px] font-black text-amber-300 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]">
                      {tg}
                    </div>
                  ))}
                  {hitInfo.damage > 0 && (
                    <div
                      className={`text-sm font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
                        hitInfo.isHeal ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {hitInfo.isHeal ? `+${(hitInfo.damage ?? 0).toLocaleString()}` : `-${(hitInfo.damage ?? 0).toLocaleString()}`}
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {/* Right Side: Enemies & Boss (Dynamic Staggered 2.5D Ground Formation) */}
        {(combat.enemies || []).map((enemy, idx) => {
          const pos = getEnemyFormationSlot(combat.enemies || [], idx);
          const isAlive = enemy.hp > 0;
          const isMovingEnemy = actorMotion && actorMotion.isEnemy && actorMotion.uid === enemy.uid;
          const isDashing = isMovingEnemy && animStage === 'move';
          const isStriking = isMovingEnemy && animStage === 'vfx';
          const hitInfo =
            animStage === 'impact' ? floatingHits.find((h) => h.targetUid === enemy.uid) : null;
          const hpPct = Math.max(0, Math.min(100, Math.round((enemy.hp / enemy.maxHp) * 100)));

          const enemyTransform = isMovingEnemy
            ? `translate(-50%, -50%) translate3d(${actorMotion.dx}px, ${actorMotion.dy}px, 0) scale(1.12)`
            : 'translate(-50%, -50%) translate3d(0, 0, 0)';

          return (
            <div
              key={enemy.uid}
              title={`${enemy.name} (${(enemy.hp ?? 0).toLocaleString()} / ${(enemy.maxHp ?? 100).toLocaleString()})`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                zIndex: isMovingEnemy ? 95 : Math.round(pos.y),
                transform: enemyTransform,
                transition: `transform ${Math.round(240 * speedFactor)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
              className={`absolute flex flex-col items-center pointer-events-none ${
                !isAlive ? 'opacity-20 grayscale' : ''
              }`}
            >
              {/* Slim Overhead Red HP Bar + Weakness Element */}
              <div
                className={`mb-0.5 px-1 py-0.5 rounded bg-slate-950/85 shadow-sm flex flex-col items-center gap-0.5 ${
                  enemy.isBoss
                    ? 'border border-amber-400/90 shadow-[0_0_10px_rgba(244,63,94,0.65)]'
                    : 'border border-rose-900/80'
                }`}
              >
                <div className="flex items-center gap-1">
                  {enemy.isBoss && (
                    <span className="text-[10px] font-bold text-amber-300 leading-none tracking-tight">
                      👑 BOSS
                    </span>
                  )}
                  <div className="w-14 sm:w-16 h-1.5 rounded-[2px] bg-slate-900 border border-black/80 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        enemy.isBoss
                          ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-red-500'
                          : 'bg-gradient-to-r from-rose-600 to-red-400'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <ElementIcon element={enemy.weakElement} className="w-2.5 h-2.5 shrink-0" />
                </div>
                <div className={`text-[10px] font-pixel font-bold tabular-nums leading-none ${
                  enemy.isBoss ? 'text-amber-200' : 'text-slate-200'
                }`}>
                  {(enemy.hp ?? 0).toLocaleString()}/{(enemy.maxHp ?? 100).toLocaleString()}
                </div>
              </div>

              {/* Enemy Sprite + Foot Ground Shadow + Boss Aura + Idle / Dash / Strike / Hit Flash */}
              <div
                style={!isDashing && !isStriking && isAlive ? { animationDelay: `${idx * 0.35}s` } : undefined}
                className={`relative ${
                  hitInfo && hitInfo.damage > 0
                    ? 'animate-combat-hit'
                    : isDashing
                      ? 'animate-combat-dash-rev'
                      : isStriking
                        ? 'animate-combat-strike-rev'
                        : isAlive
                          ? 'animate-combat-idle'
                          : ''
                }`}
              >
                {/* Standout Boss Aura Halo behind sprite */}
                {enemy.isBoss && isAlive && (
                  <div className="absolute -inset-3.5 rounded-full bg-[radial-gradient(circle,rgba(244,63,94,0.52)_0%,rgba(168,85,247,0.34)_48%,transparent_72%)] blur-[3px] animate-pulse pointer-events-none" />
                )}

                {/* Boss glowing floor ring */}
                {enemy.isBoss && isAlive && (
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-16 sm:w-[74px] h-3.5 rounded-full bg-rose-500/35 border-2 border-amber-300/90 shadow-[0_0_16px_rgba(244,63,94,0.9)] pointer-events-none" />
                )}

                <img
                  src={enemy.image}
                  alt={enemy.name}
                  referrerPolicy="no-referrer"
                  className={`relative z-10 object-contain [image-rendering:pixelated] w-16 h-16 sm:w-[74px] sm:h-[74px] ${
                    enemy.isBoss
                      ? 'drop-shadow-[0_0_12px_rgba(244,63,94,0.95)] drop-shadow-[0_0_5px_rgba(251,191,36,0.85)]'
                      : 'drop-shadow-[0_6px_10px_rgba(0,0,0,0.85)]'
                  }`}
                />

                {enemy.chargeTurnsLeft > 0 && (
                  <div className="mt-0.5 px-1.5 py-0.5 rounded-[3px] bg-rose-950/95 border border-rose-400 text-[10px] font-bold text-rose-200 flex items-center gap-0.5 whitespace-nowrap leading-none">
                    <AlertTriangle className="w-2.5 h-2.5 text-amber-300" />
                    CHARGING!
                  </div>
                )}
              </div>

              {/* Floating Damage Numbers + WEAK! / CRITICAL! / DISMANTLE! / BANKAI! */}
              {hitInfo && (
                <div
                  key={hitInfo.key}
                  className="absolute -top-8 left-1/2 z-40 pointer-events-none text-center animate-combat-float whitespace-nowrap"
                >
                  <div className="flex flex-col items-center">
                    {hitInfo.tags?.map((tg, i) => (
                      <span
                        key={i}
                        className={`text-[11px] font-black tracking-wider drop-shadow-[0_2px_4px_rgba(0,0,0,1)] ${
                          tg === 'CRITICAL!'
                            ? 'text-amber-300'
                            : tg === 'WEAK!'
                              ? 'text-cyan-300'
                              : tg === 'DISMANTLE!'
                                ? 'text-purple-300'
                                : tg === 'BANKAI!'
                                  ? 'text-orange-300'
                                  : 'text-emerald-300'
                        }`}
                      >
                        {tg}
                      </span>
                    ))}
                    {hitInfo.damage > 0 && (
                      <span className="text-xl sm:text-2xl font-black text-white drop-shadow-[0_3px_6px_rgba(0,0,0,1)] tabular-nums">
                        -{hitInfo.damage.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Combat VFX Overlay (Close-Range Melee Slash Arc OR Flying Cero/Wave Beam) */}
        {animStage === 'vfx' && activeAnim && actorMotion && (
          <div className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center">
            {actorMotion.mode === 'melee' ? (
              <svg
                viewBox="0 0 120 120"
                style={{ left: `${actorMotion.targetX}%`, top: `${actorMotion.targetY}%` }}
                className="absolute w-36 h-36 animate-melee-slash"
              >
                <path
                  d="M18,22 Q98,58 24,102 Q68,58 18,22 Z"
                  fill={activeAnim.vfxColor}
                  opacity="0.95"
                />
                <path
                  d="M32,32 Q88,58 36,92 Q64,58 32,32 Z"
                  fill="#ffffff"
                  opacity="0.9"
                />
              </svg>
            ) : activeAnim.vfxType === 'cero' ? (
              <div
                className={`w-3/4 h-6 rounded-full blur-[1px] ${
                  activeAnim.isEnemy ? 'animate-projectile-fly-rev' : 'animate-projectile-fly'
                }`}
                style={{
                  background: `linear-gradient(90deg, transparent, ${activeAnim.vfxColor}, #ffffff, ${activeAnim.vfxColor}, transparent)`,
                  boxShadow: `0 0 24px ${activeAnim.vfxColor}`,
                }}
              />
            ) : activeAnim.vfxType === 'bankai' || activeAnim.vfxType === 'mask' ? (
              <div
                className="w-56 h-56 rounded-full animate-impact-ring border-4"
                style={{
                  borderColor: activeAnim.vfxColor,
                  boxShadow: `0 0 36px ${activeAnim.vfxColor}`,
                  position: 'absolute',
                  left: `${actorMotion.targetX}%`,
                  top: `${actorMotion.targetY}%`,
                }}
              />
            ) : (
              <svg
                viewBox="0 0 220 120"
                className={`w-64 h-36 ${
                  activeAnim.isEnemy ? 'animate-projectile-fly-rev' : 'animate-projectile-fly'
                }`}
              >
                <path
                  d="M25,15 Q165,60 25,105 Q105,60 25,15 Z"
                  fill={activeAnim.vfxColor}
                  opacity="0.92"
                />
                <path
                  d="M52,26 Q155,60 52,94 Q108,60 52,26 Z"
                  fill="#ffffff"
                  opacity="0.85"
                />
              </svg>
            )}
          </div>
        )}

      </div>

      {/* ===================================================================== */}
      {/* 3. BOTTOM PARTY DASHBOARD: Synergy Bar + 5 Character Cards Grid        */}
      {/* ===================================================================== */}
      <div className="p-3 bg-[#120d1b] border-t-2 border-[#352a48] space-y-2.5">
        {/* Synergy Bar + Latest Log */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`pixel-slot px-2.5 py-1 font-pixel text-[10px] font-bold whitespace-nowrap ${
                combat.synergy?.active
                  ? 'border-emerald-400 text-emerald-300'
                  : 'text-slate-400'
              }`}
            >
              {combat.synergy?.active
                ? `SYNERGY +${Math.round((combat.synergy.bossDamageMultiplier - 1) * 100)}% · ${combat.synergy.title}`
                : `SYNERGY +0%`}
            </span>
          </div>

          <div className="text-[11px] font-pixel text-amber-300 truncate max-w-xl">
            {combat.logs?.[0] || combat.combatLog?.[0] || 'READY'}
          </div>
        </div>

        {/* 5-Column Party Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {Array.from({ length: 5 }).map((_, idx) => {
            const ally = combat.allies[idx];
            if (!ally) {
              return (
                <div
                  key={`empty_slot_${idx}`}
                  className="pixel-slot p-3 flex flex-col items-center justify-center text-center min-h-[146px] opacity-60"
                >
                  <span className="font-pixel text-xs font-bold text-slate-500">SLOT #{idx + 1}</span>
                </div>
              );
            }

            const rarityVis = getRarityVisual(ally.rarity);
            const isTurn = ally.uid === combat.activeUid && combat.phase === 'PLAYER_INPUT';
            const hpPct = Math.max(0, Math.min(100, Math.round((ally.hp / ally.maxHp) * 100)));
            const furyPct = Math.max(0, Math.min(100, ally.rage || 0));
            const isCardGlowing = isTurn || furyPct >= 100;

            return (
              <div
                key={ally.uid}
                className={`p-2.5 flex flex-col justify-between transition ${
                  ally.hp <= 0
                    ? 'pixel-slot opacity-45 grayscale'
                    : isCardGlowing
                      ? 'pixel-slot-active'
                      : 'pixel-slot'
                }`}
              >
                {/* Top Row: Portrait with Rarity Border + Name / Level / Element */}
                <div className="flex items-start gap-2">
                  <div className={`shrink-0 rounded-[4px] p-0.5 ${rarityVis.cardClass}`}>
                    <CharacterAvatar
                      char={{
                        ...ally,
                        equippedMask: ally.isMasked ? ally.equippedMask : null,
                        releaseStage: ally.bankaiTurnsLeft > 0 && ally.faction === 'arrancar' ? 2 : 1,
                      }}
                      sizeClass="w-12 h-12"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white truncate">{ally.name}</span>
                      <span className={`px-1.5 py-0.5 rounded-[3px] border text-[10px] font-bold shrink-0 ${rarityVis.badgeClass}`}>
                        {ally.rarity}
                      </span>
                    </div>

                    {/* Rarity & Level */}
                    <div className="flex items-center justify-between gap-1 mt-0.5 text-[11px] tabular-nums">
                      <span className="text-amber-300 font-bold">ระดับ {ally.rarity}</span>
                      <span className="font-bold text-slate-200">LV.{ally.level}</span>
                    </div>

                    {/* Element & Role */}
                    <div className="flex items-center gap-1 mt-0.5 text-[11px] text-slate-300 truncate">
                      <ElementIcon element={ally.element} className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{ally.roleLabel}</span>
                    </div>
                  </div>
                </div>

                {/* Middle: Green HP Bar + Blue/Yellow Reiatsu/Fury Bar */}
                <div className="mt-2 space-y-1.5 tabular-nums">
                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-emerald-300 font-bold">HP</span>
                      <span className="text-white font-bold">
                        {(ally.hp ?? 0).toLocaleString()} / {(ally.maxHp ?? 100).toLocaleString()}
                      </span>
                    </div>
                    <div className="pixel-meter h-2.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          hpPct <= 30 ? 'bg-rose-500' : 'bg-emerald-400'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-sky-300 font-bold">Fury</span>
                      <span className="text-amber-300 font-bold">
                        {furyPct}/100 · SPD {getEffectiveActorSpeed(ally, combat.terrain)}
                      </span>
                    </div>
                    <div className="pixel-meter h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          furyPct >= 100
                            ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                            : 'bg-gradient-to-r from-sky-500 to-cyan-300'
                        }`}
                        style={{ width: `${furyPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Auto Status Badges */}
                <div className="mt-2 grid grid-cols-2 gap-1 text-center">
                  <div
                    role="img"
                    aria-label={
                      ally.bankaiTurnsLeft > 0
                        ? `บังไค ${ally.bankaiTurnsLeft}T`
                        : ally.faction === 'arrancar'
                          ? 'AUTO รีซูเรกซิออน'
                          : 'AUTO บังไค'
                    }
                    title={
                      ally.bankaiTurnsLeft > 0
                        ? `บังไค ${ally.bankaiTurnsLeft}T`
                        : ally.faction === 'arrancar'
                          ? 'AUTO รีซูเรกซิออน'
                          : 'AUTO บังไค'
                    }
                    className={`px-1.5 py-1 rounded flex items-center justify-center ${
                      ally.bankaiTurnsLeft > 0
                        ? 'bg-amber-500/25 border border-amber-400 text-amber-200'
                        : 'bg-slate-900 border border-slate-800 text-slate-400'
                    }`}
                  >
                    <PixelSwordIcon className="w-4 h-4" />
                  </div>

                  <div
                    role="img"
                    aria-label={
                      !ally.hasMask
                        ? 'ไร้หน้ากาก'
                        : ally.isMasked
                          ? `หน้ากาก ${ally.maskTurnsWorn}/3`
                          : 'AUTO หน้ากาก'
                    }
                    title={
                      !ally.hasMask
                        ? 'ไร้หน้ากาก'
                        : ally.isMasked
                          ? `หน้ากาก ${ally.maskTurnsWorn}/3`
                          : 'AUTO หน้ากาก'
                    }
                    className={`px-1.5 py-1 rounded flex items-center justify-center ${
                      ally.isMasked
                        ? 'bg-purple-500/35 border border-purple-400 text-purple-200'
                        : 'bg-slate-900 border border-slate-800 text-slate-400'
                    }`}
                  >
                    <PixelMaskIcon className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Center-Screen Giant BOSS Warning Banner on Boss Stages */}
      {showBossBanner && combat.enemy?.isBoss && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none px-4">
          <div className="w-full max-w-2xl py-6 px-6 rounded-2xl bg-gradient-to-r from-black/85 via-rose-950/90 to-black/85 border-y-4 border-rose-500 shadow-[0_0_50px_rgba(244,63,94,0.7)] text-center space-y-1.5 backdrop-blur-sm animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-rose-600/35 border border-rose-400/70 text-amber-200 text-xs font-black tracking-widest uppercase">
              <AlertTriangle className="w-4 h-4 text-amber-300 animate-bounce" />
              คำเตือน · ด่านบอสประจำโซน
            </div>
            <div className="text-6xl sm:text-8xl font-black tracking-[0.22em] text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-rose-500 to-red-700 drop-shadow-[0_4px_24px_rgba(244,63,94,0.95)] leading-none py-1 animate-pulse">
              BOSS
            </div>
            <div className="text-sm sm:text-base font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,1)]">
              👑 {combat.enemy.name} · {encounterLabel}
            </div>
          </div>
        </div>
      )}

      {/* Auto-Advancing Sub-Stage Clear Overlay (Zones 1–3 sub-stages 1-9 only) */}
      {shouldAutoAdvance && animStage === 'idle' && (() => {
        const isSubZone = combat.zoneStage >= 1 && combat.zoneStage <= 3;
        const nextStageNum =
          isSubZone && (combat.subStage || 1) < 10 ? combat.zoneStage : (combat.zoneStage || 1) + 1;
        const nextSubNum =
          isSubZone && (combat.subStage || 1) < 10 ? (combat.subStage || 1) + 1 : 1;
        const isNextBossStage =
          (nextStageNum >= 1 && nextStageNum <= 3 && nextSubNum === 10) ||
          (nextStageNum > 3 && ((nextStageNum - 1) % 10) + 1 === 10);
        const nextLabel =
          nextStageNum >= 1 && nextStageNum <= 3
            ? `โซน ${nextStageNum}-${nextSubNum}`
            : `โซน ${nextStageNum}`;
        const stepLoot = combat.stageLoot || {};

        return (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4 pointer-events-none">
            <div
              className={`pixel-frame max-w-md w-full p-5 text-center space-y-3 animate-fade-in ${
                isNextBossStage
                  ? 'border-rose-500 shadow-[0_0_40px_rgba(244,63,94,0.55)]'
                  : 'border-amber-400'
              }`}
            >
              <div
                className={`mx-auto w-12 h-12 pixel-slot flex items-center justify-center ${
                  isNextBossStage ? 'border-rose-400' : 'border-amber-400'
                }`}
              >
                {isNextBossStage ? (
                  <AlertTriangle className="w-6 h-6 text-rose-400 animate-bounce" />
                ) : (
                  <Trophy className="w-6 h-6 text-amber-400" />
                )}
              </div>
              <h3 className="text-lg font-bold text-amber-300">
                ชนะ {encounterLabel} แล้ว!
              </h3>
              <p className="text-xs text-slate-200 tabular-nums">
                ดาเมจรวม {(combat.totalDamageDealt ?? 0).toLocaleString()} DMG · จบใน {combat.turnNumber} เทิร์น
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold tabular-nums">
                <span className="pixel-slot px-2.5 py-1 text-amber-300">
                  +{stepLoot.soul || 0} $SOUL
                </span>
                <span className="pixel-slot px-2.5 py-1 text-sky-300">
                  +{stepLoot.exp || 0} EXP
                </span>
                {(stepLoot.soulShard || 0) > 0 && (
                  <span className="pixel-slot px-2.5 py-1 text-cyan-200">
                    +{stepLoot.soulShard} เศษวิญญาณ
                  </span>
                )}
                {(stepLoot.reishiOre || 0) > 0 && (
                  <span className="pixel-slot px-2.5 py-1 text-orange-200">
                    +{stepLoot.reishiOre} แร่เรชิ
                  </span>
                )}
                {((stepLoot.weapons?.length || 0) + (stepLoot.masks?.length || 0)) > 0 && (
                  <span className="pixel-slot px-2.5 py-1 text-purple-200">
                    อุปกรณ์ +{(stepLoot.weapons?.length || 0) + (stepLoot.masks?.length || 0)} ชิ้น
                  </span>
                )}
              </div>
              {isNextBossStage && (
                <div className="pixel-slot py-2 px-3 border-rose-500 space-y-0.5">
                  <div className="text-xs font-bold text-amber-200">
                    เตรียมตัว! ด่านต่อไปมีบอสประจำโซน
                  </div>
                  <div className="text-4xl font-bold tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-rose-500 to-red-600 animate-pulse leading-tight">
                    BOSS
                  </div>
                </div>
              )}
              <div className="pixel-slot inline-flex items-center gap-2 px-3 py-1.5 border-emerald-400/60 text-emerald-300 text-xs font-bold">
                <FastForward className="w-3.5 h-3.5 animate-pulse" />
                กำลังเข้าสู่ด่านถัดไป ({nextLabel}) อัตโนมัติ...
              </div>
            </div>
          </div>
        );
      })()}

      {/* Zone Clear / Boss Defeat / Full-Team Defeat Loot Summary Modal (Auto-Stopped) */}
      {((combat.phase === 'VICTORY' && !shouldAutoAdvance) || combat.phase === 'DEFEAT') &&
        animStage === 'idle' &&
        (() => {
          const isVictory = combat.phase === 'VICTORY';
          const loot = combat.totalLoot || combat.stageLoot || {};
          const weaponDrops = loot.weapons || [];
          const maskDrops = loot.masks || [];
          const hasEquipmentDrops = weaponDrops.length > 0 || maskDrops.length > 0;
          const hasAnyMaterialDrops =
            (loot.soul || 0) > 0 ||
            (loot.exp || 0) > 0 ||
            (loot.soulShard || 0) > 0 ||
            (loot.reishiOre || 0) > 0 ||
            (loot.hollowCore || 0) > 0 ||
            (loot.hellTicket || 0) > 0 ||
            (loot.protectionScroll || 0) > 0;

          const victoryTitle = hasBossInStage
            ? combat.encounterType === 'zone'
              ? `ผ่านโซน ${combat.zoneStage} & ปราบบอสสำเร็จ!`
              : 'ปราบบอสประจำด่านสำเร็จ!'
            : `ผ่านโซน ${combat.zoneStage} สำเร็จ!`;

          const canAdvanceZoneManually =
            isVictory &&
            !combat.isDemo &&
            combat.encounterType === 'zone' &&
            Boolean(onAdvanceNextStage) &&
            (combat.zoneStage || 1) < 10;

          return (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div
                className={`pixel-frame max-w-lg w-full p-5 text-center space-y-4 ${
                  !isVictory ? 'border-rose-500' : ''
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  <div
                    className={`w-14 h-14 pixel-slot flex items-center justify-center ${
                      isVictory ? 'border-amber-400' : 'border-rose-500'
                    }`}
                  >
                    {isVictory ? (
                      <Trophy className="w-7 h-7 text-amber-400" />
                    ) : (
                      <Skull className="w-7 h-7 text-rose-400" />
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] font-bold text-slate-300">
                    <PauseCircle className="w-3.5 h-3.5 text-amber-300" />
                    AUTO PAUSED
                  </span>
                </div>

                <div>
                  <h3
                    className={`text-xl font-black ${
                      isVictory ? 'text-amber-300' : 'text-rose-400'
                    }`}
                  >
                    {combat.isDemo
                      ? isVictory
                        ? 'คว้าชัยชนะในโหมดทดสอบ!'
                        : 'ปาร์ตี้พ่ายแพ้ (ตายทั้งทีม)'
                      : isVictory
                        ? victoryTitle
                        : 'กองทัพพ่ายแพ้ (ตายทั้งทีม)'}
                  </h3>
                  <p className="text-xs font-pixel text-slate-300 mt-1 tabular-nums">
                    {encounterLabel} · {combat.turnNumber} TURNS ·{' '}
                    {(combat.totalDamageDealt ?? 0).toLocaleString()} DMG
                  </p>
                  {((loot.stagesCleared || 0) > 0 || (loot.enemiesDefeated || 0) > 0) && (
                    <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      ผ่าน {loot.stagesCleared || 0} ด่าน · กำจัด {loot.enemiesDefeated || 0} ตัว
                      {(loot.bossesDefeated || 0) > 0
                        ? ` · บอส ${loot.bossesDefeated} ตัว`
                        : ''}
                    </p>
                  )}
                </div>

                {/* Loot Drops Box */}
                <div className="pixel-slot p-3.5 text-left space-y-3">
                  <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-2">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <PackageOpen className="w-4 h-4 text-amber-400" />
                      ของที่ดรอปได้
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {combat.terrain?.destroyed ? 'ทะเลเพลิงวิญญาณ' : combat.terrain?.name}
                    </span>
                  </div>

                  {combat.isDemo ? (
                    <div className="text-xs text-slate-300 py-1">
                      จบการทดสอบปาร์ตี้ 5 ตัวละครเรียบร้อย
                    </div>
                  ) : (
                    <>
                      {hasAnyMaterialDrops ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums font-pixel text-xs">
                          {(loot.soul || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelCoinIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">$SOUL</div>
                                <div className="font-bold text-amber-300">
                                  +{(loot.soul || 0).toLocaleString()}
                                </div>
                              </div>
                            </div>
                          )}
                          {(loot.exp || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelGiftIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">EXP</div>
                                <div className="font-bold text-sky-300">
                                  +{(loot.exp || 0).toLocaleString()}
                                </div>
                              </div>
                            </div>
                          )}
                          {(loot.soulShard || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelShardIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">SHARD</div>
                                <div className="font-bold text-cyan-200">+{loot.soulShard}</div>
                              </div>
                            </div>
                          )}
                          {(loot.reishiOre || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelOreIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">ORE</div>
                                <div className="font-bold text-orange-200">+{loot.reishiOre}</div>
                              </div>
                            </div>
                          )}
                          {(loot.hollowCore || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelSkullIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">CORE</div>
                                <div className="font-bold text-rose-300">+{loot.hollowCore}</div>
                              </div>
                            </div>
                          )}
                          {(loot.hellTicket || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelTicketIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">TICKET</div>
                                <div className="font-bold text-purple-200">+{loot.hellTicket}</div>
                              </div>
                            </div>
                          )}
                          {(loot.protectionScroll || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelScrollIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">SCROLL</div>
                                <div className="font-bold text-emerald-200">
                                  +{loot.protectionScroll}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 py-1">ไม่มีไอเทมดรอปในรอบนี้</div>
                      )}

                      {hasEquipmentDrops && (
                        <div className="space-y-1.5 pt-2 border-t-2 border-[#352a48]">
                          <div className="text-[11px] font-bold text-purple-300 flex items-center gap-1.5">
                            <PixelSwordIcon className="w-3.5 h-3.5" />
                            <span>อุปกรณ์ ({weaponDrops.length + maskDrops.length})</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                            {weaponDrops.map((w) => (
                              <div
                                key={w.instanceId}
                                className="pixel-slot flex items-center gap-2 p-2"
                              >
                                <img
                                  src={w.image}
                                  alt={w.name}
                                  className="w-9 h-9 object-contain [image-rendering:pixelated] shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11px] font-black text-white truncate">
                                    {w.name}
                                  </div>
                                  <div className="text-[10px] font-pixel text-amber-300">
                                    [{w.rarity}] +{w.upgradeLv || 1}
                                  </div>
                                </div>
                              </div>
                            ))}
                            {maskDrops.map((m) => (
                              <div
                                key={m.instanceId}
                                className="pixel-slot flex items-center gap-2 p-2"
                              >
                                <img
                                  src={m.image}
                                  alt={m.name}
                                  className="w-9 h-9 object-contain [image-rendering:pixelated] shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11px] font-black text-white truncate">
                                    {m.name}
                                  </div>
                                  <div className="text-[10px] font-pixel text-purple-300">
                                    MASK [{m.rarity}]
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {onRestartDemo && (!isVictory || combat.isDemo) && (
                    <button
                      type="button"
                      onClick={handleRestartCombat}
                      className="pixel-btn-violet flex-1 py-2.5 px-4 font-black text-sm cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {combat.isDemo ? 'เล่นใหม่' : 'รับของ & สู้ใหม่'}
                    </button>
                  )}

                  {canAdvanceZoneManually && (
                    <button
                      type="button"
                      onClick={handleManualAdvanceNextZone}
                      className="pixel-btn-emerald flex-1 py-2.5 px-4 font-black text-sm cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>ไปโซน {(combat.zoneStage || 1) + 1}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleFinishAndClaim}
                    className="pixel-btn-gold flex-1 py-2.5 px-4 font-black text-sm cursor-pointer"
                  >
                    {combat.isDemo ? 'กลับหน้าหลัก' : 'รับของ & กลับฐาน'}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
