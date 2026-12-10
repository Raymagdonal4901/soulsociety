import React from 'react';

const PETAL_COLORS = ['#fbcfe8', '#f9a8d4', '#fda4af', '#f472b6', '#fce7f3'];

// Deterministic precomputed sakura petals so there are zero render-time random calls
const SAKURA_PETALS = Array.from({ length: 28 }, (_, i) => {
  const h1 = (i * 0.6180339887) % 1;
  const h2 = (i * 0.3819660113 + 0.17) % 1;
  const h3 = (i * 0.7548776662 + 0.41) % 1;
  return {
    id: i,
    startLeftPct: -10 + h1 * 110,
    sizePx: 8 + Math.round(h2 * 7),
    durationSec: 9 + h3 * 7,
    delaySec: -(h2 * 15),
    swayDurationSec: 2.4 + h1 * 1.8,
    opacity: 0.65 + h3 * 0.3,
    color: PETAL_COLORS[i % PETAL_COLORS.length],
    rotateStart: Math.round(h1 * 360),
  };
});

const REISHI_MOTES = Array.from({ length: 14 }, (_, i) => {
  const h1 = (i * 0.437 + 0.11) % 1;
  const h2 = (i * 0.713 + 0.29) % 1;
  return {
    id: i,
    leftPct: 8 + h1 * 84,
    bottomPct: 12 + h2 * 48,
    sizePx: 3 + (i % 3),
    durationSec: 5 + h2 * 5,
    delaySec: -(h1 * 8),
    color: i % 3 === 0 ? '#7dd3fc' : '#fde047',
  };
});

export function SakuraPetalsOverlay() {
  return (
    <div className="absolute inset-0 z-[5] overflow-hidden pointer-events-none select-none">
      {/* Drifting Cherry Blossom Petals */}
      {SAKURA_PETALS.map((p) => (
        <div
          key={`petal_${p.id}`}
          style={{
            left: `${p.startLeftPct}%`,
            top: '-6%',
            width: `${p.sizePx}px`,
            height: `${p.sizePx}px`,
            opacity: p.opacity,
            animation: `sakuraDrift ${p.durationSec.toFixed(2)}s linear ${p.delaySec.toFixed(2)}s infinite`,
          }}
          className="absolute will-change-transform"
        >
          <svg
            viewBox="0 0 16 16"
            style={{
              width: '100%',
              height: '100%',
              transform: `rotate(${p.rotateStart}deg)`,
              animation: `sakuraFlutter ${p.swayDurationSec.toFixed(2)}s ease-in-out infinite alternate`,
              filter: 'drop-shadow(0 1px 2px rgba(244, 114, 182, 0.45))',
            }}
          >
            <path
              d="M8 1 C11 2, 14 5, 13 9 C12 12, 9.5 14, 8 15 C6.5 14, 4 12, 3 9 C2 5, 5 2, 8 1 Z M8 1 L7 4 L9 4 Z"
              fill={p.color}
            />
          </svg>
        </div>
      ))}

      {/* Subtle Spirit / Reishi Firefly Motes */}
      {REISHI_MOTES.map((m) => (
        <div
          key={`mote_${m.id}`}
          style={{
            left: `${m.leftPct}%`,
            bottom: `${m.bottomPct}%`,
            width: `${m.sizePx}px`,
            height: `${m.sizePx}px`,
            backgroundColor: m.color,
            boxShadow: `0 0 8px ${m.color}`,
            animation: `reishiFloat ${m.durationSec.toFixed(2)}s ease-in-out ${m.delaySec.toFixed(2)}s infinite`,
          }}
          className="absolute rounded-full opacity-70"
        />
      ))}
    </div>
  );
}
