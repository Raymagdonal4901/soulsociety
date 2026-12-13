import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  Hand,
  Star,
  ShieldAlert,
} from 'lucide-react';
import { getRarityVisual } from '../data/rarityEffects';
import { getZoneSelectionConfig } from '../data/zoneSelectionConfig';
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
import { ModularPaperDollSprite } from './ModularPaperDollSprite';
import { ModularCaptainSprite } from './ModularCaptainSprite';
import { CombatBackdrop } from './CombatBackdrop';
import {
  PixelCoinIcon,
  PixelTicketIcon,
  PixelShardIcon,
  PixelOreIcon,
  PixelSkullIcon,
  PixelScrollIcon,
  PixelSwordIcon,
  PixelShieldIcon,
  PixelFlaskIcon,
  PixelMaskIcon,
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

// ขนาดช่องตารางไอโซเมตริกให้พอดีกับตัวละคร
const TACTICAL_TILE_SIZE = {
  widthPct: 7.0,
  heightPct: 4.9,
  viewBox: '0 0 70 49',
  points: '35,2 68,24.5 35,47 2,24.5',
};

// ตำแหน่งยืนฝั่งพันธมิตร: 5 ตำแหน่งเริ่มต้นตามภาพ + 4 ช่องว่างให้เดิน/ย้ายตำแหน่งได้
const ALLY_FORMATION_SLOTS = [
  { x: 41.0, y: 55.5, label: 'A1', row: 'center-leader', aura: 'purple' }, // ตัวกลาง (ออร่าม่วง)
  { x: 31.0, y: 48.0, label: 'A2', row: 'top-left', petals: true },       // ตัวบนซ้าย
  { x: 46.0, y: 60.5, label: 'A3', row: 'front-right', ice: true },      // ตัวหน้าขวา
  { x: 35.5, y: 60.5, label: 'A4', row: 'mid-left' },                    // ตัวกลางซ้าย
  { x: 27.5, y: 68.5, label: 'A5', row: 'bottom-left' },                 // ตัวล่างซ้าย
];

const ISOMETRIC_ALLY_GRID_TILES = [
  ...ALLY_FORMATION_SLOTS.map(({ x, y }) => ({ x, y })),
  { x: 46.5, y: 50.0 }, // ช่องว่างหน้า-บน
  { x: 41.0, y: 66.0 }, // ช่องว่างหน้า-ล่าง
  { x: 22.0, y: 57.5 }, // ช่องว่างหลัง-ซ้าย
  { x: 25.5, y: 41.5 }, // ช่องว่างหลัง-บน
];

function buildAllyTileMap(allies = [], prevMap = {}) {
  const next = {};
  const used = new Set();
  for (const ally of allies) {
    const candidate = prevMap[ally.uid];
    if (
      Number.isInteger(candidate) &&
      candidate >= 0 &&
      candidate < ISOMETRIC_ALLY_GRID_TILES.length &&
      !used.has(candidate)
    ) {
      next[ally.uid] = candidate;
      used.add(candidate);
    }
  }
  for (let i = 0; i < allies.length; i += 1) {
    const ally = allies[i];
    if (next[ally.uid] !== undefined) continue;
    let fallback = i % ISOMETRIC_ALLY_GRID_TILES.length;
    if (used.has(fallback)) {
      const openIdx = ISOMETRIC_ALLY_GRID_TILES.findIndex((_, idx) => !used.has(idx));
      if (openIdx >= 0) fallback = openIdx;
    }
    next[ally.uid] = fallback;
    used.add(fallback);
  }
  return next;
}

// ตำแหน่งยืนฝั่งศัตรู: จัดวางตามภาพอ้างอิง (ยืนกลางช่องสีแดง)
const ENEMY_FORMATION_SLOTS = [
  { x: 58.5, y: 40.5, isCenterBoss: true },      // ศัตรูหลัก/บอส (ด้านหน้า)
  { x: 54.5, y: 30.0 },                          // ตัวบนหลัง
  { x: 68.0, y: 34.0, aura: 'purple' },          // ตัวปีกบน
  { x: 68.0, y: 48.5, aura: 'purple' },          // ตัวปีกล่าง
  { x: 76.5, y: 40.5, aura: 'purple' },          // ตัวริมขวาสุด
];

function getEnemyFormationSlot(enemies = [], idx = 0) {
  return ENEMY_FORMATION_SLOTS[idx] || ENEMY_FORMATION_SLOTS[0];
}

const ISOMETRIC_ENEMY_GRID_TILES = ENEMY_FORMATION_SLOTS.map(({ x, y }) => ({
  x,
  y,
  occupied: true,
}));

export function TacticalCombatArena({
  initialState,
  energyCost = 4,
  currentEnergy = 20,
  maxEnergy = 20,
  onRefillEnergy,
  onSettleBattleRewards,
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
  const [allyTileByUid, setAllyTileByUid] = useState(() =>
    buildAllyTileMap(initialState?.allies || [])
  );
  const [dragState, setDragState] = useState(null);
  const [showBossBanner, setShowBossBanner] = useState(() =>
    Boolean(initialState?.enemies?.some((e) => e.isBoss))
  );
  const [battleAgainError, setBattleAgainError] = useState(null);
  const [battleAgainLoading, setBattleAgainLoading] = useState(false);

  const arenaRef = useRef(null);
  const stageRef = useRef(null);
  const [stageRect, setStageRect] = useState(null);
  const combatRef = useRef(combat);
  const allyTileByUidRef = useRef(allyTileByUid);
  const justDraggedRef = useRef(false);
  const completedReportedRef = useRef(false);
  const autoSettledRef = useRef(false);
  const timersRef = useRef([]);

  useEffect(() => {
    const normalized = buildAllyTileMap(combat.allies || [], allyTileByUidRef.current);
    allyTileByUidRef.current = normalized;
    setAllyTileByUid((prev) => {
      const keysA = Object.keys(prev);
      const keysB = Object.keys(normalized);
      if (keysA.length === keysB.length && keysB.every((k) => prev[k] === normalized[k])) {
        return prev;
      }
      return normalized;
    });
  }, [combat.allies]);

  useEffect(() => {
    allyTileByUidRef.current = allyTileByUid;
  }, [allyTileByUid]);

  useLayoutEffect(() => {
    const el = arenaRef.current;
    if (!el) return undefined;
    const updateStageRect = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (!cw || !ch) return;
      const targetAspect = 16 / 9;
      if (cw / ch >= targetAspect) {
        setStageRect({ left: 0, width: cw, height: cw / targetAspect });
      } else {
        const w = ch * targetAspect;
        setStageRect({ left: (cw - w) / 2, width: w, height: ch });
      }
    };
    updateStageRect();
    const ro = new ResizeObserver(updateStageRect);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
      const arenaW = stageRef.current?.clientWidth || arenaRef.current?.clientWidth || 900;
      const arenaH = stageRef.current?.clientHeight || arenaRef.current?.clientHeight || 400;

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
        const tileIdx =
          allyTileByUidRef.current[animEvent.attackerUid] ?? Math.max(0, aIdx);
        const slot = ISOMETRIC_ALLY_GRID_TILES[tileIdx] || ALLY_FORMATION_SLOTS[0];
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
            const tileIdx = allyTileByUidRef.current[firstTargetUid] ?? tAllyIdx;
            const tSlot = ISOMETRIC_ALLY_GRID_TILES[tileIdx] || ALLY_FORMATION_SLOTS[0];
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

      const attackerAlly = !animEvent.isEnemy
        ? (currCombat.allies || []).find((a) => a.uid === animEvent.attackerUid) || null
        : null;
      const isBuffInPlace = ['bankai', 'toggleMask', 'parry', 'skip', 'stun', 'warning'].includes(
        animEvent.actionType
      );
      const isReaperRangedKido = Boolean(
        attackerAlly?.faction === 'reaper' &&
          animEvent.actionType === 'skill' &&
          ['BAKUDO', 'KAIDO', 'BUFF'].includes(attackerAlly.kidoType)
      );
      const isRangedCast =
        !isBuffInPlace &&
        (animEvent.vfxType === 'cero' ||
          animEvent.actionType === 'ultimate' ||
          isReaperRangedKido);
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

  // ส่งรางวัลและอัปเดตสถานะเข้าคลังอัตโนมัติทันทีที่หน้าสรุปผลจบการต่อสู้ปรากฏ
  useEffect(() => {
    const isModalShown =
      ((combat?.phase === 'VICTORY' && !shouldAutoAdvance) || combat?.phase === 'DEFEAT') &&
      animStage === 'idle';
    if (!isModalShown || autoSettledRef.current) return;
    autoSettledRef.current = true;
    onSettleBattleRewards?.(combat);
  }, [animStage, combat, onSettleBattleRewards, shouldAutoAdvance]);

  // ย้ายตัวละครไปยังช่องสีฟ้าที่เลือก หรือสลับตำแหน่งเมื่อช่องนั้นมีเพื่อนร่วมทีมยืนอยู่
  const handleMoveAllyToTile = useCallback(
    (allyUid, targetTileIdx) => {
      if (animStage !== 'idle' || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
      if (!allyUid || targetTileIdx < 0 || targetTileIdx >= ISOMETRIC_ALLY_GRID_TILES.length) return;

      const resolved = buildAllyTileMap(combat.allies || [], allyTileByUidRef.current);
      const fromTileIdx = resolved[allyUid];
      if (fromTileIdx === undefined || fromTileIdx === targetTileIdx) {
        setSwapOriginUid(null);
        return;
      }

      const occupantEntry = Object.entries(resolved).find(
        ([uid, tIdx]) => uid !== allyUid && tIdx === targetTileIdx
      );
      const nextMap = { ...resolved, [allyUid]: targetTileIdx };
      if (occupantEntry) {
        nextMap[occupantEntry[0]] = fromTileIdx;
      }

      allyTileByUidRef.current = nextMap;
      setAllyTileByUid(nextMap);
      setSwapOriginUid(null);
    },
    [animStage, combat.allies, combat.phase]
  );

  // คลิกตัวละครฝั่งเรา เพื่อเลือกตัวที่จะเคลื่อนย้าย หรือสลับตำแหน่งกับอีกตัว
  const handleRepositionAlly = useCallback(
    (allyUid) => {
      if (animStage !== 'idle' || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
      if (!swapOriginUid) {
        setSwapOriginUid(allyUid);
        return;
      }
      if (swapOriginUid === allyUid) {
        setSwapOriginUid(null);
        return;
      }
      const resolved = buildAllyTileMap(combat.allies || [], allyTileByUidRef.current);
      const targetTileIdx = resolved[allyUid];
      if (targetTileIdx !== undefined) {
        handleMoveAllyToTile(swapOriginUid, targetTileIdx);
      } else {
        setSwapOriginUid(null);
      }
    },
    [animStage, combat.allies, combat.phase, handleMoveAllyToTile, swapOriginUid]
  );

  // ลากตัวละครฝั่งผู้เล่นไปวางบนช่องสีฟ้าใดก็ได้โดยตรง
  const startAllyDrag = useCallback(
    (e, allyUid) => {
      if (e.button !== 0 || animStage !== 'idle' || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') {
        return;
      }
      const stageEl = stageRef.current;
      if (!stageEl) return;

      const startX = e.clientX;
      const startY = e.clientY;
      let isDragging = false;
      let latestHoveredTile = null;

      const computeStagePct = (clientX, clientY) => {
        const rect = stageEl.getBoundingClientRect();
        const xPct = Math.max(8, Math.min(54, ((clientX - rect.left) / rect.width) * 100));
        const yPct = Math.max(20, Math.min(82, ((clientY - rect.top) / rect.height) * 100));
        let bestIdx = null;
        let bestDist = 9.5;
        ISOMETRIC_ALLY_GRID_TILES.forEach((t, idx) => {
          const dist = Math.hypot(t.x - xPct, t.y - yPct);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = idx;
          }
        });
        return { xPct, yPct, bestIdx };
      };

      const onMove = (ev) => {
        if (!isDragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
          isDragging = true;
          setSwapOriginUid(allyUid);
        }
        if (!isDragging) return;
        const { xPct, yPct, bestIdx } = computeStagePct(ev.clientX, ev.clientY);
        latestHoveredTile = bestIdx;
        setDragState({ uid: allyUid, xPct, yPct, hoveredTileIdx: bestIdx });
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (isDragging) {
          justDraggedRef.current = true;
          setTimeout(() => {
            justDraggedRef.current = false;
          }, 50);
          if (latestHoveredTile !== null) {
            handleMoveAllyToTile(allyUid, latestHoveredTile);
          } else {
            setSwapOriginUid(null);
          }
          setDragState(null);
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [animStage, combat.phase, handleMoveAllyToTile]
  );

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

  const resolvedAllyTiles = buildAllyTileMap(combat.allies || [], allyTileByUid);
  const unitSpritePx = Math.max(44, Math.round((stageRect?.width || 1100) * 0.076));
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
    onCompleteCombat({ ...combat, alreadySettled: autoSettledRef.current });
  };

  const handleManualAdvanceNextZone = () => {
    if (completedReportedRef.current || !onAdvanceNextStage) return;
    completedReportedRef.current = true;
    onAdvanceNextStage({ ...combat, alreadySettled: autoSettledRef.current }, { claimBeforeAdvance: true });
  };

  const handleRestartCombat = async () => {
    if (completedReportedRef.current || !onRestartDemo || battleAgainLoading) return;
    setBattleAgainError(null);
    const repeatCost = combat.isDemo
      ? 0
      : combat.isDailyBossBounty && combat.phase === 'VICTORY'
        ? getZoneSelectionConfig(combat.zoneStage || 1).energyCost
        : energyCost;
    if (repeatCost > 0 && currentEnergy < repeatCost) {
      setBattleAgainError(`พลังงานไม่พอสำหรับต่อสู้อีกครั้ง (ต้องการ ${repeatCost} Energy · คงเหลือ ${currentEnergy}/${maxEnergy})`);
      return;
    }

    setBattleAgainLoading(true);
    try {
      const res = await onRestartDemo({ ...combat, alreadySettled: autoSettledRef.current });
      if (res && res.ok === false) {
        setBattleAgainError(res.error || 'ไม่สามารถเริ่มรอบใหม่ได้');
        return;
      }
      completedReportedRef.current = true;
    } finally {
      setBattleAgainLoading(false);
    }
  };

  return (
    <div className="pixel-frame bg-[#09070f] text-slate-100 overflow-hidden select-none">
      {/* ===================================================================== */}
      {/* 1. CENTER: Tactical Isometric Courtyard Arena (2.5D Seireitei)          */}
      {/* ===================================================================== */}
      <div
        ref={arenaRef}
        className="relative isolate aspect-[16/10] sm:aspect-auto sm:h-[540px] md:h-[620px] w-full overflow-hidden border-b-2 border-[#FACC15]/60 bg-[#141024]"
      >
        <div
          ref={stageRef}
          style={
            stageRect
              ? {
                  position: 'absolute',
                  left: `${stageRect.left}px`,
                  top: 0,
                  width: `${stageRect.width}px`,
                  height: `${stageRect.height}px`,
                }
              : { position: 'absolute', inset: 0 }
          }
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
          const occupantUid = Object.keys(resolvedAllyTiles).find(
            (uid) => resolvedAllyTiles[uid] === i
          );
          const isOccupied = Boolean(occupantUid);
          const isOriginTile = Boolean(swapOriginUid && occupantUid === swapOriginUid);
          const isDragTarget = dragState?.hoveredTileIdx === i;
          const canMoveHere = Boolean(swapOriginUid && !isOriginTile);
          return (
            <button
              key={`ally_tile_${i}`}
              type="button"
              onClick={() => {
                if (swapOriginUid) {
                  handleMoveAllyToTile(swapOriginUid, i);
                }
              }}
              title={
                canMoveHere
                  ? isOccupied
                    ? 'คลิกเพื่อสลับตำแหน่งกับตัวละครในช่องนี้'
                    : 'คลิกเพื่อย้ายตัวละครมาที่ช่องนี้'
                  : undefined
              }
              style={{
                position: 'absolute',
                left: `${tile.x}%`,
                top: `${tile.y}%`,
                transform: 'translate(-50%, -50%)',
                width: `${TACTICAL_TILE_SIZE.widthPct}%`,
                height: `${TACTICAL_TILE_SIZE.heightPct}%`,
                zIndex: canMoveHere ? Math.round(tile.y) + 2 : Math.round(tile.y) - 6,
                cursor: swapOriginUid ? 'pointer' : 'default',
              }}
              className="bg-transparent border-0 p-0"
            >
              <svg viewBox={TACTICAL_TILE_SIZE.viewBox} preserveAspectRatio="none" className="w-full h-full">
                <polygon
                  points={TACTICAL_TILE_SIZE.points}
                  fill={
                    isDragTarget
                      ? 'rgba(250, 204, 21, 0.42)'
                      : isOriginTile
                        ? 'rgba(34, 211, 238, 0.34)'
                        : canMoveHere
                          ? 'rgba(56, 189, 248, 0.3)'
                          : isOccupied
                            ? 'rgba(56, 189, 248, 0.18)'
                            : 'rgba(56, 189, 248, 0.08)'
                  }
                  stroke={
                    isDragTarget
                      ? '#FACC15'
                      : isOriginTile
                        ? '#22d3ee'
                        : canMoveHere
                          ? '#7dd3fc'
                          : isOccupied
                            ? '#38bdf8'
                            : 'rgba(56, 189, 248, 0.55)'
                  }
                  strokeWidth={isDragTarget || isOriginTile ? '2.4' : canMoveHere ? '2' : '1.5'}
                  strokeDasharray={!isOccupied && !canMoveHere ? '4 3' : undefined}
                  className="transition-all duration-200"
                  style={{
                    filter: isDragTarget
                      ? 'drop-shadow(0 0 10px rgba(250, 204, 21, 0.9))'
                      : 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.7))',
                  }}
                />
              </svg>
            </button>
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
              width: `${TACTICAL_TILE_SIZE.widthPct}%`,
              height: `${TACTICAL_TILE_SIZE.heightPct}%`,
              zIndex: Math.round(tile.y) - 6,
              pointerEvents: 'none',
            }}
          >
            <svg viewBox={TACTICAL_TILE_SIZE.viewBox} preserveAspectRatio="none" className="w-full h-full">
              <polygon
                points={TACTICAL_TILE_SIZE.points}
                fill="rgba(244, 63, 94, 0.18)"
                stroke="#f43f5e"
                strokeWidth="1.6"
                style={{
                  filter: 'drop-shadow(0 0 6px rgba(244, 63, 94, 0.7))',
                }}
              />
            </svg>
          </div>
        ))}

        {/* Left Side: Player 5-Character Staggered 2.5D Ground Formation */}
        {combat.allies.map((ally, idx) => {
          const tileIdx = resolvedAllyTiles[ally.uid] ?? idx;
          const pos = ISOMETRIC_ALLY_GRID_TILES[tileIdx] || ALLY_FORMATION_SLOTS[0];
          const slotVisual = ALLY_FORMATION_SLOTS[tileIdx] || {};
          const isTurn = ally.uid === combat.activeUid && combat.phase === 'PLAYER_INPUT';
          const isMovingActor = actorMotion && !actorMotion.isEnemy && actorMotion.uid === ally.uid;
          const isDashing = isMovingActor && animStage === 'move';
          const isStriking = isMovingActor && animStage === 'vfx';
          const useModularPaperDoll = ally.faction === 'reaper';
          const useCaptainCombatSprite = ally.faction === 'captain';
          const activeActionKind =
            !isMovingActor || !activeAnim
              ? 'SWORD'
              : ['bankai', 'toggleMask', 'parry', 'skip', 'stun', 'warning'].includes(
                    activeAnim.actionType
                  )
                ? 'BUFF'
                : activeAnim.vfxType === 'cero' ||
                    activeAnim.actionType === 'forbiddenChant' ||
                    activeAnim.actionType === 'releaseChant' ||
                    (activeAnim.actionType === 'skill' &&
                      ['BAKUDO', 'KAIDO', 'BUFF'].includes(ally.kidoType))
                  ? 'KIDO'
                  : 'SWORD';
          const isSwapSelected = swapOriginUid === ally.uid;
          const isDragging = dragState?.uid === ally.uid;
          const displayX = isDragging ? dragState.xPct : pos.x;
          const displayY = isDragging ? dragState.yPct : pos.y;
          const hitInfo =
            animStage === 'impact' ? floatingHits.find((h) => h.targetUid === ally.uid) : null;
          const isAllyTakingHit = Boolean(hitInfo && !hitInfo.isHeal && hitInfo.damage > 0);
          const hpPct = Math.max(0, Math.min(100, Math.round((ally.hp / ally.maxHp) * 100)));

          const activeTransform = isDragging
            ? 'translate(-50%, -94%) scale(1.1)'
            : isMovingActor
              ? `translate(-50%, -94%) translate3d(${actorMotion.dx}px, ${actorMotion.dy}px, 0) scale(1.12)`
              : isTurn && animStage === 'idle' && ally.hp > 0
                ? 'translate(-50%, -94%) scale(1.03)'
                : 'translate(-50%, -94%) translate3d(0, 0, 0)';

          return (
            <button
              key={ally.uid}
              type="button"
              onPointerDown={(e) => startAllyDrag(e, ally.uid)}
              onClick={() => {
                if (justDraggedRef.current) return;
                handleRepositionAlly(ally.uid);
              }}
              title="คลิกหรือลากเพื่อย้าย/สลับตำแหน่งบนช่องสีฟ้า"
              style={{
                left: `${displayX}%`,
                top: `${displayY}%`,
                zIndex: isDragging ? 99 : isMovingActor ? 95 : Math.round(displayY),
                transform: activeTransform,
                transition: isDragging
                  ? 'none'
                  : `left ${Math.round(220 * speedFactor)}ms ease, top ${Math.round(220 * speedFactor)}ms ease, transform ${Math.round(240 * speedFactor)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                touchAction: 'none',
              }}
              className={`absolute flex flex-col items-center bg-transparent border-0 p-0 ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              } ${ally.hp <= 0 ? 'opacity-35 grayscale' : ''}`}
            >
              {/* Slim Overhead Green HP Bar + Element Icon (Floats above sprite without shifting foot anchor) */}
              <div
                className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-1 flex flex-col items-center gap-0.5 bg-slate-950/85 px-1 py-0.5 rounded border shadow-sm pointer-events-none ${
                  isSwapSelected ? 'border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.85)]' : 'border-slate-800/90'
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
                style={{
                  width: `${unitSpritePx}px`,
                  height: `${unitSpritePx}px`,
                  ...(!isDashing && !isStriking && ally.hp > 0 ? { animationDelay: `${idx * 0.28}s` } : {}),
                }}
                className={`relative flex items-center justify-center ${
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
                  <div
                    style={{ width: `${unitSpritePx}px`, height: `${unitSpritePx}px` }}
                    className="absolute -left-5 top-1 opacity-40 blur-[1px] pointer-events-none scale-95"
                  >
                    {useModularPaperDoll ? (
                      <ModularPaperDollSprite
                        unit={ally}
                        facing="right"
                        frameOverride={1}
                        alpha={0.6}
                      />
                    ) : useCaptainCombatSprite ? (
                      <ModularCaptainSprite
                        unit={ally}
                        facing="right"
                        poseOverride={ally.bankaiTurnsLeft > 0 ? 'bankai' : 'basic'}
                        alpha={0.6}
                      />
                    ) : (
                      <div className="-scale-x-100 w-full h-full">
                        <CharacterAvatar
                          char={{
                            ...ally,
                            equippedMask: ally.isMasked ? ally.equippedMask : null,
                            releaseStage: ally.bankaiTurnsLeft > 0 && ally.faction === 'arrancar' ? 2 : 1,
                          }}
                          sizeClass="w-full h-full"
                          noMargin
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Purple Reiatsu Aura for Leader or specific aura slot */}
                {slotVisual.aura === 'purple' && ally.hp > 0 && (
                  <div className="absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.85)_0%,rgba(147,51,234,0.45)_50%,transparent_75%)] blur-[4px] animate-pulse pointer-events-none" />
                )}
                {/* Cherry Blossom Petals (Byakuya style) */}
                {slotVisual.petals && ally.hp > 0 && (
                  <>
                    <span className="absolute -top-3 -left-2 text-xs animate-bounce pointer-events-none">🌸</span>
                    <span className="absolute -bottom-1 -right-2 text-[10px] animate-pulse pointer-events-none">🌸</span>
                  </>
                )}
                {/* Ice/Frost Aura (Hitsugaya style) */}
                {slotVisual.ice && ally.hp > 0 && (
                  <>
                    <div className="absolute -inset-2 rounded-full bg-cyan-400/25 blur-[3px] pointer-events-none" />
                    <span className="absolute -top-3 right-0 text-xs pointer-events-none">❄️</span>
                  </>
                )}

                {isSwapSelected && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[88%] h-[24%] rounded-full bg-cyan-400/35 border-2 border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.95)] pointer-events-none animate-pulse" />
                )}

                {isTurn && ally.hp > 0 && !isSwapSelected && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[82%] h-[22%] rounded-full bg-[#FACC15]/40 border-2 border-[#FACC15] shadow-[0_0_12px_rgba(251,191,36,0.9)] pointer-events-none animate-pulse" />
                )}
                {ally.parryReady && (
                  <div className="absolute -inset-1 rounded-full border-2 border-emerald-400/80 pointer-events-none" />
                )}
                {useModularPaperDoll ? (
                  <div className="w-full h-full">
                    <ModularPaperDollSprite
                      unit={{
                        ...ally,
                        equippedMask: ally.isMasked ? ally.equippedMask : null,
                      }}
                      facing="right"
                      animStage={animStage}
                      isActiveActor={Boolean(isMovingActor)}
                      actionKind={activeActionKind}
                      speedFactor={speedFactor}
                    />
                  </div>
                ) : useCaptainCombatSprite ? (
                  <div className="w-full h-full">
                    <ModularCaptainSprite
                      unit={ally}
                      facing="right"
                      animStage={animStage}
                      isActiveActor={Boolean(isMovingActor)}
                      isTakingHit={isAllyTakingHit}
                      actionType={activeAnim?.actionType || null}
                      animated={ally.hp > 0}
                    />
                  </div>
                ) : (
                  <div className="-scale-x-100 w-full h-full">
                    <CharacterAvatar
                      char={{
                        ...ally,
                        equippedMask: ally.isMasked ? ally.equippedMask : null,
                        releaseStage: ally.bankaiTurnsLeft > 0 && ally.faction === 'arrancar' ? 2 : 1,
                      }}
                      animated={ally.hp > 0}
                      sizeClass="w-full h-full"
                      noMargin
                    />
                  </div>
                )}
              </div>

              {/* Status Micro-Tags (Float below feet without shifting foot anchor) */}
              {(ally.bankaiTurnsLeft > 0 ||
                ally.chantingTurns > 0 ||
                ally.silenceTurns > 0 ||
                ally.isMasked ||
                ally.stunTurns > 0 ||
                ally.isBerserk) && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 flex flex-wrap items-center justify-center gap-0.5 pointer-events-none whitespace-nowrap">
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
                  className="absolute -top-10 left-1/2 z-40 pointer-events-none text-center animate-combat-float whitespace-nowrap"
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
            ? `translate(-50%, -94%) translate3d(${actorMotion.dx}px, ${actorMotion.dy}px, 0) scale(1.12)`
            : 'translate(-50%, -94%) translate3d(0, 0, 0)';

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
              {/* Slim Overhead Red HP Bar + Weakness Element (Floats above sprite without shifting foot anchor) */}
              <div
                className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-1 py-0.5 rounded bg-slate-950/85 shadow-sm flex flex-col items-center gap-0.5 pointer-events-none ${
                  isTargetSelected
                    ? 'border-2 border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.8)]'
                    : enemy.isBoss
                      ? 'border border-amber-400/90 shadow-[0_0_10px_rgba(244,63,94,0.65)]'
                      : 'border border-rose-900/80'
                }`}
              >
                <div className="flex items-center gap-1">
                  {enemy.isBoss && (
                    <span className="text-[10px] font-bold text-amber-300 leading-none tracking-tight whitespace-nowrap">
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
                <div className={`text-[10px] font-pixel font-bold tabular-nums leading-none whitespace-nowrap ${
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
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[82%] h-[22%] rounded-full bg-rose-500/35 border-2 border-amber-300/90 shadow-[0_0_14px_rgba(244,63,94,0.9)] pointer-events-none" />
                )}

                {enemy.faction === 'captain' ? (
                  <div style={{ width: `${unitSpritePx}px`, height: `${unitSpritePx}px` }} className="relative z-10">
                    <ModularCaptainSprite
                      unit={enemy}
                      facing="left"
                      animStage={animStage}
                      isActiveActor={Boolean(isMovingEnemy)}
                      isTakingHit={Boolean(hitInfo && !hitInfo.isHeal && hitInfo.damage > 0)}
                      actionType={activeAnim?.actionType || null}
                      animated={isAlive}
                    />
                  </div>
                ) : (
                  <img
                    src={enemy.image}
                    alt={enemy.name}
                    referrerPolicy="no-referrer"
                    style={{ width: `${unitSpritePx}px`, height: `${unitSpritePx}px` }}
                    className={`relative z-10 object-contain [image-rendering:pixelated] ${
                      enemy.isBoss
                        ? 'drop-shadow-[0_0_12px_rgba(244,63,94,0.95)] drop-shadow-[0_0_5px_rgba(251,191,36,0.85)]'
                        : 'drop-shadow-[0_6px_10px_rgba(0,0,0,0.85)]'
                    }`}
                  />
                )}

                {enemy.chargeTurnsLeft > 0 && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 px-1.5 py-0.5 rounded-[3px] bg-rose-950/95 border border-rose-400 text-[10px] font-bold text-rose-200 flex items-center gap-0.5 whitespace-nowrap leading-none pointer-events-none">
                    <AlertTriangle className="w-2.5 h-2.5 text-amber-300" />
                    CHARGING!
                  </div>
                )}
              </div>

              {/* Floating Damage Numbers + WEAK! / CRITICAL! / DISMANTLE! / BANKAI! */}
              {hitInfo && (
                <div
                  key={hitInfo.key}
                  className="absolute -top-12 left-1/2 z-40 pointer-events-none text-center animate-combat-float whitespace-nowrap"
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

        {/* Floating Move Mode Instruction Pill */}
        {swapOriginUid && !dragState && (
          <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-3 py-1 rounded-full bg-[#120d1b]/95 border border-cyan-400/80 text-[11px] font-bold text-cyan-200 shadow-[0_4px_16px_rgba(0,0,0,0.85)] whitespace-nowrap">
            <span>คลิกช่องสีฟ้าว่างเพื่อย้าย หรือคลิกเพื่อนร่วมทีมเพื่อสลับตำแหน่ง</span>
            <button
              type="button"
              onClick={() => setSwapOriginUid(null)}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] cursor-pointer"
            >
              ยกเลิก
            </button>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 2. BOTTOM BATTLE HUD COMMAND BAR (Ornate Navy/Gold RPG Frame)         */}
      {/* ===================================================================== */}
      <div className="relative px-2.5 sm:px-4 py-2.5 bg-gradient-to-b from-[#201f3d] via-[#17162e] to-[#100f22] border-t-2 border-[#d4af37] shadow-[0_-8px_24px_rgba(0,0,0,0.9)]">
        {/* Subtle inner gold hairline frame + Japanese wave accent */}
        <div className="pointer-events-none absolute inset-1 border border-[#c8a24b]/40 rounded-[2px]" />
        <svg
          viewBox="0 0 240 60"
          className="pointer-events-none absolute right-2 bottom-0 w-56 h-14 text-indigo-300/10"
          fill="none"
        >
          <path d="M10,55 Q40,25 70,55 T130,55 T190,55 T240,55" stroke="currentColor" strokeWidth="2" />
          <path d="M35,58 Q65,34 95,58 T155,58 T215,58" stroke="currentColor" strokeWidth="1.5" />
        </svg>

        {/* Top-Left Beveled Location Tab */}
        <div
          className="absolute -top-[23px] left-3 sm:left-5 z-20 px-5 py-0.5 bg-gradient-to-b from-[#252647] to-[#171830] border-t-2 border-x-2 border-[#d4af37] text-[11px] sm:text-xs font-bold text-slate-100 shadow-[0_-2px_10px_rgba(0,0,0,0.75)] tracking-wide"
          style={{ clipPath: 'polygon(8% 0%, 92% 0%, 100% 100%, 0% 100%)' }}
        >
          <span>เซเรเทย์</span>
        </div>

        {activeAlly && activeSkillKit && (
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 pt-0.5">
            {/* Left: Uniform Squad Portrait Row (Active Gold-Framed + Teammates) */}
            <div className="flex items-end gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 shrink-0">
              {[activeAlly, ...combat.allies.filter((u) => u.uid !== activeAlly.uid).slice(0, 4)].map(
                (unit, slotIdx) => {
                  const isActiveUnit = slotIdx === 0;
                  const uHpPct = Math.max(0, Math.min(100, Math.round((unit.hp / unit.maxHp) * 100)));
                  const uSpPct = Math.max(
                    0,
                    Math.min(100, Math.round(((unit.sp ?? 100) / (unit.maxSp || 100)) * 100))
                  );
                  return (
                    <button
                      key={`hud_squad_${unit.uid}`}
                      type="button"
                      onClick={isActiveUnit ? undefined : () => handleRepositionAlly(unit.uid)}
                      title={
                        isActiveUnit
                          ? `${unit.name} (กำลังสั่งการ)`
                          : `คลิกเพื่อสลับตำแหน่ง: ${unit.name}`
                      }
                      className={`shrink-0 w-[66px] sm:w-[74px] flex flex-col items-stretch p-1 rounded-[5px] text-left transition ${
                        isActiveUnit
                          ? 'bg-gradient-to-b from-[#3b2f45] to-[#1c182c] border-2 border-[#f3c65f] shadow-[0_0_14px_rgba(243,198,95,0.5)] cursor-default'
                          : unit.hp <= 0
                            ? 'bg-[#17182c] border border-slate-700 opacity-40 grayscale cursor-pointer'
                            : 'bg-gradient-to-b from-[#262a48] to-[#16182c] border-2 border-[#7682ad] hover:border-[#f3c65f]/85 cursor-pointer'
                      }`}
                    >
                      {/* Square Close-Up Bust Portrait Frame */}
                      <div
                        className={`relative w-full aspect-square rounded-[3px] overflow-hidden flex items-center justify-center border ${
                          isActiveUnit
                            ? 'bg-gradient-to-b from-[#33273d] to-[#181426] border-[#d4af37]/80'
                            : 'bg-gradient-to-b from-[#2b3154] to-[#171a30] border-[#4b5680]'
                        }`}
                      >
                        <div className="scale-[1.45] translate-y-[18%] pointer-events-none">
                          <CharacterAvatar
                            char={{
                              ...unit,
                              equippedMask: unit.isMasked ? unit.equippedMask : null,
                              releaseStage: unit.bankaiTurnsLeft > 0 && unit.faction === 'arrancar' ? 2 : 1,
                            }}
                            sizeClass="w-16 h-16"
                          />
                        </div>

                        {/* Top-Left Role / Sword Mini Badge */}
                        {(isActiveUnit || unit.equippedWeapon) && (
                          <span className="absolute top-0.5 left-0.5 w-3.5 h-3.5 rounded-[2px] bg-[#141024]/85 border border-[#d4af37]/70 flex items-center justify-center text-[8px] leading-none">
                            ⚔️
                          </span>
                        )}

                        {/* Bottom-Right Element Crest */}
                        <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[#101224]/90 border border-slate-500/70 flex items-center justify-center shadow">
                          <ElementIcon element={unit.element} className="w-2.5 h-2.5" />
                        </span>

                        {unit.bankaiTurnsLeft > 0 && (
                          <span className="absolute bottom-0 inset-x-0 bg-[#FACC15] text-slate-950 text-[7px] font-black text-center leading-tight">
                            BANKAI
                          </span>
                        )}
                      </div>

                      {/* Uniform HP & SP Micro-Bars */}
                      <div className="mt-1 space-y-0.5 tabular-nums text-[8px] leading-none">
                        <div className="flex items-center gap-1">
                          <span className="font-black text-[#86efac] w-3 shrink-0">HP</span>
                          <div className="flex-1 h-1.5 bg-[#0b0b18] rounded-[2px] overflow-hidden border border-black/80">
                            <div
                              className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-300"
                              style={{ width: `${uHpPct}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-black text-[#d8b4fe] w-3 shrink-0">SP</span>
                          <div className="flex-1 h-1.5 bg-[#0b0b18] rounded-[2px] overflow-hidden border border-black/80">
                            <div
                              className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400 transition-all duration-300"
                              style={{ width: `${uSpPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                }
              )}
            </div>

            {/* Center: 2x2 Beveled Tactical Command Buttons */}
            <div className="grid grid-cols-2 gap-1.5 w-full lg:w-[236px] shrink-0">
              {/* 1. Attack (โจมตี) */}
              <button
                type="button"
                disabled={!isPlayerTurn || animStage !== 'idle' || showBossBanner}
                onClick={() => handleManualAction('basic')}
                title={activeSkillKit.basic.desc}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] bg-gradient-to-b from-[#6e2827] to-[#471617] border border-[#d8a75c] hover:brightness-115 text-amber-50 text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition shadow-[inset_0_1px_0_rgba(255,220,160,0.25),0_2px_6px_rgba(0,0,0,0.7)]"
              >
                <PixelSwordIcon className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span className="truncate">โจมตี</span>
              </button>

              {/* 2. Kido / Skill (วิถีมาร) */}
              {(() => {
                const skillCost = activeSkillKit.skill.spCost || 24;
                const enoughSp = (activeAlly.sp ?? 0) >= skillCost;
                const label =
                  activeAlly.meridianPath === 'A'
                    ? 'วิถีมาร'
                    : activeAlly.bankaiTurnsLeft > 0
                      ? 'ท่าบังไค'
                      : 'ชิไค';
                return (
                  <button
                    type="button"
                    disabled={!isPlayerTurn || animStage !== 'idle' || showBossBanner || !enoughSp}
                    onClick={() => handleManualAction('skill')}
                    title={`${activeSkillKit.skill.name} — ${activeSkillKit.skill.desc} (ใช้ ${skillCost} SP)`}
                    className="flex items-center justify-between gap-1 px-2.5 py-2 rounded-[5px] bg-gradient-to-b from-[#30285e] to-[#1e183d] border border-[#7b88c4] hover:border-[#d4af37] hover:brightness-115 text-purple-100 text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition shadow-[inset_0_1px_0_rgba(190,200,255,0.2),0_2px_6px_rgba(0,0,0,0.7)]"
                  >
                    <span className="flex items-center gap-1 truncate">
                      <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    <span className="text-[9px] font-pixel text-[#FACC15] shrink-0 tabular-nums">
                      {skillCost}
                    </span>
                  </button>
                );
              })()}

              {/* 3. Move / Reposition (เคลื่อนที่) */}
              <button
                type="button"
                disabled={animStage !== 'idle' || showBossBanner}
                onClick={() => setSwapOriginUid((prev) => (prev ? null : activeAlly.uid))}
                title="คลิกเพื่อเลือกช่องสีฟ้าปลายทาง หรือลากตัวละครไปวางบนช่องสีฟ้า"
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] bg-gradient-to-b from-[#252d4f] to-[#171d35] border hover:border-[#d4af37] hover:brightness-115 text-xs font-bold cursor-pointer transition shadow-[inset_0_1px_0_rgba(180,200,255,0.16),0_2px_6px_rgba(0,0,0,0.7)] ${
                  swapOriginUid ? 'border-[#FACC15] text-[#FACC15]' : 'border-[#6a78a8] text-slate-100'
                }`}
              >
                <ArrowRight className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span className="truncate">เคลื่อนที่</span>
              </button>

              {/* 4. Item / Counter (ไอเทม) */}
              <button
                type="button"
                disabled={!isPlayerTurn || animStage !== 'idle' || showBossBanner}
                onClick={() => handleManualAction('parry')}
                title="ไอเทม / ตั้งท่าสวนกลับ (Parry) ลดดาเมจ 50% และเคาน์เตอร์การโจมตีศัตรู"
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] bg-gradient-to-b from-[#252d4f] to-[#171d35] border border-[#6a78a8] hover:border-[#d4af37] hover:brightness-115 text-slate-100 text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition shadow-[inset_0_1px_0_rgba(180,200,255,0.16),0_2px_6px_rgba(0,0,0,0.7)]"
              >
                <PixelShieldIcon className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate">ไอเทม</span>
              </button>
            </div>

            {/* Right: Dual Energy Meters + Ornate Circular Bankai Medallion */}
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="flex-1 min-w-0 space-y-2 tabular-nums">
                {/* Bankai Meter Bar */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold mb-1">
                    <Flame className="w-3.5 h-3.5 text-amber-300 drop-shadow-[0_0_6px_rgba(192,132,252,0.9)] shrink-0" />
                    <span className="text-amber-100 truncate">
                      {activeUnitCanBankai
                        ? `เกจบังไค: ${activeBankaiGauge}% (พร้อมปลดปล่อย)`
                        : `สายวิถีมาร (Rank ${activeAlly.rarity})`}
                    </span>
                  </div>
                  <div className="relative h-3.5 rounded-full bg-[#0f0d1e] border border-[#d4af37] overflow-hidden shadow-[0_0_12px_rgba(250,204,21,0.35)]">
                    <div
                      className="h-full bg-gradient-to-r from-purple-700 via-fuchsia-500 to-amber-300 transition-all duration-300 shadow-[0_0_12px_rgba(250,204,21,0.85)]"
                      style={{
                        width: `${!activeUnitCanBankai ? 0 : activeAlly.bankaiTurnsLeft > 0 ? 100 : activeBankaiGauge}%`,
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="text-[8px] font-black tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
                        {activeAlly.bankaiTurnsLeft > 0
                          ? `BANKAI ACTIVE (${activeAlly.bankaiTurnsLeft}T)`
                          : `${activeBankaiGauge}% READY`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Full Chant Segmented Spirit Bar (4 Cyan Cells) */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold mb-1">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.8)] shrink-0" />
                    <span className="text-slate-100 truncate">
                      {activeAlly.chantingTurns > 0
                        ? 'ร่ายคำร่ายเต็มบท: 1/1 เทิร์น'
                        : 'ร่ายคำร่ายเต็มบท: 0/1 เทิร์น'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[0, 1, 2, 3].map((segIdx) => {
                      const lit =
                        !activeUnitCanBankai &&
                        (activeAlly.chantingTurns > 0 || activeAlly.isChantingFullKido
                          ? true
                          : activeAlly.forbiddenFullChant && segIdx === 0);
                      return (
                        <div
                          key={`chant_seg_${segIdx}`}
                          className={`h-2.5 rounded-[3px] border transition-all ${
                            lit
                              ? 'bg-gradient-to-r from-cyan-400 to-sky-300 border-cyan-100 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                              : 'bg-[#101226] border-cyan-500/35'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Far Right: Ornate Crossed-Swords Circular BANKAI Medallion */}
              {activeUnitCanBankai ? (
                <button
                  type="button"
                  disabled={!canTriggerBankai && activeAlly.bankaiTurnsLeft <= 0}
                  onClick={() => handleManualAction('bankai')}
                  title="ปลดปล่อยสวัสดิกะ (BANKAI) — เพิ่มพลังทุกสถานะ +40%!"
                  className={`relative shrink-0 w-[86px] h-[86px] rounded-full border-2 flex flex-col items-center justify-end pb-1.5 text-center cursor-pointer transition ${
                    canTriggerBankai
                      ? 'bg-gradient-to-b from-[#4d2875] via-[#2a1a4a] to-[#573417] border-[#f3c65f] shadow-[0_0_24px_rgba(250,204,21,0.85)] animate-pulse scale-105'
                      : activeAlly.bankaiTurnsLeft > 0
                        ? 'bg-[#2a1f45] border-[#f3c65f] shadow-[0_0_14px_rgba(250,204,21,0.5)]'
                        : 'bg-[#1e1a36] border-[#a88a44]/60 opacity-80'
                  }`}
                >
                  {/* Crossed Katana Crest SVG */}
                  <svg
                    viewBox="0 0 64 64"
                    className="absolute inset-1.5 w-[74px] h-[74px] pointer-events-none"
                  >
                    <polygon
                      points="32,4 58,32 32,60 6,32"
                      fill="rgba(168,85,247,0.22)"
                      stroke="#d4af37"
                      strokeWidth="1.5"
                    />
                    <line x1="16" y1="48" x2="48" y2="12" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" />
                    <line x1="48" y1="48" x2="16" y2="12" stroke="#e9d5ff" strokeWidth="3" strokeLinecap="round" />
                    <line x1="14" y1="42" x2="22" y2="50" stroke="#f3c65f" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="50" y1="42" x2="42" y2="50" stroke="#f3c65f" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                  <span className="relative z-10 text-[8px] font-black leading-none text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,1)]">
                    ปลดปล่อยสวัสดิกะ
                  </span>
                  <span className="relative z-10 font-serif font-black text-[12px] leading-tight tracking-wider text-[#FACC15] drop-shadow-[0_2px_3px_rgba(0,0,0,1)]">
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
                  className={`relative shrink-0 w-[86px] h-[86px] rounded-full border-2 flex flex-col items-center justify-center text-center p-1 cursor-pointer transition ${
                    canTriggerFullChant
                      ? 'bg-gradient-to-b from-cyan-800 via-[#231D3B] to-purple-900 border-cyan-300 text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.75)] animate-pulse scale-105'
                      : 'bg-[#1d1c36] border-cyan-500/45 text-slate-300 opacity-85'
                  }`}
                >
                  <PixelScrollIcon className="w-5 h-5 text-cyan-300 mb-0.5" />
                  <span className="text-[8px] font-bold leading-tight text-cyan-100">
                    {activeAlly.chantingTurns > 0 ? 'ปลดปล่อยคำร่าย' : 'มหาคำร่าย'}
                  </span>
                  <span className="font-serif font-black text-[11px] tracking-wider text-cyan-300 leading-tight">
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

      {/* Victory & Loot Summary Modal */}
      {((combat.phase === 'VICTORY' && !shouldAutoAdvance) || combat.phase === 'DEFEAT') &&
        animStage === 'idle' &&
        (() => {
          const isVictory = combat.phase === 'VICTORY';
          const loot = combat.totalLoot || combat.stageLoot || {};
          const weaponDrops = loot.weapons || [];
          const maskDrops = loot.masks || [];
          const zoneCfg = getZoneSelectionConfig(combat.zoneStage || 1);
          const deadAllies = (combat.allies || []).filter((a) => (a.hp ?? 0) <= 0).length;
          const earnedStars = !isVictory ? 0 : deadAllies === 0 ? 3 : deadAllies === 1 ? 2 : 1;
          const refundEnergy = Math.max(0, energyCost - 1);
          const repeatCost = combat.isDemo
            ? 0
            : combat.isDailyBossBounty && isVictory
              ? zoneCfg.energyCost
              : energyCost;
          const hasEnoughForAgain = combat.isDemo || currentEnergy >= repeatCost;

          const materialLootCards = [
            { key: 'reishiOre', count: loot.reishiOre || 0, label: 'หินวิญญาณ', icon: 'ore', border: 'border-sky-400/50' },
            { key: 'hollowWhiteShard', count: loot.hollowWhiteShard || 0, label: 'เศษหน้ากาก', icon: 'mask', border: 'border-slate-400/55' },
            { key: 'soulShard', count: loot.soulShard || 0, label: 'เศษวิญญาณ', icon: 'shard', border: 'border-cyan-400/50' },
            { key: 'windSpiritPowder', count: loot.windSpiritPowder || 0, label: 'ผงสายลม', icon: 'shard', border: 'border-emerald-400/50' },
            { key: 'soulInk', count: loot.soulInk || 0, label: 'หมึกวิญญาณ', icon: 'ink', border: 'border-purple-400/60' },
            { key: 'highSoulInk', count: loot.highSoulInk || 0, label: 'หมึกวิญญาณสูง', icon: 'ink', border: 'border-[#FACC15]/70' },
            { key: 'tatteredScripture', count: loot.tatteredScripture || 0, label: 'คัมภีร์วิถีมาร', icon: 'scroll', border: 'border-amber-400/60' },
            { key: 'hollowCore', count: loot.hollowCore || 0, label: 'แกนวิญญาณฮอลโลว์', icon: 'core', border: 'border-purple-400/70' },
            { key: 'bossSoulCore', count: loot.bossSoulCore || 0, label: 'แกนวิญญาณหายาก', icon: 'core', border: 'border-[#FACC15]/75' },
            { key: 'kingSoulCore', count: loot.kingSoulCore || 0, label: 'แกนวิญญาณราชันย์', icon: 'kingCore', border: 'border-fuchsia-400/80' },
            { key: 'highReishiOre', count: loot.highReishiOre || 0, label: 'หินวิญญาณสูง', icon: 'ore', border: 'border-amber-300/60' },
            { key: 'highWindPowder', count: loot.highWindPowder || 0, label: 'ผงลมขั้นสูง', icon: 'shard', border: 'border-teal-400/60' },
            { key: 'swordFragment', count: loot.swordFragment || 0, label: 'เศษดาบวิญญาณ', icon: 'sword', border: 'border-indigo-400/60' },
            { key: 'hellTicket', count: loot.hellTicket || 0, label: 'บัตรประตูนรก', icon: 'ticket', border: 'border-purple-400/60' },
            { key: 'protectionScroll', count: loot.protectionScroll || 0, label: 'ยันต์คุ้มครอง', icon: 'scroll', border: 'border-emerald-400/60' },
          ].filter((entry) => entry.count > 0);

          const canAdvanceZoneManually =
            isVictory &&
            !combat.isDemo &&
            combat.encounterType === 'zone' &&
            Boolean(onAdvanceNextStage) &&
            (combat.zoneStage || 1) < 10;

          return (
            <div className="fixed inset-0 z-[200] bg-black/88 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
              <div className="relative max-w-2xl w-full rounded-2xl bg-[#141024] border-2 border-[#FACC15] shadow-[0_0_45px_rgba(250,204,21,0.22)] p-4 sm:p-5 text-center space-y-4">
                {/* Stars & Ribbon Header */}
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center justify-center gap-2 -mt-1">
                    {[1, 2, 3].map((idx) => (
                      <Star
                        key={idx}
                        className={`${idx === 2 ? 'w-9 h-9 -mt-2' : 'w-7 h-7'} transition-all ${
                          idx <= earnedStars
                            ? 'text-[#FACC15] fill-[#FACC15] drop-shadow-[0_0_12px_rgba(250,204,21,0.75)]'
                            : 'text-slate-700 fill-slate-800/70'
                        }`}
                      />
                    ))}
                  </div>

                  <div
                    className={`px-6 py-1.5 rounded-full border-2 shadow-lg flex items-center gap-2 ${
                      isVictory
                        ? 'bg-gradient-to-r from-[#2e1065] via-[#581c87] to-[#2e1065] border-[#FACC15]'
                        : 'bg-gradient-to-r from-rose-950 via-red-900 to-rose-950 border-rose-400'
                    }`}
                  >
                    {isVictory ? (
                      <Trophy className="w-5 h-5 text-[#FACC15]" />
                    ) : (
                      <Skull className="w-5 h-5 text-rose-300" />
                    )}
                    <h3 className="text-base sm:text-lg font-black text-white tracking-wide">
                      {combat.isDemo
                        ? isVictory
                          ? 'ชัยชนะโหมดทดสอบ! (VICTORY)'
                          : 'ปาร์ตี้พ่ายแพ้ (DEFEAT)'
                        : isVictory
                          ? 'ชัยชนะ! (VICTORY)'
                          : 'พ่ายแพ้ (DEFEAT)'}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-200 font-semibold tabular-nums">
                    {combat.encounterType === 'zone'
                      ? `โซน ${combat.zoneStage}: ${zoneCfg.name}`
                      : encounterLabel}{' '}
                    · (ใช้พลังงาน: {combat.isDemo ? 0 : energyCost} Energy) · {combat.turnNumber} เทิร์น
                  </p>

                  {isVictory && (loot.bossesDefeated || 0) > 0 && (combat.zoneStage || 1) < 10 && !combat.isDemo && (
                    <span className="px-3 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-[11px] font-black text-emerald-300">
                      ✓ ปราบบอสสำเร็จ · ปลดล็อกโซน {(combat.zoneStage || 1) + 1} แล้ว!
                    </span>
                  )}

                  {!isVictory && !combat.isDemo && (
                    <div className="w-full rounded-xl bg-amber-950/60 border border-[#FACC15]/70 px-3 py-2 text-xs font-bold text-amber-200 flex items-center justify-center gap-2">
                      <PixelFlaskIcon className="w-4 h-4 shrink-0" />
                      <span>
                        ระบบคุ้มครองพลังงาน: คืนให้ +{refundEnergy} Energy (หักสุทธิเพียง 1 Energy)
                      </span>
                    </div>
                  )}
                </div>

                {/* Party EXP Section */}
                <div className="rounded-xl bg-[#231D3B] border border-[#FACC15]/35 p-3 space-y-2.5 text-left">
                  <div className="flex items-center justify-between text-xs border-b border-white/10 pb-1.5">
                    <span className="font-black text-[#FACC15]">สมาชิกหน่วยต่อสู้ (Party EXP)</span>
                    <span className="text-[11px] font-bold text-sky-300 tabular-nums">
                      +{(loot.exp || 0).toLocaleString()} EXP ต่อตัว
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {(combat.allies || []).slice(0, 5).map((ally) => {
                      const hpPct = ally.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((ally.hp / ally.maxHp) * 100))) : 0;
                      const isKo = (ally.hp ?? 0) <= 0;
                      return (
                        <div
                          key={ally.uid}
                          className="rounded-lg bg-[#141024] border border-purple-400/35 p-2 flex flex-col items-center text-center gap-1"
                        >
                          <div className="relative">
                            <CharacterAvatar
                              char={{ ...ally, rarity: ally.rank || ally.rarity }}
                              sizeClass="w-12 h-12"
                              noMargin
                            />
                            {!combat.isDemo && (loot.exp || 0) > 0 && (
                              <span className="absolute -top-1 -right-2 px-1.5 py-0.5 rounded-full bg-[#FACC15] text-[#141024] text-[9px] font-black shadow">
                                +{loot.exp} EXP
                              </span>
                            )}
                          </div>
                          <div className="w-full min-w-0">
                            <div className="text-[10px] font-black text-white truncate">
                              {ally.name}
                            </div>
                            <div className="text-[9px] font-bold text-slate-400">
                              Lv.{ally.level || 1} · {isKo ? 'หมดสติ' : `${hpPct}% HP`}
                            </div>
                            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isKo ? 'bg-rose-500' : 'bg-[#FACC15]'}`}
                                style={{ width: `${Math.max(isKo ? 12 : 0, hpPct)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rewards & Loot Section */}
                <div className="rounded-xl bg-[#231D3B] border border-[#FACC15]/45 p-3 space-y-2.5 text-left">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="text-xs font-black text-[#FACC15] flex items-center gap-1.5">
                      <PackageOpen className="w-4 h-4" />
                      <span>รางวัลและไอเทมที่ได้รับ (Rewards &amp; Loot)</span>
                    </span>
                    {!combat.isDemo && (
                      <span className="text-[10px] font-bold text-emerald-300">
                        ส่งเข้าคลังเก็บของอัตโนมัติ ✓
                      </span>
                    )}
                  </div>

                  {combat.isDemo ? (
                    <div className="text-xs text-slate-300 py-2 text-center">
                      จบการทดสอบปาร์ตี้ 5 ตัวละครเรียบร้อย
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
                      {/* Featured $SOUL Card */}
                      <div className="sm:w-36 rounded-xl bg-gradient-to-b from-amber-500/20 to-[#141024] border-2 border-[#FACC15] p-3 flex flex-col items-center justify-center text-center shrink-0">
                        <PixelCoinIcon className="w-8 h-8 mb-1" />
                        <div className="text-lg font-black text-[#FACC15] tabular-nums leading-none">
                          +{(loot.soul || 0).toLocaleString()}
                        </div>
                        <div className="text-[11px] font-black text-amber-200 mt-0.5">$SOUL</div>
                      </div>

                      {/* Dropped Items Grid */}
                      <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {materialLootCards.map((mat) => (
                          <div
                            key={mat.key}
                            className={`rounded-lg bg-[#141024] border ${mat.border} p-2 flex flex-col items-center justify-center text-center gap-1`}
                          >
                            {mat.icon === 'ore' && <PixelOreIcon className="w-6 h-6" />}
                            {mat.icon === 'mask' && <PixelMaskIcon className="w-6 h-6" />}
                            {mat.icon === 'shard' && <PixelShardIcon className="w-6 h-6" />}
                            {mat.icon === 'ink' && <PixelFlaskIcon className="w-6 h-6" />}
                            {mat.icon === 'scroll' && <PixelScrollIcon className="w-6 h-6" />}
                            {mat.icon === 'sword' && <PixelSwordIcon className="w-6 h-6" />}
                            {mat.icon === 'ticket' && <PixelTicketIcon className="w-6 h-6" />}
                            {(mat.icon === 'core' || mat.icon === 'kingCore') && (
                              <PixelSkullIcon
                                className={`w-6 h-6 ${
                                  mat.icon === 'kingCore' ? 'text-[#FACC15]' : 'text-purple-300'
                                }`}
                              />
                            )}
                            <div className="text-[10px] font-bold text-slate-100 leading-tight line-clamp-1">
                              {mat.label}
                            </div>
                            <div className="text-[11px] font-black text-[#FACC15] tabular-nums">
                              x{mat.count}
                            </div>
                          </div>
                        ))}

                        {weaponDrops.map((w) => (
                          <div
                            key={w.instanceId}
                            className="rounded-lg bg-[#141024] border border-purple-400/70 p-2 flex flex-col items-center justify-center text-center gap-1"
                          >
                            <img
                              src={w.image}
                              alt={w.name}
                              className="w-7 h-7 object-contain [image-rendering:pixelated]"
                            />
                            <div className="text-[10px] font-bold text-white leading-tight line-clamp-1">
                              {w.name} [{w.rarity}]
                            </div>
                            <div className="text-[11px] font-black text-[#FACC15]">x1</div>
                          </div>
                        ))}

                        {maskDrops.map((m) => (
                          <div
                            key={m.instanceId}
                            className="rounded-lg bg-[#141024] border border-[#FACC15]/80 p-2 flex flex-col items-center justify-center text-center gap-1"
                          >
                            <img
                              src={m.image}
                              alt={m.name}
                              style={{ transform: 'perspective(220px) rotateY(-28deg) scaleX(-1)' }}
                              className="w-7 h-7 object-contain"
                            />
                            <div className="text-[10px] font-bold text-amber-200 leading-tight line-clamp-1">
                              {m.name} [{m.rarity}]
                            </div>
                            <div className="text-[11px] font-black text-[#FACC15]">x1</div>
                          </div>
                        ))}

                        {materialLootCards.length === 0 &&
                          weaponDrops.length === 0 &&
                          maskDrops.length === 0 && (
                            <div className="col-span-full rounded-lg bg-[#141024] border border-slate-700 p-3 text-xs text-slate-400 flex items-center justify-center">
                              ไม่มีไอเทมดรอปเพิ่มเติมในรอบนี้
                            </div>
                          )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Energy check warning before Battle Again */}
                {(battleAgainError || (!hasEnoughForAgain && !combat.isDemo)) && (
                  <div className="rounded-lg bg-rose-950/80 border border-rose-500/70 px-3 py-2 text-xs text-rose-200 flex items-center justify-between gap-2 text-left">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
                      <span>
                        {battleAgainError ||
                          `พลังงานไม่เพียงพอสำหรับรอบใหม่ (ต้องการ ${repeatCost} Energy · คงเหลือ ${currentEnergy}/${maxEnergy})`}
                      </span>
                    </div>
                    {onRefillEnergy && !hasEnoughForAgain && (
                      <button
                        type="button"
                        onClick={() => onRefillEnergy()}
                        className="px-2.5 py-1 rounded bg-[#FACC15] text-[#141024] font-black text-[10px] whitespace-nowrap cursor-pointer"
                      >
                        +5 Energy
                      </button>
                    )}
                  </div>
                )}

                {/* Footer Actions */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleFinishAndClaim}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#231D3B] hover:bg-[#2d254b] border-2 border-[#FACC15]/55 text-sm font-black text-white cursor-pointer transition"
                  >
                    กลับหน้าหลัก (Lobby)
                  </button>

                  {canAdvanceZoneManually && (
                    <button
                      type="button"
                      onClick={handleManualAdvanceNextZone}
                      className="py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 border-2 border-emerald-300 text-sm font-black text-white cursor-pointer flex items-center justify-center gap-1.5 transition"
                    >
                      <span>ไปโซน {(combat.zoneStage || 1) + 1}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  {onRestartDemo && (
                    <button
                      type="button"
                      disabled={battleAgainLoading || !hasEnoughForAgain}
                      onClick={handleRestartCombat}
                      className={`flex-1 py-2.5 px-4 rounded-xl border-2 text-sm font-black flex items-center justify-center gap-1.5 transition ${
                        battleAgainLoading || !hasEnoughForAgain
                          ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                          : 'bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border-amber-200 text-[#141024] hover:brightness-110 shadow-[0_0_20px_rgba(250,204,21,0.35)] cursor-pointer'
                      }`}
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>
                        {battleAgainLoading
                          ? 'กำลังเข้าสู่ด่าน...'
                          : combat.isDemo
                            ? 'ต่อสู้อีกครั้ง (Battle Again)'
                            : `ต่อสู้อีกครั้ง (Battle Again · ${repeatCost} Energy)`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
