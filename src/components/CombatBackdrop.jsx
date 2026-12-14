import React from 'react';
import { BATTLE_BACKDROPS } from '../data/combatSchema';
import dojoNightCourtyardImg from '../assets/images/dojo_night_courtyard_1797176350510.jpg';

/**
 * ฉากหลัง Pixel Art 2D Side-Scrolling แยกตามโซน (พื้นสนามรบเริ่มที่ 45% ลงไปด้านล่างเพื่อให้ยืนแบบ 2.5D ได้ครบทั้ง 2 แถว)
 */
export function CombatBackdrop({ theme = 'dojo_night', destroyed = false }) {
  const isDojoNight = theme === 'dojo_night';
  const requestedCfg = BATTLE_BACKDROPS[theme];
  const hasZoneImage = Boolean(requestedCfg?.image);
  const activeTheme = hasZoneImage ? theme : destroyed ? 'hellgate' : theme || 'seireitei';
  const cfg = isDojoNight
    ? {
        id: 'dojo_night',
        label: 'Night Dojo Courtyard · Tatami Arena',
        image: dojoNightCourtyardImg,
        skyGradient: 'from-[#090616] via-[#150e2b] to-[#0b0714]',
      }
    : BATTLE_BACKDROPS[activeTheme] || BATTLE_BACKDROPS.seireitei;

  if (cfg.image) {
    return (
      <div className={`absolute inset-0 overflow-hidden pointer-events-none select-none bg-gradient-to-b ${cfg.skyGradient}`}>
        <img
          src={cfg.image}
          alt={cfg.label}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover ${
            isDojoNight ? 'object-center brightness-100 contrast-105' : 'object-[center_top] brightness-105 contrast-105'
          } [image-rendering:pixelated]`}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/25" />
        {destroyed && (
          <div className="absolute inset-0 bg-gradient-to-t from-orange-600/40 via-rose-700/15 to-transparent animate-pulse" />
        )}
      </div>
    );
  }

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none select-none bg-gradient-to-b ${cfg.skyGradient}`}>
      {/* Pixel Stars / Embers */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            activeTheme === 'hellgate'
              ? 'radial-gradient(#fb923c 1.5px, transparent 1.5px), radial-gradient(#f43f5e 1px, transparent 1px)'
              : 'radial-gradient(#e2e8f0 1px, transparent 1px), radial-gradient(#7dd3fc 1px, transparent 1px)',
          backgroundSize: '48px 48px, 72px 72px',
          backgroundPosition: '0 0, 22px 18px',
        }}
      />

      {activeTheme === 'hueco' && (
        <svg viewBox="0 0 800 320" preserveAspectRatio="none" className="absolute inset-0 w-full h-full [shape-rendering:crispEdges]">
          <circle cx="400" cy="64" r="44" fill="#e2e8f0" opacity="0.9" />
          <circle cx="415" cy="54" r="38" fill="#141933" />
          <rect x="60" y="68" width="38" height="80" fill="#2c3556" />
          <rect x="115" y="48" width="28" height="100" fill="#252c4a" />
          <rect x="620" y="44" width="44" height="104" fill="#2c3556" />
          <rect x="682" y="64" width="34" height="84" fill="#252c4a" />
          <polygon points="330,148 400,88 470,148" fill="#242b47" />
          {/* Quartz Sand Ground Horizon (~46%) */}
          <polygon points="0,146 180,128 380,144 600,126 800,144 800,320 0,320" fill="#2d3554" />
          <rect x="0" y="146" width="800" height="174" fill="#1f2540" />
          <rect x="0" y="146" width="800" height="4" fill="#64748b" opacity="0.45" />
          <rect x="0" y="198" width="800" height="2" fill="#475569" opacity="0.35" />
          <rect x="0" y="256" width="800" height="2" fill="#475569" opacity="0.3" />
        </svg>
      )}

      {activeTheme === 'seireitei' && (
        <svg viewBox="0 0 800 320" preserveAspectRatio="none" className="absolute inset-0 w-full h-full [shape-rendering:crispEdges]">
          <rect x="600" y="26" width="38" height="38" fill="#fef3c7" opacity="0.88" />
          <rect x="110" y="38" width="54" height="110" fill="#1e293b" />
          <polygon points="94,38 137,16 180,38" fill="#334155" />
          <polygon points="102,72 137,54 172,72" fill="#334155" />
          <rect x="620" y="44" width="60" height="104" fill="#1e293b" />
          <polygon points="604,44 650,20 696,44" fill="#334155" />
          {/* Seireitei Fortress Wall */}
          <rect x="0" y="102" width="800" height="46" fill="#334155" />
          <rect x="0" y="102" width="800" height="6" fill="#94a3b8" opacity="0.55" />
          {Array.from({ length: 16 }).map((_, i) => (
            <rect key={i} x={i * 52 + 8} y="92" width="28" height="10" fill="#475569" />
          ))}
          <rect x="260" y="114" width="10" height="14" fill="#fbbf24" />
          <rect x="530" y="114" width="10" height="14" fill="#fbbf24" />
          {/* Wide Cobblestone Battleground (46% -> 100%) */}
          <rect x="0" y="148" width="800" height="172" fill="#1a2438" />
          <rect x="0" y="148" width="800" height="4" fill="#64748b" opacity="0.5" />
          <rect x="0" y="198" width="800" height="2" fill="#334155" opacity="0.65" />
          <rect x="0" y="254" width="800" height="2" fill="#334155" opacity="0.5" />
        </svg>
      )}

      {activeTheme === 'forest' && (
        <svg viewBox="0 0 800 320" preserveAspectRatio="none" className="absolute inset-0 w-full h-full [shape-rendering:crispEdges]">
          <rect x="374" y="22" width="46" height="46" fill="#d1fae5" opacity="0.22" />
          {[36, 118, 210, 310, 480, 570, 665, 745].map((x, idx) => (
            <g key={x} opacity={idx % 2 === 0 ? 0.9 : 0.72}>
              <rect x={x + 16} y="80" width="12" height="68" fill="#0f2922" />
              <polygon points={`${x - 6},110 ${x + 22},48 ${x + 50},110`} fill="#133a2f" />
              <polygon points={`${x},82 ${x + 22},24 ${x + 44},82`} fill="#17493b" />
            </g>
          ))}
          <rect x="172" y="128" width="4" height="20" fill="#64748b" />
          <rect x="610" y="126" width="4" height="22" fill="#64748b" />
          {/* Forest Ground Plane */}
          <rect x="0" y="148" width="800" height="172" fill="#102720" />
          <rect x="0" y="148" width="800" height="4" fill="#10b981" opacity="0.38" />
          <rect x="0" y="200" width="800" height="2" fill="#064e3b" opacity="0.7" />
          <rect x="0" y="256" width="800" height="2" fill="#064e3b" opacity="0.55" />
        </svg>
      )}

      {activeTheme === 'hellgate' && (
        <svg viewBox="0 0 800 320" preserveAspectRatio="none" className="absolute inset-0 w-full h-full [shape-rendering:crispEdges]">
          <rect x="320" y="20" width="28" height="128" fill="#2b0912" />
          <rect x="452" y="20" width="28" height="128" fill="#2b0912" />
          <rect x="300" y="16" width="200" height="18" fill="#450d1b" />
          <rect x="348" y="34" width="104" height="114" fill="#9f1239" opacity="0.28" />
          <line x1="0" y1="54" x2="320" y2="104" stroke="#be123c" strokeWidth="4" strokeDasharray="8 6" opacity="0.6" />
          <line x1="800" y1="56" x2="480" y2="104" stroke="#be123c" strokeWidth="4" strokeDasharray="8 6" opacity="0.6" />
          <rect x="0" y="138" width="800" height="10" fill="#ea580c" opacity={destroyed ? 0.55 : 0.28} />
          {/* Cracked Obsidian Ground */}
          <rect x="0" y="148" width="800" height="172" fill="#1d070e" />
          <rect x="0" y="148" width="800" height="4" fill="#f97316" opacity="0.65" />
          <rect x="0" y="202" width="800" height="2" fill="#7f1d1d" opacity="0.65" />
          <rect x="0" y="256" width="800" height="2" fill="#7f1d1d" opacity="0.55" />
        </svg>
      )}

      {destroyed && (
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-orange-600/30 via-rose-600/10 to-transparent" />
      )}
    </div>
  );
}
