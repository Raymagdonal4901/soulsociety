import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Swords,
  Zap,
  Flame,
  Volume2,
  VolumeX,
  Bot,
  LogOut,
  Trophy,
  Skull,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Shield,
  Lock,
  X,
} from 'lucide-react';
import {
  initRelayCombatSession,
  createShowcaseRelaySession,
  getActiveFighters,
  getLivingBenchIndices,
  compareRelaySpeed,
  executeRelayRound,
  executeRelayBenchAssist,
  executeRelayTacticalSwitch,
  executeRelayEquipHollowMask,
  calculateAffinityMatchup,
  calculateTeamCost,
  getUnitAwakeningType,
  getUnitRank,
  MAX_TEAM_COST,
  AFFINITY_CONFIG,
} from '../utils/relayBattleEngine';
import { getCaptainId } from '../utils/spriteSheetCombat';
import { CharacterAvatar } from './CharacterAvatar';
import { ModularPaperDollSprite } from './ModularPaperDollSprite';
import { ModularCaptainSprite } from './ModularCaptainSprite';
import { CombatBackdrop } from './CombatBackdrop';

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
      slash: { type: 'sawtooth', freq: 360, end: 120, dur: 0.14 },
      hit: { type: 'square', freq: 160, end: 60, dur: 0.16 },
      crit: { type: 'triangle', freq: 520, end: 180, dur: 0.22 },
      bankai: { type: 'sawtooth', freq: 190, end: 920, dur: 0.42 },
      kido: { type: 'sine', freq: 280, end: 720, dur: 0.24 },
      dash: { type: 'sine', freq: 440, end: 220, dur: 0.12 },
      switch: { type: 'triangle', freq: 320, end: 640, dur: 0.2 },
      assist: { type: 'sine', freq: 480, end: 880, dur: 0.25 },
      heal: { type: 'sine', freq: 400, end: 800, dur: 0.3 },
      defeat: { type: 'sine', freq: 220, end: 70, dur: 0.45 },
      victory: { type: 'triangle', freq: 440, end: 880, dur: 0.5 },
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

/**
 * Custom Inline SVG Purple Lightning Eastern Dragon Spirit for Ultimate / Bankai VFX
 */
function PurpleLightningDragonAura({ active }) {
  if (!active) return null;
  return (
    <svg
      viewBox="0 0 360 220"
      className="pointer-events-none select-none w-[280px] sm:w-[370px] h-auto drop-shadow-[0_0_22px_rgba(168,85,247,0.9)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dragonBodyGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#581c87" />
          <stop offset="48%" stopColor="#9333ea" />
          <stop offset="100%" stopColor="#e879f9" />
        </linearGradient>
        <linearGradient id="dragonBellyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>
      {/* Coiling serpentine body */}
      <path
        d="M 55 188 C 12 152, 22 92, 84 82 C 136 74, 108 148, 162 126 C 202 110, 174 42, 244 48 L 288 56"
        fill="none"
        stroke="#e879f9"
        strokeWidth="22"
        strokeLinecap="round"
        opacity="0.32"
      />
      <path
        d="M 55 188 C 12 152, 22 92, 84 82 C 136 74, 108 148, 162 126 C 202 110, 174 42, 244 48 L 288 56"
        fill="none"
        stroke="url(#dragonBodyGrad)"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <path
        d="M 60 192 C 20 156, 30 98, 86 88 C 136 80, 112 152, 164 130 C 204 114, 178 48, 244 54 L 284 62"
        fill="none"
        stroke="url(#dragonBellyGrad)"
        strokeWidth="4"
        strokeDasharray="8 6"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Dorsal lightning spines */}
      <path
        d="M 30 120 L 14 106 L 34 102 L 24 84 L 48 86 L 56 64 L 76 76 L 194 40 L 210 24 L 222 40 L 246 26 L 254 44"
        fill="none"
        stroke="#67e8f9"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Dragon Head & Horns */}
      <g transform="translate(272, 22)">
        <path d="M 10 22 L -16 4 L 4 14 L -6 -4 L 18 14 Z" fill="#fef08a" stroke="#7e22ce" strokeWidth="1.5" />
        <path
          d="M 0 18 L 38 10 L 66 26 L 42 36 L 60 48 L 22 46 L 4 36 Z"
          fill="url(#dragonBodyGrad)"
          stroke="#f5d0fe"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Glowing Dragon Eye */}
        <polygon points="24,20 34,17 31,24" fill="#67e8f9" />
        {/* Fang & Breath Origin */}
        <polygon points="44,32 50,39 41,36" fill="#ffffff" />
        <polygon points="34,34 39,40 31,37" fill="#ffffff" />
      </g>
      {/* Crackling Lightning Sparks */}
      <path
        d="M 28 158 L 6 142 L 22 132 L 4 112 M 132 58 L 154 36 L 144 24 M 224 94 L 252 108 L 236 120"
        fill="none"
        stroke="#67e8f9"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Custom Inline SVG Purple & Cyan Lightning Beam stretching from Left Fighter to Right Fighter
 */
function PurpleLightningBeam({ active, isBankai }) {
  if (!active) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: '31%',
        right: '28%',
        top: '48%',
        height: isBankai ? '92px' : '56px',
        transform: 'translateY(-50%)',
        zIndex: 42,
      }}
      className="pointer-events-none origin-left animate-relay-beam"
    >
      <svg viewBox="0 0 400 90" preserveAspectRatio="none" className="w-full h-full overflow-visible">
        {/* Outer purple aura */}
        <path
          d="M 0 45 L 400 45"
          stroke="rgba(168, 85, 247, 0.45)"
          strokeWidth={isBankai ? 46 : 26}
          strokeLinecap="round"
        />
        {/* Cyan core energy */}
        <path
          d="M 0 45 L 400 45"
          stroke="#67e8f9"
          strokeWidth={isBankai ? 16 : 9}
          strokeLinecap="round"
        />
        {/* White hot center */}
        <path
          d="M 0 45 L 400 45"
          stroke="#ffffff"
          strokeWidth={isBankai ? 6 : 3.5}
          strokeLinecap="round"
        />
        {/* Jagged lightning arcs */}
        <polyline
          points="0,45 48,22 96,62 152,18 214,68 272,20 335,58 400,45"
          fill="none"
          stroke="#e879f9"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <polyline
          points="0,45 64,66 124,24 186,60 250,16 312,64 400,45"
          fill="none"
          stroke="#fef08a"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/**
 * Custom Inline SVG Black-and-Red Hollow Cero Beam stretching from Left Fighter to Right Fighter
 */
function BlackRedHollowCeroBeam({ active }) {
  if (!active) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: '31%',
        right: '28%',
        top: '48%',
        height: '78px',
        transform: 'translateY(-50%)',
        zIndex: 43,
      }}
      className="pointer-events-none origin-left animate-relay-beam"
      aria-hidden="true"
    >
      <svg viewBox="0 0 400 90" preserveAspectRatio="none" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id="ceroMuzzleGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="40%" stopColor="#fb7185" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Crimson outer Cero energy aura */}
        <path
          d="M 0 45 L 400 45"
          stroke="rgba(220, 38, 38, 0.55)"
          strokeWidth="44"
          strokeLinecap="round"
        />
        {/* Deep rose-crimson middle wave */}
        <path
          d="M 0 45 L 400 45"
          stroke="#e11d48"
          strokeWidth="24"
          strokeLinecap="round"
        />
        {/* Pitch-black Hollow Cero core */}
        <path
          d="M 0 45 L 400 45"
          stroke="#09030b"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Fine crimson inner vein */}
        <path
          d="M 0 45 L 400 45"
          stroke="#fb7185"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* Jagged black & crimson Cero lightning arcs */}
        <polyline
          points="0,45 48,19 98,66 154,18 214,70 272,21 336,61 400,45"
          fill="none"
          stroke="#14040a"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <polyline
          points="0,45 64,68 124,22 186,62 250,14 314,66 400,45"
          fill="none"
          stroke="#fda4af"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Muzzle & Target Cero Burst Flares */}
        <circle cx="8" cy="45" r="24" fill="url(#ceroMuzzleGlow)" />
        <circle cx="394" cy="45" r="30" fill="url(#ceroMuzzleGlow)" />
      </svg>
    </div>
  );
}

/**
 * Dark Crimson & Black Spiritual Flame Aura behind active Visored Hollow Mask fighter
 */
function CrimsonHollowAura({ active }) {
  if (!active) return null;
  return (
    <div
      className="absolute -inset-6 sm:-inset-8 pointer-events-none z-10 flex items-center justify-center"
      aria-hidden="true"
    >
      <div
        className="w-full h-full rounded-full animate-pulse"
        style={{
          background:
            'radial-gradient(circle, rgba(225,29,72,0.52) 0%, rgba(15,5,14,0.72) 48%, rgba(220,38,38,0.22) 68%, transparent 78%)',
        }}
      />
      <svg
        viewBox="0 0 180 180"
        className="absolute inset-0 w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(225,29,72,0.85)]"
      >
        <path
          d="M 46 156 C 24 128, 30 92, 48 64 C 36 86, 48 112, 62 126 C 54 92, 68 46, 90 18 C 98 46, 114 72, 112 108 C 122 88, 134 66, 130 42 C 154 78, 154 126, 132 156 Z"
          fill="rgba(18, 4, 12, 0.72)"
          stroke="#e11d48"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 60 150 C 48 126, 56 96, 74 74 C 72 96, 86 112, 92 128 C 98 102, 108 82, 116 64 C 132 94, 128 128, 116 150 Z"
          fill="rgba(225, 29, 72, 0.34)"
          stroke="#fda4af"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/**
 * Crisp White-and-Crimson Hollow Mask Pixel Icon for the 3rd Action Slot
 */
function HollowMaskIcon({ className = 'w-5 h-5 shrink-0' }) {
  return (
    <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <path d="M7 4 H25 V9 H27 V21 H24 V26 H20 V29 H12 V26 H8 V21 H5 V9 H7 Z" fill="#140710" />
      <path d="M8 5 H24 V10 H26 V20 H23 V25 H19 V28 H13 V25 H9 V20 H6 V10 H8 Z" fill="#f8fafc" />
      <path d="M8 6 H14 V10 H12 V12 H8 Z" fill="#dc2626" />
      <path d="M6 12 H11 V15 H9 V18 H6 Z" fill="#ef4444" />
      <path d="M8 19 H12 V23 H10 V24 H8 Z" fill="#dc2626" />
      <path d="M21 8 H24 V12 H21 Z" fill="#b91c1c" />
      <polygon points="9,13 15,15 14,17 9,16" fill="#09040c" />
      <polygon points="23,13 17,15 18,17 23,16" fill="#09040c" />
      <rect x="11" y="14" width="2" height="2" fill="#fb7185" />
      <rect x="19" y="14" width="2" height="2" fill="#facc15" />
      <rect x="12" y="22" width="8" height="4" fill="#1e1b2e" />
      <rect x="13" y="22" width="1" height="4" fill="#f8fafc" />
      <rect x="15" y="22" width="2" height="4" fill="#f8fafc" />
      <rect x="18" y="22" width="1" height="4" fill="#f8fafc" />
    </svg>
  );
}

/**
 * Crisp Golden Eastern Dragon Icon for the dedicated Bankai Action Slot
 */
function BankaiDragonIcon({ className = 'w-5 h-5 shrink-0' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M7 25 C4 20, 6 14, 12 13 C16 12, 14 19, 19 17 C23 15, 20 8, 26 9 L29 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M10 11 L7 6 L13 9 L15 4 L17 10 Z" fill="#fef08a" />
      <polygon points="22,6 30,8 28,14 21,12" fill="currentColor" />
      <rect x="24" y="8" width="2" height="2" fill="#38bdf8" />
    </svg>
  );
}

/**
 * Golden Six-Rod Rikujōkōrō Kidō Binding Beam & Rods across Arena
 */
function RikujokoroBindingBeam({ active }) {
  if (!active) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: '31%',
        right: '24%',
        top: '48%',
        height: '130px',
        transform: 'translateY(-50%)',
        zIndex: 43,
      }}
      className="pointer-events-none origin-left animate-relay-beam"
      aria-hidden="true"
    >
      <svg viewBox="0 0 420 130" preserveAspectRatio="none" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id="kidoGoldGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Palm casting orb */}
        <circle cx="8" cy="65" r="24" fill="url(#kidoGoldGlow)" />
        {/* 5 golden Kidō light rays shooting from hand to enemy */}
        {[28, 46, 65, 84, 102].map((yEnd, idx) => (
          <g key={yEnd}>
            <line
              x1="10"
              y1="65"
              x2="380"
              y2={yEnd}
              stroke="rgba(250, 204, 21, 0.42)"
              strokeWidth={idx === 2 ? '16' : '11'}
              strokeLinecap="round"
            />
            <line
              x1="10"
              y1="65"
              x2="380"
              y2={yEnd}
              stroke="#fef08a"
              strokeWidth={idx === 2 ? '6' : '4'}
              strokeLinecap="round"
            />
            <line
              x1="10"
              y1="65"
              x2="380"
              y2={yEnd}
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Six Golden Light Rods locking the Enemy during Rikujōkōrō (BIND_SLOW)
 */
function RikujokoroEnemyBindOverlay({ active }) {
  if (!active) return null;
  return (
    <div
      className="absolute -inset-4 sm:-inset-6 pointer-events-none z-30 flex items-center justify-center"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 180 180"
        className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(250,204,21,0.95)]"
      >
        {[
          'M 20 42 L 160 132',
          'M 20 132 L 160 42',
          'M 12 88 L 168 88',
          'M 42 22 L 138 156',
          'M 138 22 L 42 156',
          'M 90 14 L 90 166',
        ].map((d, idx) => (
          <g key={idx}>
            <path d={d} stroke="rgba(245, 158, 11, 0.55)" strokeWidth="9" strokeLinecap="round" />
            <path d={d} stroke="#fef08a" strokeWidth="4.5" strokeLinecap="round" />
            <path d={d} stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * White-and-Crimson Visored Hollow Mask Pixel Sprite Overlay
 */
function HollowMaskSpriteOverlay({ active }) {
  if (!active) return null;
  return (
    <div
      style={{
        left: '46.5%',
        top: '29.5%',
        width: '28%',
        height: '28%',
        transform: 'translate(-50%, -50%)',
        zIndex: 35,
      }}
      className="absolute pointer-events-none select-none drop-shadow-[0_0_8px_rgba(225,29,72,0.85)]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className="w-full h-full">
        {/* Outer dark outline */}
        <path
          d="M8 4 H24 V8 H27 V20 H24 V26 H20 V29 H12 V26 H8 V20 H5 V8 H8 Z"
          fill="#140710"
        />
        {/* Bone-white Hollow Mask plate */}
        <path
          d="M9 5 H23 V9 H26 V19 H23 V25 H19 V28 H13 V25 H9 V19 H6 V9 H9 Z"
          fill="#f8fafc"
        />
        {/* Subtle cool bone shading on right side */}
        <path d="M18 6 H23 V9 H25 V19 H22 V24 H18 Z" fill="#e2e8f0" />
        {/* Signature Crimson Visored stripes (left forehead & cheek) */}
        <path d="M9 6 H14 V10 H12 V12 H9 Z" fill="#dc2626" />
        <path d="M7 11 H11 V14 H9 V17 H7 Z" fill="#ef4444" />
        <path d="M9 19 H13 V23 H11 V24 H9 Z" fill="#dc2626" />
        <path d="M21 8 H24 V12 H21 Z" fill="#b91c1c" />
        {/* Hollow Eye Sockets */}
        <polygon points="9,13 15,15 14,17 9,16" fill="#09040c" />
        <polygon points="23,13 17,15 18,17 23,16" fill="#09040c" />
        {/* Glowing Crimson-Gold Visored Pupils */}
        <rect x="11" y="14" width="2" height="2" fill="#fb7185" />
        <rect x="19" y="14" width="2" height="2" fill="#facc15" />
        {/* Nose & Cheek Crest */}
        <rect x="15" y="17" width="2" height="3" fill="#334155" />
        {/* Bone Teeth Grille */}
        <rect x="12" y="22" width="8" height="4" fill="#1e1b2e" />
        <rect x="13" y="22" width="1" height="4" fill="#f8fafc" />
        <rect x="15" y="22" width="2" height="4" fill="#f8fafc" />
        <rect x="18" y="22" width="1" height="4" fill="#f8fafc" />
      </svg>
    </div>
  );
}

function getCombatRankBadgeClass(rank = 'C') {
  const r = String(rank).toUpperCase();
  if (r === 'B') return 'bg-sky-600 text-white border-sky-300';
  if (r === 'A') return 'bg-purple-600 text-white border-purple-300';
  if (r === 'S' || r === 'SS' || r === 'UR') return 'bg-amber-400 text-slate-950 border-amber-200';
  return 'bg-slate-600 text-slate-100 border-slate-400';
}

export function TacticalCombatArena({
  initialState,
  _energyCost = 4,
  _currentEnergy = 20,
  _maxEnergy = 20,
  _onRefillEnergy,
  onSettleBattleRewards,
  onExitWithoutClaim,
  _onCompleteCombat,
  onAdvanceNextStage,
  onRestartDemo,
}) {
  const [combat, setCombat] = useState(() => {
    return initialState?.battleMode === 'relay_1v1'
      ? initialState
      : initRelayCombatSession(initialState);
  });
  const [muted, setMuted] = useState(false);
  const [animStage, setAnimStage] = useState('idle'); // 'idle' | 'move' | 'vfx' | 'impact' | 'return'
  const [activeAnim, setActiveAnim] = useState(null);
  const [actorMotion, setActorMotion] = useState(null);
  const [bankaiStepOverride, setBankaiStepOverride] = useState(null);
  const [comboHitFxStep, setComboHitFxStep] = useState(3);
  const [floatingHits, setFloatingHits] = useState([]);
  const [assistRunner, setAssistRunner] = useState(null);
  const [inheritanceBanner, setInheritanceBanner] = useState(null);
  const [arenaCallout, setArenaCallout] = useState(null);
  const [pendingTargetMode, setPendingTargetMode] = useState(null); // null | 'switch' | 'assist'
  const [showBossBanner, setShowBossBanner] = useState(false);

  const arenaRef = useRef(null);
  const autoSettledRef = useRef(false);
  const bossBannerShownRef = useRef(new Set());
  const timersRef = useRef([]);

  const clearAllTimers = useCallback(() => {
    for (const t of timersRef.current) {
      clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  const handleResetMatch = () => {
    clearAllTimers();
    autoSettledRef.current = false;
    setAnimStage('idle');
    setActiveAnim(null);
    setActorMotion(null);
    setBankaiStepOverride(null);
    setFloatingHits([]);
    setAssistRunner(null);
    setInheritanceBanner(null);
    setArenaCallout(null);
    setPendingTargetMode(null);
    if (onRestartDemo && !combat?.isDemo) {
      onRestartDemo(combat);
      return;
    }
    setCombat(createShowcaseRelaySession());
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  useEffect(() => {
    if (!showBossBanner) return undefined;
    const hideDelay = Math.round(1500 * Math.max(0.65, 1 / (combat?.speedMult || 1)));
    const timer = setTimeout(() => {
      setShowBossBanner(false);
    }, hideDelay);
    return () => clearTimeout(timer);
  }, [showBossBanner, combat?.speedMult]);

  const speedFactor = combat.speedMult === 3 ? 0.38 : combat.speedMult === 2 ? 0.6 : 1;

  // Active Fighters on stage
  const { activeAlly, activeEnemy } = getActiveFighters(combat);
  const activeAwakeningType = activeAlly ? (activeAlly.awakeningType || getUnitAwakeningType(activeAlly)) : 'NONE';
  const activeAllyRank = getUnitRank(activeAlly);
  const activeEnemyRank = getUnitRank(activeEnemy);
  const teamCost = calculateTeamCost(combat.allies || []);
  const speedComp = compareRelaySpeed(activeAlly, activeEnemy, combat.terrain);
  const livingBenchIndices = getLivingBenchIndices(combat.allies || [], combat.activeAllyIndex);
  const matchupInfo = activeAlly && activeEnemy ? calculateAffinityMatchup(activeAlly, activeEnemy) : null;

  useEffect(() => {
    if (combat?.isDemo || !activeEnemy?.isBoss || (activeEnemy?.hp ?? 0) <= 0) return;
    const bossKey = `${combat.sessionId || 'match'}_${activeEnemy.uid || activeEnemy.id}`;
    if (bossBannerShownRef.current.has(bossKey)) return;
    bossBannerShownRef.current.add(bossKey);
    const showTimer = setTimeout(() => setShowBossBanner(true), 0);
    return () => clearTimeout(showTimer);
  }, [activeEnemy?.hp, activeEnemy?.id, activeEnemy?.isBoss, activeEnemy?.uid, combat?.isDemo, combat?.sessionId]);

  // Play animation sequence for a battle round (including 7-step Bankai + 3-step combo FX)
  const runRelayAnimationSequence = (nextState, animEvents = []) => {
    if (!animEvents.length) {
      setCombat(nextState);
      return;
    }

    setPendingTargetMode(null);

    let cumulativeDelay = 0;
    const prevAllyName = activeAlly?.name;

    animEvents.forEach((ev) => {
      const isBankai = ev.actionType === 'bankai';
      const isCaptainOneBankai = !ev.isEnemy && isBankai && getCaptainId(activeAlly) === 1;

      const tMove = Math.round((isBankai ? 320 : 220) * speedFactor);
      const tVfx = Math.round((isBankai ? 420 : 210) * speedFactor);
      const tImpact = Math.round((isBankai ? 620 : 270) * speedFactor);
      const tReturn = Math.round(210 * speedFactor);
      const eventTotal = tMove + tVfx + tImpact + tReturn;

      const baseDelay = cumulativeDelay;
      cumulativeDelay += eventTotal;

      // 1. Move / Wind-up
      const timer1 = setTimeout(() => {
        setActiveAnim(ev);
        setActorMotion({
          isEnemy: ev.isEnemy,
          mode: isBankai ? 'bankai' : ev.actionType === 'skill' ? 'ranged' : 'melee',
        });
        setAnimStage('move');
        playCombatSfx('dash', muted);

        if (isBankai) {
          setArenaCallout(ev.isEnemy ? 'มังกรวิญญาณอารันคาร์คำราม!' : 'วิญญาณมังกรสายฟ้าคำราม!');
        } else if (!ev.isEnemy && ev.kidoEffectApplied === 'BIND_SLOW') {
          setArenaCallout(`${ev.skillName || 'วิถีพันธนาการที่ 61: ริคุโจโคโร'}!`);
        } else if (!ev.isEnemy && ev.usedHollowMask) {
          setArenaCallout('ซีโร่ทมิฬคำราม!');
        } else if (ev.actionType === 'skill') {
          setArenaCallout(ev.isEnemy ? 'ปลดปล่อยซีโร่ทมิฬ!' : `${ev.skillName || 'ปลดปล่อยวิถีมารขั้นสูง'}!`);
        }

        if (isCaptainOneBankai) {
          setBankaiStepOverride(1);
          const tStep2 = setTimeout(() => setBankaiStepOverride(2), Math.round(tMove * 0.45));
          const tStep3 = setTimeout(() => setBankaiStepOverride(3), Math.round(tMove * 0.85));
          timersRef.current.push(tStep2, tStep3);
        }
      }, baseDelay);

      // 2. VFX / Beam Surge
      const timer2 = setTimeout(() => {
        setAnimStage('vfx');
        playCombatSfx(
          isBankai
            ? 'bankai'
            : !ev.isEnemy && ev.usedHollowMask
              ? 'kido'
              : ev.actionType === 'skill'
                ? 'kido'
                : 'slash',
          muted
        );
        if (isCaptainOneBankai) {
          setBankaiStepOverride(4);
        }
      }, baseDelay + tMove);

      // 3. Impact + 3-Hit Combo FX (Steps 5, 6, 7 for Captain #1 Bankai + hit_fx_1/2/3)
      const timer3 = setTimeout(() => {
        setAnimStage('impact');
        playCombatSfx(ev.isCrit ? 'crit' : 'hit', muted);

        if (isCaptainOneBankai) {
          setBankaiStepOverride(5);
          setComboHitFxStep(1);
          const tHit2 = setTimeout(() => {
            setBankaiStepOverride(6);
            setComboHitFxStep(2);
            playCombatSfx('slash', muted);
          }, Math.round(tImpact * 0.33));
          const tHit3 = setTimeout(() => {
            setBankaiStepOverride(7);
            setComboHitFxStep(3);
            playCombatSfx('bankai', muted);
          }, Math.round(tImpact * 0.66));
          timersRef.current.push(tHit2, tHit3);
        } else {
          setComboHitFxStep(3);
        }

        const kidoNote =
          ev.kidoEffectApplied === 'BIND_SLOW'
            ? 'พันธนาการ -30% SPD · -15% DEF'
            : ev.kidoEffectApplied === 'ARMOR_SHRED'
              ? 'ทลายเกราะ -20% DEF'
              : ev.kidoEffectApplied === 'BARRIER_SHIELD'
                ? 'ม่านพลังวิญญาณ'
                : '';

        const skillTag = isBankai
          ? ev.isEnemy
            ? ev.skillName || 'ปลดปล่อยพลังอารันคาร์ (Resurrección)'
            : `${ev.skillName || 'สวัสดิกะ'} · แปลงร่าง 3T`
          : !ev.isEnemy && ev.usedHollowMask
            ? `ซีโร่ทมิฬ · เจาะเกราะ 35%`
            : kidoNote
              ? kidoNote
              : ev.usedBankaiForm
                ? 'ร่างสวัสดิกะ (+35% ATK)'
                : ev.actionType === 'skill'
                  ? ev.skillName || 'วิถีมารขั้นสูง'
                  : ev.isCrit
                    ? 'CRITICAL!'
                    : ev.affinityMatch?.isAdvantage
                      ? 'ชนะทาง x1.25'
                      : '';

        setFloatingHits([
          {
            key: `hit_${ev.id}`,
            damage: ev.damage,
            burnedEnemyGauge: ev.burnedEnemyGauge || 0,
            usedHollowMask: Boolean(ev.usedHollowMask),
            subtitle: skillTag,
            isBankai,
            isEnemy: ev.isEnemy,
          },
        ]);
      }, baseDelay + tMove + tVfx);

      // 4. Return
      const timer4 = setTimeout(() => {
        setAnimStage('return');
        setActorMotion(null);
        setBankaiStepOverride(null);
      }, baseDelay + tMove + tVfx + tImpact);

      timersRef.current.push(timer1, timer2, timer3, timer4);
    });

    const endTimer = setTimeout(() => {
      setAnimStage('idle');
      setActiveAnim(null);
      setFloatingHits([]);
      setArenaCallout(null);
      setBankaiStepOverride(null);
      setCombat(nextState);

      if (nextState.lastInheritanceAlly && nextState.lastInheritanceAlly.name !== prevAllyName) {
        const resonanceTag = nextState.lastInheritanceAlly.hollowResonance
          ? ' + Hollow Resonance (+15% CRIT, +10% Armor Pen)'
          : '';
        const relayGauge = nextState.lastInheritanceAlly.relayBonusGauge ?? 30;
        setInheritanceBanner(
          `แรงดันวิญญาณสืบทอด +${nextState.lastInheritanceAlly.bonusPct}%${resonanceTag} · ${nextState.lastInheritanceAlly.name} ลงสนามรับช่วงต่อ (+${relayGauge} เกจ)`
        );
        playCombatSfx('assist', muted);
        setTimeout(() => setInheritanceBanner(null), 3500);
      }
    }, cumulativeDelay);

    timersRef.current.push(endTimer);
  };

  // Player action triggers
  const handlePlayerAction = (actionType) => {
    if (animStage !== 'idle' || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
    if (actionType === 'skill' && (activeAlly?.skillCooldown || 0) > 0) return;
    if (
      actionType === 'bankai' &&
      (activeAwakeningType !== 'BANKAI' ||
        (activeAlly?.bankaiGauge || 0) < 100 ||
        (activeAlly?.bankaiTurnsLeft || 0) > 0)
    ) {
      return;
    }

    setPendingTargetMode(null);
    const { nextState, animEvents } = executeRelayRound(combat, actionType);
    runRelayAnimationSequence(nextState, animEvents);
  };

  // Free Action: Equip Hollow Mask (Rank C/B Visored, Turn 1+, No Turn Cost)
  const handleEquipHollowMask = () => {
    if (animStage !== 'idle' || combat.phase !== 'ACTION_SELECTION') return;
    if (activeAwakeningType !== 'HOLLOW_MASK') return;
    if (activeAlly?.isMasked || activeAlly?.maskUsed) return;

    setPendingTargetMode(null);
    const { state: nextState, success } = executeRelayEquipHollowMask(combat);
    if (!success) return;

    const maskDur = Math.max(1, Number(activeAlly?.awakening?.durationTurns || 2));
    const maskAtkPct = Math.round(Number(activeAlly?.awakening?.atkBonusPercent ?? 0.45) * 100);
    const maskSpdPct = Math.round(Number(activeAlly?.awakening?.spdBonusPercent ?? 0.25) * 100);

    playCombatSfx('bankai', muted);
    setCombat(nextState);
    setArenaCallout(`ปลดปล่อยหน้ากากฮอลโลว์! (+${maskAtkPct}% ATK · +${maskSpdPct}% SPD)`);
    setFloatingHits([
      {
        key: `mask_on_${Date.now()}`,
        healAmount: null,
        damage: null,
        subtitle: `HOLLOW MASK · ${maskDur} TURNS`,
        isMaskBuff: true,
      },
    ]);
    const tClear = setTimeout(() => {
      setArenaCallout(null);
      setFloatingHits([]);
    }, 1150);
    timersRef.current.push(tClear);
  };

  // Tactical Switch Trigger
  const handleTacticalSwitch = (targetBenchIdx) => {
    if (animStage !== 'idle' || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
    if (combat.playerSwitchTokens <= 0) return;

    setPendingTargetMode(null);
    playCombatSfx('switch', muted);
    const { nextState, animEvents } = executeRelayTacticalSwitch(combat, targetBenchIdx);
    runRelayAnimationSequence(nextState, animEvents);
  };

  // Bench Assist Trigger (Free Action)
  const handleBenchAssist = (benchIdx) => {
    if (animStage !== 'idle' || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
    if (combat.playerAssistCooldown > 0) return;

    const benchUnit = combat.allies[benchIdx];
    if (!benchUnit || !benchUnit.isAlive) return;

    setPendingTargetMode(null);
    setAssistRunner(benchUnit);
    playCombatSfx('assist', muted);

    const { state: nextState, success, animEvent } = executeRelayBenchAssist(combat, benchIdx);
    if (!success) return;

    setActiveAnim(animEvent);
    setAnimStage('vfx');
    setArenaCallout(
      animEvent.actionType === 'assist_heal'
        ? `${benchUnit.name} ร่ายวิถีมารฟื้นฟู!`
        : `${benchUnit.name} ยิงสนับสนุนจากแนวหลัง!`
    );
    playCombatSfx(animEvent.actionType === 'assist_heal' ? 'heal' : 'kido', muted);

    setTimeout(() => {
      setAnimStage('impact');
      if (animEvent.damage) {
        playCombatSfx('hit', muted);
        setFloatingHits([
          {
            key: `assist_hit_${Date.now()}`,
            damage: animEvent.damage,
            subtitle: 'แนวหลังช่วยยิง (-15% DEF)',
            isEnemy: false,
          },
        ]);
      } else if (animEvent.healAmount) {
        setFloatingHits([
          {
            key: `assist_heal_${Date.now()}`,
            healAmount: animEvent.healAmount,
            subtitle: 'ฟื้นฟู + ล้างดีบัฟ',
            isEnemy: true,
          },
        ]);
      }
    }, 240);

    setTimeout(() => {
      setAnimStage('idle');
      setAssistRunner(null);
      setActiveAnim(null);
      setArenaCallout(null);
      setFloatingHits([]);
      setCombat(nextState);
    }, 620);
  };

  const handlePlayerActionRef = useRef(handlePlayerAction);
  const handleBenchAssistRef = useRef(handleBenchAssist);
  const handleEquipHollowMaskRef = useRef(handleEquipHollowMask);

  useEffect(() => {
    handlePlayerActionRef.current = handlePlayerAction;
    handleBenchAssistRef.current = handleBenchAssist;
    handleEquipHollowMaskRef.current = handleEquipHollowMask;
  });

  // Auto Combat Loop
  useEffect(() => {
    if (!combat || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return undefined;
    if (showBossBanner || animStage !== 'idle') return undefined;
    if (combat.mode === 'manual') return undefined;

    const waitMs = Math.round(480 * speedFactor);
    const timer = setTimeout(() => {
      if (
        activeAwakeningType === 'HOLLOW_MASK' &&
        !activeAlly?.isMasked &&
        !activeAlly?.maskUsed
      ) {
        handleEquipHollowMaskRef.current();
        return;
      }

      if (combat.playerAssistCooldown === 0 && livingBenchIndices.length > 0 && Math.random() < 0.6) {
        handleBenchAssistRef.current(livingBenchIndices[0]);
        return;
      }

      let action = 'basic';
      if (
        activeAwakeningType === 'BANKAI' &&
        (activeAlly?.bankaiGauge || 0) >= 100 &&
        (activeAlly?.bankaiTurnsLeft || 0) === 0
      ) {
        action = 'bankai';
      } else if ((activeAlly?.skillCooldown || 0) === 0) {
        action = 'skill';
      }
      handlePlayerActionRef.current(action);
    }, waitMs);

    return () => clearTimeout(timer);
  }, [
    combat,
    animStage,
    speedFactor,
    showBossBanner,
    activeAwakeningType,
    activeAlly?.bankaiGauge,
    activeAlly?.bankaiTurnsLeft,
    activeAlly?.skillCooldown,
    activeAlly?.isMasked,
    activeAlly?.maskUsed,
    livingBenchIndices,
  ]);

  // Settlement trigger on Victory / Defeat
  useEffect(() => {
    if (combat.phase !== 'VICTORY' && combat.phase !== 'DEFEAT') return;
    if (animStage !== 'idle' || autoSettledRef.current) return;
    autoSettledRef.current = true;
    onSettleBattleRewards?.(combat);
  }, [animStage, combat, onSettleBattleRewards]);

  const encounterLabel = combat.isDemo
    ? 'โหมดทดสอบ Relay Battle 5v5'
    : combat.encounterType === 'raid'
      ? `Raid Boss · Lv.${combat.enemy?.level || 30}`
      : combat.encounterType === 'dungeon'
        ? 'High-Risk Dungeon · ประตูนรก'
        : `เซเรเทย์ โซน ${combat.zoneStage || 1}`;

  const isPlayerAttackVfx =
    (animStage === 'vfx' || animStage === 'impact') &&
    activeAnim &&
    !activeAnim.isEnemy &&
    (activeAnim.actionType === 'bankai' ||
      activeAnim.actionType === 'skill' ||
      activeAnim.actionType === 'assist_attack' ||
      Boolean(activeAnim.usedHollowMask));

  const isPlayerHollowCero = Boolean(
    isPlayerAttackVfx && activeAnim?.usedHollowMask && activeAnim?.actionType !== 'bankai'
  );

  const isPlayerRikujokoro = Boolean(
    isPlayerAttackVfx &&
      !activeAnim?.usedHollowMask &&
      activeAnim?.kidoEffectApplied === 'BIND_SLOW'
  );

  const isPlayerBankaiAnim =
    (animStage === 'move' || animStage === 'vfx' || animStage === 'impact') &&
    activeAnim &&
    !activeAnim.isEnemy &&
    activeAnim.actionType === 'bankai';

  return (
    <div
      ref={arenaRef}
      className="relative w-full h-full bg-[#090612] overflow-hidden select-none flex flex-col justify-between text-white border-2 border-[#d4af37]/80"
    >
      {/* =================================================================== */}
      {/* ARENA BACKDROP LAYER (Full Widescreen Night Dojo Stage)             */}
      {/* =================================================================== */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <CombatBackdrop theme={combat.terrain?.bgTheme || 'dojo_night'} />
        {/* Warm night dojo vignette & ambient lantern glow */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 56%, transparent 40%, rgba(9, 6, 18, 0.68) 100%), linear-gradient(180deg, rgba(12, 8, 24, 0.72) 0%, transparent 24%, transparent 74%, rgba(9, 6, 18, 0.85) 100%)',
          }}
        />
      </div>

      {/* =================================================================== */}
      {/* 1. TOP ORNATE HUD (Left 5-Roster, Center Match Plaque, Right Roster)*/}
      {/* =================================================================== */}
      <header className="relative z-30 px-2.5 sm:px-4 pt-2 pb-1 flex items-start justify-between gap-2">
        {/* TOP-LEFT: Player 5-Unit Relay Roster + Active Fighter Status */}
        <div className="flex flex-col gap-1.5 min-w-0 max-w-[35%] sm:max-w-[33%]">
          {/* 5 Square Portrait Slots */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {(combat.allies || []).map((ally, idx) => {
              const isActive = idx === combat.activeAllyIndex;
              const isAlive = (ally.hp ?? 0) > 0;
              const canPickForMode = Boolean(pendingTargetMode && !isActive && isAlive);
              const allyRank = getUnitRank(ally);
              return (
                <button
                  key={ally.uid || idx}
                  type="button"
                  disabled={!isAlive || isActive || animStage !== 'idle'}
                  onClick={() => {
                    if (pendingTargetMode === 'switch') handleTacticalSwitch(idx);
                    else if (pendingTargetMode === 'assist') handleBenchAssist(idx);
                    else if (!isActive && isAlive) setPendingTargetMode('switch');
                  }}
                  title={
                    isActive
                      ? `${ally.name} [Rank ${allyRank}] (Active Fighter)`
                      : isAlive
                        ? `${ally.name} [Rank ${allyRank}] · ${ally.affinity} · Click to Switch/Assist`
                        : `${ally.name} [Rank ${allyRank}] (Defeated)`
                  }
                  className={`relative w-9 h-9 sm:w-12 sm:h-12 rounded-md overflow-hidden shrink-0 transition-transform ${
                    isActive
                      ? 'relay-portrait-frame relay-portrait-active-gold scale-105 cursor-default'
                      : !isAlive
                        ? 'relay-portrait-frame opacity-35 grayscale cursor-not-allowed'
                        : canPickForMode
                          ? 'relay-portrait-frame border-emerald-400 ring-2 ring-emerald-300 animate-pulse cursor-pointer hover:scale-105'
                          : 'relay-portrait-frame hover:border-amber-300 cursor-pointer hover:scale-105'
                  }`}
                >
                  <CharacterAvatar char={ally} sizeClass="w-full h-full" noMargin />
                  <span
                    className={`absolute top-0 left-0 px-1 py-0.5 text-[8px] font-black leading-none border-r border-b rounded-br ${getCombatRankBadgeClass(
                      allyRank
                    )}`}
                  >
                    {allyRank}
                  </span>
                  {ally.isMasked && (ally.maskTurnsLeft || 0) > 0 && (
                    <span className="absolute top-0 right-0 px-1 py-0.5 bg-rose-600 text-white text-[7px] font-black leading-none rounded-bl">
                      MASK
                    </span>
                  )}
                  {(ally.bankaiTurnsLeft || 0) > 0 && (
                    <span className="absolute top-0 right-0 px-1 py-0.5 bg-amber-400 text-slate-950 text-[7px] font-black leading-none rounded-bl">
                      BANKAI
                    </span>
                  )}
                  {!isAlive && (
                    <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-rose-400 font-black text-[10px]">
                      KO
                    </div>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-0 bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600 text-[#120b24] text-[8px] font-black text-center leading-tight py-0.5">
                      ACTIVE
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Player Status Card */}
          {activeAlly && (
            <div className="flex flex-col gap-1">
              <div className="relay-ornate-plaque rounded-md p-1.5 flex items-center gap-2">
                <div className="relative w-9 h-9 sm:w-11 sm:h-11 rounded relay-portrait-frame overflow-hidden shrink-0">
                  <CharacterAvatar char={activeAlly} sizeClass="w-full h-full" noMargin />
                  <span
                    className={`absolute top-0 left-0 px-1 text-[8px] font-black leading-tight rounded-br ${getCombatRankBadgeClass(
                      activeAllyRank
                    )}`}
                  >
                    {activeAllyRank}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] sm:text-xs font-black text-amber-200 truncate">
                      {activeAlly.name}
                    </span>
                    <span className="text-[10px] text-amber-300/95 shrink-0 font-bold">
                      {AFFINITY_CONFIG[activeAlly.affinity]?.icon} {activeAlly.affinity}
                    </span>
                  </div>

                  {/* HP Bar */}
                  <div className="mt-1 relative h-3.5 sm:h-4 w-full rounded-sm bg-[#090612] border border-[#d4af37]/70 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-400 transition-all duration-300"
                      style={{
                        width: `${Math.max(0, Math.min(100, Math.round((activeAlly.hp / activeAlly.maxHp) * 100)))}%`,
                      }}
                    />
                    {activeAlly.reiatsuShield > 0 && (
                      <div
                        className="absolute top-0 left-0 h-full bg-cyan-400/65 border-r border-white"
                        style={{
                          width: `${Math.min(100, Math.round((activeAlly.reiatsuShield / activeAlly.maxHp) * 100))}%`,
                        }}
                      />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                      HP {activeAlly.hp.toLocaleString()} / {activeAlly.maxHp.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Reiatsu Inheritance + Hollow Mask / Fatigue / Resonance Status */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-bold px-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                <span className={activeAlly.inheritanceStacks > 0 ? 'text-emerald-300' : 'text-slate-300'}>
                  <Flame className="w-3 h-3 inline mr-0.5 text-emerald-400" />
                  Inheritance: +{(activeAlly.inheritanceStacks || 0) * 8}% ATK ({activeAlly.inheritanceStacks || 0}/4)
                </span>
                {matchupInfo?.isAdvantage && (
                  <span className="text-emerald-300">· Adv x1.25</span>
                )}
                {matchupInfo?.isDisadvantage && (
                  <span className="text-rose-300">· Disadv x0.85</span>
                )}
                {activeAlly.isMasked && (activeAlly.maskTurnsLeft || 0) > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-400 text-rose-100 text-[9px] font-black">
                    HOLLOW MASK ({activeAlly.maskTurnsLeft}T) · +{Math.round((activeAlly.awakening?.atkBonusPercent ?? 0.45) * 100)}% ATK · +{Math.round((activeAlly.awakening?.spdBonusPercent ?? 0.25) * 100)}% SPD · {Math.round((activeAlly.awakening?.armorPenetration ?? 0.35) * 100)}% PEN
                  </span>
                )}
                {(activeAlly.bankaiTurnsLeft || 0) > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400 text-amber-200 text-[9px] font-black">
                    BANKAI FORM ({activeAlly.bankaiTurnsLeft}T) · +{Math.round((activeAlly.awakening?.atkBonusPercent ?? 0.35) * 100)}% ATK · +{Math.round((activeAlly.awakening?.spdBonusPercent ?? 0.20) * 100)}% SPD · {Math.round((activeAlly.awakening?.armorPenetration ?? 0.20) * 100)}% PEN
                  </span>
                )}
                {(activeAlly.fatigueTurns || 0) > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400 text-amber-200 text-[9px] font-black">
                    FATIGUE · -20% DEF ({activeAlly.fatigueTurns}T)
                  </span>
                )}
                {activeAlly.hasHollowResonance && (
                  <span className="px-1.5 py-0.5 rounded bg-fuchsia-950/90 border border-fuchsia-400 text-fuchsia-200 text-[9px] font-black">
                    HOLLOW RESONANCE · +{activeAlly.hollowResonanceCritPct || 15}% CRIT · +{activeAlly.hollowResonanceArmorPenPct || 10}% PEN
                  </span>
                )}
              </div>

              {/* Ornate Awakening / Bankai Gauge Bar */}
              {activeAwakeningType === 'BANKAI' ? (
                <div className="px-1">
                  <div className="flex items-center justify-between text-[10px] font-black mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                    {(activeAlly.bankaiTurnsLeft || 0) > 0 ? (
                      <span className="text-[#fef08a]">
                        Bankai Form: ACTIVE ({activeAlly.bankaiTurnsLeft}/{activeAlly.awakening?.durationTurns || 3}T)
                      </span>
                    ) : (
                      <span className={activeAlly.bankaiGauge >= 100 ? 'text-[#facc15]' : 'text-amber-200/90'}>
                        Bankai Gauge: {activeAlly.bankaiGauge || 0}%{' '}
                        {activeAlly.bankaiGauge >= 100 ? '(READY!)' : ''}
                      </span>
                    )}
                  </div>
                  <div className="h-2.5 w-full max-w-[250px] rounded-sm bg-[#090612] border border-[#d4af37] overflow-hidden shadow-inner">
                    <div
                      className={`h-full transition-all duration-300 ${
                        (activeAlly.bankaiTurnsLeft || 0) > 0
                          ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-purple-400 shadow-[0_0_12px_rgba(250,204,21,0.95)]'
                          : activeAlly.bankaiGauge >= 100
                            ? 'bg-gradient-to-r from-purple-500 via-amber-300 to-yellow-200 shadow-[0_0_12px_rgba(250,204,21,0.95)]'
                            : 'bg-gradient-to-r from-purple-700 via-fuchsia-500 to-amber-400'
                      }`}
                      style={{
                        width: `${
                          (activeAlly.bankaiTurnsLeft || 0) > 0
                            ? Math.round(((activeAlly.bankaiTurnsLeft || 0) / Math.max(1, activeAlly.awakening?.durationTurns || 3)) * 100)
                            : Math.min(100, activeAlly.bankaiGauge || 0)
                        }%`,
                      }}
                    />
                  </div>
                </div>
              ) : activeAwakeningType === 'HOLLOW_MASK' ? (
                <div className="px-1">
                  <div className="flex items-center justify-between text-[10px] font-black mb-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                    <span
                      className={
                        activeAlly.isMasked
                          ? 'text-rose-300'
                          : activeAlly.maskUsed
                            ? 'text-slate-400'
                            : 'text-rose-200'
                      }
                    >
                      Hollow Mask:{' '}
                      {activeAlly.isMasked
                        ? `ACTIVE (${activeAlly.maskTurnsLeft}/${activeAlly.awakening?.durationTurns || 2}T · -${activeAlly.awakening?.gaugeBurnOnHit ?? 15} Gauge/hit)`
                        : activeAlly.maskUsed
                          ? 'EXHAUSTED (1/Match)'
                          : `READY FROM TURN 1 (${activeAlly.awakening?.durationTurns || 2}T FREE)`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full max-w-[250px] rounded-sm bg-[#090612] border border-[#d4af37] overflow-hidden shadow-inner">
                    <div
                      className={`h-full transition-all duration-300 ${
                        activeAlly.isMasked
                          ? 'bg-gradient-to-r from-red-700 via-rose-500 to-amber-400 shadow-[0_0_10px_rgba(244,63,94,0.8)]'
                          : activeAlly.maskUsed
                            ? 'bg-slate-700'
                            : 'bg-gradient-to-r from-rose-700 via-rose-400 to-amber-300'
                      }`}
                      style={{
                        width: activeAlly.isMasked
                          ? `${Math.round(((activeAlly.maskTurnsLeft || 0) / Math.max(1, activeAlly.awakening?.durationTurns || 2)) * 100)}%`
                          : activeAlly.maskUsed
                            ? '0%'
                            : '100%',
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="px-1 text-[10px] font-bold text-slate-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                  Rank {activeAllyRank} · No Awakening · Relay +{activeAlly.relayBonusGauge || 30} Gauge
                </div>
              )}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Ornate Match Header Plaque & Compact Utility Controls */}
        <div className="flex flex-col items-center shrink-0">
          <div className="relay-ornate-plaque rounded-md px-3 sm:px-5 py-1 text-center">
            <div className="text-[11px] sm:text-sm font-black text-[#fef08a] tracking-wide whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
              1v1 RELAY BATTLE | TURN {combat.turnNumber || 1} | TEAM COST: {teamCost}/{MAX_TEAM_COST}
            </div>
            <div className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-slate-200 tabular-nums border-t border-[#d4af37]/40 pt-0.5 flex items-center justify-center gap-2">
              <span>Round {combat.zoneStage || 1}</span>
              <span className="text-[#d4af37]">|</span>
              <span>{encounterLabel}</span>
              <span className="hidden md:inline text-[#d4af37]">|</span>
              <span className="hidden md:inline text-cyan-300">
                {speedComp.allyFirst
                  ? `SPD Lead (${speedComp.allySpd} vs ${speedComp.enemySpd})`
                  : `Enemy Faster (${speedComp.enemySpd} vs ${speedComp.allySpd})`}
              </span>
            </div>
          </div>

          {/* Utility Strip (Auto, Speed, Audio, Reset, Lobby) */}
          <div className="mt-1 flex items-center gap-1 bg-[#120d22]/90 px-2 py-0.5 rounded border border-[#d4af37]/40 text-[10px]">
            <button
              type="button"
              onClick={() =>
                setCombat((prev) => ({
                  ...prev,
                  mode: prev.mode === 'auto' ? 'manual' : 'auto',
                }))
              }
              className={`px-2 py-0.5 rounded font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                combat.mode === 'auto'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Bot className="w-3 h-3" />
              <span>AUTO {combat.mode === 'auto' ? 'ON' : 'OFF'}</span>
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={() =>
                setCombat((prev) => ({
                  ...prev,
                  speedMult: prev.speedMult === 1 ? 2 : prev.speedMult === 2 ? 3 : 1,
                }))
              }
              className="px-1.5 py-0.5 rounded font-black text-amber-300 hover:bg-white/10 cursor-pointer tabular-nums"
            >
              {combat.speedMult}x
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-0.5 rounded text-slate-300 hover:text-white cursor-pointer"
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-300" />}
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={handleResetMatch}
              className="px-1.5 py-0.5 rounded font-bold text-emerald-300 hover:bg-white/10 cursor-pointer whitespace-nowrap"
              title="Reset Match"
            >
              Reset
            </button>
            {onExitWithoutClaim && (
              <>
                <span className="text-slate-600">|</span>
                <button
                  type="button"
                  onClick={onExitWithoutClaim}
                  className="px-1.5 py-0.5 rounded font-bold text-rose-300 hover:text-rose-200 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                  title="Return to Lobby"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Lobby</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* TOP-RIGHT: Enemy 5-Unit Relay Roster + Active Arrancar Status */}
        <div className="flex flex-col items-end gap-1.5 min-w-0 max-w-[35%] sm:max-w-[33%]">
          {/* 5 Square Enemy Portrait Slots */}
          <div className="flex items-center justify-end gap-1 sm:gap-1.5">
            {(combat.enemies || []).map((enemy, idx) => {
              const isActive = idx === combat.activeEnemyIndex;
              const isAlive = (enemy.hp ?? 0) > 0;
              const enemyRank = getUnitRank(enemy);
              return (
                <div
                  key={enemy.uid || idx}
                  title={`${enemy.name} [Rank ${enemyRank}] · ${enemy.affinity}${!isAlive ? ' (Defeated)' : ''}`}
                  className={`relative w-9 h-9 sm:w-12 sm:h-12 rounded-md overflow-hidden shrink-0 ${
                    isActive
                      ? 'relay-portrait-frame relay-portrait-active-red scale-105'
                      : !isAlive
                        ? 'relay-portrait-frame opacity-35 grayscale'
                        : 'relay-portrait-frame'
                  }`}
                >
                  <CharacterAvatar char={enemy} sizeClass="w-full h-full" noMargin />
                  <span
                    className={`absolute top-0 right-0 px-1 py-0.5 text-[8px] font-black leading-none border-l border-b rounded-bl ${getCombatRankBadgeClass(
                      enemyRank
                    )}`}
                  >
                    {enemyRank}
                  </span>
                  {!isAlive && (
                    <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-rose-400 font-black text-[10px]">
                      KO
                    </div>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-0 bg-gradient-to-r from-rose-700 via-red-500 to-rose-700 text-white text-[8px] font-black text-center leading-tight py-0.5">
                      ACTIVE
                    </span>
                  )}
                  {!isActive && isAlive && enemy.isBoss && (
                    <span className="absolute bottom-0 inset-x-0 bg-amber-950/95 border-t border-amber-400/70 text-[#facc15] text-[8px] font-black text-center leading-tight py-0.5">
                      BOSS
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active Enemy Status Card */}
          {activeEnemy && (
            <div className="flex flex-col items-end gap-1 w-full">
              <div className="relay-ornate-plaque rounded-md p-1.5 flex items-center gap-2 w-full justify-end">
                <div className="min-w-0 flex-1 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <span className="text-[10px] text-rose-300/95 shrink-0 font-bold">
                      {AFFINITY_CONFIG[activeEnemy.affinity]?.icon} {activeEnemy.affinity}
                    </span>
                    <span className="text-[11px] sm:text-xs font-black text-rose-200 truncate">
                      {activeEnemy.name}
                    </span>
                  </div>

                  {/* Enemy Crimson HP Bar */}
                  <div className="mt-1 relative h-3.5 sm:h-4 w-full rounded-sm bg-[#090612] border border-[#d4af37]/70 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-700 via-rose-500 to-orange-500 transition-all duration-300 ml-auto"
                      style={{
                        width: `${Math.max(0, Math.min(100, Math.round((activeEnemy.hp / activeEnemy.maxHp) * 100)))}%`,
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                      HP {activeEnemy.hp.toLocaleString()} / {activeEnemy.maxHp.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="relative w-9 h-9 sm:w-11 sm:h-11 rounded relay-portrait-frame overflow-hidden shrink-0">
                  <CharacterAvatar char={activeEnemy} sizeClass="w-full h-full" noMargin />
                  <span
                    className={`absolute top-0 right-0 px-1 text-[8px] font-black leading-tight rounded-bl ${getCombatRankBadgeClass(
                      activeEnemyRank
                    )}`}
                  >
                    {activeEnemyRank}
                  </span>
                </div>
              </div>

              {/* Enemy Reiatsu Inheritance & Gauge */}
              <div className="flex flex-wrap items-center justify-end gap-x-2 text-[10px] font-bold px-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                <span className={activeEnemy.inheritanceStacks > 0 ? 'text-rose-300' : 'text-slate-300'}>
                  Reiatsu Inheritance: +{(activeEnemy.inheritanceStacks || 0) * 8}% ATK ({activeEnemy.inheritanceStacks || 0}/4)
                </span>
                {activeEnemy.defDownTurns > 0 && (
                  <span className="text-amber-300">
                    · -{activeEnemy.defDownPct || 15}% DEF ({activeEnemy.defDownTurns}T)
                  </span>
                )}
                {activeEnemy.spdDownTurns > 0 && (
                  <span className="text-cyan-300">
                    · -{activeEnemy.spdDownPct || 30}% SPD ({activeEnemy.spdDownTurns}T)
                  </span>
                )}
              </div>

              <div className="px-1 w-full flex flex-col items-end">
                <div className="text-[10px] font-black mb-0.5 text-rose-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                  Resurrección Gauge: {activeEnemy.bankaiGauge || 0}%
                </div>
                <div className="h-2.5 w-full max-w-[250px] rounded-sm bg-[#090612] border border-[#d4af37] overflow-hidden shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-rose-700 via-pink-500 to-amber-400 transition-all duration-300 ml-auto"
                    style={{ width: `${Math.min(100, activeEnemy.bankaiGauge || 0)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* =================================================================== */}
      {/* 2. CENTER 1v1 DUEL ARENA STAGE                                      */}
      {/* =================================================================== */}
      <main className="relative flex-1 w-full overflow-hidden">
        {/* Dramatic Boss Arrival Overlay */}
        {showBossBanner && (
          <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center pointer-events-none">
            <div className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-rose-500 to-red-600 tracking-widest drop-shadow-[0_0_25px_rgba(244,63,94,0.9)]">
              BOSS ARRIVAL
            </div>
            <div className="mt-2 text-sm sm:text-base font-bold text-amber-200">
              {activeEnemy?.name || 'Arrancar Boss'} enters the courtyard!
            </div>
          </div>
        )}

        {/* Reiatsu Inheritance Banner */}
        {inheritanceBanner && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 relay-ornate-plaque rounded-md text-amber-200 font-black text-xs sm:text-sm whitespace-nowrap shadow-xl pointer-events-none">
            {inheritanceBanner}
          </div>
        )}

        {/* LEFT FIGHTER: Glowing Gold Tactical Diamond Tile + Large Chibi Soul Reaper + Purple Dragon */}
        {activeAlly && (
          <div
            style={{
              position: 'absolute',
              left: '26%',
              top: '70%',
              transform: `translate(-50%, -78%) ${
                animStage !== 'idle' && activeAnim?.actionType === 'basic' && !activeAnim?.isEnemy
                  ? 'translateX(185px)'
                  : animStage !== 'idle' && activeAnim?.actionType === 'bankai' && !activeAnim?.isEnemy
                    ? 'translateX(40px)'
                    : ''
              }`,
              transition: 'transform 0.22s ease-in-out',
              zIndex: 30,
            }}
            className="flex flex-col items-center"
          >
            {/* Giant Purple Lightning Eastern Dragon Spirit during Bankai */}
            {isPlayerBankaiAnim && (
              <div className="absolute -left-24 -top-28 sm:-left-32 sm:-top-32 z-10 pointer-events-none">
                <PurpleLightningDragonAura active={isPlayerBankaiAnim} />
              </div>
            )}

            {/* Gold Isometric Diamond Tile positioned perfectly under feet */}
            <div
              className="relay-diamond-gold absolute left-1/2 -translate-x-1/2 bottom-1 w-28 h-28 sm:w-36 sm:h-36 pointer-events-none -z-10"
              aria-hidden="true"
            />

            {/* Persistent Bankai Form Golden-Purple Aura */}
            {(activeAlly.bankaiTurnsLeft || 0) > 0 && !activeAlly.isMasked && (
              <div
                style={{
                  background:
                    'radial-gradient(circle, rgba(250,204,21,0.34) 0%, rgba(168,85,247,0.28) 52%, transparent 76%)',
                }}
                className="absolute -inset-4 rounded-full pointer-events-none z-10 animate-pulse"
                aria-hidden="true"
              />
            )}

            {/* Dark Crimson & Black Spiritual Aura when Hollow Mask is active */}
            <CrimsonHollowAura
              active={Boolean(activeAlly.isMasked && (activeAlly.maskTurnsLeft || 0) > 0)}
            />

            {/* Large Chibi Pixel-Art Sprite Container */}
            <div
              className={`relative z-20 w-36 h-36 sm:w-48 sm:h-48 lg:w-52 lg:h-52 ${
                animStage === 'move' && actorMotion?.isEnemy === false
                  ? 'animate-combat-dash'
                  : animStage === 'impact' && actorMotion?.isEnemy === true
                    ? 'animate-combat-hit'
                    : 'animate-combat-idle'
              }`}
            >
              {activeAlly.faction === 'captain' || String(activeAlly.id).includes('captain') ? (
                <ModularCaptainSprite
                  unit={activeAlly.isMasked ? { ...activeAlly, equippedMask: null } : activeAlly}
                  facing="right"
                  animStage={animStage}
                  bankaiStepOverride={bankaiStepOverride}
                  isActiveActor={animStage !== 'idle' && actorMotion?.isEnemy === false}
                  isTakingHit={animStage === 'impact' && actorMotion?.isEnemy === true}
                  actionType={activeAnim?.actionType || null}
                  animated={activeAlly.hp > 0}
                />
              ) : (
                <ModularPaperDollSprite
                  unit={activeAlly.isMasked ? { ...activeAlly, equippedMask: null } : activeAlly}
                  facing="right"
                  animStage={animStage}
                  isActiveActor={animStage !== 'idle' && actorMotion?.isEnemy === false}
                  actionKind={activeAnim?.actionType === 'skill' ? 'KIDO' : 'SWORD'}
                  speedFactor={speedFactor}
                />
              )}

              {/* White-and-Crimson Hollow Mask Sprite Overlay when masked */}
              <HollowMaskSpriteOverlay
                active={Boolean(activeAlly.isMasked && (activeAlly.maskTurnsLeft || 0) > 0)}
              />
            </div>
          </div>
        )}

        {/* BENCH ASSIST RUNNER (Temporarily jumps beside Left Fighter) */}
        {assistRunner && (
          <div
            style={{
              position: 'absolute',
              left: '13%',
              top: '74%',
              transform: 'translate(-50%, -78%)',
              zIndex: 34,
            }}
            className="flex flex-col items-center animate-combat-dash pointer-events-none"
          >
            <div className="px-2 py-0.5 rounded bg-teal-950/95 border border-teal-400 text-[10px] font-black text-teal-200 mb-1 whitespace-nowrap">
              Bench Assist!
            </div>
            <div className="w-24 h-24 sm:w-28 sm:h-28 -scale-x-100">
              <CharacterAvatar char={assistRunner} sizeClass="w-full h-full" noMargin />
            </div>
          </div>
        )}

        {/* ARENA BEAM VFX: Black-and-Red Hollow Cero / Golden Rikujōkōrō / Purple-Cyan Lightning (Suppressed for Rank C-B basic attack) */}
        {isPlayerHollowCero ? (
          <BlackRedHollowCeroBeam active={isPlayerHollowCero} />
        ) : isPlayerRikujokoro ? (
          <RikujokoroBindingBeam active={isPlayerRikujokoro} />
        ) : activeAnim?.actionType === 'basic' && ['C', 'B'].includes(activeAllyRank) ? (
          null
        ) : (
          <PurpleLightningBeam active={isPlayerAttackVfx} isBankai={isPlayerBankaiAnim} />
        )}

        {/* RIGHT FIGHTER: Glowing Red Tactical Diamond Tile + Large Arrancar Sprite */}
        {activeEnemy && (
          <div
            style={{
              position: 'absolute',
              left: '74%',
              top: '68%',
              transform: 'translate(-50%, -78%)',
              zIndex: 30,
            }}
            className="flex flex-col items-center"
          >
            {/* Red Isometric Diamond Tile positioned perfectly under feet */}
            <div
              className="relay-diamond-red absolute left-1/2 -translate-x-1/2 bottom-1 w-28 h-28 sm:w-36 sm:h-36 pointer-events-none -z-10"
              aria-hidden="true"
            />

            {/* Large Arrancar Sprite Facing Left */}
            <div
              className={`relative z-20 w-36 h-36 sm:w-48 sm:h-48 lg:w-52 lg:h-52 ${
                animStage === 'move' && actorMotion?.isEnemy === true
                  ? 'animate-combat-dash-rev'
                  : animStage === 'impact' && actorMotion?.isEnemy === false
                    ? 'animate-combat-hit'
                    : 'animate-combat-idle'
              }`}
            >
              <img
                src={activeEnemy.image || '/monsters/boss_01.png'}
                alt={activeEnemy.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain [image-rendering:pixelated] drop-shadow-[0_12px_20px_rgba(0,0,0,0.9)]"
              />
            </div>

            {/* Golden 6-Rod Rikujōkōrō Binding Overlay on Impact or while SPD Bound */}
            <RikujokoroEnemyBindOverlay
              active={
                (isPlayerRikujokoro && animStage === 'impact') ||
                (activeEnemy.spdDownTurns || 0) > 0
              }
            />

            {/* 3-Step Combo Impact FX Overlay on Enemy */}
            {animStage === 'impact' && !activeAnim?.isEnemy && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
                <img
                  src={`/sprites/impact_fx/hit_fx_${comboHitFxStep}.png`}
                  alt="Hit Impact FX"
                  referrerPolicy="no-referrer"
                  className={`w-44 h-44 sm:w-56 sm:h-56 object-contain ${
                    activeAnim?.usedHollowMask
                      ? 'drop-shadow-[0_0_24px_rgba(225,29,72,0.95)]'
                      : isPlayerRikujokoro
                        ? 'drop-shadow-[0_0_24px_rgba(250,204,21,0.95)]'
                        : 'drop-shadow-[0_0_24px_rgba(192,132,252,0.95)]'
                  }`}
                />
              </div>
            )}
          </div>
        )}

        {/* FLOATING CENTER/TARGET DAMAGE NUMBERS & CALLOUT */}
        {floatingHits.map((hit) => (
          <div
            key={hit.key}
            style={{
              position: 'absolute',
              left: hit.isMaskBuff || hit.healAmount ? '28%' : hit.isEnemy ? '29%' : '68%',
              top: hit.isBankai ? '25%' : '29%',
              transform: 'translate(-50%, -50%)',
              zIndex: 60,
            }}
            className="pointer-events-none animate-combat-float text-center"
          >
            {hit.isMaskBuff ? (
              <div
                className="text-2xl sm:text-4xl font-black tracking-wide text-rose-300"
                style={{
                  textShadow:
                    '0 3px 0 #120924, 0 0 18px rgba(225, 29, 72, 0.9)',
                }}
              >
                HOLLOW MASK!
              </div>
            ) : (
              <div
                className={`text-3xl sm:text-5xl font-black tracking-tight tabular-nums ${
                  hit.healAmount
                    ? 'text-emerald-300'
                    : hit.isEnemy
                      ? 'text-rose-400'
                      : hit.usedHollowMask
                        ? 'text-rose-400'
                        : 'text-[#e879f9]'
                }`}
                style={{
                  textShadow:
                    '0 3px 0 #120924, -2px -2px 0 #120924, 2px -2px 0 #120924, -2px 2px 0 #120924, 0 0 18px rgba(250, 204, 21, 0.75)',
                }}
              >
                {hit.healAmount
                  ? `+${hit.healAmount.toLocaleString()} HP`
                  : `+${hit.damage?.toLocaleString()}!`}
              </div>
            )}
            {hit.burnedEnemyGauge > 0 && (
              <div
                className="text-lg sm:text-2xl font-black text-amber-300 mt-0.5 tabular-nums"
                style={{
                  textShadow:
                    '0 2px 0 #120924, -1.5px -1.5px 0 #120924, 1.5px -1.5px 0 #120924, 0 0 14px rgba(225, 29, 72, 0.95)',
                }}
              >
                -{hit.burnedEnemyGauge} Gauge!
              </div>
            )}
            {hit.subtitle && (
              <div
                className="text-sm sm:text-lg font-black text-[#fef08a] mt-0.5"
                style={{
                  textShadow: '0 2px 0 #090612, 0 0 12px rgba(245, 158, 11, 0.9)',
                }}
              >
                {hit.subtitle}
              </div>
            )}
          </div>
        ))}

        {/* Dramatic Bottom-Center Arena Shout Callout */}
        {arenaCallout && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: '8%',
              transform: 'translateX(-50%)',
              zIndex: 50,
            }}
            className="pointer-events-none text-center whitespace-nowrap"
          >
            <div
              className="text-lg sm:text-2xl font-black text-white tracking-wide"
              style={{
                textShadow:
                  '0 2px 0 #090612, -2px 0 0 #090612, 2px 0 0 #090612, 0 0 18px rgba(168, 85, 247, 0.95)',
              }}
            >
              {arenaCallout}
            </div>
          </div>
        )}
      </main>

      {/* =================================================================== */}
      {/* 3. BOTTOM ORNATE COMMAND BAR UI                                     */}
      {/* =================================================================== */}
      <footer className="relative z-30 bg-gradient-to-b from-[#17112b] via-[#100c1f] to-[#090612] border-t-2 border-[#d4af37] px-2.5 sm:px-4 py-2 flex flex-col gap-2 shadow-[0_-12px_30px_rgba(0,0,0,0.85)]">
        {/* Inline Target Selector Drawer (when Switch or Assist button is toggled) */}
        {pendingTargetMode && animStage === 'idle' && (
          <div className="relay-ornate-plaque rounded-md p-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black text-amber-200">
              <span>
                {pendingTargetMode === 'switch'
                  ? 'Tactical Switch — Pick a benched Soul Reaper (Retains Bankai Gauge):'
                  : 'Bench Assist — Pick an ally to jump in (Free Action, no turn cost):'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {livingBenchIndices.map((idx) => {
                const ally = combat.allies[idx];
                const isHealer = ally.affinity === 'KIDO' || ally.kidoType === 'KAIDO';
                return (
                  <button
                    key={ally.uid || idx}
                    type="button"
                    onClick={() =>
                      pendingTargetMode === 'switch'
                        ? handleTacticalSwitch(idx)
                        : handleBenchAssist(idx)
                    }
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#231942] hover:bg-[#32245c] border border-[#d4af37]/80 text-xs font-bold text-white cursor-pointer transition"
                  >
                    <div className="w-6 h-6 rounded overflow-hidden shrink-0">
                      <CharacterAvatar char={ally} sizeClass="w-full h-full" noMargin />
                    </div>
                    <div className="text-left leading-tight">
                      <div className="text-[11px] font-black text-amber-200">
                        #{ally.slot} {ally.name}
                      </div>
                      <div className="text-[10px] text-slate-300 tabular-nums">
                        {AFFINITY_CONFIG[ally.affinity]?.icon}{' '}
                        {pendingTargetMode === 'assist'
                          ? isHealer
                            ? 'Heal 20% + Cleanse'
                            : '0.6x Chip + -15% DEF'
                          : `HP ${Math.round((ally.hp / ally.maxHp) * 100)}% · Gauge ${ally.bankaiGauge || 0}%`}
                      </div>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setPendingTargetMode(null)}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                aria-label="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Dark Gold-Rimmed Battle Log Ticker */}
        <div className="flex items-center justify-between gap-2 bg-[#0b0816] px-3 py-1.5 rounded border border-[#d4af37]/50 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Zap className="w-3.5 h-3.5 text-[#facc15] shrink-0" />
            <span className="text-amber-100 font-semibold truncate">
              {combat.logs?.[0] || 'Select an action to start the turn'}
            </span>
          </div>
          <span className="hidden sm:inline text-[11px] text-slate-400 shrink-0 font-semibold">
            {animStage !== 'idle' ? 'Executing...' : 'Your Turn'}
          </span>
        </div>

        {/* 6 Interactive Command Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {/* 1. Blue: Basic Attack (ฟันดาบปกติ) */}
          <button
            type="button"
            disabled={animStage !== 'idle' || combat.phase !== 'ACTION_SELECTION'}
            onClick={() => handlePlayerAction('basic')}
            className="min-h-[48px] py-2 px-2.5 rounded-lg border-2 border-sky-300/80 bg-gradient-to-b from-sky-500 to-blue-700 hover:brightness-110 active:translate-y-0.5 text-white shadow-[0_4px_12px_rgba(14,165,233,0.35),inset_0_1px_0_rgba(255,255,255,0.4)] flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Swords className="w-5 h-5 shrink-0 drop-shadow" />
            <div className="text-left leading-tight min-w-0">
              <div className="text-xs sm:text-[13px] font-black whitespace-nowrap truncate">
                ฟันดาบปกติ
              </div>
              <div className="text-[10px] text-sky-100 font-bold whitespace-nowrap tabular-nums">
                Basic · +25 Gauge
              </div>
            </div>
          </button>

          {/* 2. Purple: Special Skill / Kidō Skill */}
          <button
            type="button"
            disabled={
              animStage !== 'idle' ||
              combat.phase !== 'ACTION_SELECTION' ||
              (activeAlly?.skillCooldown || 0) > 0
            }
            onClick={() => handlePlayerAction('skill')}
            title={activeAlly?.specialSkill?.name || 'Special Skill'}
            className={`min-h-[48px] py-2 px-2.5 rounded-lg border-2 flex items-center justify-center gap-2 transition ${
              (activeAlly?.skillCooldown || 0) === 0
                ? 'border-fuchsia-300/80 bg-gradient-to-b from-purple-500 to-purple-800 hover:brightness-110 active:translate-y-0.5 text-white shadow-[0_4px_12px_rgba(168,85,247,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] cursor-pointer'
                : 'border-slate-700 bg-slate-900 text-slate-500 opacity-50 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-5 h-5 shrink-0 drop-shadow" />
            <div className="text-left leading-tight min-w-0">
              <div className="text-xs sm:text-[13px] font-black whitespace-nowrap truncate">
                {activeAlly?.specialSkill?.name || 'วิถีมาร / สกิล'}
              </div>
              <div className="text-[10px] text-fuchsia-100 font-bold whitespace-nowrap tabular-nums">
                {(activeAlly?.skillCooldown || 0) === 0
                  ? `${Number(activeAlly?.specialSkill?.multiplier || 1.6).toFixed(2)}x${
                      activeAlly?.specialSkill?.kidoEffect === 'BIND_SLOW'
                        ? ' · SPD -30%'
                        : activeAlly?.specialSkill?.kidoEffect === 'ARMOR_SHRED'
                          ? ' · DEF -20%'
                          : ' · Kidō Skill'
                    }`
                  : `คูลดาวน์ ${activeAlly?.skillCooldown}T`}
              </div>
            </div>
          </button>

          {/* 3. Dedicated Slot: Hollow Mask (สวมหน้ากากฮอลโลว์) */}
          {activeAwakeningType === 'HOLLOW_MASK' ? (
            <button
              type="button"
              disabled={
                animStage !== 'idle' ||
                combat.phase !== 'ACTION_SELECTION' ||
                Boolean(activeAlly?.isMasked) ||
                Boolean(activeAlly?.maskUsed)
              }
              onClick={handleEquipHollowMask}
              className={`min-h-[48px] py-2 px-2.5 rounded-lg border-2 flex items-center justify-center gap-2 transition ${
                activeAlly?.isMasked
                  ? 'border-rose-300 ring-2 ring-rose-500/70 bg-gradient-to-b from-rose-700 via-rose-900 to-red-950 text-white shadow-[0_0_24px_rgba(244,63,94,0.85),inset_0_1px_0_rgba(255,255,255,0.45)] cursor-not-allowed'
                  : activeAlly?.maskUsed
                    ? 'border-slate-700 bg-slate-900/90 text-slate-500 opacity-55 cursor-not-allowed'
                    : 'border-rose-300 bg-gradient-to-b from-white via-rose-100 to-rose-600 hover:brightness-105 active:translate-y-0.5 text-[#220710] shadow-[0_0_22px_rgba(244,63,94,0.65),inset_0_2px_0_rgba(255,255,255,0.9)] cursor-pointer'
              }`}
            >
              <HollowMaskIcon className="w-6 h-6 shrink-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]" />
              <div className="text-left leading-tight min-w-0">
                <div className="text-xs sm:text-[13px] font-black whitespace-nowrap truncate">
                  {activeAlly?.isMasked
                    ? 'หน้ากาก (ใช้งานอยู่)'
                    : activeAlly?.maskUsed
                      ? 'หน้ากากหมดโควตา'
                      : 'สวมหน้ากากฮอลโลว์'}
                </div>
                <div className="text-[10px] font-black whitespace-nowrap tabular-nums">
                  {activeAlly?.isMasked
                    ? `${activeAlly.maskTurnsLeft}T · -${activeAlly.awakening?.gaugeBurnOnHit ?? 15} เกจ/ฮิต`
                    : activeAlly?.maskUsed
                      ? 'ใช้ครบโควตาแล้ว'
                      : `Free · ${activeAlly?.awakening?.durationTurns || 2}T · -15 เกจ`}
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              disabled
              title="ตัวละครนี้ไม่มีพลังหน้ากากฮอลโลว์"
              className="min-h-[48px] py-2 px-2.5 rounded-lg border-2 border-slate-700/90 bg-gradient-to-b from-slate-800/90 to-slate-950 text-slate-400 opacity-65 cursor-not-allowed flex items-center justify-center gap-2"
            >
              <HollowMaskIcon className="w-5 h-5 shrink-0 opacity-75 grayscale" />
              <div className="text-left leading-tight min-w-0">
                <div className="text-xs sm:text-[13px] font-black whitespace-nowrap truncate text-slate-300">
                  สวมหน้ากากฮอลโลว์
                </div>
                <div className="text-[10px] font-bold text-slate-400 whitespace-nowrap flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                  <span>ไม่มีหน้ากาก (ล็อก)</span>
                </div>
              </div>
            </button>
          )}

          {/* 4. Dedicated Slot: Bankai Ultimate (สวัสดิกะ / บังไค) */}
          {activeAwakeningType === 'BANKAI' ? (
            <button
              type="button"
              disabled={
                animStage !== 'idle' ||
                combat.phase !== 'ACTION_SELECTION' ||
                (activeAlly?.bankaiTurnsLeft || 0) > 0 ||
                (activeAlly?.bankaiGauge || 0) < 100
              }
              onClick={() => handlePlayerAction('bankai')}
              className={`min-h-[48px] py-2 px-2.5 rounded-lg border-2 flex items-center justify-center gap-2 transition ${
                (activeAlly?.bankaiTurnsLeft || 0) > 0
                  ? 'border-amber-300 ring-2 ring-purple-400/70 bg-gradient-to-b from-purple-700 via-amber-600 to-orange-700 text-white shadow-[0_0_22px_rgba(250,204,21,0.75)] cursor-not-allowed'
                  : (activeAlly?.bankaiGauge || 0) >= 100
                    ? 'border-[#fef08a] bg-gradient-to-b from-amber-300 via-amber-500 to-orange-600 hover:brightness-110 active:translate-y-0.5 text-[#1a0f02] shadow-[0_0_24px_rgba(250,204,21,0.85),inset_0_2px_0_rgba(255,255,255,0.75)] cursor-pointer'
                    : 'border-amber-900/60 bg-slate-900/90 text-slate-400 opacity-65 cursor-not-allowed'
              }`}
            >
              <BankaiDragonIcon className="w-5 h-5 shrink-0 text-amber-300" />
              <div className="text-left leading-tight min-w-0">
                <div className="text-xs sm:text-[13px] font-black whitespace-nowrap truncate">
                  {(activeAlly?.bankaiTurnsLeft || 0) > 0
                    ? `สวัสดิกะ (${activeAlly.bankaiTurnsLeft}T)`
                    : 'สวัสดิกะ / บังไค'}
                </div>
                <div className="text-[10px] font-black whitespace-nowrap tabular-nums">
                  {(activeAlly?.bankaiTurnsLeft || 0) > 0
                    ? `+${Math.round((activeAlly.awakening?.atkBonusPercent ?? 0.35) * 100)}% ATK · +${Math.round((activeAlly.awakening?.spdBonusPercent ?? 0.20) * 100)}% SPD`
                    : (activeAlly?.bankaiGauge || 0) >= 100
                      ? `${Number(activeAlly.awakening?.initialBurstMultiplier || 1.9).toFixed(2)}x · พร้อมใช้!`
                      : `เกจ ${activeAlly?.bankaiGauge || 0}/100%`}
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              disabled
              title="เฉพาะหัวหน้าหน่วยระดับ A ขึ้นไปเท่านั้น"
              className="min-h-[48px] py-2 px-2.5 rounded-lg border-2 border-slate-700/90 bg-gradient-to-b from-slate-800/90 to-slate-950 text-slate-400 opacity-65 cursor-not-allowed flex items-center justify-center gap-2"
            >
              <BankaiDragonIcon className="w-5 h-5 shrink-0 text-amber-500/70" />
              <div className="text-left leading-tight min-w-0">
                <div className="text-xs sm:text-[13px] font-black whitespace-nowrap truncate text-slate-300">
                  สวัสดิกะ / บังไค
                </div>
                <div className="text-[10px] font-bold text-slate-400 whitespace-nowrap flex items-center gap-1">
                  <Lock className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                  <span>ใช้ไม่ได้ (ล็อก)</span>
                </div>
              </div>
            </button>
          )}

          {/* 5. Orange: Tactical Switch (สลับตัวสู้) */}
          <button
            type="button"
            disabled={
              animStage !== 'idle' ||
              combat.phase !== 'ACTION_SELECTION' ||
              combat.playerSwitchTokens <= 0 ||
              livingBenchIndices.length === 0
            }
            onClick={() => {
              if (livingBenchIndices.length === 1) {
                handleTacticalSwitch(livingBenchIndices[0]);
              } else {
                setPendingTargetMode((m) => (m === 'switch' ? null : 'switch'));
              }
            }}
            className={`min-h-[48px] py-2 px-2.5 rounded-lg border-2 flex items-center justify-center gap-2 transition ${
              pendingTargetMode === 'switch'
                ? 'border-white bg-gradient-to-b from-orange-400 to-orange-600 text-slate-950 shadow-[0_0_16px_rgba(249,115,22,0.8)] cursor-pointer'
                : combat.playerSwitchTokens > 0 && livingBenchIndices.length > 0
                  ? 'border-orange-300/80 bg-gradient-to-b from-amber-600 to-orange-800 hover:brightness-110 active:translate-y-0.5 text-white shadow-[0_4px_12px_rgba(234,88,12,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] cursor-pointer'
                  : 'border-slate-700 bg-slate-900 text-slate-500 opacity-45 cursor-not-allowed'
            }`}
          >
            <RefreshCw className="w-5 h-5 shrink-0" />
            <div className="text-left leading-tight min-w-0">
              <div className="text-xs sm:text-[13px] font-black whitespace-nowrap tabular-nums">
                สลับตัวสู้ ({combat.playerSwitchTokens ?? 2}/2)
              </div>
              <div className="text-[10px] text-orange-100 font-bold whitespace-nowrap">
                Switch · เกจคงเดิม
              </div>
            </div>
          </button>

          {/* 6. Teal: Bench Assist (แนวหลังช่วยสู้) */}
          <button
            type="button"
            disabled={
              animStage !== 'idle' ||
              combat.phase !== 'ACTION_SELECTION' ||
              combat.playerAssistCooldown > 0 ||
              livingBenchIndices.length === 0
            }
            onClick={() => {
              if (livingBenchIndices.length === 1) {
                handleBenchAssist(livingBenchIndices[0]);
              } else {
                setPendingTargetMode((m) => (m === 'assist' ? null : 'assist'));
              }
            }}
            className={`min-h-[48px] py-2 px-2.5 rounded-lg border-2 flex items-center justify-center gap-2 transition ${
              pendingTargetMode === 'assist'
                ? 'border-white bg-gradient-to-b from-teal-400 to-emerald-600 text-slate-950 shadow-[0_0_16px_rgba(20,184,166,0.8)] cursor-pointer'
                : combat.playerAssistCooldown === 0 && livingBenchIndices.length > 0
                  ? 'border-teal-300/80 bg-gradient-to-b from-teal-500 to-emerald-800 hover:brightness-110 active:translate-y-0.5 text-white shadow-[0_4px_12px_rgba(16,185,129,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] cursor-pointer'
                  : 'border-slate-700 bg-slate-900 text-slate-500 opacity-45 cursor-not-allowed'
            }`}
          >
            <Shield className="w-5 h-5 shrink-0" />
            <div className="text-left leading-tight min-w-0">
              <div className="text-xs sm:text-[13px] font-black whitespace-nowrap">
                แนวหลังช่วยสู้
              </div>
              <div className="text-[10px] text-teal-100 font-bold whitespace-nowrap tabular-nums">
                {combat.playerAssistCooldown === 0
                  ? 'Bench Assist · ฟรี'
                  : `คูลดาวน์ ${combat.playerAssistCooldown}T`}
              </div>
            </div>
          </button>
        </div>

        {/* Footer Guidance Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-300/95 px-1 pt-0.5 border-t border-white/10">
          <span>
            {activeAwakeningType === 'NONE'
              ? `ระดับ ${activeAllyRank} ไม่สามารถสวมหน้ากากหรือใช้บังไคได้ ใช้ได้เฉพาะวิถีมาร ส่งต่อเกจ +${activeAlly?.relayBonusGauge || 40} เมื่อพ่ายแพ้`
              : activeAwakeningType === 'HOLLOW_MASK'
                ? `ไวเซิร์ด: สวมหน้ากากฮอลโลว์ได้ตั้งแต่เทิร์น 1 (${activeAlly?.awakening?.durationTurns || 2} เทิร์น: +${Math.round((activeAlly?.awakening?.atkBonusPercent ?? 0.45) * 100)}% ATK, เจาะเกราะ 35%, ลดเกจศัตรู -15)`
                : `หัวหน้าหน่วย: เก็บเกจ 100% เพื่อปลดปล่อยสวัสดิกะ (${Number(activeAlly?.awakening?.initialBurstMultiplier || 1.9).toFixed(2)}x Burst + แปลงร่าง ${activeAlly?.awakening?.durationTurns || 3} เทิร์น)`}
          </span>
          <span className="text-amber-200/90 font-semibold">
            ชนะทาง: 🗡️ ฟัน &gt; ⚡ เร็ว &gt; 🔮 วิถีมาร (1.25x) · แนวหลังช่วยสู้ไม่เสียเทิร์น
          </span>
        </div>
      </footer>

      {/* =================================================================== */}
      {/* 4. VICTORY / DEFEAT MODAL                                           */}
      {/* =================================================================== */}
      {(combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') && animStage === 'idle' && (
        <div className="fixed inset-0 z-[200] bg-black/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="relative max-w-lg w-full rounded-xl relay-ornate-plaque p-6 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#120d24] border-2 border-[#facc15] flex items-center justify-center shadow-lg">
              {combat.phase === 'VICTORY' ? (
                <Trophy className="w-8 h-8 text-[#facc15]" />
              ) : (
                <Skull className="w-8 h-8 text-rose-400" />
              )}
            </div>

            <h3 className="text-xl sm:text-2xl font-black text-white">
              {combat.phase === 'VICTORY' ? 'VICTORY · Soul Reapers Triumph!' : 'DEFEAT · Squad Overwhelmed'}
            </h3>

            <p className="text-xs text-slate-300 tabular-nums">
              {encounterLabel} · Completed in {combat.turnNumber} turns
            </p>

            {combat.phase === 'VICTORY' && (
              <div className="p-3 rounded-lg bg-[#0d0919] border border-[#d4af37]/50 flex flex-wrap justify-center gap-4 text-xs font-bold tabular-nums">
                <span className="text-amber-300">
                  +{combat.totalLoot?.soul || 250} $SOUL
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-sky-300">
                  +{combat.totalLoot?.exp || 420} EXP
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetMatch}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Play Again</span>
              </button>

              {onExitWithoutClaim && (
                <button
                  type="button"
                  onClick={onExitWithoutClaim}
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs cursor-pointer"
                >
                  Lobby
                </button>
              )}

              {combat.phase === 'VICTORY' && !combat.isDemo && onAdvanceNextStage && (
                <button
                  type="button"
                  onClick={() => onAdvanceNextStage(combat)}
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-xs shadow-lg cursor-pointer flex items-center gap-1.5"
                >
                  <span>Next Stage</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
