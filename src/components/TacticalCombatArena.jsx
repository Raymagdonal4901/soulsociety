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
  Hand,
} from 'lucide-react';
import { getRarityVisual } from '../data/rarityEffects';
import {
  computeShunpoTimeline,
  executeEnemyTurn,
  executePlayerAction,
  getEffectiveActorSpeed,
  getUnitSkillKit,
  isBankaiEligibleRank,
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
  PixelSwordIcon,
  PixelShieldIcon,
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

// ตำแหน่งยืนบนตารางไอโซเมตริก (Tactical Isometric Grid) ฝั่งซ้าย (พันธมิตรยมทูต / Soul Reapers)
const ALLY_FORMATION_SLOTS = [
  { x: 41.0, y: 53.5, label: 'A1', row: 'center-front', aura: 'purple' }, // Center Leader (Purple Reiatsu Aura)
  { x: 31.5, y: 45.5, label: 'A2', row: 'top-left', petals: true },       // Top Left (Byakuya / Senbonzakura)
  { x: 46.0, y: 58.0, label: 'A3', row: 'right-front', ice: true },      // Right Front (Hitsugaya / Ice)
  { x: 36.0, y: 56.5, label: 'A4', row: 'center-back' },                 // Center Back
  { x: 27.5, y: 65.0, label: 'A5', row: 'bottom-left' },                 // Bottom Left Rear
];

// ช่องตารางไอโซเมตริกเสริมฝั่งพันธมิตร (Tactical Movement Grid Tiles - Blue Diamonds)
const ISOMETRIC_ALLY_GRID_TILES = [
  { x: 41.0, y: 53.5, occupied: true },
  { x: 31.5, y: 45.5, occupied: true },
  { x: 46.0, y: 58.0, occupied: true },
  { x: 36.0, y: 56.5, occupied: true },
  { x: 27.5, y: 65.0, occupied: true },
  { x: 41.0, y: 45.5, occupied: false },
  { x: 46.0, y: 50.0, occupied: false },
  { x: 51.0, y: 54.0, occupied: false },
  { x: 36.0, y: 65.0, occupied: false },
  { x: 41.0, y: 69.0, occupied: false },
];

// ตำแหน่งยืนบนตารางไอโซเมตริก (Tactical Isometric Grid) ฝั่งขวา (ฮอลโลว์ / ศัตรู)
function getEnemyFormationSlot(enemies = [], idx = 0) {
  const slots = [
    { x: 58.5, y: 36.0, isCenterBoss: true }, // Big Horned Hollow / Boss Center
    { x: 53.5, y: 25.0 },                     // Top Rear Hollow
    { x: 68.0, y: 28.5, aura: 'purple' },     // Upper Flank Purple Aura
    { x: 68.0, y: 44.0, aura: 'purple' },     // Lower Front Purple Aura
    { x: 77.0, y: 35.5, aura: 'purple' },     // Far Right Flank
  ];
  return slots[idx] || slots[0];
}

// ช่องตารางไอโซเมตริกเสริมฝั่งศัตรู (Tactical Movement Grid Tiles - Red Diamonds)
const ISOMETRIC_ENEMY_GRID_TILES = [
  { x: 58.5, y: 36.0, occupied: true },
  { x: 53.5, y: 25.0, occupied: true },
  { x: 68.0, y: 28.5, occupied: true },
  { x: 68.0, y: 44.0, occupied: true },
  { x: 77.0, y: 35.5, occupied: true },
  { x: 51.0, y: 31.0, occupied: false },
  { x: 56.0, y: 41.0, occupied: false },
  { x: 61.0, y: 46.0, occupied: false },
];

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

  // Auto / Manual Combat Driver (Enemies always auto-act; Player acts auto when mode !== 'manual')
  useEffect(() => {
    if (!combat || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return undefined;
    if (showBossBanner || animStage !== 'idle') return undefined;
    if (combat.phase === 'PLAYER_INPUT' && combat.mode === 'manual') return undefined;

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

  const handleManualAction = useCallback(
    (actionType) => {
      if (!combat || combat.phase !== 'PLAYER_INPUT' || animStage !== 'idle' || showBossBanner) return;
      const { nextState, sfx, animEvent } = executePlayerAction(combat, actionType, combat.selectedTargetUid);
      if (animEvent || nextState !== combat) {
        runAnimationSequence(nextState, sfx, animEvent);
      }
    },
    [combat, animStage, showBossBanner, runAnimationSequence]
  );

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
  const isPlayerTurn = combat.phase === 'PLAYER_INPUT';
  const activeAlly =
    combat.allies.find((a) => a.uid === combat.activeUid) ||
    combat.allies.find((a) => a.hp > 0) ||
    combat.allies[0] ||
    null;
  const activeSkillKit = activeAlly ? getUnitSkillKit(activeAlly) : null;
  const activeUnitCanBankai = isBankaiEligibleRank(activeAlly?.rarity);
  const activeBankaiGauge = activeUnitCanBankai
    ? Math.min(100, Math.max(0, activeAlly?.bankaiGauge ?? activeAlly?.rage ?? 0))
    : 0;
  const canTriggerBankai = Boolean(
    isPlayerTurn &&
      animStage === 'idle' &&
      !showBossBanner &&
      activeAlly &&
      activeAlly.hp > 0 &&
      activeUnitCanBankai &&
      activeAlly.bankaiTurnsLeft === 0 &&
      !activeAlly.isBankaiActive &&
      (activeBankaiGauge >= 100 || canUseUlt)
  );
  const canTriggerFullChant = Boolean(
    isPlayerTurn &&
      animStage === 'idle' &&
      !showBossBanner &&
      activeAlly &&
      activeAlly.hp > 0 &&
      !activeUnitCanBankai &&
      activeAlly.forbiddenFullChant &&
      (activeAlly.chantingTurns > 0 || (activeAlly.sp ?? 0) >= (activeSkillKit?.ultimate?.spCost || 35))
  );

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
      {/* 1. CENTER: Tactical Isometric Courtyard Arena (2.5D Seireitei)          */}
      {/* ===================================================================== */}
      <div
        ref={arenaRef}
        className="relative h-[480px] sm:h-[540px] md:h-[620px] w-full overflow-hidden border-b-2 border-[#FACC15]/60 bg-[#141024]"
      >
        <CombatBackdrop theme={activeTheme} destroyed={combat.terrain?.destroyed} />

        {/* Floating Top Header: Ornate Gold Wings "TURN ORDER" Bar (Centered) */}
        <div className="absolute top-2.5 sm:top-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-auto max-w-[94%]">
          {/* Gold Wing Filigree Banner Title */}
          <div className="flex items-center gap-1.5 px-4 py-0.5 bg-gradient-to-r from-transparent via-[#141024]/95 to-transparent border-t border-b border-[#FACC15]/80 shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            <svg viewBox="0 0 24 12" className="w-4 h-2.5 text-[#FACC15] fill-current">
              <path d="M0,6 Q12,0 24,6 Q12,12 0,6 Z" />
            </svg>
            <span className="font-serif font-black text-xs sm:text-sm tracking-[0.25em] text-[#FACC15] uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,1)]">
              TURN ORDER
            </span>
            <svg viewBox="0 0 24 12" className="w-4 h-2.5 text-[#FACC15] fill-current">
              <path d="M0,6 Q12,0 24,6 Q12,12 0,6 Z" />
            </svg>
          </div>

          {/* Action Queue Strip */}
          <div className="mt-1 flex items-center gap-1 sm:gap-1.5 bg-[#120d1b]/90 backdrop-blur-md px-2.5 py-1.5 rounded-lg border-2 border-[#FACC15]/80 shadow-[0_4px_20px_rgba(0,0,0,0.9)] overflow-x-auto max-w-full">
            <div className="shrink-0 px-1.5 border-r border-[#FACC15]/40 text-center">
              <span className="text-[10px] font-pixel font-bold text-[#FACC15] tabular-nums block">
                T.{combat.turnNumber}
              </span>
            </div>

            {timeline.slice(0, 11).map((slot, idx) => (
              <div
                key={`${slot.uid}_${idx}`}
                className={`relative shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded overflow-hidden flex items-center justify-center transition ${
                  slot.isCurrent
                    ? 'border-2 border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.8)] scale-105 bg-[#231D3B]'
                    : slot.isEnemy
                      ? 'border border-rose-500/70 bg-rose-950/70'
                      : 'border border-purple-400/50 bg-[#1b1530]'
                }`}
                title={`${slot.name} (SPD ${slot.speed})`}
              >
                <img
                  src={slot.image}
                  alt={slot.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain [image-rendering:pixelated]"
                />
                <span
                  className={`absolute bottom-0 inset-x-0 text-[8px] font-bold text-center leading-none py-0.5 ${
                    slot.isCurrent
                      ? 'bg-[#FACC15] text-slate-950 font-black'
                      : slot.isEnemy
                        ? 'bg-rose-950 text-rose-200'
                        : 'bg-slate-900/90 text-slate-200'
                  }`}
                >
                  {slot.isCurrent ? 'ACT' : `#${slot.order}`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top-Left Floating Info Dock (Zone & Stage & Synergy) */}
        <div className="absolute top-2.5 sm:top-3 left-3 z-25 hidden md:flex items-center gap-2 bg-[#141024]/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#FACC15]/60 shadow-lg text-[11px]">
          <Swords className="w-3.5 h-3.5 text-[#FACC15]" />
          <span className="font-bold text-white">{encounterLabel}</span>
          <span className="text-slate-400">·</span>
          <span className="text-amber-300 font-pixel tabular-nums">
            DMG {(combat.totalDamageDealt ?? 0).toLocaleString()}
          </span>
          {combat.synergy?.active && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-400/60 text-emerald-300 font-pixel text-[9px]">
              SYN +{Math.round((combat.synergy.bossDamageMultiplier - 1) * 100)}%
            </span>
          )}
        </div>

        {/* Top-Right Floating Controls Dock (Auto/Manual, Speed, Sound, Exit) */}
        <div className="absolute top-2.5 sm:top-3 right-3 z-30 flex items-center gap-1.5 bg-[#141024]/85 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-[#FACC15]/60 shadow-lg pointer-events-auto">
          <button
            type="button"
            onClick={() =>
              setCombat((p) => ({ ...p, mode: p.mode === 'manual' ? 'auto' : 'manual' }))
            }
            className={`px-2 py-1 font-pixel text-[10px] font-bold rounded flex items-center gap-1 cursor-pointer transition ${
              combat.mode === 'manual'
                ? 'border border-[#FACC15] text-[#FACC15] bg-[#231D3B]'
                : 'border border-emerald-400/80 text-emerald-300 bg-emerald-950/70'
            }`}
            title="สลับโหมดสั่งการเอง (MANUAL) หรือสู้ต่อเนื่องอัตโนมัติ (AUTO)"
          >
            {combat.mode === 'manual' ? <Hand className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
            <span>{combat.mode === 'manual' ? 'MANUAL' : 'AUTO'}</span>
          </button>

          <div className="flex items-center gap-0.5">
            {[1, 2, 3].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setCombat((p) => ({ ...p, speedMult: spd }))}
                className={`px-1.5 py-1 font-pixel text-[9px] font-bold rounded cursor-pointer ${
                  combat.speedMult === spd
                    ? 'bg-[#FACC15] text-slate-950 font-black'
                    : 'text-slate-300 hover:text-white bg-[#231D3B]/60'
                }`}
              >
                x{spd}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-1 rounded text-slate-300 hover:text-white bg-[#231D3B]/60 cursor-pointer"
            aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-amber-300" />}
          </button>

          <button
            type="button"
            onClick={onExitWithoutClaim}
            className="px-2 py-1 rounded bg-rose-900/90 hover:bg-rose-800 border border-rose-500 text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-3 h-3" /> ออก
          </button>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* ISOMETRIC TACTICAL TILES (BLUE FOR ALLIES, RED FOR ENEMIES)   */}
        {/* ------------------------------------------------------------- */}
        {/* Left Side: Blue Isometric Diamond Grid Tiles */}
        {ISOMETRIC_ALLY_GRID_TILES.map((tile, i) => {
          const isSelectedForSwap = swapOriginUid && !tile.occupied;
          return (
            <div
              key={`ally_tile_${i}`}
              onClick={() => {
                if (swapOriginUid) {
                  handleRepositionAlly(swapOriginUid);
                }
              }}
              style={{
                position: 'absolute',
                left: `${tile.x}%`,
                top: `${tile.y}%`,
                transform: 'translate(-50%, -50%)',
                width: '68px',
                height: '36px',
                zIndex: Math.round(tile.y) - 6,
                cursor: swapOriginUid ? 'pointer' : 'default',
              }}
            >
              <svg viewBox="0 0 68 36" className="w-full h-full">
                <polygon
                  points="34,2 66,18 34,34 2,18"
                  fill={isSelectedForSwap ? 'rgba(56, 189, 248, 0.38)' : 'rgba(56, 189, 248, 0.16)'}
                  stroke={isSelectedForSwap ? '#7dd3fc' : '#38bdf8'}
                  strokeWidth={isSelectedForSwap ? '2' : '1.5'}
                  className="transition-all duration-300"
                  style={{
                    filter: 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.75))',
                  }}
                />
              </svg>
            </div>
          );
        })}

        {/* Right Side: Red Isometric Diamond Grid Tiles */}
        {ISOMETRIC_ENEMY_GRID_TILES.map((tile, i) => (
          <div
            key={`enemy_tile_${i}`}
            style={{
              position: 'absolute',
              left: `${tile.x}%`,
              top: `${tile.y}%`,
              transform: 'translate(-50%, -50%)',
              width: '68px',
              height: '36px',
              zIndex: Math.round(tile.y) - 6,
              pointerEvents: 'none',
            }}
          >
            <svg viewBox="0 0 68 36" className="w-full h-full">
              <polygon
                points="34,2 66,18 34,34 2,18"
                fill="rgba(244, 63, 94, 0.22)"
                stroke="#f43f5e"
                strokeWidth="1.5"
                style={{
                  filter: 'drop-shadow(0 0 8px rgba(244, 63, 94, 0.75))',
                }}
              />
            </svg>
          </div>
        ))}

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

                {/* Purple Reiatsu Aura for Leader or specific aura slot */}
                {pos.aura === 'purple' && ally.hp > 0 && (
                  <div className="absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.85)_0%,rgba(147,51,234,0.45)_50%,transparent_75%)] blur-[4px] animate-pulse pointer-events-none" />
                )}
                {/* Cherry Blossom Petals (Byakuya style) */}
                {pos.petals && ally.hp > 0 && (
                  <>
                    <span className="absolute -top-3 -left-2 text-xs animate-bounce pointer-events-none">🌸</span>
                    <span className="absolute -bottom-1 -right-2 text-[10px] animate-pulse pointer-events-none">🌸</span>
                  </>
                )}
                {/* Ice/Frost Aura (Hitsugaya style) */}
                {pos.ice && ally.hp > 0 && (
                  <>
                    <div className="absolute -inset-2 rounded-full bg-cyan-400/25 blur-[3px] pointer-events-none" />
                    <span className="absolute -top-3 right-0 text-xs pointer-events-none">❄️</span>
                  </>
                )}

                {isTurn && ally.hp > 0 && (
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-14 sm:w-16 h-3.5 rounded-full bg-[#FACC15]/40 border-2 border-[#FACC15] shadow-[0_0_14px_rgba(251,191,36,0.9)] pointer-events-none animate-pulse" />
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
              {(ally.bankaiTurnsLeft > 0 ||
                ally.chantingTurns > 0 ||
                ally.silenceTurns > 0 ||
                ally.isMasked ||
                ally.stunTurns > 0 ||
                ally.isBerserk) && (
                <div className="mt-0.5 flex flex-wrap items-center justify-center gap-0.5">
                  {(ally.bankaiTurnsLeft > 0 || ally.isMasked || ally.stunTurns > 0 || ally.isBerserk) && (
                    <span
                      className={`px-1.5 py-0.5 rounded-[3px] border border-black/60 text-[10px] font-bold tracking-wide uppercase leading-none ${
                        ally.isBerserk
                          ? 'bg-rose-600 text-white'
                          : ally.stunTurns > 0
                            ? 'bg-slate-600 text-white'
                            : ally.bankaiTurnsLeft > 0
                              ? 'bg-[#FACC15] text-slate-950'
                              : 'bg-purple-500 text-white'
                      }`}
                    >
                      {ally.isBerserk
                        ? 'BERSERK'
                        : ally.stunTurns > 0
                          ? 'STUN'
                          : ally.bankaiTurnsLeft > 0
                            ? `BANKAI ${ally.bankaiTurnsLeft}T`
                            : `MASK ${ally.maskTurnsWorn}/3`}
                    </span>
                  )}
                  {ally.chantingTurns > 0 && (
                    <span className="px-1.5 py-0.5 rounded-[3px] border border-cyan-300/70 bg-cyan-950/95 text-cyan-200 text-[10px] font-bold leading-none">
                      CHANT 1/1
                    </span>
                  )}
                  {ally.silenceTurns > 0 && (
                    <span className="px-1.5 py-0.5 rounded-[3px] border border-rose-400/70 bg-rose-950/95 text-rose-200 text-[10px] font-bold leading-none">
                      SILENCE
                    </span>
                  )}
                </div>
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

          const isTargetSelected = isAlive && combat.selectedTargetUid === enemy.uid;

          return (
            <button
              key={enemy.uid}
              type="button"
              disabled={!isAlive}
              onClick={() => isAlive && setCombat((p) => ({ ...p, selectedTargetUid: enemy.uid }))}
              title={`คลิกเพื่อเล็งเป้าหมาย: ${enemy.name} (${(enemy.hp ?? 0).toLocaleString()} / ${(enemy.maxHp ?? 100).toLocaleString()})`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                zIndex: isMovingEnemy ? 95 : Math.round(pos.y),
                transform: enemyTransform,
                transition: `transform ${Math.round(240 * speedFactor)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
              className={`absolute flex flex-col items-center bg-transparent border-0 p-0 ${
                !isAlive ? 'opacity-20 grayscale pointer-events-none' : 'pointer-events-auto cursor-pointer'
              }`}
            >
              {/* Slim Overhead Red HP Bar + Weakness Element */}
              <div
                className={`mb-0.5 px-1 py-0.5 rounded bg-slate-950/85 shadow-sm flex flex-col items-center gap-0.5 ${
                  isTargetSelected
                    ? 'border-2 border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.8)]'
                    : enemy.isBoss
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
                {/* Purple hollow aura on minions or boss */}
                {(pos.aura === 'purple' || enemy.isBoss) && isAlive && (
                  <div className="absolute -inset-3.5 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.75)_0%,rgba(147,51,234,0.4)_48%,transparent_72%)] blur-[3px] animate-pulse pointer-events-none" />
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
            </button>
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
      {/* 2. BOTTOM BATTLE HUD COMMAND BAR (Dark Indigo #141024 / Gold #FACC15)  */}
      {/* ===================================================================== */}
      <div className="relative p-2.5 sm:p-3.5 bg-[#141024] border-t-2 border-[#FACC15] shadow-[0_-8px_24px_rgba(0,0,0,0.85)]">
        {/* Floating Top-Left Location Badge */}
        <div className="absolute -top-3 left-4 sm:left-6 z-20 px-3 py-0.5 bg-[#231D3B] border-2 border-[#FACC15] rounded text-[11px] sm:text-xs font-black text-[#FACC15] shadow-lg tracking-wider flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] animate-ping" />
          <span>นำเราเทย์</span>
        </div>

        {activeAlly && activeSkillKit && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-3 items-center pt-1.5">
            {/* Left (5 cols): Active Hero Portrait + Teammates Strip */}
            <div className="lg:col-span-5 flex items-center gap-2 overflow-x-auto pb-1">
              {/* Active Character Card (Prominent Gold Framed) */}
              <div className="shrink-0 w-[96px] sm:w-[104px] rounded-lg p-1.5 bg-[#231D3B] border-2 border-[#FACC15] shadow-[0_0_16px_rgba(250,204,21,0.5)] flex flex-col items-center">
                <div className="relative w-16 h-16 sm:w-18 sm:h-18 bg-[#141024] rounded border border-[#FACC15]/80 overflow-hidden flex items-center justify-center">
                  <CharacterAvatar
                    char={{
                      ...activeAlly,
                      equippedMask: activeAlly.isMasked ? activeAlly.equippedMask : null,
                      releaseStage: activeAlly.bankaiTurnsLeft > 0 && activeAlly.faction === 'arrancar' ? 2 : 1,
                    }}
                    sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                  />
                  {/* Top-Left Sword Icon Badge */}
                  <div className="absolute top-1 left-1 bg-[#141024]/90 border border-[#FACC15] px-1 rounded text-[9px] font-bold text-[#FACC15] flex items-center">
                    ⚔️
                  </div>
                  {activeAlly.bankaiTurnsLeft > 0 && (
                    <span className="absolute bottom-0 inset-x-0 bg-[#FACC15] text-slate-950 text-[8px] font-black text-center leading-tight">
                      BANKAI
                    </span>
                  )}
                </div>
                {/* Active HP/SP Bars */}
                <div className="w-full mt-1.5 space-y-1 tabular-nums text-[9px]">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-emerald-300 w-3.5">HP</span>
                    <div className="flex-1 h-1.5 bg-[#141024] rounded-sm overflow-hidden border border-black/80">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-300"
                        style={{
                          width: `${Math.max(0, Math.min(100, Math.round((activeAlly.hp / activeAlly.maxHp) * 100)))}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-purple-300 w-3.5">SP</span>
                    <div className="flex-1 h-1.5 bg-[#141024] rounded-sm overflow-hidden border border-black/80">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400 transition-all duration-300"
                        style={{
                          width: `${Math.max(0, Math.min(100, Math.round(((activeAlly.sp ?? 100) / (activeAlly.maxSp || 100)) * 100)))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Teammates Squad Strip */}
              <div className="flex items-center gap-1.5 min-w-0">
                {combat.allies
                  .filter((u) => u.uid !== activeAlly.uid)
                  .slice(0, 4)
                  .map((u) => {
                    const uHpPct = Math.max(0, Math.min(100, Math.round((u.hp / u.maxHp) * 100)));
                    const uSpPct = Math.max(0, Math.min(100, Math.round(((u.sp ?? 100) / (u.maxSp || 100)) * 100)));
                    return (
                      <div
                        key={`team_mate_${u.uid}`}
                        onClick={() => handleRepositionAlly(u.uid)}
                        className={`shrink-0 w-[68px] sm:w-[74px] rounded-md p-1 bg-[#231D3B] border transition cursor-pointer hover:border-[#FACC15]/80 ${
                          u.hp <= 0 ? 'border-slate-800 opacity-40 grayscale' : 'border-purple-500/35'
                        }`}
                        title={`คลิกเพื่อสลับตำแหน่งหรือสั่งการ: ${u.name}`}
                      >
                        <div className="relative flex items-center justify-center bg-[#141024] rounded p-0.5 border border-purple-500/20">
                          <CharacterAvatar
                            char={{
                              ...u,
                              equippedMask: u.isMasked ? u.equippedMask : null,
                              releaseStage: u.bankaiTurnsLeft > 0 && u.faction === 'arrancar' ? 2 : 1,
                            }}
                            sizeClass="w-9 h-9 sm:w-10 sm:h-10"
                          />
                          <span className="absolute top-0.5 right-0.5">
                            <ElementIcon element={u.element} className="w-2.5 h-2.5" />
                          </span>
                        </div>
                        <div className="mt-1 space-y-0.5 tabular-nums text-[8px]">
                          <div className="h-1 bg-[#141024] rounded-sm overflow-hidden border border-black/60">
                            <div className="h-full bg-emerald-400" style={{ width: `${uHpPct}%` }} />
                          </div>
                          <div className="h-1 bg-[#141024] rounded-sm overflow-hidden border border-black/60">
                            <div className="h-full bg-purple-400" style={{ width: `${uSpPct}%` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Center (3 cols): 2x2 Tactical Command Buttons */}
            <div className="lg:col-span-3 grid grid-cols-2 gap-1.5 sm:gap-2">
              {/* 1. Attack (โจมตี) */}
              <button
                type="button"
                disabled={!isPlayerTurn || animStage !== 'idle' || showBossBanner}
                onClick={() => handleManualAction('basic')}
                title={activeSkillKit.basic.desc}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md bg-[#2b1626] border-2 border-[#FACC15] hover:bg-[#3d1d36] text-white text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
              >
                <PixelSwordIcon className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span className="truncate">โจมตี</span>
              </button>

              {/* 2. Kido / Skill (วิถีมาร) */}
              {(() => {
                const skillCost = activeSkillKit.skill.spCost || 24;
                const enoughSp = (activeAlly.sp ?? 0) >= skillCost;
                const label = activeAlly.meridianPath === 'A' ? 'วิถีมาร' : activeAlly.bankaiTurnsLeft > 0 ? 'ท่าบังไค' : 'ชิไค';
                return (
                  <button
                    type="button"
                    disabled={!isPlayerTurn || animStage !== 'idle' || showBossBanner || !enoughSp}
                    onClick={() => handleManualAction('skill')}
                    title={`${activeSkillKit.skill.name} — ${activeSkillKit.skill.desc} (ใช้ ${skillCost} SP)`}
                    className="flex items-center justify-between gap-1 px-2.5 py-2.5 rounded-md bg-[#231D3B] border border-[#FACC15]/80 hover:border-[#FACC15] hover:bg-[#2d254c] text-purple-100 text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
                  >
                    <span className="flex items-center gap-1 truncate">
                      <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    <span className="text-[10px] font-pixel text-[#FACC15] shrink-0 tabular-nums">{skillCost}</span>
                  </button>
                );
              })()}

              {/* 3. Move / Reposition (เคลื่อนที่) */}
              <button
                type="button"
                disabled={animStage !== 'idle' || showBossBanner}
                onClick={() => setSwapOriginUid(activeAlly.uid)}
                title="คลิกเพื่อสลับช่องยืนหรือขยับตำแหน่งบนตารางไอโซเมตริก"
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#231D3B] border hover:border-[#FACC15] text-xs font-bold cursor-pointer transition shadow-[0_2px_8px_rgba(0,0,0,0.6)] ${
                  swapOriginUid ? 'border-[#FACC15] text-[#FACC15] bg-[#2d254c]' : 'border-purple-400/60 text-slate-200'
                }`}
              >
                <ArrowRight className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span className="truncate">เคลื่อนที่</span>
              </button>

              {/* 4. Item / Consumable / Counter (ไอเทม) */}
              <button
                type="button"
                disabled={!isPlayerTurn || animStage !== 'idle' || showBossBanner}
                onClick={() => handleManualAction('parry')}
                title="ไอเทม / ตั้งท่าสวนกลับ (Parry) ลดดาเมจ 50% และเคาน์เตอร์การโจมตีศัตรู"
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#231D3B] border border-emerald-400/70 hover:border-[#FACC15] hover:bg-[#2d254c] text-emerald-200 text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
              >
                <PixelShieldIcon className="w-4 h-4 text-emerald-300 shrink-0" />
                <span className="truncate">ไอเทม</span>
              </button>
            </div>

            {/* Right (4 cols): Dual Energy Meters + Circular Bankai Medallion */}
            <div className="lg:col-span-4 flex items-center gap-3">
              <div className="flex-1 min-w-0 space-y-2 tabular-nums">
                {/* Bankai Meter Bar with Gold/Purple Lightning Beam */}
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                    <span className="text-[#FACC15] flex items-center gap-1 truncate">
                      <Flame className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      {activeUnitCanBankai
                        ? `เกจบังไค: ${activeBankaiGauge}% (พร้อมปลดปล่อย)`
                        : `สายวิถีมาร (Rank ${activeAlly.rarity})`}
                    </span>
                  </div>
                  <div className="relative h-4 rounded-md bg-[#141024] border-2 border-[#FACC15] overflow-hidden shadow-[0_0_12px_rgba(250,204,21,0.45)]">
                    <div
                      className="h-full bg-gradient-to-r from-purple-700 via-fuchsia-500 to-[#FACC15] transition-all duration-300 shadow-[0_0_10px_rgba(250,204,21,0.8)]"
                      style={{
                        width: `${!activeUnitCanBankai ? 0 : activeAlly.bankaiTurnsLeft > 0 ? 100 : activeBankaiGauge}%`,
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="text-[9px] font-black tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
                        {activeAlly.bankaiTurnsLeft > 0 ? `BANKAI ACTIVE (${activeAlly.bankaiTurnsLeft}T)` : `${activeBankaiGauge}% READY`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Full Chant Segmented Spirit Bar (4 Cyan Cells) */}
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                    <span className="text-cyan-300 flex items-center gap-1 truncate">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      {activeAlly.chantingTurns > 0 ? 'ร่ายคำร่ายเต็มบท: 1/1 เทิร์น' : 'ร่ายคำร่ายเต็มบท: 0/1 เทิร์น'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3].map((segIdx) => {
                      const lit =
                        !activeUnitCanBankai &&
                        (activeAlly.chantingTurns > 0 || activeAlly.isChantingFullKido
                          ? true
                          : activeAlly.forbiddenFullChant && segIdx === 0);
                      return (
                        <div
                          key={`chant_seg_${segIdx}`}
                          className={`h-2.5 rounded-sm border transition-all ${
                            lit
                              ? 'bg-gradient-to-r from-cyan-400 to-sky-300 border-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.75)]'
                              : 'bg-[#141024] border-slate-700/80'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Far Right: Circular Glowing BANKAI Medallion Button */}
              {activeUnitCanBankai ? (
                <button
                  type="button"
                  disabled={!canTriggerBankai && activeAlly.bankaiTurnsLeft <= 0}
                  onClick={() => handleManualAction('bankai')}
                  title="ปลดปล่อยสวัสดิกะ (BANKAI) — เพิ่มพลังทุกสถานะ +40%!"
                  className={`shrink-0 w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 flex flex-col items-center justify-center text-center p-1 cursor-pointer transition ${
                    canTriggerBankai
                      ? 'bg-gradient-to-b from-purple-800 via-[#231D3B] to-amber-900 border-[#FACC15] text-[#FACC15] shadow-[0_0_24px_rgba(250,204,21,0.85)] animate-pulse scale-105'
                      : activeAlly.bankaiTurnsLeft > 0
                        ? 'bg-[#231D3B] border-[#FACC15] text-amber-200'
                        : 'bg-[#231D3B] border-purple-500/40 text-slate-400 opacity-80'
                  }`}
                >
                  <div className="relative mb-0.5">
                    <PixelSwordIcon className="w-5 h-5 text-[#FACC15]" />
                    <Sparkles className="w-3 h-3 text-cyan-300 absolute -top-1 -right-2 animate-ping" />
                  </div>
                  <span className="text-[8px] font-bold leading-tight text-amber-100">
                    ปลดปล่อยสวัสดิกะ
                  </span>
                  <span className="font-serif font-black text-[11px] sm:text-xs tracking-wider text-[#FACC15]">
                    BANKAI
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canTriggerFullChant}
                  onClick={() =>
                    handleManualAction(
                      activeAlly.chantingTurns > 0 || activeAlly.isChantingFullKido
                        ? 'releaseChant'
                        : 'forbiddenChant'
                    )
                  }
                  title={
                    activeAlly.forbiddenFullChant
                      ? 'มหาคำร่ายต้องห้าม: ชาร์จ 1 เทิร์น เพื่อยิงเวท 300% ทะลุเกราะ 100%'
                      : 'ตัวละคร Rank C/B ไม่สามารถใช้บังไคได้ (เปิดจุดชีพจรที่ 7 เพื่อปลดล็อกมหาคำร่าย)'
                  }
                  className={`shrink-0 w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 flex flex-col items-center justify-center text-center p-1 cursor-pointer transition ${
                    canTriggerFullChant
                      ? 'bg-gradient-to-b from-cyan-800 via-[#231D3B] to-purple-900 border-cyan-300 text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.75)] animate-pulse scale-105'
                      : 'bg-[#231D3B] border-cyan-500/40 text-slate-400 opacity-80'
                  }`}
                >
                  <PixelScrollIcon className="w-5 h-5 text-cyan-300 mb-0.5" />
                  <span className="text-[8px] font-bold leading-tight text-cyan-100">
                    {activeAlly.chantingTurns > 0 ? 'ปลดปล่อยคำร่าย' : 'มหาคำร่าย'}
                  </span>
                  <span className="font-serif font-black text-[11px] sm:text-xs tracking-wider text-cyan-300">
                    {activeAlly.chantingTurns > 0 ? '300% TRUE' : 'FULL CHANT'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

        {/* Collapsible Detailed Squad Status */}
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-slate-400 hover:text-[#FACC15] font-pixel text-[10px] py-1 text-center bg-[#1b1530] border border-[#FACC15]/30 rounded">
            ▼ คลิกเพื่อดูรายละเอียดและอุปกรณ์ของสมาชิกทั้ง 5 ตัวละคร (Squad Details)
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 mt-2">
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
              const furyPct = Math.max(0, Math.min(100, ally.bankaiGauge ?? ally.rage ?? 0));
              const spVal = ally.sp ?? 100;
              const maxSpVal = ally.maxSp || 100;
              const isCardGlowing = isTurn || furyPct >= 100 || ally.bankaiTurnsLeft > 0;

              return (
                <div
                  key={ally.uid}
                  className={`p-2.5 flex flex-col justify-between transition bg-[#231D3B] rounded ${
                    ally.hp <= 0
                      ? 'pixel-slot opacity-45 grayscale'
                      : isCardGlowing
                        ? 'pixel-slot-active border-[#FACC15]'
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

                      {/* Rarity & Level & Meridian */}
                      <div className="flex items-center justify-between gap-1 mt-0.5 text-[11px] tabular-nums">
                        <span className="text-[#FACC15] font-bold">
                          {ally.meridianLevel > 0 ? `ชีพจร ${ally.meridianLevel}/7` : `ระดับ ${ally.rarity}`}
                        </span>
                        <span className="font-bold text-slate-200">
                          LV.{ally.level} · SPD {getEffectiveActorSpeed(ally, combat.terrain)}
                        </span>
                      </div>

                      {/* Element & Role */}
                      <div className="flex items-center gap-1 mt-0.5 text-[11px] text-slate-300 truncate">
                        <ElementIcon element={ally.element} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{ally.roleLabel}</span>
                      </div>
                    </div>
                  </div>

                  {/* Mid Row: HP & SP Micro-Bars */}
                  <div className="space-y-1 my-2 text-[10px] tabular-nums">
                    <div>
                      <div className="flex items-center justify-between mb-0.5 font-bold">
                        <span className="text-emerald-300">HP</span>
                        <span className="text-white">
                          {(ally.hp ?? 0).toLocaleString()} / {(ally.maxHp ?? 100).toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2 rounded bg-slate-900 border border-black/80 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            hpPct <= 30 ? 'bg-rose-500' : 'bg-emerald-400'
                          }`}
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-0.5 font-bold">
                        <span className="text-purple-300">SP</span>
                        <span className="text-purple-200">
                          {spVal} / {maxSpVal}
                        </span>
                      </div>
                      <div className="h-1.5 rounded bg-slate-900 border border-black/80 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400 transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.round((spVal / maxSpVal) * 100))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Equipped Weapon & Mask Tags */}
                  <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-1 text-[10px]">
                    <div className="flex items-center gap-1 truncate text-slate-300">
                      {ally.equippedWeapon && (
                        <span className="truncate text-amber-300 font-pixel">
                          ⚔️ {ally.equippedWeapon.name}
                        </span>
                      )}
                    </div>
                    {ally.hasMask && (
                      <button
                        type="button"
                        onClick={() => handleManualAction('toggleMask')}
                        title={
                          ally.isMasked ? `หน้ากาก ${ally.maskTurnsWorn}/3` : 'สวม/ถอดหน้ากาก'
                        }
                        className="px-1 py-0.5 rounded bg-purple-900/60 border border-purple-400 text-purple-200 text-[9px] font-bold"
                      >
                        MASK
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </details>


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
            (loot.windSpiritPowder || 0) > 0 ||
            (loot.tatteredScripture || 0) > 0 ||
            (loot.reishiOre || 0) > 0 ||
            (loot.highReishiOre || 0) > 0 ||
            (loot.highWindPowder || 0) > 0 ||
            (loot.hollowCore || 0) > 0 ||
            (loot.swordFragment || 0) > 0 ||
            (loot.bossSoulCore || 0) > 0 ||
            (loot.kingSoulCore || 0) > 0 ||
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
                          {(loot.windSpiritPowder || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelShardIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">ผงสายลม</div>
                                <div className="font-bold text-emerald-300">+{loot.windSpiritPowder}</div>
                              </div>
                            </div>
                          )}
                          {(loot.tatteredScripture || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelScrollIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">คัมภีร์วิถีมาร</div>
                                <div className="font-bold text-sky-300">+{loot.tatteredScripture}</div>
                              </div>
                            </div>
                          )}
                          {(loot.highReishiOre || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelOreIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">แร่ระดับสูง</div>
                                <div className="font-bold text-amber-200">+{loot.highReishiOre}</div>
                              </div>
                            </div>
                          )}
                          {(loot.highWindPowder || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelShardIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">ผงลมขั้นสูง</div>
                                <div className="font-bold text-teal-200">+{loot.highWindPowder}</div>
                              </div>
                            </div>
                          )}
                          {(loot.swordFragment || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelSwordIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">เศษดาบ</div>
                                <div className="font-bold text-indigo-200">+{loot.swordFragment}</div>
                              </div>
                            </div>
                          )}
                          {(loot.bossSoulCore || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelSkullIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">แกนบอส</div>
                                <div className="font-bold text-[#FACC15]">+{loot.bossSoulCore}</div>
                              </div>
                            </div>
                          )}
                          {(loot.kingSoulCore || 0) > 0 && (
                            <div className="pixel-slot flex items-center gap-2 px-2.5 py-2">
                              <PixelSkullIcon className="w-5 h-5 shrink-0" />
                              <div>
                                <div className="text-[10px] font-bold text-slate-400">แกนราชัน</div>
                                <div className="font-bold text-fuchsia-300">+{loot.kingSoulCore}</div>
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
