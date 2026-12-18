import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flame,
  Volume2,
  VolumeX,
  Bot,
  LogOut,
  Skull,
  ArrowRight,
  RefreshCw,
  FastForward,
  MapPin,
  Zap,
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
import { ReaperCombatSprite } from './ReaperCombatSprite';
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
 * Piercing Pale-Blue/White Hadō #4: Byakurai Lightning Beam
 * Anchored directly inside the caster's sprite container at the exact fingertip beam centerline (top: 53%)
 * and extending seamlessly across the arena to the enemy's center (calc(48cqw - 45%)).
 */
function ByakuraiLightningBeam({ active, isImpact = false }) {
  if (!active) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: '92%',
        top: '53%',
        width: 'calc(48cqw - 42%)',
        height: isImpact ? '32%' : '28%',
        transform: 'translateY(-50%)',
        zIndex: 44,
      }}
      className="pointer-events-none"
      aria-hidden="true"
    >
      {/* Keep animate-relay-beam on an inner wrapper so its scaleX/scaleY never overrides translateY(-50%) */}
      <div className="w-full h-full origin-left animate-relay-beam">
        <svg
          viewBox="0 0 500 80"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
          style={{
            filter:
              'drop-shadow(0 0 8px rgba(56, 189, 248, 0.95)) drop-shadow(0 0 18px rgba(125, 211, 252, 0.7))',
          }}
        >
          <defs>
            {/* userSpaceOnUse is required because horizontal <line> has 0 bounding-box height */}
            <linearGradient id="byakuraiOuterGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="500" y2="0">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="6%" stopColor="#38bdf8" stopOpacity="0.52" />
              <stop offset="92%" stopColor="#38bdf8" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="byakuraiSheathGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="500" y2="0">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0" />
              <stop offset="5%" stopColor="#7dd3fc" stopOpacity="0.98" />
              <stop offset="96%" stopColor="#bae6fd" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="byakuraiCoreGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="500" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="4%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
            </linearGradient>
            <radialGradient id="byakuraiTipGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="45%" stopColor="#7dd3fc" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Outer pale-blue electric plasma aura */}
          <line
            x1="0"
            y1="40"
            x2="500"
            y2="40"
            stroke="url(#byakuraiOuterGrad)"
            strokeWidth={isImpact ? 38 : 32}
            strokeLinecap="round"
          />
          {/* Crisp sky-blue Byakurai plasma sheath matching sprite beam thickness */}
          <line
            x1="0"
            y1="40"
            x2="500"
            y2="40"
            stroke="url(#byakuraiSheathGrad)"
            strokeWidth={isImpact ? 22 : 19}
            strokeLinecap="round"
          />
          {/* Blinding pure-white piercing core */}
          <line
            x1="0"
            y1="40"
            x2="500"
            y2="40"
            stroke="url(#byakuraiCoreGrad)"
            strokeWidth={isImpact ? 12 : 10.5}
            strokeLinecap="round"
          />
          {/* Tight, realistic high-voltage lightning arcs hugging the laser beam */}
          <polyline
            points="16,40 52,25 94,50 142,23 190,55 242,24 296,54 350,22 406,52 458,26 500,40"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="2.4"
            strokeLinejoin="round"
            opacity="0.95"
          />
          <polyline
            points="24,40 68,54 118,26 168,53 222,24 276,56 332,25 388,54 444,27 500,40"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.0"
            strokeLinejoin="round"
            opacity="0.9"
          />
          {/* Piercing contact flare right at enemy center */}
          <circle cx="496" cy="40" r={isImpact ? 36 : 24} fill="url(#byakuraiTipGlow)" />
        </svg>
      </div>
    </div>
  );
}

/**
 * Braided Golden Bakudō #1: Sai Rope Extension bridging seamlessly from frame 19's golden rope tip straight to the enemy
 */
function BakudoSaiRopeBeam({ active }) {
  if (!active) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: '92%',
        top: '53%',
        width: 'calc(48cqw - 42%)',
        height: '24%',
        transform: 'translateY(-50%)',
        zIndex: 44,
      }}
      className="pointer-events-none"
      aria-hidden="true"
    >
      <div className="w-full h-full origin-left animate-relay-beam">
        <svg
          viewBox="0 0 500 64"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
          style={{
            filter: 'drop-shadow(0 0 8px rgba(250, 204, 21, 0.9))',
          }}
        >
          <defs>
            <linearGradient id="bakudoSaiGoldGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="500" y2="0">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="1" />
              <stop offset="50%" stopColor="#facc15" stopOpacity="1" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="bakudoSaiWhiteGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="500" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#fefce8" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          {/* Crisp dark-amber outline so braided strands never look blurry */}
          <path
            d="M 0 32 Q 35 12, 70 32 T 140 32 T 210 32 T 280 32 T 350 32 T 420 32 T 500 32"
            fill="none"
            stroke="#78350f"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 0 32 Q 35 52, 70 32 T 140 32 T 210 32 T 280 32 T 350 32 T 420 32 T 500 32"
            fill="none"
            stroke="#78350f"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Vibrant golden braided double-helix binding ropes */}
          <path
            d="M 0 32 Q 35 12, 70 32 T 140 32 T 210 32 T 280 32 T 350 32 T 420 32 T 500 32"
            fill="none"
            stroke="url(#bakudoSaiGoldGrad)"
            strokeWidth="6.4"
            strokeLinecap="round"
          />
          <path
            d="M 0 32 Q 35 52, 70 32 T 140 32 T 210 32 T 280 32 T 350 32 T 420 32 T 500 32"
            fill="none"
            stroke="url(#bakudoSaiGoldGrad)"
            strokeWidth="6.4"
            strokeLinecap="round"
          />
          {/* Razor-sharp white-gold inner core */}
          <path
            d="M 0 32 Q 35 12, 70 32 T 140 32 T 210 32 T 280 32 T 350 32 T 420 32 T 500 32"
            fill="none"
            stroke="url(#bakudoSaiWhiteGrad)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M 0 32 Q 35 52, 70 32 T 140 32 T 210 32 T 280 32 T 350 32 T 420 32 T 500 32"
            fill="none"
            stroke="url(#bakudoSaiWhiteGrad)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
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
 * Animated Crimson Hollow Lightning Aura around active Visored fighter (lightning only, no flame backdrop)
 */
function CrimsonHollowAura({ active }) {
  if (!active) return null;
  return (
    <div
      className="absolute -inset-6 sm:-inset-8 pointer-events-none z-10 flex items-center justify-center"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 220 220"
        className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(239,68,68,0.95)]"
      >
        {/* Primary crackling red lightning arcs surging around the fighter */}
        <g className="animate-hollow-lightning">
          <path
            d="M 78 134 L 54 114 L 62 102 L 32 78 L 42 70 L 20 46"
            fill="none"
            stroke="#ef4444"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 78 134 L 54 114 L 62 102 L 32 78 L 42 70 L 20 46"
            fill="none"
            stroke="#fecdd3"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 142 130 L 166 108 L 158 96 L 188 74 L 178 66 L 200 44"
            fill="none"
            stroke="#ef4444"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 142 130 L 166 108 L 158 96 L 188 74 L 178 66 L 200 44"
            fill="none"
            stroke="#fecdd3"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Secondary staggered crimson lightning bolts */}
        <g className="animate-hollow-lightning" style={{ animationDelay: '0.45s' }}>
          <path
            d="M 68 164 L 40 152 L 48 140 L 20 126"
            fill="none"
            stroke="#f43f5e"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 68 164 L 40 152 L 48 140 L 20 126"
            fill="none"
            stroke="#ffe4e6"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 152 162 L 180 148 L 172 136 L 202 120"
            fill="none"
            stroke="#f43f5e"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 152 162 L 180 148 L 172 136 L 202 120"
            fill="none"
            stroke="#ffe4e6"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 96 58 L 106 38 L 98 28 L 114 10"
            fill="none"
            stroke="#ef4444"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 96 58 L 106 38 L 98 28 L 114 10"
            fill="none"
            stroke="#fecdd3"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Rank A - Captain #1: Bankai Combined Ranged Blast VFX (24-Frame Hand-Drawn Anime HD Sprites)
 * - F05-06: Soft swirling purple spiritual aura glow around Captain #1 & Armored Void Samurai
 * - F07-09: Hand-drawn anime purple-white lightning Spirit Orb condensing above the Void Samurai's helmet
 * - F10-18: Hand-drawn anime Void-Flame & Lightning Blast Beam anchored directly at Captain #1's katana & Void Samurai's palm,
 *           progressively shooting across the dojo (F10-12) and roaring into the enemy (F13-18)
 * - F19-21: Smooth dissipation & afterglow fade
 */
function BankaiCombinedRangedBlastVfx({ step }) {
  if (!step || step < 5 || step > 21) return null;

  const isSwirl = step >= 5 && step <= 6;
  const isOverheadOrb = step >= 7 && step <= 9;
  const isBeamActive = step >= 10 && step <= 18;
  const isBeamFade = step >= 19 && step <= 21;

  const orbScale = step === 7 ? 0.72 : step === 8 ? 1.06 : 0.88;
  const orbRotate = step === 7 ? -12 : step === 8 ? 14 : 38;

  // Progressive left-to-right beam launch across F10 -> F11 -> F12, then full roaring torrent F13..F18
  const beamClipRightPct = step === 10 ? 58 : step === 11 ? 26 : 0;
  const isClimax = step >= 15 && step <= 18;
  const beamScaleY =
    step === 10
      ? 0.78
      : step === 11
        ? 0.9
        : step === 12
          ? 0.98
          : isClimax
            ? step % 2 === 0
              ? 1.12
              : 1.04
            : step % 2 === 0
              ? 1.02
              : 0.95;
  // Subtle vertical flip on alternate surge frames makes the hand-drawn flame ribbons & lightning roar organically
  const beamFlipY = step >= 13 && step <= 18 && step % 2 === 1 ? -1 : 1;
  const fadeOpacity = step === 19 ? 0.52 : step === 20 ? 0.26 : 0.1;

  return (
    <div className="absolute inset-0 pointer-events-none z-[44] overflow-visible" aria-hidden="true">
      {/* F05-06: Soft Purple Spiritual Charge Glow around Captain #1 & Void Samurai */}
      {isSwirl && (
        <div
          style={{
            position: 'absolute',
            left: '26%',
            top: '52%',
            transform: `translate(-50%, -50%) scale(${step === 5 ? 0.85 : 1.08})`,
            transition: 'transform 120ms ease-out',
            background:
              'radial-gradient(circle, rgba(232,121,249,0.42) 0%, rgba(147,51,234,0.28) 46%, transparent 74%)',
            mixBlendMode: 'screen',
          }}
          className="w-48 h-48 sm:w-64 sm:h-64 rounded-full"
        />
      )}

      {/* F07-09: Hand-Drawn Anime Overhead Purple Lightning Spirit Orb above Void Samurai */}
      {isOverheadOrb && (
        <div
          style={{
            position: 'absolute',
            left: '26%',
            top: '23%',
            transform: `translate(-50%, -50%) scale(${orbScale}) rotate(${orbRotate}deg)`,
            transition: 'transform 115ms ease-out',
            mixBlendMode: 'screen',
          }}
          className="w-32 h-32 sm:w-44 sm:h-44"
        >
          <img
            src="/sprites/vfx/bankai_overhead_orb_vfx.png"
            alt=""
            draggable={false}
            className="w-full h-full object-contain select-none"
            style={{
              filter: 'contrast(1.08) saturate(1.18) drop-shadow(0 0 18px rgba(192,132,252,0.85))',
            }}
          />
        </div>
      )}

      {/* F10-21: Hand-Drawn Anime Void-Flame & Lightning Blast Beam anchored directly to Captain #1's katana */}
      {(isBeamActive || isBeamFade) && (
        <div
          style={{
            position: 'absolute',
            left: '24.5%',
            width: '56.5%',
            top: '53.5%',
            height: '210px',
            transform: `translateY(-50%) scaleY(${isBeamFade ? 0.72 : beamScaleY * beamFlipY})`,
            opacity: isBeamFade ? fadeOpacity : 1,
            clipPath: isBeamActive ? `inset(0 ${beamClipRightPct}% 0 0)` : 'inset(0 0 0 0)',
            transition: isBeamFade
              ? 'opacity 140ms ease-out, transform 140ms ease-out'
              : 'clip-path 90ms ease-out, transform 90ms ease-out',
            mixBlendMode: 'screen',
          }}
        >
          <img
            src="/sprites/vfx/bankai_ranged_beam_vfx.png"
            alt=""
            draggable={false}
            className="w-full h-full object-fill select-none"
            style={{
              filter: isClimax
                ? 'brightness(1.14) contrast(1.1) saturate(1.22) drop-shadow(0 0 22px rgba(192,132,252,0.92))'
                : 'brightness(1.04) contrast(1.06) saturate(1.12) drop-shadow(0 0 14px rgba(168,85,247,0.82))',
            }}
          />
        </div>
      )}
    </div>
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

const BIND_SHATTER_SHARDS = [
  { d: 'M 44 58 L 58 48 L 64 62 L 50 68 Z', tx: '-28px', ty: '-22px', rot: '-35deg' },
  { d: 'M 134 52 L 150 60 L 142 74 L 128 66 Z', tx: '30px', ty: '-20px', rot: '38deg' },
  { d: 'M 32 104 L 46 96 L 52 114 L 36 118 Z', tx: '-34px', ty: '6px', rot: '-42deg' },
  { d: 'M 146 98 L 162 106 L 154 122 L 140 112 Z', tx: '34px', ty: '10px', rot: '44deg' },
  { d: 'M 52 142 L 68 136 L 72 152 L 56 156 Z', tx: '-22px', ty: '24px', rot: '-28deg' },
  { d: 'M 122 140 L 138 146 L 130 160 L 116 152 Z', tx: '24px', ty: '24px', rot: '30deg' },
  { d: 'M 86 34 L 102 30 L 108 44 L 90 46 Z', tx: '2px', ty: '-32px', rot: '24deg' },
  { d: 'M 84 152 L 100 148 L 104 162 L 88 164 Z', tx: '-4px', ty: '28px', rot: '-22deg' },
];

const BIND_DISSOLVE_SPARKLES = [
  { cx: 48, cy: 132, r: 3.2, delay: '0s' },
  { cx: 144, cy: 126, r: 3.0, delay: '0.05s' },
  { cx: 68, cy: 76, r: 2.6, delay: '0.08s' },
  { cx: 130, cy: 70, r: 3.2, delay: '0.03s' },
  { cx: 98, cy: 52, r: 2.8, delay: '0.1s' },
  { cx: 82, cy: 156, r: 2.5, delay: '0.06s' },
  { cx: 118, cy: 150, r: 3.0, delay: '0.12s' },
  { cx: 56, cy: 102, r: 2.4, delay: '0.04s' },
  { cx: 140, cy: 96, r: 2.6, delay: '0.09s' },
];

/**
 * 5-Phase Golden Bakudō Confinement Overlay (1 Turn Lock -> Crack -> Shatter -> Dissolve):
 * - impact    : Phase 1 — Floor sparks + slamming 6 golden light rods + chain snap
 * - confined  : Phase 2 — Full 1-turn golden dome + floor magic seal + overhead halo + 6 rods + chains + kanji glyphs
 * - cracking  : Phase 3 — Spiderweb golden fractures across the dome + flickering rods & loosening chains
 * - shattering: Phase 4 — Dome shatters into drifting golden shards + snapping chain links + shrinking rods
 * - dissolving: Phase 5 — Swirling golden dissolution ribbons + rising sparkles fading away
 */
function RikujokoroEnemyBindOverlay({ phase = 'idle' }) {
  if (!phase || phase === 'idle') return null;

  const isImpact = phase === 'impact';
  const isConfined = phase === 'confined';
  const isCracking = phase === 'cracking';
  const isShattering = phase === 'shattering';
  const isDissolving = phase === 'dissolving';

  return (
    <div
      className="absolute -inset-6 sm:-inset-8 pointer-events-none z-35 flex items-center justify-center"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full overflow-visible"
        style={{
          filter: isDissolving
            ? 'drop-shadow(0 0 10px rgba(250,204,21,0.75))'
            : 'drop-shadow(0 0 14px rgba(250,204,21,0.95))',
        }}
      >
        <defs>
          <radialGradient id="bindDomeGrad" cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.12" />
            <stop offset="68%" stopColor="#facc15" stopOpacity="0.22" />
            <stop offset="92%" stopColor="#fde047" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.15" />
          </radialGradient>
          <radialGradient id="bindCenterFlash" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#fef08a" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Floor Magic Seal Ring (Phases 1, 2, 3) */}
        {(isImpact || isConfined || isCracking) && (
          <g opacity={isCracking ? 0.68 : 0.95}>
            <ellipse
              cx="100"
              cy="176"
              rx="66"
              ry="16"
              fill="rgba(250, 204, 21, 0.16)"
              stroke="#fde047"
              strokeWidth="2.4"
            />
            <ellipse
              cx="100"
              cy="176"
              rx="50"
              ry="11"
              fill="none"
              stroke="#fef08a"
              strokeWidth="1.5"
              strokeDasharray="8 5"
            />
            <polygon
              points="100,162 146,176 100,190 54,176"
              fill="none"
              stroke="#facc15"
              strokeWidth="1.4"
              opacity="0.85"
            />
          </g>
        )}

        {/* PHASE 1: BINDING IMPACT — Floor spark bursts + bright intersection flash */}
        {isImpact && (
          <g className="animate-bind-slam">
            <path
              d="M 42 178 L 24 162 M 48 178 L 36 154 M 158 178 L 176 162 M 152 178 L 164 154 M 100 176 L 100 18"
              fill="none"
              stroke="#fef08a"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="100" cy="98" r="34" fill="url(#bindCenterFlash)" />
          </g>
        )}

        {/* PHASE 2 & 3: Translucent Golden Confinement Dome + Overhead Halo + Seal Kanji */}
        {(isConfined || isCracking) && (
          <g className={isCracking ? 'animate-bind-crack' : 'animate-bind-dome'}>
            {/* Overhead Halo Seal Ring */}
            <ellipse
              cx="100"
              cy="20"
              rx="32"
              ry="7.5"
              fill="rgba(250, 204, 21, 0.18)"
              stroke="#fde047"
              strokeWidth="2"
              strokeDasharray="6 3"
            />
            {/* Translucent Golden Sphere Dome */}
            <circle
              cx="100"
              cy="102"
              r="72"
              fill="url(#bindDomeGrad)"
              stroke="#fde047"
              strokeWidth={isCracking ? '2.2' : '2.8'}
              strokeDasharray={isCracking ? '14 6' : undefined}
            />
            {/* Diagonal Golden Binding Chains */}
            <path
              d="M 40 64 Q 100 104, 160 138 M 160 64 Q 100 104, 40 138"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="5.5"
              strokeDasharray="7 5"
              strokeLinecap="round"
            />
            <path
              d="M 40 64 Q 100 104, 160 138 M 160 64 Q 100 104, 40 138"
              fill="none"
              stroke="#fef08a"
              strokeWidth="2.2"
              strokeDasharray="7 5"
              strokeLinecap="round"
            />
            {/* Floating Seal Kanji Glyphs (縛 / 封 / 禁) */}
            <text x="36" y="76" fill="#fef08a" fontSize="11" fontWeight="900" opacity="0.92">縛</text>
            <text x="152" y="76" fill="#fef08a" fontSize="11" fontWeight="900" opacity="0.92">封</text>
            <text x="38" y="138" fill="#fde047" fontSize="11" fontWeight="900" opacity="0.9">禁</text>
            <text x="150" y="138" fill="#fde047" fontSize="11" fontWeight="900" opacity="0.9">封</text>
          </g>
        )}

        {/* 6 Blazing Golden Light Rods (Phases 1, 2, 3, and breaking in Phase 4) */}
        {(isImpact || isConfined || isCracking || isShattering) && (
          <g
            className={isImpact ? 'animate-bind-slam' : isCracking ? 'animate-bind-crack' : ''}
            opacity={isShattering ? 0.72 : isCracking ? 0.86 : 1}
          >
            {(isShattering
              ? [
                  'M 42 48 L 158 152',
                  'M 42 152 L 158 48',
                  'M 34 100 L 166 100',
                ]
              : [
                  'M 28 46 L 172 150',
                  'M 28 150 L 172 46',
                  'M 18 100 L 182 100',
                  'M 52 24 L 148 172',
                  'M 148 24 L 52 172',
                  'M 100 16 L 100 180',
                ]
            ).map((d, idx) => (
              <g key={idx}>
                <path
                  d={d}
                  stroke="rgba(245, 158, 11, 0.55)"
                  strokeWidth={isShattering ? '7' : '9.5'}
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  stroke="#fef08a"
                  strokeWidth={isShattering ? '3.5' : '4.8'}
                  strokeLinecap="round"
                />
                <path
                  d={d}
                  stroke="#ffffff"
                  strokeWidth={isShattering ? '1.2' : '1.8'}
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        )}

        {/* PHASE 3: FRACTURING / CRACKING — Spiderweb golden cracks across the barrier dome */}
        {isCracking && (
          <g className="animate-bind-crack">
            <path
              d="M 100 32 L 94 52 L 108 66 L 96 86 M 156 68 L 136 78 L 128 96 L 112 100 M 44 74 L 64 82 L 72 98 L 88 104 M 56 144 L 74 130 L 82 114 M 148 142 L 128 132 L 118 114"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 100 32 L 94 52 L 108 66 L 96 86 M 156 68 L 136 78 L 128 96 L 112 100 M 44 74 L 64 82 L 72 98 L 88 104 M 56 144 L 74 130 L 82 114 M 148 142 L 128 132 L 118 114"
              fill="none"
              stroke="#fde047"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.55"
            />
          </g>
        )}

        {/* PHASE 4: SHATTERING / BREAKING — Drifting polygonal golden barrier shards & snapping links */}
        {isShattering && (
          <g>
            {BIND_SHATTER_SHARDS.map((shard, idx) => (
              <path
                key={idx}
                d={shard.d}
                fill="rgba(253, 224, 71, 0.72)"
                stroke="#ffffff"
                strokeWidth="1.6"
                className="animate-bind-shard"
                style={{
                  '--tx': shard.tx,
                  '--ty': shard.ty,
                  '--rot': shard.rot,
                }}
              />
            ))}
            <circle cx="100" cy="100" r="32" fill="url(#bindCenterFlash)" opacity="0.6" />
          </g>
        )}

        {/* PHASE 5: SHIMMERING DISSOLUTION -> DISPERSAL / UNBOUND */}
        {isDissolving && (
          <g>
            <g className="animate-bind-ribbon">
              <ellipse
                cx="100"
                cy="92"
                rx="62"
                ry="20"
                fill="none"
                stroke="#fef08a"
                strokeWidth="2.8"
                strokeDasharray="48 26"
                transform="rotate(-18 100 92)"
              />
              <ellipse
                cx="100"
                cy="128"
                rx="54"
                ry="16"
                fill="none"
                stroke="#fde047"
                strokeWidth="2.4"
                strokeDasharray="40 22"
                transform="rotate(14 100 128)"
              />
            </g>
            {BIND_DISSOLVE_SPARKLES.map((sp, idx) => (
              <circle
                key={idx}
                cx={sp.cx}
                cy={sp.cy}
                r={sp.r}
                fill="#fef9c3"
                className="animate-bind-sparkle"
                style={{ animationDelay: sp.delay }}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * White-and-Crimson Visored Hollow Mask Pixel Sprite Overlay (Fallback for non-Reaper units)
 */
function HollowMaskSpriteOverlay({ active, halfMask = false, shardProgress = 1 }) {
  if (!active) return null;
  const clipPct = halfMask ? 54 : 100;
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
      <div
        className="w-full h-full"
        style={{
          clipPath: halfMask ? `inset(0 0 0 ${100 - clipPct}%)` : undefined,
          opacity: halfMask ? 0.55 + 0.45 * shardProgress : 1,
        }}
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
    </div>
  );
}

/**
 * Fallback Hand-on-Face Grab + Half-Mask Shards SVG Overlay (for Captains / non-Reaper Visored fighters)
 */
function FallbackMaskTransformOverlay({ step, shardProgress = 0 }) {
  if (step !== 1 && step !== 2) return null;
  const p = Math.max(0, Math.min(1, shardProgress));
  return (
    <div
      style={{
        left: '50%',
        top: '36%',
        width: '48%',
        height: '48%',
        transform: 'translate(-50%, -50%)',
        zIndex: 38,
      }}
      className="absolute pointer-events-none select-none"
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
        {step === 2 && (
          <g
            className="animate-hollow-lightning"
            style={{
              opacity: 0.5 + 0.5 * p,
              filter: 'drop-shadow(0 0 5px rgba(225,29,72,0.95))',
            }}
          >
            <path
              d="M34 18 L46 11 L43 6 L54 2 M36 28 L49 24 L46 19 L58 15"
              fill="none"
              stroke="#f43f5e"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M34 18 L46 11 L43 6 L54 2 M36 28 L49 24 L46 19 L58 15"
              fill="none"
              stroke="#090208"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
        {/* Raised Shinigami sleeve & clutching hand */}
        <path
          d="M28 54 L22 40 L33 34 L38 48 Z"
          fill="#181424"
          stroke="#09060e"
          strokeWidth="2"
        />
        <path
          d="M31 36 L29 24 L37 22 L42 30 L37 37 Z"
          fill="#f2c6af"
          stroke="#1a0e16"
          strokeWidth="1.5"
        />
        <path
          d="M30 24 L27 14 M33 23 L32 11 M36 23 L38 12 M39 25 L44 16"
          stroke="#1a0e16"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M30 24 L27 14 M33 23 L32 11 M36 23 L38 12 M39 25 L44 16"
          stroke="#f2c6af"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * Clean Dragon-Free Hadō / Kidō Energy Starburst & Lightning Impact FX
 */
function HadoKidoImpactBurst({ active, variant = 'hado' }) {
  if (!active) return null;
  const isHollow = variant === 'hollow';
  const isBind = variant === 'bind';
  const isByakurai = variant === 'byakurai';
  const outerGlow = isHollow
    ? 'rgba(225,29,72,0.55)'
    : isBind
      ? 'rgba(245,158,11,0.52)'
      : isByakurai
        ? 'rgba(56,189,248,0.68)'
        : 'rgba(168,85,247,0.55)';
  const boltStroke = isHollow
    ? '#fb7185'
    : isBind
      ? '#fde047'
      : isByakurai
        ? '#7dd3fc'
        : '#67e8f9';
  const coreRing = isHollow
    ? '#f43f5e'
    : isBind
      ? '#facc15'
      : isByakurai
        ? '#38bdf8'
        : '#c084fc';

  if (isByakurai) {
    return (
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none z-40"
        aria-hidden="true"
      >
        {/* Rapidly expanding pale-blue electric shockwave */}
        <div
          className="w-48 h-48 sm:w-64 sm:h-64 rounded-full animate-ping"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(125,211,252,0.72) 38%, rgba(14,165,233,0.28) 65%, transparent 78%)',
            animationDuration: '0.42s',
          }}
        />
        {/* Secondary electric blast halo */}
        <div
          className="absolute w-40 h-40 sm:w-52 sm:h-52 rounded-full animate-pulse"
          style={{
            background:
              'radial-gradient(circle, rgba(224,242,254,0.85) 0%, rgba(56,189,248,0.52) 48%, transparent 75%)',
          }}
        />
        <svg
          viewBox="0 0 200 200"
          className="absolute w-52 h-52 sm:w-64 sm:h-64 overflow-visible"
          style={{
            filter: 'drop-shadow(0 0 18px rgba(56,189,248,0.98))',
          }}
        >
          {/* Outer crackling explosion ring */}
          <circle
            cx="100"
            cy="100"
            r="64"
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="3.5"
            strokeDasharray="16 8"
            opacity="0.9"
          />
          <circle
            cx="100"
            cy="100"
            r="40"
            fill="rgba(125,211,252,0.45)"
            stroke="#e0f2fe"
            strokeWidth="2.5"
          />
          {/* 8-point pale-blue explosion starburst */}
          <polygon
            points="100,6 116,76 194,100 116,124 100,194 84,124 6,100 84,76"
            fill="#38bdf8"
            opacity="0.92"
          />
          {/* Diagonal secondary burst spikes */}
          <polygon
            points="34,34 94,82 166,34 118,94 166,166 106,118 34,166 82,106"
            fill="#bae6fd"
            opacity="0.88"
          />
          {/* Blinding white-hot core */}
          <polygon
            points="100,32 111,86 168,100 111,114 100,168 89,114 32,100 89,86"
            fill="#ffffff"
          />
          {/* Jagged crackling lightning bolts radiating outward */}
          <path
            d="M 100 100 L 54 44 L 68 32 L 32 14 M 100 100 L 148 42 L 136 28 L 170 12 M 100 100 L 52 154 L 36 144 L 18 178 M 100 100 L 152 152 L 166 140 L 186 176 M 100 100 L 162 94 L 178 108 L 196 96 M 100 100 L 38 106 L 22 92 L 6 104"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Flying electric sparks */}
          <circle cx="42" cy="58" r="4" fill="#ffffff" />
          <circle cx="160" cy="64" r="3.5" fill="#7dd3fc" />
          <circle cx="56" cy="148" r="3.5" fill="#bae6fd" />
          <circle cx="156" cy="144" r="4" fill="#ffffff" />
          <circle cx="102" cy="24" r="3" fill="#ffffff" />
          <circle cx="96" cy="176" r="3.5" fill="#7dd3fc" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none z-40"
      aria-hidden="true"
    >
      <div
        className="w-40 h-40 sm:w-52 sm:h-52 rounded-full animate-ping"
        style={{
          background: `radial-gradient(circle, ${outerGlow} 0%, transparent 70%)`,
          animationDuration: '0.45s',
        }}
      />
      <svg
        viewBox="0 0 180 180"
        className="absolute w-44 h-44 sm:w-56 sm:h-56 overflow-visible"
        style={{ filter: `drop-shadow(0 0 16px ${coreRing})` }}
      >
        <circle
          cx="90"
          cy="90"
          r="46"
          fill="none"
          stroke={coreRing}
          strokeWidth="3.5"
          strokeDasharray="12 6"
        />
        <circle cx="90" cy="90" r="24" fill={outerGlow} />
        <polygon
          points="90,14 103,72 166,90 103,108 90,166 77,108 14,90 77,72"
          fill={boltStroke}
          opacity="0.92"
        />
        <polygon
          points="90,34 99,79 146,90 99,101 90,146 81,101 34,90 81,79"
          fill="#ffffff"
        />
        <path
          d="M 90 90 L 42 36 L 56 26 M 90 90 L 142 38 L 154 54 M 90 90 L 36 138 L 26 122 M 90 90 L 144 142 L 130 156"
          fill="none"
          stroke={boltStroke}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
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
  const [maskTransformStep, setMaskTransformStep] = useState(null); // null | 1 | 2 | 3
  const [maskShardProgress, setMaskShardProgress] = useState(0);
  const [enemyBindBreakPhase, setEnemyBindBreakPhase] = useState('idle'); // 'idle' | 'cracking' | 'shattering' | 'dissolving'
  const [allyRelayPhase, setAllyRelayPhase] = useState('idle'); // 'idle' | 'kneel' | 'leap_out' | 'leap_in'
  const [hollowComboStep, setHollowComboStep] = useState(null); // null | 1 | 2 | 3 | 4 | 5 | 6
  const [captainBasicStep, setCaptainBasicStep] = useState(null); // null | 1..24 (24-step Captain Basic Combo)
  const [captainShikaiStep, setCaptainShikaiStep] = useState(null); // null | 1..30 (Captain #1 Shikai 5-Hit Combo)
  const [captainBankaiAttackStep, setCaptainBankaiAttackStep] = useState(null); // null | 1..24 (Captain #1 Bankai Mode Attack)
  const [captainBankaiEndStep, setCaptainBankaiEndStep] = useState(null); // null | 1..24 (Captain #1 Bankai End Spirit Fade-Out)
  const [captainMask24Step, setCaptainMask24Step] = useState(null); // null | 1..24 (Captain #1 Native HD Hollow Mask Release)
  const [captainMaskEnd24Step, setCaptainMaskEnd24Step] = useState(null); // null | 1..24 (Captain #1 Hollow Mask Shatter / Expiration)
  const [captainMaskAttack24Step, setCaptainMaskAttack24Step] = useState(null); // null | 1..24 (Captain #1 Hollow Mask Sword Attack)
  const [captainMaskCero24Step, setCaptainMaskCero24Step] = useState(null); // null | 1..24 (Captain #1 Hollow Mask Black-Red Cero Blast)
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
  const maskAnimRafRef = useRef(null);
  const maskHitSeqRef = useRef(0);

  const clearAllTimers = useCallback(() => {
    for (const t of timersRef.current) {
      clearTimeout(t);
    }
    timersRef.current = [];
    if (maskAnimRafRef.current !== null) {
      cancelAnimationFrame(maskAnimRafRef.current);
      maskAnimRafRef.current = null;
    }
  }, []);

  const handleResetMatch = () => {
    clearAllTimers();
    autoSettledRef.current = false;
    setAnimStage('idle');
    setActiveAnim(null);
    setActorMotion(null);
    setBankaiStepOverride(null);
    setMaskTransformStep(null);
    setMaskShardProgress(0);
    setEnemyBindBreakPhase('idle');
    setAllyRelayPhase('idle');
    setHollowComboStep(null);
    setCaptainBasicStep(null);
    setCaptainShikaiStep(null);
    setCaptainBankaiAttackStep(null);
    setCaptainBankaiEndStep(null);
    setCaptainMask24Step(null);
    setCaptainMaskEnd24Step(null);
    setCaptainMaskAttack24Step(null);
    setCaptainMaskCero24Step(null);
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
  const canUseActiveHollowMask =
    activeAwakeningType === 'HOLLOW_MASK' ||
    Boolean(activeAlly?.hasHollowMask) ||
    Boolean(activeAlly?.equippedMask);
  const activeAllyImg = String(activeAlly?.image || '');
  const activeAllyFaction =
    activeAlly?.faction === 'arrancar' || activeAlly?.isArrancar || /arrancar_\d+/i.test(activeAllyImg)
      ? 'arrancar'
      : activeAlly?.faction === 'captain' || /captain_\d+/i.test(activeAllyImg)
        ? 'captain'
        : 'reaper';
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
      const isStunnedSkip = ev.actionType === 'stunned';
      const isHollowMeleeCombo =
        !isBankai && !isStunnedSkip && !ev.isEnemy && ev.actionType === 'basic' && Boolean(ev.usedHollowMask);
      const isBasicMelee = !isBankai && !isStunnedSkip && ev.actionType === 'basic' && !ev.usedHollowMask;
      const isByakurai =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'skill' &&
        !ev.usedHollowMask &&
        /เบียคุไร|byakurai|วิถีทำลายที่\s*4/i.test(String(ev.skillName || ''));
      const isBakudo1 =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'skill' &&
        !ev.usedHollowMask &&
        /วิถีพันธนาการที่\s*1(?![0-9])|bakudo\s*#?1(?![0-9])|:\s*ไซ\b/i.test(String(ev.skillName || ''));
      const isKaidoHeal =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'skill' &&
        !ev.usedHollowMask &&
        (/วิถีรักษา|ไคโด|kaido/i.test(String(ev.skillName || '')) ||
          ev.kidoEffectApplied === 'BARRIER_SHIELD');
      const isAllyCaptainUnit = Boolean(
        activeAlly &&
          (activeAlly.faction === 'captain' ||
            String(activeAlly.id || '').includes('captain') ||
            /captain_\d+/i.test(String(activeAlly.image || '')) ||
            getCaptainId(activeAlly) !== null)
      );
      const activeCaptainId = getCaptainId(activeAlly);
      const isCaptainOneBankai = !ev.isEnemy && isBankai && (activeCaptainId === 1 || activeCaptainId === 2);
      const isCaptainOneBankaiAttack =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'basic' &&
        isAllyCaptainUnit &&
        (activeCaptainId === 1 || activeCaptainId === 2) &&
        Number(activeAlly?.bankaiTurnsLeft || 0) > 0;
      const isCaptainOneMaskCero =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'basic' &&
        isAllyCaptainUnit &&
        activeCaptainId === 1 &&
        !isCaptainOneBankaiAttack &&
        Boolean(ev.usedHollowMask || (activeAlly?.isMasked && Number(activeAlly?.maskTurnsLeft || 0) > 0));
      const isCaptainOneMaskAttack =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'skill' &&
        isAllyCaptainUnit &&
        activeCaptainId === 1 &&
        Boolean(ev.usedHollowMask || (activeAlly?.isMasked && Number(activeAlly?.maskTurnsLeft || 0) > 0));
      const isCaptainOneShikai =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'skill' &&
        (activeCaptainId === 1 || activeCaptainId === 2) &&
        !isCaptainOneMaskAttack;
      const isCaptainBasicCombo =
        !isBankai &&
        !isStunnedSkip &&
        !ev.isEnemy &&
        ev.actionType === 'basic' &&
        isAllyCaptainUnit &&
        !isCaptainOneBankaiAttack &&
        !isCaptainOneMaskCero;

      const tMove = Math.round(
        (isStunnedSkip
          ? 100
          : isCaptainOneBankai
            ? 450
            : isCaptainOneBankaiAttack
              ? 450
              : isBankai
                ? 280
                : isCaptainOneShikai
                  ? 210
                  : isCaptainOneMaskCero
                    ? 630
                    : isCaptainOneMaskAttack
                      ? 525
                      : isCaptainBasicCombo
                        ? 560
                        : isHollowMeleeCombo
                          ? 420
                          : isKaidoHeal
                            ? 260
                            : isByakurai || isBakudo1
                              ? 240
                              : isBasicMelee
                                ? 240
                                : 180) * speedFactor
      );
      const tVfx = Math.round(
        (isStunnedSkip
          ? 180
          : isCaptainOneBankai
            ? 450
            : isCaptainOneBankaiAttack
              ? 450
              : isBankai
                ? 360
                : isCaptainOneShikai
                  ? 1120
                  : isCaptainOneMaskCero
                    ? 350
                    : isCaptainOneMaskAttack
                      ? 525
                      : isCaptainBasicCombo
                        ? 420
                        : isHollowMeleeCombo
                          ? 420
                          : isKaidoHeal
                            ? 280
                            : isByakurai || isBakudo1
                              ? 250
                              : isBasicMelee
                                ? 240
                                : 180) * speedFactor
      );
      const tImpact = Math.round(
        (isStunnedSkip
          ? 340
          : isCaptainOneBankai
            ? 600
            : isCaptainOneBankaiAttack
              ? 450
              : isBankai
                ? 520
                : isCaptainOneShikai
                  ? 560
                  : isCaptainOneMaskCero
                    ? 300
                    : isCaptainOneMaskAttack
                      ? 375
                      : isCaptainBasicCombo
                        ? 350
                        : isHollowMeleeCombo
                          ? 340
                          : isKaidoHeal
                            ? 260
                            : isByakurai || isBakudo1
                              ? 280
                              : isBasicMelee
                                ? 220
                                : 220) * speedFactor
      );
      const tReturn = Math.round(
        (isStunnedSkip
          ? 100
          : isCaptainOneBankai
            ? 300
            : isCaptainOneBankaiAttack
              ? 450
              : isCaptainOneShikai
                ? 210
                : isCaptainOneMaskCero
                  ? 420
                  : isCaptainOneMaskAttack
                    ? 375
                    : isCaptainBasicCombo
                      ? 350
                      : isHollowMeleeCombo
                        ? 240
                        : isByakurai || isBakudo1 || isKaidoHeal
                          ? 150
                          : isBasicMelee
                            ? 190
                            : 160) * speedFactor
      );
      const eventTotal = tMove + tVfx + tImpact + tReturn;

      const baseDelay = cumulativeDelay;
      cumulativeDelay += eventTotal;

      // 1. Move / Wind-up (skipped if bound & unable to move)
      const timer1 = setTimeout(() => {
        setActiveAnim(ev);
        if (isStunnedSkip) {
          setActorMotion(null);
          setAnimStage('vfx');
          setArenaCallout(
            `${ev.isEnemy ? activeEnemy?.name || 'ศัตรู' : activeAlly?.name || 'ตัวละคร'} ถูกพันธนาการ! ขยับและโจมตีไม่ได้!`
          );
          return;
        }
        setActorMotion({
          isEnemy: ev.isEnemy,
          mode: isBankai
            ? 'bankai'
            : (isCaptainOneBankaiAttack && activeCaptainId === 1) ||
                isCaptainOneMaskCero ||
                isCaptainOneMaskAttack ||
                ev.actionType === 'skill'
              ? 'ranged'
              : 'melee',
        });
        setAnimStage('move');
        playCombatSfx('dash', muted);

        if (isCaptainOneBankaiAttack) {
          // FRAMES 01..06: Bankai Combined Ranged Blast — Swirling Purple Spiritual Charge
          setCaptainBankaiAttackStep(1);
          playCombatSfx('kido', muted);
          setArenaCallout('โจมตี (บังไค) · รวบรวมแรงดันวิญญาณอสุรา!');
          for (let step = 2; step <= 6; step++) {
            const delay = Math.round((tMove * (step - 1)) / 6);
            const tId = setTimeout(() => {
              setCaptainBankaiAttackStep(step);
              if (step === 5) playCombatSfx('kido', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneMaskCero) {
          // FRAMES 01..09: Dual-Blade Cross Charge -> Crimson-Black X-Slash Unleashed!
          setCaptainMaskCero24Step(1);
          playCombatSfx('kido', muted);
          setArenaCallout('ดาบคู่ฮอลโลว์ · กากบาทจันทร์เสี้ยวสีชาด!');
          for (let step = 2; step <= 9; step++) {
            const delay = Math.round((tMove * (step - 1)) / 9);
            const tId = setTimeout(() => {
              setCaptainMaskCero24Step(step);
              if (step === 4) playCombatSfx('kido', muted);
              if (step === 8) playCombatSfx('slash', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneShikai) {
          // FRAMES 01..03: Release & Charge -> Shunpo Flash Dash close to enemy!
          setCaptainShikaiStep(1);
          playCombatSfx('kido', muted);
          setArenaCallout('ชิไค: ห้าประกายทลายสูญ — เบียคุเระซัง!');
          for (let step = 2; step <= 3; step++) {
            const delay = Math.round((tMove * (step - 1)) / 3);
            const tId = setTimeout(() => {
              setCaptainShikaiStep(step);
              if (step === 3) playCombatSfx('dash', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneMaskAttack) {
          // FRAMES 01..07: Hollow Mask Cero Orb Charges at Mouth!
          setCaptainMaskAttack24Step(1);
          playCombatSfx('kido', muted);
          setArenaCallout('ซีโร่ทมิฬ · รวบรวมแรงดันวิญญาณฮอลโลว์!');
          for (let step = 2; step <= 7; step++) {
            const delay = Math.round((tMove * (step - 1)) / 7);
            const tId = setTimeout(() => {
              setCaptainMaskAttack24Step(step);
              if (step === 5) playCombatSfx('kido', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainBasicCombo) {
          // FRAMES 1..8: Ready -> Draw -> Crouch Charge -> Dash -> Shunpo Blur -> Warp Rings -> Reappear Close!
          setCaptainBasicStep(1);
          setArenaCallout('ก้าวพริบตา · รวมพลังวิญญาณ!');
          for (let step = 2; step <= 8; step++) {
            const delay = Math.round((tMove * (step - 1)) / 8);
            const tId = setTimeout(() => {
              setCaptainBasicStep(step);
              if (step === 5 || step === 7) playCombatSfx('dash', muted);
              if (step === 7) setArenaCallout('ก้าวพริบตา · หายตัว!');
              if (step === 8) setArenaCallout('ปรากฏตัวประชิด!');
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isHollowMeleeCombo) {
          // FRAME 1: Wind-up Stance (320ms at 1x) -> FRAME 2: High-Speed Dash (280ms at 1x)
          setHollowComboStep(1);
          setArenaCallout('เตรียมพุ่งตัว!');
          const tDashStep = setTimeout(() => {
            setHollowComboStep(2);
            playCombatSfx('dash', muted);
            setArenaCallout('ก้าวพริบตา · พุ่งโจมตี!');
          }, Math.round(tMove * 0.53));
          timersRef.current.push(tDashStep);
        } else if (isBankai) {
          setArenaCallout(
            ev.isEnemy
              ? 'มังกรวิญญาณอารันคาร์คำราม!'
              : isCaptainOneBankai
                ? 'บังไค: มหาเทพอสุราแห่งความว่างเปล่า — โคคุเอ็น โทคุไซ!'
                : 'วิญญาณมังกรสายฟ้าคำราม!'
          );
        } else if (!ev.isEnemy && ev.kidoEffectApplied === 'BIND_SLOW') {
          setArenaCallout(`${ev.skillName || 'วิถีพันธนาการที่ 61: ริคุโจโคโร'}!`);
        } else if (!ev.isEnemy && ev.usedHollowMask) {
          setArenaCallout('ซีโร่ทมิฬคำราม!');
        } else if (ev.actionType === 'skill') {
          setArenaCallout(ev.isEnemy ? 'ปลดปล่อยซีโร่ทมิฬ!' : `${ev.skillName || 'ปลดปล่อยวิถีมารขั้นสูง'}!`);
        }

        if (isCaptainOneBankai) {
          // FRAMES 01..06: Two-Handed Grip & Charge -> Full-Arm Thrust
          setBankaiStepOverride(1);
          playCombatSfx('kido', muted);
          for (let step = 2; step <= 6; step++) {
            const delay = Math.round((tMove * (step - 1)) / 6);
            const tId = setTimeout(() => {
              setBankaiStepOverride(step);
              if (step === 5) playCombatSfx('dash', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        }
      }, baseDelay);

      // 2. VFX / Beam Surge
      const timer2 = setTimeout(() => {
        if (isStunnedSkip) {
          playCombatSfx('assist', muted);
          return;
        }
        setAnimStage('vfx');
        if (isCaptainOneBankaiAttack) {
          // FRAMES 07..12: Giant Overhead Purple Lightning Spirit Orb (07-09) -> Combined Ranged Beam Launch (10-12, HIT 1 at F12)
          const totalDmg = ev.damage || 1;
          const h1 = Math.max(1, Math.round(totalDmg * 0.24));
          setCaptainBankaiAttackStep(7);
          playCombatSfx('kido', muted);
          setArenaCallout('ลูกแก้วสายฟ้าอสุราเหนือศีรษะ!');
          for (let step = 8; step <= 12; step++) {
            const delay = Math.round((tVfx * (step - 7)) / 6);
            const tId = setTimeout(() => {
              setCaptainBankaiAttackStep(step);
              if (step === 10) {
                playCombatSfx('bankai', muted);
                setArenaCallout('ปลดปล่อยลำแสงมหาเทพอสุรา!');
              }
              if (step === 12) {
                playCombatSfx('hit', muted);
                setFloatingHits([
                  {
                    key: `bankai_atk_h1_${ev.id}`,
                    damage: h1,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 1 · ลำแสงมหาเทพอสุรา',
                    isBankai: true,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneMaskCero) {
          // FRAMES 10..14: Giant X-Shaped Cross Crescent Streaks Across Dojo -> Impacts Enemy at F14 (HIT 1)!
          const totalDmg = ev.damage || 1;
          const hit1Dmg = Math.max(1, Math.round(totalDmg * 0.28));
          setCaptainMaskCero24Step(10);
          playCombatSfx('dash', muted);
          setArenaCallout('คลื่นดาบกากบาททมิฬ · CROSS CRESCENT ONSLAUGHT!');
          for (let step = 11; step <= 14; step++) {
            const delay = Math.round((tVfx * (step - 10)) / 5);
            const tId = setTimeout(() => {
              setCaptainMaskCero24Step(step);
              if (step === 14) {
                playCombatSfx('hit', muted);
                setFloatingHits([
                  {
                    key: `cap_cero_hit1_${ev.id}`,
                    damage: hit1Dmg,
                    burnedEnemyGauge: 0,
                    usedHollowMask: true,
                    subtitle: 'HIT 1 · คลื่นดาบกากบาททมิฬ',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneShikai) {
          // FRAMES 04..19: Hit 1 (F05), Hit 2 (F09), Hit 3 (F14), Hit 4 (F18)
          const totalDmg = ev.damage || 1;
          const h1 = Math.max(1, Math.round(totalDmg * 0.14));
          const h2 = Math.max(1, Math.round(totalDmg * 0.16));
          const h3 = Math.max(1, Math.round(totalDmg * 0.18));
          const h4 = Math.max(1, Math.round(totalDmg * 0.20));
          setCaptainShikaiStep(4);
          playCombatSfx('slash', muted);
          for (let step = 5; step <= 19; step++) {
            const delay = Math.round((tVfx * (step - 4)) / 16);
            const tId = setTimeout(() => {
              setCaptainShikaiStep(step);
              if (step === 5) {
                playCombatSfx('hit', muted);
                setArenaCallout('ดาบที่ 1 · พุ่งทะลวง!');
                setFloatingHits([
                  {
                    key: `shikai_h1_${ev.id}`,
                    damage: h1,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 1 · พุ่งทะลวง',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 9) {
                playCombatSfx('slash', muted);
                setArenaCallout('ดาบที่ 2 · ตวัดเสยขึ้น!');
                setFloatingHits([
                  {
                    key: `shikai_h2_${ev.id}`,
                    damage: h2,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 2 · ตวัดเสยขึ้น',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 12 || step === 15) {
                playCombatSfx('dash', muted);
              } else if (step === 14) {
                playCombatSfx('hit', muted);
                setArenaCallout('ดาบที่ 3 · ฟันขวางหมุนวน!');
                setFloatingHits([
                  {
                    key: `shikai_h3_${ev.id}`,
                    damage: h3,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 3 · ฟันขวางหมุนวน',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 18) {
                playCombatSfx('crit', muted);
                setArenaCallout('ดาบที่ 4 · ผ่าเฉียงลงดิน!');
                setFloatingHits([
                  {
                    key: `shikai_h4_${ev.id}`,
                    damage: h4,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 4 · ผ่าเฉียงลงดิน',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneMaskAttack) {
          // FRAMES 08..14: Massive Crimson-Black Cero Beam Fires Across Dojo! (HIT 1 at F12, HIT 2 at F14)
          const totalDmg = ev.damage || 1;
          const hit1Dmg = Math.max(1, Math.round(totalDmg * 0.28));
          const hit2Dmg = Math.max(1, Math.round(totalDmg * 0.30));
          setCaptainMaskAttack24Step(8);
          playCombatSfx('bankai', muted);
          setArenaCallout('ซีโร่ทมิฬคำราม · CERO BEAM ULTIMATE!');
          for (let step = 9; step <= 14; step++) {
            const delay = Math.round((tVfx * (step - 8)) / 7);
            const tId = setTimeout(() => {
              setCaptainMaskAttack24Step(step);
              if (step === 12) {
                playCombatSfx('hit', muted);
                setFloatingHits([
                  {
                    key: `cap_mask_hit1_${ev.id}`,
                    damage: hit1Dmg,
                    burnedEnemyGauge: 0,
                    usedHollowMask: true,
                    subtitle: 'HIT 1 · ลำแสงซีโร่ทมิฬ',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 14) {
                playCombatSfx('crit', muted);
                setFloatingHits([
                  {
                    key: `cap_mask_hit2_${ev.id}`,
                    damage: hit2Dmg,
                    burnedEnemyGauge: 0,
                    usedHollowMask: true,
                    subtitle: 'HIT 2 · ทะลวงเกราะ 35%',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainBasicCombo) {
          // FRAMES 9..14: Jump -> Overhead Slash (HIT 1) -> Low Sweep -> Spin -> Horizontal Crescent (HIT 2)
          const totalDmg = ev.damage || 1;
          const hit1Dmg = Math.max(1, Math.round(totalDmg * 0.25));
          const hit2Dmg = Math.max(1, Math.round(totalDmg * 0.30));
          setCaptainBasicStep(9);
          playCombatSfx('slash', muted);
          setArenaCallout('ฟันต่อเนื่อง!');
          for (let step = 10; step <= 14; step++) {
            const delay = Math.round((tVfx * (step - 9)) / 6);
            const tId = setTimeout(() => {
              setCaptainBasicStep(step);
              if (step === 11) {
                playCombatSfx('hit', muted);
                setArenaCallout('ฟันครั้งที่ 1!');
                setFloatingHits([
                  {
                    key: `cap_hit1_${ev.id}`,
                    damage: hit1Dmg,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 1 · ฟันครั้งที่ 1',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 13) {
                playCombatSfx('dash', muted);
              } else if (step === 14) {
                playCombatSfx('crit', muted);
                setArenaCallout('ฟันครั้งที่ 2 · 2-HIT COMBO!');
                setFloatingHits([
                  {
                    key: `cap_hit2_${ev.id}`,
                    damage: hit2Dmg,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 2 · ฟันครั้งที่ 2',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isHollowMeleeCombo) {
          // FRAME 3: First Slash (Ascending Strike, HIT 1) -> FRAME 4: Combo Spin Transition
          const hit1Damage = Math.max(1, Math.round((ev.damage || 0) * 0.42));
          const maskGaugeBurn =
            ev.burnedEnemyGauge > 0
              ? ev.burnedEnemyGauge
              : activeAlly?.awakening?.gaugeBurnOnHit ?? 15;
          setHollowComboStep(3);
          playCombatSfx('slash', muted);
          setArenaCallout('ฟันครั้งที่ 1 · ตวัดขึ้น!');
          setFloatingHits([
            {
              key: `hollow_hit1_${ev.id}`,
              damage: hit1Damage,
              burnedEnemyGauge: maskGaugeBurn,
              usedHollowMask: true,
              subtitle: 'HIT 1 · โหมดหน้ากากฮอลโลว์',
              isBankai: false,
              isEnemy: false,
            },
          ]);
          const tSpinStep = setTimeout(() => {
            setHollowComboStep(4);
            playCombatSfx('dash', muted);
          }, Math.round(tVfx * 0.56));
          timersRef.current.push(tSpinStep);
        } else {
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
        }

        if (isCaptainOneBankai) {
          // FRAMES 07..12: Energy Orb -> Energy Explosion & Violet Lightning Shockwave!
          setBankaiStepOverride(7);
          for (let step = 8; step <= 12; step++) {
            const delay = Math.round((tVfx * (step - 7)) / 6);
            const tId = setTimeout(() => {
              setBankaiStepOverride(step);
              if (step === 9) {
                playCombatSfx('bankai', muted);
                setArenaCallout('ระเบิดแรงดันวิญญาณแห่งความว่างเปล่า!');
              }
            }, delay);
            timersRef.current.push(tId);
          }
        }
      }, baseDelay + tMove);

      // 3. Impact + 3-Hit Combo FX (Steps 5, 6, 7 for Captain #1 Bankai + hit_fx_1/2/3)
      const timer3 = setTimeout(() => {
        if (isStunnedSkip) {
          if (ev.isEnemy && (ev.remainingStunTurns ?? 0) === 0) {
            // Phase 3: Fracturing / Cracking only on the final bound turn when confinement is about to break
            setEnemyBindBreakPhase('cracking');
          }
          setFloatingHits([
            {
              key: `stun_${ev.id}`,
              damage: null,
              subtitle:
                (ev.remainingStunTurns ?? 0) > 0
                  ? `พันธนาการ · ขยับ/โจมตีไม่ได้! (เหลือ ${ev.remainingStunTurns}T)`
                  : 'พันธนาการ · ขยับ/โจมตีไม่ได้!',
              isBindLock: true,
              isEnemy: !ev.isEnemy,
            },
          ]);
          return;
        }
        setAnimStage('impact');
        if (ev.isSelfHeal || (isKaidoHeal && (ev.healAmount || 0) > 0)) {
          playCombatSfx('assist', muted);
          setFloatingHits([
            {
              key: `heal_${ev.id}`,
              damage: null,
              healAmount: ev.healAmount || 0,
              subtitle: ev.shieldGain
                ? `ฮีลรักษาตัวเอง · เกราะ +${ev.shieldGain.toLocaleString()}`
                : 'ฮีลรักษาตัวเอง!',
              isBankai: false,
              isEnemy: ev.isEnemy,
            },
          ]);
          return;
        }
        playCombatSfx(ev.isCrit ? 'crit' : 'hit', muted);

        if (isCaptainOneBankaiAttack) {
          // FRAMES 13..18: Swirling Void-Flame Plasma Torrent (HIT 2 at F14) -> Lightning Surge (HIT 3 at F16) -> Fireball Detonation (Climax HIT 4 at F18)
          const totalDmg = ev.damage || 1;
          const h1 = Math.max(1, Math.round(totalDmg * 0.24));
          const h2 = Math.max(1, Math.round(totalDmg * 0.22));
          const h3 = Math.max(1, Math.round(totalDmg * 0.24));
          const h4 = Math.max(1, totalDmg - h1 - h2 - h3);
          setCaptainBankaiAttackStep(13);
          playCombatSfx('kido', muted);
          setArenaCallout('คลื่นเพลิงวิญญาณทลายมิติ!');
          for (let step = 14; step <= 18; step++) {
            const delay = Math.round((tImpact * (step - 13)) / 6);
            const tId = setTimeout(() => {
              setCaptainBankaiAttackStep(step);
              if (step === 14) {
                playCombatSfx('hit', muted);
                setFloatingHits([
                  {
                    key: `bankai_atk_h2_${ev.id}`,
                    damage: h2,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 2 · คลื่นเพลิงอสุรา',
                    isBankai: true,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 16) {
                playCombatSfx('crit', muted);
                setArenaCallout('สายฟ้าความว่างเปล่าโหมกระหน่ำ!');
                setFloatingHits([
                  {
                    key: `bankai_atk_h3_${ev.id}`,
                    damage: h3,
                    burnedEnemyGauge: 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 3 · สายฟ้าความว่างเปล่า',
                    isBankai: true,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 18) {
                playCombatSfx('bankai', muted);
                setArenaCallout('มหาเทพอสุราพิโรธ · BANKAI BLAST!');
                setFloatingHits([
                  {
                    key: `bankai_atk_h4_${ev.id}`,
                    damage: h4,
                    burnedEnemyGauge: ev.burnedEnemyGauge || 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 4 · ระเบิดมหาเทพอสุรา!',
                    isBankai: true,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
          return;
        }

        if (isCaptainOneMaskCero) {
          // FRAMES 15..18: Giant Cross-X Detonation (HIT 2 at F15) -> Roaring Fireball Explosion (Climax HIT 3 at F16)
          const totalDmg = ev.damage || 1;
          const hit1Dmg = Math.max(1, Math.round(totalDmg * 0.28));
          const hit2Dmg = Math.max(1, Math.round(totalDmg * 0.30));
          const hit3Dmg = Math.max(1, totalDmg - hit1Dmg - hit2Dmg);
          const maskGaugeBurn =
            ev.burnedEnemyGauge > 0
              ? ev.burnedEnemyGauge
              : activeAlly?.awakening?.gaugeBurnOnHit ?? 15;
          setCaptainMaskCero24Step(15);
          playCombatSfx('bankai', muted);
          setFloatingHits([
            {
              key: `cap_cero_hit2_${ev.id}`,
              damage: hit2Dmg,
              burnedEnemyGauge: 0,
              usedHollowMask: true,
              subtitle: 'HIT 2 · ทะลวงเกราะ 35%',
              isBankai: false,
              isEnemy: false,
            },
          ]);
          for (let step = 16; step <= 18; step++) {
            const delay = Math.round((tImpact * (step - 15)) / 4);
            const tId = setTimeout(() => {
              setCaptainMaskCero24Step(step);
              if (step === 16) {
                playCombatSfx('crit', muted);
                setArenaCallout('ระเบิดกากบาทจันทร์เสี้ยว · เจาะเกราะ 35%!');
                setFloatingHits([
                  {
                    key: `cap_cero_hit3_${ev.id}`,
                    damage: hit3Dmg,
                    burnedEnemyGauge: maskGaugeBurn,
                    usedHollowMask: true,
                    subtitle: 'HIT 3 · ระเบิดกากบาทสีชาด!',
                    isBankai: true,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
          return;
        }

        if (isCaptainOneShikai) {
          // FRAMES 20..27: Ultimate Cross-Burst Climax (HIT 5 at F25 for #1, F22 for #2)
          const climaxHitStep = activeCaptainId === 2 ? 22 : 25;
          const totalDmg = ev.damage || 1;
          const h1 = Math.max(1, Math.round(totalDmg * 0.14));
          const h2 = Math.max(1, Math.round(totalDmg * 0.16));
          const h3 = Math.max(1, Math.round(totalDmg * 0.18));
          const h4 = Math.max(1, Math.round(totalDmg * 0.20));
          const h5 = Math.max(1, totalDmg - h1 - h2 - h3 - h4);
          setCaptainShikaiStep(20);
          playCombatSfx('kido', muted);
          setArenaCallout('ดาบที่ 5 · ทุบระเบิดทลายสูญ!');
          for (let step = 21; step <= 27; step++) {
            const delay = Math.round((tImpact * (step - 20)) / 8);
            const tId = setTimeout(() => {
              setCaptainShikaiStep(step);
              if (step === 21 && activeCaptainId === 2) {
                playCombatSfx('slash', muted);
              } else if (step === 22 && activeCaptainId === 1) {
                playCombatSfx('dash', muted);
              } else if (step === 24 && activeCaptainId === 1) {
                playCombatSfx('slash', muted);
              } else if (step === climaxHitStep) {
                playCombatSfx('bankai', muted);
                setArenaCallout('ห้าประกายทลายสูญ · 5-HIT COMBO!');
                setFloatingHits([
                  {
                    key: `shikai_h5_${ev.id}`,
                    damage: h5,
                    burnedEnemyGauge: ev.burnedEnemyGauge || 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 5 · ทุบระเบิดทลายสูญ!',
                    isBankai: true,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
          return;
        }

        if (isCaptainOneMaskAttack) {
          // FRAMES 15..19: Giant Crimson-Black Cero Fireball Detonation (Climax HIT 3 at F16)
          const totalDmg = ev.damage || 1;
          const hit1Dmg = Math.max(1, Math.round(totalDmg * 0.28));
          const hit2Dmg = Math.max(1, Math.round(totalDmg * 0.30));
          const hit3Dmg = Math.max(1, totalDmg - hit1Dmg - hit2Dmg);
          const maskGaugeBurn =
            ev.burnedEnemyGauge > 0
              ? ev.burnedEnemyGauge
              : activeAlly?.awakening?.gaugeBurnOnHit ?? 15;
          setCaptainMaskAttack24Step(15);
          playCombatSfx('bankai', muted);
          for (let step = 16; step <= 19; step++) {
            const delay = Math.round((tImpact * (step - 15)) / 5);
            const tId = setTimeout(() => {
              setCaptainMaskAttack24Step(step);
              if (step === 16) {
                playCombatSfx('crit', muted);
                setArenaCallout('ระเบิดซีโร่ทมิฬทำลายล้าง · เจาะเกราะ 35%!');
                setFloatingHits([
                  {
                    key: `cap_mask_hit3_${ev.id}`,
                    damage: hit3Dmg,
                    burnedEnemyGauge: maskGaugeBurn,
                    usedHollowMask: true,
                    subtitle: 'HIT 3 · ระเบิดซีโร่ทมิฬ!',
                    isBankai: true,
                    isEnemy: false,
                  },
                ]);
              }
            }, delay);
            timersRef.current.push(tId);
          }
          return;
        }

        if (isCaptainBasicCombo) {
          // FRAMES 15..19: Raise -> Giant Upward Crescent (HIT 3) -> Flip -> Crouch Land -> Rise
          const totalDmg = ev.damage || 1;
          const hit1Dmg = Math.max(1, Math.round(totalDmg * 0.25));
          const hit2Dmg = Math.max(1, Math.round(totalDmg * 0.30));
          const hit3Dmg = Math.max(1, totalDmg - hit1Dmg - hit2Dmg);
          setCaptainBasicStep(15);
          playCombatSfx('slash', muted);
          for (let step = 16; step <= 19; step++) {
            const delay = Math.round((tImpact * (step - 15)) / 5);
            const tId = setTimeout(() => {
              setCaptainBasicStep(step);
              if (step === 16) {
                playCombatSfx('crit', muted);
                setArenaCallout('ระเบิดพลังรุนแรง · 3-HIT COMBO!');
                setFloatingHits([
                  {
                    key: `cap_hit3_${ev.id}`,
                    damage: hit3Dmg,
                    burnedEnemyGauge: ev.burnedEnemyGauge || 0,
                    usedHollowMask: Boolean(ev.usedHollowMask),
                    subtitle: 'HIT 3 · ระเบิดพลังรุนแรง!',
                    isBankai: false,
                    isEnemy: false,
                  },
                ]);
              } else if (step === 17) {
                playCombatSfx('dash', muted);
              }
            }, delay);
            timersRef.current.push(tId);
          }
          return;
        }

        if (isHollowMeleeCombo) {
          // FRAME 5: Second Slash (Finishing Cut, HIT 2 · 2-HIT COMBO!)
          const hit1Damage = Math.max(1, Math.round((ev.damage || 0) * 0.42));
          const hit2Damage = Math.max(1, (ev.damage || 0) - hit1Damage);
          const maskGaugeBurn =
            ev.burnedEnemyGauge > 0
              ? ev.burnedEnemyGauge
              : activeAlly?.awakening?.gaugeBurnOnHit ?? 15;
          setHollowComboStep(5);
          playCombatSfx('crit', muted);
          setArenaCallout('ฟันครั้งที่ 2 · 2-HIT COMBO!');
          setFloatingHits([
            {
              key: `hollow_hit2_${ev.id}`,
              damage: hit2Damage,
              burnedEnemyGauge: maskGaugeBurn,
              usedHollowMask: true,
              subtitle: 'HIT 2 · 2-HIT COMBO!',
              isBankai: false,
              isEnemy: false,
            },
          ]);
          return;
        }

        if (isCaptainOneBankai) {
          // FRAMES 13..20: Armored Void Samurai Spirit Manifestation + Climax Impact
          setBankaiStepOverride(13);
          setArenaCallout('อัญเชิญวิญญาณดาบซามูไรแห่งความว่างเปล่า · 3 เทิร์น!');
          for (let step = 14; step <= 20; step++) {
            const delay = Math.round((tImpact * (step - 13)) / 8);
            const tId = setTimeout(() => {
              setBankaiStepOverride(step);
              if (step === 16 || step === 19) playCombatSfx('bankai', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        } else {
          setComboHitFxStep(3);
        }

        const kidoNote =
          ev.kidoEffectApplied === 'BIND_SLOW'
            ? 'พันธนาการ · ขยับ/โจมตีไม่ได้ 2T · -30% SPD'
            : ev.kidoEffectApplied === 'ARMOR_SHRED'
              ? 'ทลายเกราะ -20% DEF'
              : ev.kidoEffectApplied === 'BARRIER_SHIELD'
                ? 'ม่านพลังวิญญาณ'
                : '';

        const isKillingEnemyHit =
          !ev.isEnemy &&
          (nextState.phase === 'VICTORY' ||
            (nextState.enemies?.[combat.activeEnemyIndex]?.hp ?? 1) <= 0);

        const skillTag = isBankai
          ? ev.isEnemy
            ? ev.skillName || 'ปลดปล่อยพลังอารันคาร์ (Resurrección)'
            : isCaptainOneBankai
              ? 'บังไค: โคคุเอ็น โทคุไซ · คงสภาพ 3T'
              : `${ev.skillName || 'สวัสดิกะ'} · แปลงร่าง 3T`
          : !ev.isEnemy && ev.usedHollowMask
            ? `ซีโร่ทมิฬ · เจาะเกราะ 35%`
            : kidoNote
              ? kidoNote
              : ev.usedBankaiForm
                ? 'ร่างสวัสดิกะ (+35% ATK)'
                : ev.actionType === 'skill'
                  ? ev.skillName || 'วิถีมารขั้นสูง'
                  : isKillingEnemyHit
                    ? 'FINAL HIT · ปิดฉาก!'
                    : ev.isCrit
                      ? 'CRITICAL!'
                      : ev.affinityMatch?.isAdvantage
                        ? 'ชนะทาง x1.25'
                        : '';

        const effectiveBurnedGauge =
          !ev.isEnemy && ev.usedHollowMask
            ? ev.burnedEnemyGauge > 0
              ? ev.burnedEnemyGauge
              : activeAlly?.awakening?.gaugeBurnOnHit ?? 15
            : ev.burnedEnemyGauge || 0;

        setFloatingHits([
          {
            key: `hit_${ev.id}`,
            damage: ev.damage,
            burnedEnemyGauge: effectiveBurnedGauge,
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
        if (isCaptainOneBankai) {
          // FRAMES 21..24: Settle into 3-Turn Sustained Void Sovereign Awakening Loop
          setBankaiStepOverride(21);
          for (let step = 22; step <= 24; step++) {
            const delay = Math.round((tReturn * (step - 21)) / 4);
            const tId = setTimeout(() => {
              setBankaiStepOverride(step);
            }, delay);
            timersRef.current.push(tId);
          }
          setActorMotion(null);
          return;
        }
        if (isCaptainOneBankaiAttack) {
          // FRAMES 19..24: Smoke & lightning dissipate -> smoothly settle back into Bankai sustained stance
          setCaptainBankaiAttackStep(19);
          setArenaCallout(null);
          for (let step = 20; step <= 24; step++) {
            const delay = Math.round((tReturn * (step - 19)) / 6);
            const tId = setTimeout(() => {
              setCaptainBankaiAttackStep(step);
            }, delay);
            timersRef.current.push(tId);
          }
          setActorMotion(null);
          setBankaiStepOverride(null);
          return;
        }
        if (isCaptainOneMaskCero) {
          // FRAMES 19..24: Smoke & Dust Dissipate -> Settle Smoothly into Hollow Mask Stance
          setCaptainMaskCero24Step(19);
          setArenaCallout(null);
          for (let step = 20; step <= 24; step++) {
            const delay = Math.round((tReturn * (step - 19)) / 6);
            const tId = setTimeout(() => {
              setCaptainMaskCero24Step(step);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneShikai) {
          // FRAMES 28..30: Recover & Sheathe -> return to home tile
          setCaptainShikaiStep(28);
          setArenaCallout(null);
          for (let step = 29; step <= 30; step++) {
            const delay = Math.round((tReturn * (step - 28)) / 3);
            const tId = setTimeout(() => {
              setCaptainShikaiStep(step);
              if (step === 29) playCombatSfx('assist', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainOneMaskAttack) {
          // FRAMES 20..24: Crimson-Black Sparks Fade -> Return smoothly to Hollow Mask Dual-Katana Stance
          setCaptainMaskAttack24Step(20);
          setArenaCallout(null);
          for (let step = 21; step <= 24; step++) {
            const delay = Math.round((tReturn * (step - 20)) / 5);
            const tId = setTimeout(() => {
              setCaptainMaskAttack24Step(step);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isCaptainBasicCombo) {
          // FRAMES 20..24: Sword Flick -> Step Back -> Sheathe Glint -> Settle Idle
          setCaptainBasicStep(20);
          setArenaCallout(null);
          for (let step = 21; step <= 24; step++) {
            const delay = Math.round((tReturn * (step - 20)) / 5);
            const tId = setTimeout(() => {
              setCaptainBasicStep(step);
              if (step === 22) playCombatSfx('assist', muted);
            }, delay);
            timersRef.current.push(tId);
          }
        } else if (isHollowMeleeCombo) {
          // FRAME 6: Follow-through / Guard Recovery
          setHollowComboStep(6);
          setArenaCallout(null);
        }
        setActorMotion(null);
        setBankaiStepOverride(null);
      }, baseDelay + tMove + tVfx + tImpact);

      timersRef.current.push(timer1, timer2, timer3, timer4);
    });

    const hadEnemyStunExpire = animEvents.some(
      (ev) => ev.actionType === 'stunned' && ev.isEnemy && (ev.remainingStunTurns ?? 0) === 0
    );

    const prevAllyIdx = combat.activeAllyIndex;
    const outgoingInNext = nextState.allies?.[prevAllyIdx];
    const isAllyKoSwap = Boolean(
      outgoingInNext &&
        (outgoingInNext.hp ?? 0) <= 0 &&
        nextState.activeAllyIndex !== prevAllyIdx
    );
    const isAllyFinalKo = Boolean(
      outgoingInNext &&
        (outgoingInNext.hp ?? 0) <= 0 &&
        nextState.activeAllyIndex === prevAllyIdx
    );

    const commitFinalStateAndBanners = () => {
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
    };

    const isVictoryOrEnemyKo =
      nextState.phase === 'VICTORY' ||
      (nextState.enemies?.[combat.activeEnemyIndex]?.hp ?? 1) <= 0;
    const victoryHoldMs = isVictoryOrEnemyKo ? Math.max(320, Math.round(520 * speedFactor)) : 0;

    const endTimer = setTimeout(() => {
      setAnimStage('idle');
      setActiveAnim(null);
      setHollowComboStep(null);
      setCaptainBasicStep(null);
      setCaptainShikaiStep(null);
      setCaptainBankaiAttackStep(null);
      setCaptainMaskAttack24Step(null);
      setCaptainMaskCero24Step(null);
      setFloatingHits([]);
      setArenaCallout(null);
      setBankaiStepOverride(null);

      if (hadEnemyStunExpire) {
        // Phase 4: Shattering / Breaking -> Phase 5: Shimmering Dissolution -> Unbound
        setEnemyBindBreakPhase('shattering');
        const shatterMs = Math.max(240, Math.round(440 * speedFactor));
        const dissolveMs = Math.max(240, Math.round(460 * speedFactor));
        const tDissolve = setTimeout(() => setEnemyBindBreakPhase('dissolving'), shatterMs);
        const tClearBind = setTimeout(() => setEnemyBindBreakPhase('idle'), shatterMs + dissolveMs);
        timersRef.current.push(tDissolve, tClearBind);
      }

      if (isAllyKoSwap) {
        // Smooth 3-stage KO Relay: Kneel Down -> Leap Out -> Next Fighter Leaps In
        const kneelMs = Math.max(300, Math.round(520 * speedFactor));
        const leapOutMs = Math.max(200, Math.round(340 * speedFactor));
        const leapInMs = Math.max(260, Math.round(440 * speedFactor));

        // Update outgoing ally HP to 0 visually while keeping them on stage to kneel
        setCombat((prev) => ({
          ...prev,
          allies: (prev.allies || []).map((a, idx) =>
            idx === prevAllyIdx ? { ...a, hp: 0, isAlive: false } : a
          ),
        }));
        setAllyRelayPhase('kneel');
        setArenaCallout(`${prevAllyName || 'ตัวละคร'} หมดพลัง! กำลังสลับตัวต่อไป...`);

        const tLeapOut = setTimeout(() => {
          setAllyRelayPhase('leap_out');
          playCombatSfx('dash', muted);
        }, kneelMs);

        const tLeapIn = setTimeout(() => {
          commitFinalStateAndBanners();
          setAllyRelayPhase('leap_in');
          playCombatSfx('switch', muted);
          const nextName = nextState.allies?.[nextState.activeAllyIndex]?.name || 'ตัวละครถัดไป';
          setArenaCallout(`${nextName} กระโดดลงสนามรับช่วงต่อ!`);
        }, kneelMs + leapOutMs);

        const tFinishRelay = setTimeout(() => {
          setAllyRelayPhase('idle');
          setArenaCallout(null);
        }, kneelMs + leapOutMs + leapInMs);

        timersRef.current.push(tLeapOut, tLeapIn, tFinishRelay);
        return;
      }

      if (isAllyFinalKo) {
        // Final ally KO: kneel down visibly before settling defeat
        const kneelMs = Math.max(320, Math.round(560 * speedFactor));
        setCombat((prev) => ({
          ...prev,
          allies: (prev.allies || []).map((a, idx) =>
            idx === prevAllyIdx ? { ...a, hp: 0, isAlive: false } : a
          ),
        }));
        setAllyRelayPhase('kneel');
        setArenaCallout(`${prevAllyName || 'ตัวละคร'} หมดพลัง!`);
        const tDefeat = setTimeout(() => {
          setAllyRelayPhase('idle');
          setArenaCallout(null);
          commitFinalStateAndBanners();
        }, kneelMs);
        timersRef.current.push(tDefeat);
        return;
      }

      const prevAllyBankaiTurns = Number(combat.allies?.[prevAllyIdx]?.bankaiTurnsLeft || 0);
      const nextAllyBankaiTurns = Number(outgoingInNext?.bankaiTurnsLeft || 0);
      const isCap1BankaiExpired =
        !isAllyKoSwap &&
        !isAllyFinalKo &&
        nextState.phase !== 'VICTORY' &&
        nextState.phase !== 'DEFEAT' &&
        (getCaptainId(outgoingInNext) === 1 || getCaptainId(outgoingInNext) === 2) &&
        prevAllyBankaiTurns > 0 &&
        nextAllyBankaiTurns === 0;

      if (isCap1BankaiExpired) {
        // Play 24-frame Bankai Spirit Dissipation (F04..F24) smoothly at ~13.3 FPS
        const stepMs = Math.max(42, Math.round(75 * speedFactor));
        const startFrame = 4;
        const endFrame = 24;
        setCaptainBankaiEndStep(startFrame);
        playCombatSfx('assist', muted);
        setArenaCallout('พลังบังไคสิ้นสุดลง · วิญญาณซามูไรค่อยๆ จางหายไป...');
        for (let step = startFrame + 1; step <= endFrame; step++) {
          const tStep = setTimeout(() => {
            setCaptainBankaiEndStep(step);
          }, (step - startFrame) * stepMs);
          timersRef.current.push(tStep);
        }
        const tFinishFade = setTimeout(() => {
          setCaptainBankaiEndStep(null);
          setArenaCallout(null);
          commitFinalStateAndBanners();
        }, (endFrame - startFrame + 1) * stepMs);
        timersRef.current.push(tFinishFade);
        return;
      }

      const prevAllyMaskTurns = Number(combat.allies?.[prevAllyIdx]?.maskTurnsLeft || 0);
      const nextAllyMaskTurns = Number(outgoingInNext?.maskTurnsLeft || 0);
      const isCap1MaskExpired =
        !isAllyKoSwap &&
        !isAllyFinalKo &&
        nextState.phase !== 'VICTORY' &&
        nextState.phase !== 'DEFEAT' &&
        getCaptainId(outgoingInNext) === 1 &&
        prevAllyMaskTurns > 0 &&
        nextAllyMaskTurns === 0;

      if (isCap1MaskExpired) {
        // Play 24-frame Hollow Mask Shatter / Expiration (F01..F24) smoothly at ~13.3 FPS
        const stepMs = Math.max(42, Math.round(75 * speedFactor));
        setCaptainMaskEnd24Step(1);
        playCombatSfx('assist', muted);
        setArenaCallout('พลังหน้ากากฮอลโลว์หมดเวลา · หน้ากากกำลังแตกสลาย...');
        for (let step = 2; step <= 24; step++) {
          const tStep = setTimeout(() => {
            setCaptainMaskEnd24Step(step);
            if (step === 10 || step === 15) playCombatSfx('hit', muted);
          }, (step - 1) * stepMs);
          timersRef.current.push(tStep);
        }
        const tFinishMaskEnd = setTimeout(() => {
          setCaptainMaskEnd24Step(null);
          setArenaCallout(null);
          commitFinalStateAndBanners();
        }, 24 * stepMs);
        timersRef.current.push(tFinishMaskEnd);
        return;
      }

      commitFinalStateAndBanners();
    }, cumulativeDelay + victoryHoldMs);

    timersRef.current.push(endTimer);
  };

  // Player action triggers
  const isMaskSummoning =
    (maskTransformStep !== null && maskTransformStep >= 1 && maskTransformStep <= 4) ||
    captainMask24Step !== null;
  const isAllyRelaying =
    allyRelayPhase !== 'idle' || captainBankaiEndStep !== null || captainMaskEnd24Step !== null;

  const handlePlayerAction = (actionType) => {
    if (animStage !== 'idle' || isMaskSummoning || isAllyRelaying || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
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

  // Free Action: Equip Hollow Mask (5-step sequence: Prepare -> First Touch -> Half Mask -> Spreading -> Full Mask)
  const handleEquipHollowMask = () => {
    if (animStage !== 'idle' || isMaskSummoning || isAllyRelaying || combat.phase !== 'ACTION_SELECTION') return;
    if (!canUseActiveHollowMask) return;
    if (activeAlly?.isMasked || activeAlly?.maskUsed) return;

    setPendingTargetMode(null);
    const { state: nextState, success } = executeRelayEquipHollowMask(combat);
    if (!success) return;

    const maskDur = 2; // โหมดใส่หน้ากากฮอลโลว์โจมตีได้ 2 เทิร์นเท่านั้น
    const maskAtkPct = Math.round(Number(activeAlly?.awakening?.atkBonusPercent ?? 0.45) * 100);
    const maskSpdPct = Math.round(Number(activeAlly?.awakening?.spdBonusPercent ?? 0.25) * 100);
    maskHitSeqRef.current += 1;
    const hitKey = `mask_on_${maskHitSeqRef.current}`;

    const step1Ms = Math.max(180, Math.round(260 * speedFactor));
    const step2Ms = Math.max(220, Math.round(320 * speedFactor));
    const step3Ms = Math.max(260, Math.round(380 * speedFactor));
    const step4Ms = Math.max(320, Math.round(480 * speedFactor));
    const step5Ms = Math.max(380, Math.round(560 * speedFactor));

    const t2At = step1Ms;
    const t3At = t2At + step2Ms;
    const t4At = t3At + step3Ms;
    const t5At = t4At + step4Ms;
    const finishAt = t5At + step5Ms;

    if (maskAnimRafRef.current !== null) {
      cancelAnimationFrame(maskAnimRafRef.current);
      maskAnimRafRef.current = null;
    }

    // Captain #1 Native 24-Frame Ultra-HD Hollow Mask Release (F01..F24) smoothly at ~13.3 FPS
    if (getCaptainId(activeAlly) === 1) {
      const frameMs = Math.max(42, Math.round(75 * speedFactor));
      setCombat(nextState);
      setCaptainMask24Step(1);
      playCombatSfx('dash', muted);
      setArenaCallout('ปลดปล่อยหน้ากากฮอลโลว์ · แตะใบหน้าปลุกพลัง...');
      for (let step = 2; step <= 24; step++) {
        const tStep = setTimeout(() => {
          setCaptainMask24Step(step);
          if (step === 6) {
            playCombatSfx('kido', muted);
            setArenaCallout('หน้ากากฮอลโลว์ก่อตัว!');
          } else if (step === 12) {
            playCombatSfx('bankai', muted);
            setArenaCallout('ระเบิดแรงดันวิญญาณฮอลโลว์!');
          } else if (step === 14) {
            playCombatSfx('crit', muted);
            setFloatingHits([
              {
                key: hitKey,
                healAmount: null,
                damage: null,
                subtitle: `HOLLOW MASK · ${maskDur} TURNS`,
                isMaskBuff: true,
              },
            ]);
          } else if (step === 17) {
            playCombatSfx('slash', muted);
            setArenaCallout(`ปลดปล่อยหน้ากากฮอลโลว์สมบูรณ์! (+${maskAtkPct}% ATK · +${maskSpdPct}% SPD)`);
          }
        }, (step - 1) * frameMs);
        timersRef.current.push(tStep);
      }
      const tEndMask24 = setTimeout(() => {
        setCaptainMask24Step(null);
        setArenaCallout(null);
        setFloatingHits([]);
      }, 24 * frameMs + Math.round(280 * speedFactor));
      timersRef.current.push(tEndMask24);
      return;
    }

    // Apply stats/button active state cleanly and launch Step 1: Prepare
    setCombat(nextState);
    setMaskTransformStep(1);
    setMaskShardProgress(0);
    playCombatSfx('dash', muted);
    setArenaCallout('STEP 1: ตั้งท่าปลดปล่อยพลังฮอลโลว์...');

    // Step 2: First Touch — hand touches face with white-violet flash
    const tStep2 = setTimeout(() => {
      setMaskTransformStep(2);
      setMaskShardProgress(0);
      playCombatSfx('kido', muted);
      setArenaCallout('STEP 2: แตะใบหน้าปลุกพลังฮอลโลว์!');
    }, t2At);

    // Step 3: Half Mask — half Hollow mask forms with dark-purple Reiatsu wisps
    const tStep3 = setTimeout(() => {
      setMaskTransformStep(3);
      setMaskShardProgress(0);
      playCombatSfx('dash', muted);
      setArenaCallout('STEP 3: หน้ากากฮอลโลว์ก่อตัวครึ่งใบหน้า!');
    }, t3At);

    // Step 4: Spreading — mask spreads across face with swirling purple-black energy ribbons
    const tStep4 = setTimeout(() => {
      setMaskTransformStep(4);
      setMaskShardProgress(0);
      playCombatSfx('kido', muted);
      setArenaCallout('STEP 4: หน้ากากฮอลโลว์แผ่ขยายคลุมทั่วใบหน้า!');

      const startTs = typeof performance !== 'undefined' ? performance.now() : 0;
      const tickShards = (now) => {
        const elapsed = startTs > 0 ? now - startTs : step4Ms;
        const p = Math.min(1, Math.max(0, elapsed / step4Ms));
        setMaskShardProgress(p);
        if (p < 1) {
          maskAnimRafRef.current = requestAnimationFrame(tickShards);
        } else {
          maskAnimRafRef.current = null;
        }
      };
      maskAnimRafRef.current = requestAnimationFrame(tickShards);
    }, t4At);

    // Step 5: Full Mask — complete Hollow Mask + original weapon + Crimson Hollow Lightning
    const tStep5 = setTimeout(() => {
      if (maskAnimRafRef.current !== null) {
        cancelAnimationFrame(maskAnimRafRef.current);
        maskAnimRafRef.current = null;
      }
      setMaskShardProgress(1);
      setMaskTransformStep(5);
      playCombatSfx('bankai', muted);
      setArenaCallout(`ปลดปล่อยหน้ากากฮอลโลว์สมบูรณ์! (+${maskAtkPct}% ATK · +${maskSpdPct}% SPD)`);
      setFloatingHits([
        {
          key: hitKey,
          healAmount: null,
          damage: null,
          subtitle: `HOLLOW MASK · ${maskDur} TURNS`,
          isMaskBuff: true,
        },
      ]);
    }, t5At);

    const tClear = setTimeout(() => {
      setMaskTransformStep(null);
      setArenaCallout(null);
      setFloatingHits([]);
    }, finishAt);
    timersRef.current.push(tStep2, tStep3, tStep4, tStep5, tClear);
  };

  // Tactical Switch Trigger (Smooth Leap-Out -> Leap-In swap)
  const handleTacticalSwitch = (targetBenchIdx) => {
    if (animStage !== 'idle' || isMaskSummoning || isAllyRelaying || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
    if (combat.playerSwitchTokens <= 0) return;

    setPendingTargetMode(null);
    playCombatSfx('dash', muted);
    const { nextState, animEvents } = executeRelayTacticalSwitch(combat, targetBenchIdx);
    const leapOutMs = Math.max(180, Math.round(280 * speedFactor));
    const leapInMs = Math.max(240, Math.round(380 * speedFactor));

    setAllyRelayPhase('leap_out');
    const tSwap = setTimeout(() => {
      setCombat((prev) => ({ ...prev, activeAllyIndex: nextState.activeAllyIndex }));
      setAllyRelayPhase('leap_in');
      playCombatSfx('switch', muted);
    }, leapOutMs);
    const tRunEnemy = setTimeout(() => {
      setAllyRelayPhase('idle');
      runRelayAnimationSequence(nextState, animEvents);
    }, leapOutMs + leapInMs);
    timersRef.current.push(tSwap, tRunEnemy);
  };

  // Bench Assist Trigger (Free Action)
  const handleBenchAssist = (benchIdx) => {
    if (animStage !== 'idle' || isMaskSummoning || combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') return;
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
    if (showBossBanner || animStage !== 'idle' || isMaskSummoning) return undefined;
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
    isMaskSummoning,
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

  const isPlayerHollowMeleeCombo = Boolean(
    activeAnim &&
      !activeAnim.isEnemy &&
      activeAnim.actionType === 'basic' &&
      Boolean(activeAnim.usedHollowMask)
  );

  const isPlayerHollowCero = Boolean(
    isPlayerAttackVfx &&
      activeAnim?.usedHollowMask &&
      activeAnim?.actionType !== 'bankai' &&
      activeAnim?.actionType !== 'basic'
  );

  const isPlayerRikujokoro = Boolean(
    isPlayerAttackVfx &&
      !activeAnim?.usedHollowMask &&
      activeAnim?.kidoEffectApplied === 'BIND_SLOW'
  );

  const isPlayerByakurai = Boolean(
    activeAnim &&
      !activeAnim.isEnemy &&
      activeAnim.actionType === 'skill' &&
      !activeAnim.usedHollowMask &&
      /เบียคุไร|byakurai|วิถีทำลายที่\s*4/i.test(String(activeAnim.skillName || ''))
  );

  const isPlayerBakudo1 = Boolean(
    activeAnim &&
      !activeAnim.isEnemy &&
      activeAnim.actionType === 'skill' &&
      !activeAnim.usedHollowMask &&
      /วิถีพันธนาการที่\s*1(?![0-9])|bakudo\s*#?1(?![0-9])|:\s*ไซ\b/i.test(String(activeAnim.skillName || ''))
  );

  const isPlayerKaidoHeal = Boolean(
    activeAnim &&
      !activeAnim.isEnemy &&
      activeAnim.actionType === 'skill' &&
      !activeAnim.usedHollowMask &&
      (/วิถีรักษา|ไคโด|kaido/i.test(String(activeAnim.skillName || '')) ||
        activeAnim.kidoEffectApplied === 'BARRIER_SHIELD')
  );

  const isPlayerBankaiAnim =
    (animStage === 'move' || animStage === 'vfx' || animStage === 'impact') &&
    activeAnim &&
    !activeAnim.isEnemy &&
    activeAnim.actionType === 'bankai';

  const isRankCBBasicAttack = Boolean(
    activeAnim?.actionType === 'basic' &&
      !activeAnim?.isEnemy &&
      ['C', 'B'].includes(activeAllyRank)
  );

  const isPlayerCaptainBasicCombo = Boolean(
    captainBasicStep !== null &&
      animStage !== 'idle' &&
      activeAnim?.actionType === 'basic' &&
      !activeAnim?.isEnemy &&
      (activeAlly?.faction === 'captain' ||
        String(activeAlly?.id || '').includes('captain') ||
        /captain_\d+/i.test(String(activeAlly?.image || '')) ||
        getCaptainId(activeAlly) !== null)
  );

  const isPlayerCaptainOneShikai = Boolean(
    captainShikaiStep !== null &&
      animStage !== 'idle' &&
      activeAnim?.actionType === 'skill' &&
      !activeAnim?.isEnemy &&
      (getCaptainId(activeAlly) === 1 || getCaptainId(activeAlly) === 2)
  );

  const isPlayerCaptainOneBankaiAttack = Boolean(
    captainBankaiAttackStep !== null &&
      animStage !== 'idle' &&
      activeAnim?.actionType === 'basic' &&
      !activeAnim?.isEnemy &&
      (getCaptainId(activeAlly) === 1 || getCaptainId(activeAlly) === 2)
  );

  const isPlayerCaptainOneMaskAttack = Boolean(
    captainMaskAttack24Step !== null &&
      animStage !== 'idle' &&
      activeAnim?.actionType === 'skill' &&
      !activeAnim?.isEnemy &&
      getCaptainId(activeAlly) === 1
  );

  const isPlayerCaptainOneMaskCero = Boolean(
    captainMaskCero24Step !== null &&
      animStage !== 'idle' &&
      activeAnim?.actionType === 'basic' &&
      !activeAnim?.isEnemy &&
      getCaptainId(activeAlly) === 1
  );

  const isPlayerMeleeDash = Boolean(
    (isPlayerCaptainOneBankaiAttack &&
      getCaptainId(activeAlly) === 2 &&
      captainBankaiAttackStep !== null &&
      captainBankaiAttackStep >= 6 &&
      captainBankaiAttackStep <= 18) ||
      (isPlayerCaptainOneShikai && captainShikaiStep !== null && captainShikaiStep >= 3 && captainShikaiStep <= 27) ||
      (isPlayerCaptainBasicCombo && captainBasicStep !== null && captainBasicStep >= 8 && captainBasicStep <= 20) ||
      (isPlayerHollowMeleeCombo && hollowComboStep !== null && hollowComboStep >= 2 && hollowComboStep <= 5) ||
      ((animStage === 'move' || animStage === 'vfx' || animStage === 'impact') &&
        activeAnim?.actionType === 'basic' &&
        !activeAnim?.isEnemy &&
        !activeAnim?.usedHollowMask &&
        !isPlayerCaptainBasicCombo &&
        !isPlayerCaptainOneBankaiAttack &&
        !isPlayerCaptainOneMaskAttack &&
        !isPlayerCaptainOneMaskCero)
  );

  const isPlayerBankaiStep = Boolean(
    (animStage === 'move' || animStage === 'vfx' || animStage === 'impact') &&
      activeAnim?.actionType === 'bankai' &&
      !activeAnim?.isEnemy &&
      getCaptainId(activeAlly) !== 1 &&
      getCaptainId(activeAlly) !== 2
  );

  const isEnemyMeleeDash = Boolean(
    (animStage === 'move' || animStage === 'vfx' || animStage === 'impact') &&
      activeAnim?.actionType === 'basic' &&
      activeAnim?.isEnemy
  );

  const dashTransitionMs =
    (isPlayerCaptainBasicCombo && captainBasicStep === 8) ||
    (isPlayerCaptainOneShikai && captainShikaiStep === 3)
      ? 65
      : Math.max(95, Math.round((isPlayerMeleeDash ? 250 : 210) * speedFactor));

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
      <header className="relative z-30 safe-top safe-x pb-1 flex flex-wrap md:flex-nowrap items-start justify-between gap-1.5 sm:gap-2 combat-landscape-header">
        {/* TOP-LEFT: Player 5-Unit Relay Roster + Active Fighter Status */}
        <div className="flex flex-col gap-1 sm:gap-1.5 min-w-0 max-w-[48%] md:max-w-[33%]">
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

        {/* TOP-CENTER: Ornate Match Header Plaque & Hanging Pixel-RPG Control Dock */}
        <div className="order-first md:order-none w-full md:w-auto flex flex-col items-center shrink-0">
          <div
            className="relative rounded-[3px] px-7 sm:px-10 py-1.5 sm:py-2 text-center"
            style={{
              background: 'linear-gradient(180deg, #1b1d30 0%, #151727 100%)',
              border: '1.5px solid #c6a05b',
              boxShadow: 'inset 0 0 0 1.5px #0c0d19, 0 8px 22px rgba(0,0,0,0.85)',
            }}
          >
            {/* 4 Ornate Golden Pixel-Art Corner Fretworks */}
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -top-[1px] -left-[1px] w-6 h-6 sm:w-8 sm:h-8 pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -top-[1px] -right-[1px] w-6 h-6 sm:w-8 sm:h-8 -scale-x-100 pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -bottom-[1px] -left-[1px] w-6 h-6 sm:w-8 sm:h-8 -scale-y-100 pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -bottom-[1px] -right-[1px] w-6 h-6 sm:w-8 sm:h-8 -scale-x-100 -scale-y-100 pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />

            {/* Row 1: Crossed Swords · ศึกรีเลย์ 1v1 | เทิร์น X | คอสต์ทีม: X/15 */}
            <div
              className="flex items-center justify-center gap-2 sm:gap-2.5 text-xs sm:text-[15px] font-black tracking-wide whitespace-nowrap tabular-nums"
              style={{
                color: '#facc15',
                textShadow: '0 1.5px 0 #090612, 0 0 10px rgba(250,204,21,0.35)',
              }}
            >
              <span className="inline-flex items-center gap-1.5 text-[#fde047]">
                <svg
                  viewBox="0 0 24 24"
                  shapeRendering="crispEdges"
                  className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                  aria-hidden="true"
                >
                  <polygon points="3,3 7,3 17,13 13,17" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.2" />
                  <polygon points="21,3 17,3 7,13 11,17" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.2" />
                  <rect x="4" y="15" width="6" height="2.2" transform="rotate(-45 7 16)" fill="#facc15" />
                  <rect x="14" y="15" width="6" height="2.2" transform="rotate(45 17 16)" fill="#facc15" />
                  <line x1="6" y1="18" x2="3.5" y2="20.5" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
                  <line x1="18" y1="18" x2="20.5" y2="20.5" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
                </svg>
                <span>ศึกรีเลย์ 1v1</span>
              </span>
              <span className="text-[#8d7648] font-normal">|</span>
              <span className="text-[#fde047]">เทิร์น {combat.turnNumber || 1}</span>
              <span className="text-[#8d7648] font-normal">|</span>
              <span className="text-[#fde047]">
                คอสต์ทีม: {teamCost}/{MAX_TEAM_COST}
              </span>
            </div>

            {/* Row 2: รอบที่ X | 📍 Zone | ⚡ นำความเร็ว (A vs B) */}
            <div className="mt-1 pt-1 border-t border-[#c6a05b]/30 text-[10px] sm:text-xs font-bold text-slate-100 tabular-nums flex items-center justify-center gap-2 whitespace-nowrap">
              <span>รอบที่ {combat.zoneStage || 1}</span>
              <span className="text-[#78694e]">|</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#94a3b8] shrink-0" />
                <span>{encounterLabel}</span>
              </span>
              <span className="hidden md:inline text-[#78694e]">|</span>
              <span
                className={`hidden md:inline-flex items-center gap-1 font-extrabold ${
                  speedComp.allyFirst ? 'text-[#67e8f9]' : 'text-rose-300'
                }`}
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.9)' }}
              >
                <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current shrink-0" />
                <span>
                  {speedComp.allyFirst
                    ? `นำความเร็ว (${speedComp.allySpd} vs ${speedComp.enemySpd})`
                    : `ศัตรูเร็วกว่า (${speedComp.enemySpd} vs ${speedComp.allySpd})`}
                </span>
              </span>
            </div>
          </div>

          {/* Hanging Control Dock (ออโต้, เร็ว, เสียง, รีเซ็ต, ล็อบบี้) */}
          <div className="relative pt-1">
            {/* Two Golden Vertical Hanger Bars */}
            <span
              className="absolute top-0 left-5 w-[3px] h-1.5 bg-gradient-to-b from-[#b08d4b] to-[#6e5528] pointer-events-none"
              aria-hidden="true"
            />
            <span
              className="absolute top-0 right-5 w-[3px] h-1.5 bg-gradient-to-b from-[#b08d4b] to-[#6e5528] pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="flex items-center gap-1 sm:gap-1.5 px-1.5 py-1 rounded-[3px] text-[10px] sm:text-[11px]"
              style={{
                backgroundColor: '#181a2c',
                border: '1.5px solid #9c7f49',
                boxShadow: 'inset 0 0 0 1px #0d0e1a, 0 6px 16px rgba(0,0,0,0.85)',
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setCombat((prev) => ({
                    ...prev,
                    mode: prev.mode === 'auto' ? 'manual' : 'auto',
                  }))
                }
                className={`px-2 sm:px-2.5 py-1 rounded-[2px] font-black flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                  combat.mode === 'auto'
                    ? 'bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#d97706] text-[#140d04] border border-[#fef08a] shadow-[0_0_12px_rgba(250,204,21,0.65),inset_0_-2px_0_rgba(146,64,14,0.45)]'
                    : 'bg-[#23263d] text-slate-200 border border-[#52587a] hover:brightness-115'
                }`}
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span>{combat.mode === 'auto' ? 'ออโต้: เปิด' : 'ออโต้: ปิด'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setCombat((prev) => ({
                    ...prev,
                    speedMult: prev.speedMult === 1 ? 2 : prev.speedMult === 2 ? 3 : 1,
                  }))
                }
                className={`px-2 sm:px-2.5 py-1 rounded-[2px] font-black flex items-center gap-1 cursor-pointer transition whitespace-nowrap tabular-nums border ${
                  combat.speedMult > 1
                    ? 'bg-[#3d2c19] border-[#eab308] text-[#fde047] shadow-[0_0_8px_rgba(234,179,8,0.35)]'
                    : 'bg-[#2b221e] border-[#a87439] text-[#fbbf24] hover:brightness-120'
                }`}
              >
                <FastForward className="w-3 h-3 fill-current shrink-0" />
                <span>เร็ว x{combat.speedMult}</span>
              </button>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className={`px-2 sm:px-2.5 py-1 rounded-[2px] font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap border ${
                  muted
                    ? 'bg-[#2a2230] border-[#785a7a] text-rose-300 hover:brightness-115'
                    : 'bg-[#23293d] border-[#616e91] text-[#93c5fd] hover:brightness-115'
                }`}
                aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>เสียง</span>
              </button>

              <button
                type="button"
                onClick={handleResetMatch}
                className="px-2 sm:px-2.5 py-1 rounded-[2px] font-bold bg-[#202a36] border border-[#52607a] text-[#6ee7b7] hover:brightness-115 flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
                title="เริ่มการต่อสู้ใหม่"
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span>รีเซ็ต</span>
              </button>

              {onExitWithoutClaim && (
                <button
                  type="button"
                  onClick={onExitWithoutClaim}
                  className="px-2 sm:px-2.5 py-1 rounded-[2px] font-bold bg-[#381d25] border border-[#9f4450] text-[#fda4af] hover:brightness-115 flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
                  title="กลับหน้าหลัก"
                >
                  <LogOut className="w-3 h-3 shrink-0" />
                  <span>ล็อบบี้</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* TOP-RIGHT: Enemy 5-Unit Relay Roster + Active Arrancar Status */}
        <div className="flex flex-col items-end gap-1 sm:gap-1.5 min-w-0 max-w-[48%] md:max-w-[33%]">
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
                {activeEnemy.statusStunTurns > 0 && (
                  <span className="text-amber-200 font-black">
                    · 🔒 พันธนาการ (ห้ามขยับ/ตี {activeEnemy.statusStunTurns}T)
                  </span>
                )}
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
      <main
        className="relative flex-1 w-full overflow-hidden"
        style={{ containerType: 'inline-size' }}
      >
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
        {activeAlly && (() => {
          const isAllyCaptain =
            activeAlly.faction === 'captain' ||
            String(activeAlly.id).includes('captain') ||
            /captain_\d+/i.test(String(activeAlly.image || ''));
          const isAllyReaper =
            !isAllyCaptain &&
            (activeAlly.faction === 'reaper' || /reaper_\d+/i.test(String(activeAlly.image || ''))) &&
            !activeAlly.isArrancar &&
            activeAlly.faction !== 'arrancar';
          const isAllyMaskActive = Boolean(activeAlly.isMasked && (activeAlly.maskTurnsLeft || 0) > 0);
          const showFullHollowAura = Boolean(
            isAllyMaskActive &&
              getCaptainId(activeAlly) !== 1 &&
              (maskTransformStep === null || maskTransformStep >= 5)
          );

          return (
          <div
            style={{
              position: 'absolute',
              left: isPlayerMeleeDash ? '61%' : isPlayerBankaiStep ? '30%' : '26%',
              top: isPlayerMeleeDash ? '68.5%' : '70%',
              transform: 'translate(-50%, -78%)',
              transition: `left ${dashTransitionMs}ms cubic-bezier(0.22, 1, 0.36, 1), top ${dashTransitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              zIndex: isPlayerMeleeDash ? 35 : 30,
            }}
            className="flex flex-col items-center"
          >
            {/* Giant Purple Lightning Eastern Dragon Spirit during Bankai (suppressed for Captains #1 & #2 Void Samurai Bankai) */}
            {isPlayerBankaiAnim && getCaptainId(activeAlly) !== 1 && getCaptainId(activeAlly) !== 2 && (
              <div className="absolute -left-24 -top-28 sm:-left-32 sm:-top-32 z-10 pointer-events-none">
                <PurpleLightningDragonAura active={isPlayerBankaiAnim} />
              </div>
            )}

            {/* Gold Isometric Diamond Tile positioned snugly under feet */}
            <div
              className={`absolute ${
                isAllyReaper ? 'left-[42.5%] bottom-[13.5%]' : 'left-1/2 bottom-[11%]'
              } -translate-x-1/2 translate-y-1/2 pointer-events-none -z-10`}
              aria-hidden="true"
            >
              <div className="relay-diamond-gold w-14 h-14 sm:w-[72px] sm:h-[72px] lg:w-20 lg:h-20" />
              {/* Soft Grounded Contact Shadow directly under fighter's feet */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-4 sm:w-24 sm:h-5 rounded-full pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 55%, transparent 78%)',
                }}
                aria-hidden="true"
              />
              {/* Golden Landing Shockwave Ring when incoming relay fighter leaps onto the stage */}
              {allyRelayPhase === 'leap_in' && (
                <div
                  className="absolute left-1/2 top-1/2 w-24 h-12 sm:w-32 sm:h-16 rounded-full border-2 border-amber-300 pointer-events-none animate-relay-land-ring"
                  style={{
                    boxShadow: '0 0 16px rgba(250, 204, 21, 0.85), inset 0 0 10px rgba(254, 240, 138, 0.65)',
                  }}
                />
              )}
            </div>

            {/* Persistent Bankai Form Golden-Purple Aura (non-Captain #1/#2) */}
            {(activeAlly.bankaiTurnsLeft || 0) > 0 &&
              !activeAlly.isMasked &&
              getCaptainId(activeAlly) !== 1 &&
              getCaptainId(activeAlly) !== 2 && (
              <div
                style={{
                  background:
                    'radial-gradient(circle, rgba(250,204,21,0.34) 0%, rgba(168,85,247,0.28) 52%, transparent 76%)',
                }}
                className="absolute -inset-4 rounded-full pointer-events-none z-10 animate-pulse"
                aria-hidden="true"
              />
            )}

            {/* Dark Crimson & Black Spiritual Aura erupts on Step 3 & remains active */}
            <div
              className={`absolute inset-0 pointer-events-none z-10 ${
                isAllyReaper ? '-translate-x-[7.5%]' : ''
              }`}
              aria-hidden="true"
            >
              <CrimsonHollowAura active={showFullHollowAura} />
            </div>

            {/* Large Chibi Pixel-Art Sprite Container */}
            <div
              className={`relative z-20 w-36 h-36 sm:w-48 sm:h-48 lg:w-52 lg:h-52 ${
                allyRelayPhase === 'kneel'
                  ? 'animate-reaper-kneel'
                  : allyRelayPhase === 'leap_out'
                    ? 'animate-relay-leap-out'
                    : allyRelayPhase === 'leap_in'
                      ? 'animate-relay-leap-in'
                      : animStage === 'move' &&
                          actorMotion?.isEnemy === false &&
                          !isPlayerCaptainBasicCombo &&
                          !isPlayerCaptainOneShikai &&
                          !isPlayerCaptainOneBankaiAttack &&
                          !isPlayerCaptainOneMaskAttack &&
                          !isPlayerCaptainOneMaskCero &&
                          !(isPlayerBankaiAnim && (getCaptainId(activeAlly) === 1 || getCaptainId(activeAlly) === 2)) &&
                          !(isAllyReaper && (isPlayerMeleeDash || isPlayerHollowMeleeCombo || isPlayerByakurai || isPlayerBakudo1 || isPlayerKaidoHeal))
                        ? 'animate-combat-dash'
                        : animStage === 'impact' && actorMotion?.isEnemy === true
                          ? 'animate-reaper-hit-recoil'
                          : isPlayerCaptainBasicCombo ||
                              isPlayerCaptainOneShikai ||
                              isPlayerCaptainOneBankaiAttack ||
                              (isAllyCaptain &&
                                getCaptainId(activeAlly) === 1 &&
                                (Number(activeAlly?.bankaiTurnsLeft || 0) <= 0 ||
                                  isAllyMaskActive ||
                                  captainMask24Step !== null ||
                                  captainMaskEnd24Step !== null)) ||
                              (isAllyReaper &&
                                (isPlayerMeleeDash ||
                                  isPlayerHollowMeleeCombo ||
                                  ((isPlayerByakurai || isPlayerBakudo1 || isPlayerKaidoHeal) && animStage !== 'idle')))
                            ? ''
                            : 'animate-combat-idle'
              }`}
            >
              {isAllyCaptain ? (
                <ModularCaptainSprite
                  unit={activeAlly.isMasked ? { ...activeAlly, equippedMask: null } : activeAlly}
                  facing="right"
                  animStage={animStage}
                  bankaiStepOverride={bankaiStepOverride}
                  bankaiAttackStep={isPlayerCaptainOneBankaiAttack ? captainBankaiAttackStep : null}
                  bankaiEndStep={captainBankaiEndStep}
                  mask24Step={captainMask24Step}
                  maskEnd24Step={captainMaskEnd24Step}
                  maskAttack24Step={isPlayerCaptainOneMaskAttack ? captainMaskAttack24Step : null}
                  maskCero24Step={isPlayerCaptainOneMaskCero ? captainMaskCero24Step : null}
                  basicComboStep={isPlayerCaptainBasicCombo ? captainBasicStep : null}
                  shikaiComboStep={isPlayerCaptainOneShikai ? captainShikaiStep : null}
                  speedFactor={speedFactor}
                  isActiveActor={animStage !== 'idle' && actorMotion?.isEnemy === false}
                  isTakingHit={animStage === 'impact' && actorMotion?.isEnemy === true}
                  actionType={activeAnim?.actionType || null}
                  animated={activeAlly.hp > 0 && allyRelayPhase === 'idle'}
                />
              ) : isAllyReaper ? (
                <>
                  <ReaperCombatSprite
                    unit={activeAlly}
                    facing="right"
                    animStage={animStage}
                    isActiveActor={animStage !== 'idle' && actorMotion?.isEnemy === false}
                    actionKind={activeAnim?.actionType === 'skill' ? 'KIDO' : 'SWORD'}
                    isByakurai={isPlayerByakurai}
                    isBakudo1={isPlayerBakudo1}
                    isKaidoHeal={isPlayerKaidoHeal}
                    isTakingHit={animStage === 'impact' && actorMotion?.isEnemy === true}
                    isKneelingKo={allyRelayPhase === 'kneel'}
                    hollowComboStep={isPlayerHollowMeleeCombo ? hollowComboStep : null}
                    speedFactor={speedFactor}
                    maskTransformStep={maskTransformStep}
                    maskShardProgress={maskShardProgress}
                  />
                  {/* Seamless fingertip-locked Byakurai laser extending straight to the enemy */}
                  {isPlayerByakurai && isPlayerAttackVfx && (
                    <ByakuraiLightningBeam active isImpact={animStage === 'impact'} />
                  )}
                  {/* Single continuous braided golden Bakudō #1 rope from pointing fingertip to enemy */}
                  {isPlayerBakudo1 && (animStage === 'vfx' || animStage === 'impact') && (
                    <BakudoSaiRopeBeam active />
                  )}
                </>
              ) : (
                <div
                  className={`w-full h-full ${
                    animStage === 'vfx' && actorMotion?.isEnemy === false
                      ? 'animate-combat-strike'
                      : ''
                  }`}
                >
                  <div className="w-full h-full -scale-x-100">
                    <CharacterAvatar
                      char={activeAlly.isMasked ? { ...activeAlly, equippedMask: null } : activeAlly}
                      sizeClass="w-full h-full"
                      animated={activeAlly.hp > 0}
                      noMargin
                      autoSignatureWeapon
                    />
                  </div>
                </div>
              )}

              {/* Fallback Hollow Mask & 5-Step Hand/Shard Overlays for non-Reaper units (suppressed for Captain #1's native 24-frame Hollow Mask) */}
              {!isAllyReaper && !(isAllyCaptain && getCaptainId(activeAlly) === 1) && (
                <>
                  <HollowMaskSpriteOverlay
                    active={
                      isAllyMaskActive &&
                      (maskTransformStep === null || maskTransformStep >= 3)
                    }
                    halfMask={maskTransformStep === 3 || maskTransformStep === 4}
                    shardProgress={maskShardProgress}
                  />
                  <FallbackMaskTransformOverlay
                    step={maskTransformStep === 2 ? 1 : maskTransformStep === 3 || maskTransformStep === 4 ? 2 : null}
                    shardProgress={maskShardProgress}
                  />
                </>
              )}
            </div>
          </div>
          );
        })()}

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
            <div className="w-24 h-24 sm:w-28 sm:h-28">
              {assistRunner.faction === 'reaper' || /reaper_\d+/i.test(String(assistRunner.image || '')) ? (
                <ReaperCombatSprite
                  unit={assistRunner}
                  facing="right"
                  animStage={animStage}
                  isActiveActor
                  actionKind={activeAnim?.actionType === 'assist_heal' ? 'KIDO' : 'SWORD'}
                  isKaidoHeal={activeAnim?.actionType === 'assist_heal'}
                  speedFactor={speedFactor}
                />
              ) : (
                <div className="w-full h-full -scale-x-100">
                  <CharacterAvatar char={assistRunner} sizeClass="w-full h-full" noMargin autoSignatureWeapon />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ARENA BEAM VFX: Black-and-Red Hollow Cero / Golden Rikujōkōrō / Purple-Cyan Lightning */}
        {isPlayerCaptainOneBankaiAttack || isPlayerCaptainOneMaskCero || isPlayerCaptainOneMaskAttack ? (
          null
        ) : isPlayerHollowCero ? (
          <BlackRedHollowCeroBeam active={isPlayerHollowCero} />
        ) : isPlayerBankaiAnim || isPlayerBakudo1 || isPlayerByakurai || isPlayerKaidoHeal || isPlayerHollowMeleeCombo || isPlayerCaptainBasicCombo || isPlayerCaptainOneShikai || isPlayerCaptainOneMaskAttack || isRankCBBasicAttack ? (
          null
        ) : isPlayerRikujokoro ? (
          <RikujokoroBindingBeam active={isPlayerRikujokoro} />
        ) : (
          <PurpleLightningBeam active={isPlayerAttackVfx} isBankai={isPlayerBankaiAnim} />
        )}

        {/* RIGHT FIGHTER: Glowing Red Tactical Diamond Tile + Large Arrancar Sprite */}
        {activeEnemy && (
          <div
            style={{
              position: 'absolute',
              left: isEnemyMeleeDash ? '39%' : '74%',
              top: isEnemyMeleeDash ? '69.5%' : '68%',
              transform: 'translate(-50%, -78%)',
              transition: `left ${dashTransitionMs}ms cubic-bezier(0.22, 1, 0.36, 1), top ${dashTransitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              zIndex: isEnemyMeleeDash ? 35 : 30,
            }}
            className="flex flex-col items-center"
          >
            {/* Red Isometric Diamond Tile positioned snugly under feet */}
            <div
              className="absolute left-1/2 bottom-[8%] -translate-x-1/2 translate-y-1/2 pointer-events-none -z-10"
              aria-hidden="true"
            >
              <div className="relay-diamond-red w-14 h-14 sm:w-[72px] sm:h-[72px] lg:w-20 lg:h-20" />
              {/* Soft Grounded Contact Shadow directly under enemy's feet */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-4 sm:w-24 sm:h-5 rounded-full pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 55%, transparent 78%)',
                }}
                aria-hidden="true"
              />
            </div>

            {/* Large Arrancar / Enemy Sprite Facing Left (frozen motionless while bound by Rikujōkōrō) */}
            <div
              className={`relative z-20 w-36 h-36 sm:w-48 sm:h-48 lg:w-52 lg:h-52 ${
                (activeEnemy.statusStunTurns || 0) > 0 ||
                (activeAnim?.actionType === 'stunned' && activeAnim?.isEnemy)
                  ? ''
                  : animStage === 'move' && actorMotion?.isEnemy === true
                    ? 'animate-combat-dash-rev'
                    : (animStage === 'impact' &&
                        actorMotion?.isEnemy === false &&
                        !isPlayerKaidoHeal &&
                        !activeAnim?.isSelfHeal) ||
                        (isPlayerHollowMeleeCombo && (hollowComboStep === 3 || hollowComboStep === 5)) ||
                        (isPlayerCaptainBasicCombo &&
                          (captainBasicStep === 11 ||
                            captainBasicStep === 14 ||
                            captainBasicStep === 16)) ||
                        (isPlayerCaptainOneMaskAttack &&
                          (captainMaskAttack24Step === 12 ||
                            captainMaskAttack24Step === 13 ||
                            captainMaskAttack24Step === 14 ||
                            captainMaskAttack24Step === 15 ||
                            captainMaskAttack24Step === 16 ||
                            captainMaskAttack24Step === 17 ||
                            captainMaskAttack24Step === 18)) ||
                        (isPlayerCaptainOneMaskCero &&
                          (captainMaskCero24Step === 14 ||
                            captainMaskCero24Step === 15 ||
                            captainMaskCero24Step === 16 ||
                            captainMaskCero24Step === 17 ||
                            captainMaskCero24Step === 18)) ||
                        (isPlayerCaptainOneBankaiAttack &&
                          (captainBankaiAttackStep === 11 ||
                            captainBankaiAttackStep === 12 ||
                            captainBankaiAttackStep === 13 ||
                            captainBankaiAttackStep === 14 ||
                            captainBankaiAttackStep === 15 ||
                            captainBankaiAttackStep === 16 ||
                            captainBankaiAttackStep === 17)) ||
                        (isPlayerCaptainOneShikai &&
                          (captainShikaiStep === 5 ||
                            captainShikaiStep === 9 ||
                            captainShikaiStep === 14 ||
                            captainShikaiStep === 18 ||
                            captainShikaiStep === 22 ||
                            captainShikaiStep === 23 ||
                            captainShikaiStep === 25 ||
                            captainShikaiStep === 26))
                      ? 'animate-combat-hit'
                      : 'animate-combat-idle'
              }`}
            >
              {(activeEnemy.faction === 'reaper' || /reaper_\d+/i.test(String(activeEnemy.image || ''))) &&
              !activeEnemy.isArrancar &&
              activeEnemy.faction !== 'arrancar' ? (
                <ReaperCombatSprite
                  unit={activeEnemy}
                  facing="left"
                  animStage={animStage}
                  isActiveActor={animStage !== 'idle' && actorMotion?.isEnemy === true}
                  actionKind={activeAnim?.actionType === 'skill' ? 'KIDO' : 'SWORD'}
                />
              ) : activeEnemy.faction === 'arrancar' || /arrancar_\d+/i.test(String(activeEnemy.image || '')) ? (
                <CharacterAvatar
                  char={activeEnemy}
                  sizeClass="w-full h-full"
                  noMargin
                  autoSignatureWeapon
                />
              ) : (
                <img
                  src={activeEnemy.image || '/monsters/boss_01.png'}
                  alt={activeEnemy.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain [image-rendering:pixelated] drop-shadow-[0_12px_20px_rgba(0,0,0,0.9)]"
                />
              )}
            </div>

            {/* 5-Phase Golden Bakudō Confinement Overlay (1 Turn Lock -> Crack -> Shatter -> Dissolve) */}
            <RikujokoroEnemyBindOverlay
              phase={
                enemyBindBreakPhase !== 'idle'
                  ? enemyBindBreakPhase
                  : (isPlayerRikujokoro || isPlayerBakudo1) && animStage === 'impact'
                    ? 'impact'
                    : (activeEnemy.statusStunTurns || 0) > 0 ||
                        (activeAnim?.actionType === 'stunned' && activeAnim?.isEnemy)
                      ? 'confined'
                      : 'idle'
              }
            />

            {/* Impact FX Overlay on Enemy (suppressed for self-heal Kaidō and Rank C-B basic) */}
            {animStage === 'impact' &&
              !activeAnim?.isEnemy &&
              !isRankCBBasicAttack &&
              !isPlayerBankaiAnim &&
              !isPlayerCaptainBasicCombo &&
              !isPlayerCaptainOneShikai &&
              !isPlayerCaptainOneBankaiAttack &&
              !isPlayerCaptainOneMaskAttack &&
              !isPlayerCaptainOneMaskCero &&
              !isPlayerKaidoHeal &&
              !activeAnim?.isSelfHeal &&
              (isPlayerBankaiAnim ? (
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
              ) : (
                <HadoKidoImpactBurst
                  active
                  variant={
                    activeAnim?.usedHollowMask
                      ? 'hollow'
                      : isPlayerRikujokoro || isPlayerBakudo1
                        ? 'bind'
                        : isPlayerByakurai
                          ? 'byakurai'
                          : 'hado'
                  }
                />
              ))}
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
            ) : hit.isBindLock ? (
              <div
                className="text-2xl sm:text-4xl font-black tracking-wide text-amber-300"
                style={{
                  textShadow:
                    '0 3px 0 #120924, 0 0 18px rgba(250, 204, 21, 0.95)',
                }}
              >
                BOUND!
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
      <footer className="relative z-30 bg-gradient-to-b from-[#17112b] via-[#100c1f] to-[#090612] border-t-2 border-[#d4af37] safe-x safe-bottom pt-1.5 sm:py-2 flex flex-col gap-1.5 sm:gap-2 shadow-[0_-12px_30px_rgba(0,0,0,0.85)] combat-landscape-footer">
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

        {/* Auto-Switching Faction Command Dock: Bankai Mode (1 btn) / Hollow Mask Mode (2 btns) / Reaper (5) / Captain (6) / Arrancar (6) */}
        <div
          className={`relative flex items-center ${
            (activeAlly?.bankaiTurnsLeft || 0) > 0 ||
            (activeAlly?.isMasked && (activeAlly?.maskTurnsLeft || 0) > 0)
              ? 'justify-center gap-4 sm:gap-7'
              : 'justify-around sm:justify-evenly gap-1.5 sm:gap-3'
          } px-2 sm:px-4 py-1.5 sm:py-2 rounded-sm overflow-x-auto no-scrollbar`}
          style={{
            background: 'linear-gradient(180deg, #1b1c31 0%, #151629 100%)',
            border: '1.5px solid rgba(208, 172, 102, 0.85)',
            boxShadow: 'inset 0 0 0 1px rgba(255, 226, 156, 0.18), 0 6px 20px rgba(0, 0, 0, 0.7)',
          }}
        >
          {(activeAlly?.bankaiTurnsLeft || 0) > 0 ? (
            /* Bankai Awakened Mode: Single Centered "โจมตี (บังไค)" Button */
            <button
              type="button"
              disabled={animStage !== 'idle' || isMaskSummoning || isAllyRelaying || combat.phase !== 'ACTION_SELECTION'}
              onClick={() => handlePlayerAction('basic')}
              title={`โจมตี (บังไค) · เหลือ ${activeAlly.bankaiTurnsLeft} เทิร์น`}
              aria-label="โจมตี (บังไค)"
              className="relative w-16 h-16 sm:w-[76px] sm:h-[76px] shrink-0 flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-110 active:scale-95 drop-shadow-[0_0_16px_rgba(168,85,247,0.82)] disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              <img
                src="/sprites/ui/cmd/captain_bankai_attack.png"
                alt="โจมตี (บังไค)"
                className="w-full h-full object-contain pointer-events-none select-none"
              />
            </button>
          ) : activeAlly?.isMasked && (activeAlly?.maskTurnsLeft || 0) > 0 ? (
            /* Hollow Mask Mode: ONLY 2 Centered Hollow Attack Buttons ("โจมตี" & "โจมตี (หน้ากาก)") */
            <>
              <button
                type="button"
                disabled={animStage !== 'idle' || isMaskSummoning || isAllyRelaying || combat.phase !== 'ACTION_SELECTION'}
                onClick={() => handlePlayerAction('basic')}
                title={`โจมตี (โหมดฮอลโลว์) · เหลือ ${activeAlly.maskTurnsLeft} เทิร์น`}
                aria-label="โจมตี"
                className="relative w-16 h-16 sm:w-[76px] sm:h-[76px] shrink-0 flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-110 active:scale-95 drop-shadow-[0_0_14px_rgba(220,38,38,0.75)] disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <img
                  src="/sprites/ui/cmd/hollow_attack.png"
                  alt="โจมตี"
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              </button>

              <button
                type="button"
                disabled={
                  animStage !== 'idle' ||
                  isMaskSummoning ||
                  isAllyRelaying ||
                  combat.phase !== 'ACTION_SELECTION' ||
                  (activeAlly?.skillCooldown || 0) > 0
                }
                onClick={() => handlePlayerAction('skill')}
                title={`โจมตี (หน้ากาก) · ซีโร่ทมิฬ`}
                aria-label="โจมตี (หน้ากาก)"
                className={`relative w-16 h-16 sm:w-[76px] sm:h-[76px] shrink-0 flex items-center justify-center transition-transform duration-150 ${
                  (activeAlly?.skillCooldown || 0) === 0
                    ? 'cursor-pointer hover:scale-110 active:scale-95 drop-shadow-[0_0_16px_rgba(239,68,68,0.85)] disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:scale-100'
                    : 'opacity-45 grayscale cursor-not-allowed'
                }`}
              >
                <img
                  src="/sprites/ui/cmd/hollow_mask_attack.png"
                  alt="โจมตี (หน้ากาก)"
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
                {(activeAlly?.skillCooldown || 0) > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-[#090612] border border-red-400/90 text-[10px] font-black text-red-200 leading-none tabular-nums">
                    {activeAlly.skillCooldown}T
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
          {/* 1. Basic Attack (โจมตี / โจมตีปกติ) */}
          <button
            type="button"
            disabled={animStage !== 'idle' || isMaskSummoning || isAllyRelaying || combat.phase !== 'ACTION_SELECTION'}
            onClick={() => handlePlayerAction('basic')}
            title={activeAllyFaction === 'arrancar' ? 'โจมตีปกติ · ดาบอาร์รันคาร์' : 'โจมตี'}
            aria-label={activeAllyFaction === 'arrancar' ? 'โจมตีปกติ' : 'โจมตี'}
            className="relative w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-110 active:scale-95 disabled:opacity-45 disabled:grayscale disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <img
              src={
                activeAllyFaction === 'arrancar'
                  ? '/sprites/ui/cmd/arrancar_attack.png'
                  : '/sprites/ui/cmd/reaper_attack.png'
              }
              alt={activeAllyFaction === 'arrancar' ? 'โจมตีปกติ' : 'โจมตี'}
              className="w-full h-full object-contain pointer-events-none select-none"
            />
          </button>

          {/* 2. Special Skill: วิถีมาร (Reaper) / ชิไค (Captain) / บาล่า (Arrancar) */}
          <button
            type="button"
            disabled={
              animStage !== 'idle' ||
              isMaskSummoning ||
              isAllyRelaying ||
              combat.phase !== 'ACTION_SELECTION' ||
              (activeAlly?.skillCooldown || 0) > 0
            }
            onClick={() => handlePlayerAction('skill')}
            title={
              activeAllyFaction === 'arrancar'
                ? 'บาล่า · กระสุนเร็ว'
                : activeAllyFaction === 'captain'
                  ? activeAlly?.specialSkill?.name || 'ชิไค'
                  : activeAlly?.specialSkill?.name || 'วิถีมาร'
            }
            aria-label={
              activeAllyFaction === 'arrancar'
                ? 'บาล่า'
                : activeAllyFaction === 'captain'
                  ? 'ชิไค'
                  : 'วิถีมาร'
            }
            className={`relative w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 flex items-center justify-center transition-transform duration-150 ${
              (activeAlly?.skillCooldown || 0) === 0
                ? 'cursor-pointer hover:scale-110 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:scale-100'
                : 'opacity-45 grayscale cursor-not-allowed'
            }`}
          >
            <img
              src={
                activeAllyFaction === 'arrancar'
                  ? '/sprites/ui/cmd/arrancar_bala.png'
                  : activeAllyFaction === 'captain'
                    ? '/sprites/ui/cmd/captain_shikai.png'
                    : '/sprites/ui/cmd/reaper_kido.png'
              }
              alt={
                activeAllyFaction === 'arrancar'
                  ? 'บาล่า'
                  : activeAllyFaction === 'captain'
                    ? 'ชิไค'
                    : 'วิถีมาร'
              }
              className="w-full h-full object-contain pointer-events-none select-none"
            />
            {(activeAlly?.skillCooldown || 0) > 0 && (
              <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-[#090612] border border-purple-400/85 text-[10px] font-black text-purple-200 leading-none tabular-nums">
                {activeAlly.skillCooldown}T
              </span>
            )}
          </button>

          {/* 3. Release / Hollow Mask (ปลดปล่อย for Reaper & Captain) OR Cero (เซโร่ for Arrancar) */}
          {activeAllyFaction === 'arrancar' ? (
            <button
              type="button"
              disabled={
                animStage !== 'idle' ||
                isMaskSummoning ||
                isAllyRelaying ||
                combat.phase !== 'ACTION_SELECTION' ||
                (activeAlly?.skillCooldown || 0) > 0
              }
              onClick={() => handlePlayerAction('skill')}
              title="เซโร่ · ลำแสงทำลาย"
              aria-label="เซโร่"
              className={`relative w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 flex items-center justify-center transition-transform duration-150 ${
                (activeAlly?.skillCooldown || 0) === 0
                  ? 'cursor-pointer hover:scale-110 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:scale-100'
                  : 'opacity-45 grayscale cursor-not-allowed'
              }`}
            >
              <img
                src="/sprites/ui/cmd/arrancar_cero.png"
                alt="เซโร่"
                className="w-full h-full object-contain pointer-events-none select-none"
              />
              {(activeAlly?.skillCooldown || 0) > 0 && (
                <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-[#090612] border border-rose-400/85 text-[10px] font-black text-rose-200 leading-none tabular-nums">
                  {activeAlly.skillCooldown}T
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={
                !canUseActiveHollowMask ||
                animStage !== 'idle' ||
                isMaskSummoning ||
                isAllyRelaying ||
                combat.phase !== 'ACTION_SELECTION' ||
                Boolean(activeAlly?.isMasked) ||
                Boolean(activeAlly?.maskUsed)
              }
              onClick={handleEquipHollowMask}
              title={
                !canUseActiveHollowMask
                  ? 'ปลดปล่อย (ต้องมีพลังหน้ากากฮอลโลว์)'
                  : activeAlly?.isMasked
                    ? `ปลดปล่อยหน้ากาก (${activeAlly.maskTurnsLeft}T)`
                    : activeAlly?.maskUsed
                      ? 'ใช้ครบโควตาแล้ว'
                      : 'ปลดปล่อยหน้ากากฮอลโลว์'
              }
              aria-label="ปลดปล่อย"
              className={`relative w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 flex items-center justify-center transition-transform duration-150 ${
                canUseActiveHollowMask && activeAlly?.isMasked
                  ? 'drop-shadow-[0_0_14px_rgba(244,63,94,0.95)] cursor-not-allowed'
                  : canUseActiveHollowMask && !activeAlly?.maskUsed
                    ? 'cursor-pointer hover:scale-110 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:scale-100'
                    : 'opacity-45 grayscale cursor-not-allowed'
              }`}
            >
              <img
                src="/sprites/ui/cmd/reaper_release.png"
                alt="ปลดปล่อย"
                className="w-full h-full object-contain pointer-events-none select-none"
              />
              {canUseActiveHollowMask && activeAlly?.isMasked && (
                <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-rose-700 border border-rose-200 text-[10px] font-black text-white leading-none tabular-nums">
                  {activeAlly.maskTurnsLeft}T
                </span>
              )}
            </button>
          )}

          {/* 4. Ultimate Awakening (shown ONLY for Captain = บังไค and Arrancar = เรสสุเรคซิออน; hidden for Reaper 5-button dock) */}
          {activeAllyFaction !== 'reaper' && (
            <button
              type="button"
              disabled={
                activeAwakeningType !== 'BANKAI' ||
                animStage !== 'idle' ||
                isMaskSummoning ||
                isAllyRelaying ||
                combat.phase !== 'ACTION_SELECTION' ||
                (activeAlly?.bankaiTurnsLeft || 0) > 0 ||
                (activeAlly?.bankaiGauge || 0) < 100
              }
              onClick={() => handlePlayerAction('bankai')}
              title={
                activeAllyFaction === 'arrancar'
                  ? (activeAlly?.bankaiTurnsLeft || 0) > 0
                    ? `เรสสุเรคซิออน (${activeAlly.bankaiTurnsLeft}T)`
                    : `เรสสุเรคซิออน (${activeAlly?.bankaiGauge || 0}%)`
                  : (activeAlly?.bankaiTurnsLeft || 0) > 0
                    ? `บังไค (${activeAlly.bankaiTurnsLeft}T)`
                    : `บังไค (${activeAlly?.bankaiGauge || 0}%)`
              }
              aria-label={activeAllyFaction === 'arrancar' ? 'เรสสุเรคซิออน' : 'บังไค'}
              className={`relative w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 flex items-center justify-center transition-transform duration-150 ${
                activeAwakeningType === 'BANKAI' && (activeAlly?.bankaiTurnsLeft || 0) > 0
                  ? 'drop-shadow-[0_0_16px_rgba(250,204,21,0.95)] cursor-not-allowed'
                  : activeAwakeningType === 'BANKAI' && (activeAlly?.bankaiGauge || 0) >= 100
                    ? 'cursor-pointer hover:scale-110 active:scale-95 drop-shadow-[0_0_16px_rgba(250,204,21,0.9)]'
                    : 'opacity-55 cursor-not-allowed'
              }`}
            >
              <img
                src={
                  activeAllyFaction === 'arrancar'
                    ? '/sprites/ui/cmd/arrancar_resurreccion.png'
                    : '/sprites/ui/cmd/captain_bankai.png'
                }
                alt={activeAllyFaction === 'arrancar' ? 'เรสสุเรคซิออน' : 'บังไค'}
                className="w-full h-full object-contain pointer-events-none select-none"
              />
              {activeAwakeningType === 'BANKAI' && (
                <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-[#090612] border border-amber-400/90 text-[10px] font-black text-amber-200 leading-none tabular-nums">
                  {(activeAlly?.bankaiTurnsLeft || 0) > 0
                    ? `${activeAlly.bankaiTurnsLeft}T`
                    : `${activeAlly?.bankaiGauge || 0}%`}
                </span>
              )}
            </button>
          )}

          {/* 5. Tactical Switch (สลับตัว) */}
          <button
            type="button"
            disabled={
              animStage !== 'idle' ||
              isMaskSummoning ||
              isAllyRelaying ||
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
            title={`สลับตัว (${combat.playerSwitchTokens ?? 2}/2)`}
            aria-label="สลับตัว"
            className={`relative w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 flex items-center justify-center transition-transform duration-150 ${
              pendingTargetMode === 'switch'
                ? 'scale-110 drop-shadow-[0_0_14px_rgba(249,115,22,0.95)] cursor-pointer'
                : combat.playerSwitchTokens > 0 && livingBenchIndices.length > 0
                  ? 'cursor-pointer hover:scale-110 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:scale-100'
                  : 'opacity-45 grayscale cursor-not-allowed'
            }`}
          >
            <img
              src="/sprites/ui/cmd/cmd_switch.png"
              alt="สลับตัว"
              className="w-full h-full object-contain pointer-events-none select-none"
            />
            <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-[#090612] border border-amber-400/85 text-[10px] font-black text-amber-200 leading-none tabular-nums">
              {combat.playerSwitchTokens ?? 2}/2
            </span>
          </button>

          {/* 6. Bench Assist (ช่วยเหลือ) */}
          <button
            type="button"
            disabled={
              animStage !== 'idle' ||
              isMaskSummoning ||
              isAllyRelaying ||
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
            title={
              combat.playerAssistCooldown === 0
                ? 'ช่วยเหลือ'
                : `ช่วยเหลือ (คูลดาวน์ ${combat.playerAssistCooldown}T)`
            }
            aria-label="ช่วยเหลือ"
            className={`relative w-14 h-14 sm:w-[68px] sm:h-[68px] shrink-0 flex items-center justify-center transition-transform duration-150 ${
              pendingTargetMode === 'assist'
                ? 'scale-110 drop-shadow-[0_0_14px_rgba(20,184,166,0.95)] cursor-pointer'
                : combat.playerAssistCooldown === 0 && livingBenchIndices.length > 0
                  ? 'cursor-pointer hover:scale-110 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:scale-100'
                  : 'opacity-45 grayscale cursor-not-allowed'
            }`}
          >
            <img
              src="/sprites/ui/cmd/cmd_assist.png"
              alt="ช่วยเหลือ"
              className="w-full h-full object-contain pointer-events-none select-none"
            />
            {combat.playerAssistCooldown > 0 && (
              <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 rounded-full bg-[#090612] border border-teal-400/85 text-[10px] font-black text-teal-200 leading-none tabular-nums">
                {combat.playerAssistCooldown}T
              </span>
            )}
          </button>
            </>
          )}
        </div>
      </footer>

      {/* =================================================================== */}
      {/* 4. VICTORY / DEFEAT MODAL (Pixel-Art Stage Rewards & Item Drops)    */}
      {/* =================================================================== */}
      {(combat.phase === 'VICTORY' || combat.phase === 'DEFEAT') && animStage === 'idle' && (
        <div className="fixed inset-0 z-[200] bg-black/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div
            className="relative max-w-[780px] w-full rounded-[4px] px-5 sm:px-9 pb-5 sm:pb-7 pt-9 sm:pt-11 text-center"
            style={{
              background: 'linear-gradient(180deg, #2d2e4d 0%, #292a47 55%, #242540 100%)',
              border: '2px solid #c6a05b',
              boxShadow: 'inset 0 0 0 2px #141526, 0 24px 65px rgba(0,0,0,0.95)',
            }}
          >
            {/* 4 Ornate Pixel-Art Golden Fretwork Corners */}
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -top-[2px] -left-[2px] w-14 h-14 sm:w-[74px] sm:h-[74px] pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -top-[2px] -right-[2px] w-14 h-14 sm:w-[74px] sm:h-[74px] -scale-x-100 pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -bottom-[2px] -left-[2px] w-14 h-14 sm:w-[74px] sm:h-[74px] -scale-y-100 pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />
            <img
              src="/sprites/ui/victory/corner_tl.png"
              alt=""
              aria-hidden="true"
              className="absolute -bottom-[2px] -right-[2px] w-14 h-14 sm:w-[74px] sm:h-[74px] -scale-x-100 -scale-y-100 pointer-events-none select-none"
              style={{ imageRendering: 'pixelated' }}
            />

            {/* Floating Pixel-Art Spirit Wisps & Falling Sakura Petals */}
            {combat.phase === 'VICTORY' && (
              <>
                <img
                  src="/sprites/ui/victory/wisp_blue.png"
                  alt=""
                  aria-hidden="true"
                  className="hidden sm:block absolute left-7 top-16 w-11 h-14 pointer-events-none select-none animate-pulse"
                  style={{ imageRendering: 'pixelated' }}
                />
                <img
                  src="/sprites/ui/victory/wisp_orange.png"
                  alt=""
                  aria-hidden="true"
                  className="hidden sm:block absolute left-14 top-28 w-10 h-12 pointer-events-none select-none animate-pulse"
                  style={{ imageRendering: 'pixelated', animationDelay: '0.4s' }}
                />
                <img
                  src="/sprites/ui/victory/wisp_blue.png"
                  alt=""
                  aria-hidden="true"
                  className="hidden sm:block absolute right-14 top-10 w-10 h-13 pointer-events-none select-none animate-pulse"
                  style={{ imageRendering: 'pixelated', animationDelay: '0.2s' }}
                />
                <img
                  src="/sprites/ui/victory/wisp_orange.png"
                  alt=""
                  aria-hidden="true"
                  className="hidden sm:block absolute right-7 top-20 w-10 h-12 pointer-events-none select-none animate-pulse"
                  style={{ imageRendering: 'pixelated', animationDelay: '0.7s' }}
                />
                <img
                  src="/sprites/ui/victory/wisp_blue.png"
                  alt=""
                  aria-hidden="true"
                  className="hidden sm:block absolute right-12 top-32 w-10 h-13 pointer-events-none select-none animate-pulse"
                  style={{ imageRendering: 'pixelated', animationDelay: '1.1s' }}
                />
                {/* Scattered Sakura Petals */}
                <span className="hidden sm:block absolute left-20 top-12 w-3.5 h-2 rounded-full bg-[#fda4af] -rotate-45 opacity-90 pointer-events-none shadow-[0_0_6px_rgba(253,164,175,0.5)]" />
                <span className="hidden sm:block absolute left-[28%] top-11 w-3 h-2 rounded-full bg-[#fbcfe8] rotate-12 opacity-85 pointer-events-none" />
                <span className="hidden sm:block absolute right-[28%] top-11 w-3 h-2 rounded-full bg-[#fda4af] -rotate-12 opacity-85 pointer-events-none" />
                <span className="hidden sm:block absolute right-24 top-12 w-3.5 h-2 rounded-full bg-[#fbcfe8] rotate-45 opacity-90 pointer-events-none" />
                <span className="hidden sm:block absolute left-10 top-48 w-2.5 h-1.5 rounded-full bg-[#fda4af] -rotate-30 opacity-80 pointer-events-none" />
                <span className="hidden sm:block absolute right-10 top-44 w-2.5 h-1.5 rounded-full bg-[#fbcfe8] rotate-45 opacity-80 pointer-events-none" />
              </>
            )}

            {/* Top Crest: Crossed Katanas + Golden Laurel Wreath + Sakura + Flame */}
            <div className="mx-auto -mt-20 sm:-mt-24 mb-0.5 flex items-center justify-center">
              {combat.phase === 'VICTORY' ? (
                <img
                  src="/sprites/ui/victory/crest.png"
                  alt="Victory Crest"
                  className="w-40 sm:w-[196px] h-auto pointer-events-none select-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                  style={{ imageRendering: 'pixelated' }}
                />
              ) : (
                <div className="w-16 h-16 mt-6 rounded-full bg-[#161529] border-2 border-rose-500 flex items-center justify-center shadow-lg">
                  <Skull className="w-8 h-8 text-rose-400" />
                </div>
              )}
            </div>

            <h3
              className={`text-2xl sm:text-[34px] leading-tight font-black tracking-tight ${
                combat.phase === 'VICTORY'
                  ? 'text-[#facc15]'
                  : 'text-rose-400'
              }`}
              style={
                combat.phase === 'VICTORY'
                  ? {
                      background: 'linear-gradient(180deg, #fff3a1 0%, #facc15 52%, #d98218 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      filter:
                        'drop-shadow(0 2px 0 #120b1a) drop-shadow(1.5px 0 0 #120b1a) drop-shadow(-1.5px 0 0 #120b1a) drop-shadow(0 -1px 0 #120b1a)',
                    }
                  : { textShadow: '0 2px 0 #090612' }
              }
            >
              {combat.phase === 'VICTORY' ? 'ชัยชนะ · ทัพยมทูตพิชิตศึก!' : 'พ่ายแพ้ · กองกำลังถูกกวาดล้าง'}
            </h3>

            <p
              className="mt-1 text-xs sm:text-[15px] text-white font-bold tabular-nums flex items-center justify-center gap-1.5"
              style={{ textShadow: '1.5px 1.5px 0 #0d0c1c, -1px -1px 0 #0d0c1c' }}
            >
              <span>{encounterLabel}</span>
              <span className="text-slate-300">·</span>
              <span>จบศึกภายใน</span>
              <span className="inline-flex items-center justify-center w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-full bg-[#fef3c7] border-[1.5px] border-[#b45309] text-[#1e1b2e] text-[10px] leading-none shadow-sm">
                🕒
              </span>
              <span>{combat.turnNumber} เทิร์น</span>
            </p>

            {combat.phase === 'VICTORY' && (
              <div
                className="mt-5 relative rounded-[3px] px-3.5 sm:px-5 pb-4 sm:pb-5 pt-6 sm:pt-7 mx-auto max-w-[660px]"
                style={{
                  backgroundColor: '#1e2035',
                  border: '1.5px solid #c5a055',
                  boxShadow: 'inset 0 0 0 1px #101122, 0 6px 20px rgba(0,0,0,0.45)',
                }}
              >
                {/* ของรางวัลประจำด่าน Folded Gold Ribbon */}
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center justify-center whitespace-nowrap">
                  <span
                    className="w-3 h-5 -mr-1 bg-gradient-to-b from-[#9c7932] to-[#6e521b] border border-[#3a280a] rounded-l-[2px]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 35% 50%)' }}
                    aria-hidden="true"
                  />
                  <div
                    className="relative z-10 px-4 sm:px-5 py-0.5 rounded-[2px] text-[11px] sm:text-xs font-black text-white tracking-wide"
                    style={{
                      background: 'linear-gradient(180deg, #d7b66a 0%, #b59143 55%, #8f6c27 100%)',
                      border: '1.5px solid #4a3410',
                      boxShadow: 'inset 0 1px 0 rgba(255,244,199,0.65), 0 2px 4px rgba(0,0,0,0.6)',
                      textShadow: '1px 1px 0 #1c1205, -1px -1px 0 #1c1205, 1px -1px 0 #1c1205, -1px 1px 0 #1c1205',
                    }}
                  >
                    ของรางวัลประจำด่าน
                  </div>
                  <span
                    className="w-3 h-5 -ml-1 bg-gradient-to-b from-[#9c7932] to-[#6e521b] border border-[#3a280a] rounded-r-[2px]"
                    style={{ clipPath: 'polygon(0 0, 100% 0, 65% 50%, 100% 100%, 0 100%)' }}
                    aria-hidden="true"
                  />
                </div>

                {/* +โซล & +ค่าประสบการณ์ Pixel-Art Reward Pills */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 max-w-[460px] mx-auto">
                  <div
                    className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-[4px]"
                    style={{
                      backgroundColor: '#232440',
                      border: '1.5px solid #595c8c',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08), 0 2px 6px rgba(0,0,0,0.45)',
                    }}
                  >
                    <img
                      src="/sprites/ui/victory/icon_soul.png"
                      alt="โซล"
                      className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 select-none"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <span
                      className="text-sm sm:text-base font-black text-[#facc15] tabular-nums whitespace-nowrap"
                      style={{ textShadow: '1.5px 1.5px 0 #090612, -1px -1px 0 #090612' }}
                    >
                      +{(combat.totalLoot?.soul || 250).toLocaleString()} โซล
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-[4px]"
                    style={{
                      backgroundColor: '#232440',
                      border: '1.5px solid #595c8c',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08), 0 2px 6px rgba(0,0,0,0.45)',
                    }}
                  >
                    <img
                      src="/sprites/ui/victory/icon_exp.png"
                      alt="ค่าประสบการณ์"
                      className="w-8 h-7 sm:w-10 sm:h-9 shrink-0 select-none"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <span
                      className="text-sm sm:text-base font-black text-[#5ce1e6] tabular-nums whitespace-nowrap"
                      style={{ textShadow: '1.5px 1.5px 0 #090612, -1px -1px 0 #090612' }}
                    >
                      +{(combat.totalLoot?.exp || 420).toLocaleString()} ค่าประสบการณ์
                    </span>
                  </div>
                </div>

                {/* ไอเทมที่ได้รับ Divider */}
                <div className="mt-3.5 mb-3 flex items-center gap-2.5 text-xs sm:text-[13px] font-black text-white tracking-wide">
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#9488a8]/70 to-[#c5a055]/80" />
                  <span style={{ textShadow: '1px 1px 0 #0b0a18' }}>ไอเทมที่ได้รับ</span>
                  <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#9488a8]/70 to-[#c5a055]/80" />
                </div>

                {/* 5 Pixel-Art Item Drop Cards */}
                <div className="grid grid-cols-5 gap-2 sm:gap-3.5">
                  {[
                    { name: 'เศษชิ้นส่วนฮอลโลว์', qty: 1, img: '/sprites/ui/victory/drop_hollow_fragment.png' },
                    { name: 'ผลึกแรงดันวิญญาณ', qty: 3, img: '/sprites/ui/victory/drop_reiatsu_crystal.png' },
                    { name: 'เศษดาบฟันวิญญาณ', qty: 2, img: '/sprites/ui/victory/drop_sword_shard.png' },
                    { name: 'น้ำอมฤตวิญญาณ', qty: 2, img: '/sprites/ui/victory/drop_spirit_elixir.png' },
                    { name: 'คัมภีร์โบราณ', qty: 1, img: '/sprites/ui/victory/drop_ancient_scroll.png' },
                  ].map((drop) => (
                    <div key={drop.name} className="flex flex-col items-center gap-1.5">
                      <div className="relative w-full aspect-square flex items-center justify-center">
                        <img
                          src={drop.img}
                          alt={drop.name}
                          className="w-full h-full object-contain select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                          style={{ imageRendering: 'pixelated' }}
                        />
                        <span
                          className="absolute bottom-1.5 right-2 sm:bottom-2 sm:right-2.5 text-xs sm:text-[15px] font-black text-white tabular-nums leading-none"
                          style={{
                            textShadow:
                              '1.5px 1.5px 0 #000, -1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 0 2px 0 #000',
                          }}
                        >
                          x{drop.qty}
                        </span>
                      </div>
                      <span
                        className="text-[10px] sm:text-xs font-bold text-slate-100 leading-tight line-clamp-1"
                        style={{ textShadow: '1px 1px 0 #090612' }}
                      >
                        {drop.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom 3 Pixel-RPG 3D Bevel Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
              <button
                type="button"
                onClick={handleResetMatch}
                className="min-w-[138px] px-5 py-2 rounded-[4px] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-2 text-white font-black text-sm sm:text-base transition"
                style={{
                  background: 'linear-gradient(180deg, #5cb85c 0%, #3d8f44 55%, #2b6d32 100%)',
                  border: '2px solid #16301b',
                  boxShadow: 'inset 0 2px 0 rgba(187,247,208,0.55), inset 0 -3px 0 rgba(15,45,20,0.65), 0 3px 0 #0f172a',
                  textShadow: '1.5px 1.5px 0 #0d2212, -1px -1px 0 #0d2212',
                }}
              >
                <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.75]" />
                <span>เล่นอีกครั้ง</span>
              </button>

              {onExitWithoutClaim && (
                <button
                  type="button"
                  onClick={onExitWithoutClaim}
                  className="min-w-[126px] px-5 py-2 rounded-[4px] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-2 text-white font-black text-sm sm:text-base transition"
                  style={{
                    background: 'linear-gradient(180deg, #5672a0 0%, #3d547c 55%, #2c3e5e 100%)',
                    border: '2px solid #131b2e',
                    boxShadow: 'inset 0 2px 0 rgba(191,219,254,0.45), inset 0 -3px 0 rgba(15,23,42,0.7), 0 3px 0 #0f172a',
                    textShadow: '1.5px 1.5px 0 #0f172a, -1px -1px 0 #0f172a',
                  }}
                >
                  <img
                    src="/sprites/ui/victory/icon_lobby.png"
                    alt=""
                    aria-hidden="true"
                    className="w-5 h-5 select-none"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <span>กลับหน้าหลัก</span>
                </button>
              )}

              {combat.phase === 'VICTORY' && !combat.isDemo && onAdvanceNextStage && (
                <button
                  type="button"
                  onClick={() => onAdvanceNextStage(combat)}
                  className="min-w-[150px] px-5 py-2 rounded-[4px] hover:brightness-110 active:translate-y-0.5 cursor-pointer flex items-center justify-center gap-2 text-white font-black text-sm sm:text-base transition"
                  style={{
                    background: 'linear-gradient(180deg, #f8bc3e 0%, #e19422 55%, #c27213 100%)',
                    border: '2px solid #3d2107',
                    boxShadow: 'inset 0 2px 0 rgba(254,243,199,0.65), inset 0 -3px 0 rgba(120,53,15,0.65), 0 3px 0 #0f172a',
                    textShadow: '1.5px 1.5px 0 #3d1d05, -1px -1px 0 #3d1d05, 1px -1px 0 #3d1d05, -1px 1px 0 #3d1d05',
                  }}
                >
                  <span>ด่านถัดไป</span>
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
