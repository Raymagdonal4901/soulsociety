import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, X, FastForward, Play } from 'lucide-react';
import { getHighestRarity, getRarityVisual, RARITY_RANK_SCORE } from '../data/rarityEffects';
import { resolveSummonTheme } from '../data/summonThemes';
import { SummonCutinStage } from './SummonCutinStage';
import {
  PixelSwordIcon,
  PixelShieldIcon,
  PixelBootIcon,
  PixelTargetIcon,
} from './PixelIcons';

/**
 * ผีเสื้อนรก (Jigokuchō) ผู้นำทางเปิดประตูมิติเซ็นไกมง
 */
export function HellButterfly({ className = 'w-12 h-12', glowColor = '#fb7185' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      style={{ filter: `drop-shadow(0 0 8px ${glowColor}) drop-shadow(0 0 3px #f97316)` }}
      fill="none"
    >
      <g className="animate-butterfly-wings">
        {/* ปีกซ้าย */}
        <path
          d="M31 32 C22 14, 4 12, 6 28 C8 38, 22 39, 31 35 Z"
          fill="#18181b"
          stroke="#fb7185"
          strokeWidth="2.2"
        />
        <path
          d="M31 36 C21 38, 10 47, 16 54 C22 59, 29 48, 31 39 Z"
          fill="#09090b"
          stroke="#f97316"
          strokeWidth="1.8"
        />
        <circle cx="17" cy="26" r="3" fill="#fb7185" opacity="0.85" />
        {/* ปีกขวา */}
        <path
          d="M33 32 C42 14, 60 12, 58 28 C56 38, 42 39, 33 35 Z"
          fill="#18181b"
          stroke="#fb7185"
          strokeWidth="2.2"
        />
        <path
          d="M33 36 C43 38, 54 47, 48 54 C42 59, 35 48, 33 39 Z"
          fill="#09090b"
          stroke="#f97316"
          strokeWidth="1.8"
        />
        <circle cx="47" cy="26" r="3" fill="#fb7185" opacity="0.85" />
      </g>
      {/* ลำตัวและหนวดผีเสื้อ */}
      <ellipse cx="32" cy="35" rx="2.4" ry="11" fill="#fde047" />
      <path d="M31 24 Q26 16 22 15" stroke="#fb923c" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M33 24 Q38 16 42 15" stroke="#fb923c" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const FACTION_LABELS = {
  reaper: { name: 'ยมทูต', cls: 'bg-sky-500/20 text-sky-300 border-sky-400/50' },
  captain: { name: 'หัวหน้าหน่วย', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50' },
  arrancar: { name: 'อารันคาร์', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/50' },
};

const FACTION_CARD_CLASSES = {
  reaper: 'summon-result-card--reaper',
  captain: 'summon-result-card--captain',
  arrancar: 'summon-result-card--arrancar',
};

/**
 * เวทีอนุภาคเรชิและกลีบซากุระ 60fps สำหรับประตูเซ็นไกมง
 */
function SenkaimonAmbientCanvas({ phase, primaryColor, secondaryColor, isGarganta }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(240, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const motes = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * (canvas.width / dpr),
      y: Math.random() * (canvas.height / dpr),
      size: 1.5 + Math.random() * 3.5,
      speedY: 0.4 + Math.random() * 1.1,
      drift: (Math.random() - 0.5) * 0.6,
      alpha: 0.3 + Math.random() * 0.65,
      kind: i % 3 === 0 ? 'petal' : 'reishi',
      rot: Math.random() * Math.PI * 2,
    }));

    const start = performance.now();

    const render = (now) => {
      const t = (now - start) * 0.001;
      const cw = canvas.width / dpr;
      const ch = canvas.height / dpr;
      const cx = cw / 2;
      const cy = ch / 2;

      ctx.clearRect(0, 0, cw, ch);

      // ลำแสงพลังจากรอยแยกกลางประตู
      if (phase !== 'butterfly') {
        const intensity = phase === 'opening' ? 0.52 : phase === 'garganta' ? 0.45 : 0.28;
        const beamGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, cw * 0.48);
        beamGrad.addColorStop(0, `${primaryColor}`);
        beamGrad.addColorStop(0.35, `${secondaryColor}55`);
        beamGrad.addColorStop(1, 'transparent');
        ctx.save();
        ctx.globalAlpha = intensity;
        ctx.fillStyle = beamGrad;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
      }

      // สายฟ้ามิติ Garganta เมื่อสุ่มได้ระดับ SS หรือ UR
      if (isGarganta || phase === 'garganta') {
        ctx.save();
        ctx.strokeStyle = secondaryColor;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 12;
        ctx.shadowColor = primaryColor;
        for (let bolt = 0; bolt < 3; bolt += 1) {
          if (Math.sin(t * 14 + bolt * 2.3) > 0.15) {
            ctx.beginPath();
            let bx = cx + (bolt - 1) * 18;
            ctx.moveTo(bx, 0);
            for (let y = 24; y <= ch; y += 28) {
              bx += Math.sin(y * 0.18 + t * 24 + bolt) * 14;
              ctx.lineTo(bx, y);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      motes.forEach((m) => {
        const boost = phase === 'opening' ? 2.4 : phase === 'cracking' || phase === 'garganta' ? 1.5 : 1;
        m.y -= m.speedY * boost;
        m.x += m.drift + Math.sin(t * 2 + m.rot) * 0.35;
        m.rot += 0.025;

        if (m.y < -15) {
          m.y = ch + 12;
          m.x = Math.random() * cw;
        }
        if (m.x < -15) m.x = cw + 12;
        if (m.x > cw + 15) m.x = -12;

        ctx.save();
        ctx.globalAlpha = m.alpha;
        if (m.kind === 'petal') {
          ctx.translate(m.x, m.y);
          ctx.rotate(m.rot);
          ctx.fillStyle = phase === 'butterfly' ? '#fda4af' : secondaryColor;
          ctx.beginPath();
          ctx.ellipse(0, 0, m.size * 1.4, m.size * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = phase === 'butterfly' ? '#fde047' : primaryColor;
          ctx.shadowBlur = 8;
          ctx.shadowColor = primaryColor;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [phase, primaryColor, secondaryColor, isGarganta]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 w-full h-full z-10" />;
}

/**
 * วงแหวนยันต์ประตูเซ็นไกมง (Senkaimon Kido Rune Circle SVG)
 */
function SenkaimonRuneRing({ color, glow, fast }) {
  const kanji = ['穿', '界', '門', '霊', '断', '魂', '空', '扉'];
  return (
    <div className="pointer-events-none relative w-64 h-64 md:w-72 md:h-72 flex items-center justify-center">
      <svg
        viewBox="0 0 260 260"
        className="absolute inset-0 w-full h-full animate-senkaimon-spin"
        style={{
          filter: `drop-shadow(0 0 12px ${glow})`,
          animationDuration: fast ? '3.5s' : '9s',
        }}
      >
        <circle cx="130" cy="130" r="120" fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="10 6" opacity="0.7" />
        <circle cx="130" cy="130" r="102" fill="none" stroke={color} strokeWidth="1" opacity="0.45" />
        {kanji.map((ch, idx) => {
          const deg = idx * 45;
          const rad = (deg * Math.PI) / 180;
          const x = 130 + Math.cos(rad) * 111;
          const y = 130 + Math.sin(rad) * 111;
          return (
            <text
              key={ch}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fill={color}
              fontSize="12"
              fontWeight="800"
              opacity="0.85"
            >
              {ch}
            </text>
          );
        })}
      </svg>
      <svg viewBox="0 0 220 220" className="absolute w-52 h-52 md:w-56 md:h-56 animate-senkaimon-counter-spin opacity-65">
        <polygon points="110,16 192,158 28,158" fill="none" stroke={color} strokeWidth="1.2" />
        <polygon points="110,204 192,62 28,62" fill="none" stroke={color} strokeWidth="1.2" />
      </svg>
    </div>
  );
}

/**
 * อนิเมชั่นประตูมิติเซ็นไกมง (Senkaimon) + คัทอินเปิดตัวเฉพาะตัวสำหรับระดับ SS และ UR
 */
export function SenkaimonModal({ session, onClose }) {
  const units = useMemo(() => session?.units || [], [session]);

  // เรียงตัวละครระดับ SS ก่อนแล้วปิดท้ายด้วย UR เพื่อความตื่นเต้นสูงสุด
  const specialUnits = useMemo(() => {
    return units
      .filter((u) => u.rarity === 'SS' || u.rarity === 'UR')
      .sort((a, b) => (RARITY_RANK_SCORE[a.rarity] || 0) - (RARITY_RANK_SCORE[b.rarity] || 0));
  }, [units]);

  const hasSpecial = specialUnits.length > 0;
  const highestUnit = specialUnits[specialUnits.length - 1] || units[0];
  const highestTheme = hasSpecial ? resolveSummonTheme(highestUnit) : null;

  const [phase, setPhase] = useState('butterfly'); // butterfly -> cracking -> garganta -> opening -> spotlight -> revealed
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [replayUnit, setReplayUnit] = useState(null);
  const [revealedIndices, setRevealedIndices] = useState({});

  const revealedCount = units.reduce((acc, _u, idx) => acc + (revealedIndices[idx] ? 1 : 0), 0);
  const allRevealed = units.length > 0 && revealedCount >= units.length;

  useEffect(() => {
    if (!session || !units.length) return undefined;

    const timers = [];
    timers.push(setTimeout(() => setPhase('cracking'), 900));

    if (hasSpecial) {
      timers.push(setTimeout(() => setPhase('garganta'), 1800));
      timers.push(setTimeout(() => setPhase('opening'), 2600));
      timers.push(setTimeout(() => setPhase('revealed'), 3450));
    } else {
      timers.push(setTimeout(() => setPhase('opening'), 1850));
      timers.push(setTimeout(() => setPhase('revealed'), 2750));
    }

    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [session, units.length, hasSpecial]);

  if (!session || !units.length) return null;

  const highestRarity = getHighestRarity(units);
  const topVisual = getRarityVisual(highestRarity);

  const isGarganta = phase === 'garganta';
  const isRevealed = phase === 'revealed';
  const isSpotlight = phase === 'spotlight' || Boolean(replayUnit);
  const isOpening = phase === 'opening' || isSpotlight || isRevealed;
  const isCracking = phase === 'cracking' || isGarganta || isOpening;

  const activeBeamPrimary =
    (isGarganta || isOpening) && highestTheme ? highestTheme.primaryColor : isCracking ? topVisual.auraColor : '#fb7185';
  const activeBeamSecondary =
    (isGarganta || isOpening) && highestTheme
      ? highestTheme.secondaryColor
      : isCracking
        ? topVisual.secondaryColor
        : '#fbbf24';

  const handleSkipGate = () => {
    setPhase('revealed');
  };

  const handleRevealCard = (idx, unit) => {
    if (revealedIndices[idx]) return;
    setRevealedIndices((prev) => ({ ...prev, [idx]: true }));
    if (unit && (unit.rarity === 'SS' || unit.rarity === 'UR')) {
      setReplayUnit(unit);
    }
  };

  const handleRevealAll = () => {
    const next = {};
    units.forEach((_, idx) => {
      next[idx] = true;
    });
    setRevealedIndices(next);
  };

  const handleAdvanceSpotlight = () => {
    if (replayUnit) {
      setReplayUnit(null);
      return;
    }
    if (spotlightIndex + 1 < specialUnits.length) {
      setSpotlightIndex((prev) => prev + 1);
    } else {
      setPhase('revealed');
    }
  };

  const showRainbowFrame = topVisual.isRainbow && (isRevealed ? allRevealed : isCracking);

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto"
      onClick={isRevealed && allRevealed && !replayUnit ? onClose : undefined}
    >
      <div
        className={`relative w-full max-w-4xl rounded-[2px] border-2 overflow-hidden shadow-2xl transition-all duration-700 ${
          showRainbowFrame
            ? 'ur-rainbow-border'
            : isGarganta && highestTheme
              ? 'bg-[#09070f]'
              : isCracking
                ? 'border-amber-400 bg-[#09070f]'
                : 'border-red-900 bg-[#09070f]'
        } ${isGarganta ? 'animate-gate-tremor' : ''}`}
        style={
          isGarganta && highestTheme && !topVisual.isRainbow
            ? {
                borderColor: highestTheme.borderGlow,
                boxShadow: `0 0 36px ${highestTheme.borderGlow}`,
              }
            : undefined
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* แถบบนแสดงการเดินทางระหว่างสองภพ */}
        <div className="relative z-30 flex items-center justify-between px-4 py-2.5 border-b-2 border-[#352a48] bg-[#120d1b]">
          <div className="flex items-center gap-2 font-pixel text-[10px] sm:text-xs flex-wrap">
            <span className="text-sky-300 font-bold">คาราคุระ</span>
            <span className="text-rose-400 font-black">⇄</span>
            <span className={isGarganta ? 'text-fuchsia-300 font-bold' : 'text-amber-300 font-bold'}>
              {isGarganta ? 'การ์กันตา' : 'โซลโซไซตี้'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isRevealed && !isSpotlight && (
              <button
                type="button"
                onClick={handleSkipGate}
                className="pixel-btn px-3 py-1 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" /> {hasSpecial ? 'ข้าม' : 'เปิด'}
              </button>
            )}
            {(isRevealed || isSpotlight) && (
              <button
                type="button"
                onClick={replayUnit ? () => setReplayUnit(null) : onClose}
                className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* โหมดคัทอินเฉพาะตัวสำหรับระดับ SS / UR (หรือกดดูซ้ำจากการ์ด) */}
        {isSpotlight ? (
          <div className="p-3 md:p-4 bg-slate-950">
            <SummonCutinStage
              key={`${(replayUnit || specialUnits[spotlightIndex])?.id}-${replayUnit ? 'replay' : spotlightIndex}`}
              unit={replayUnit || specialUnits[spotlightIndex]}
              index={replayUnit ? 0 : spotlightIndex}
              totalSpecials={replayUnit ? 1 : specialUnits.length}
              onNext={handleAdvanceSpotlight}
              onSkipAll={() => {
                setReplayUnit(null);
                setPhase('revealed');
              }}
            />
          </div>
        ) : (
          /* เวทีประตูมิติเซ็นไกมง */
          <div className="relative min-h-[450px] md:min-h-[490px] flex flex-col items-center justify-center p-4 md:p-7 overflow-hidden bg-[radial-gradient(ellipse_at_center,_rgba(127,29,29,0.28)_0%,_rgba(15,23,42,0.96)_68%,_#020617_100%)]">
            {/* อนุภาค 60fps เรชิ & ซากุระ */}
            {!isRevealed && (
              <SenkaimonAmbientCanvas
                phase={phase}
                primaryColor={activeBeamPrimary}
                secondaryColor={activeBeamSecondary}
                isGarganta={isGarganta}
              />
            )}

            {/* รัศมีวงล้อพลังมิติ */}
            <div
              className={`pointer-events-none absolute w-[480px] h-[480px] rounded-full blur-3xl transition-all duration-1000 ${
                isCracking ? 'opacity-95 scale-110' : 'opacity-25 scale-75'
              } ${topVisual.isRainbow && isCracking ? 'ur-rainbow-aura' : ''}`}
              style={
                !(topVisual.isRainbow && isCracking)
                  ? {
                      background: `radial-gradient(circle, ${activeBeamPrimary}66 0%, ${activeBeamSecondary}26 55%, transparent 78%)`,
                    }
                  : undefined
              }
            />

            {/* เสาซุ้มประตูโทริอิ / เซ็นไกมง */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-red-800 via-red-950 to-black border-b-2 border-amber-500/60 z-20 shadow-lg flex items-center justify-between px-8">
              <span className="h-1.5 w-16 rounded-full bg-amber-400/50" />
              <span className="h-1.5 w-24 rounded-full bg-amber-300/70" />
              <span className="h-1.5 w-16 rounded-full bg-amber-400/50" />
            </div>
            <div className="pointer-events-none absolute left-1.5 md:left-5 inset-y-0 w-5 bg-gradient-to-r from-red-950 via-red-800 to-red-950 border-r-2 border-amber-500/45 z-20 shadow-xl" />
            <div className="pointer-events-none absolute right-1.5 md:right-5 inset-y-0 w-5 bg-gradient-to-r from-red-950 via-red-800 to-red-950 border-l-2 border-amber-500/45 z-20 shadow-xl" />

            {/* บานประตูโชจิคุมิโกะ ซ้าย-ขวา */}
            {!isRevealed && (
              <>
                {/* ประตูซ้าย */}
                <div
                  className={`absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-[#090d18] via-[#131726] to-[#241016] border-r-2 border-amber-400/75 flex items-center justify-end pr-4 md:pr-8 transition-transform ease-out ${
                    phase === 'opening'
                      ? '-translate-x-full duration-[900ms]'
                      : isGarganta
                        ? '-translate-x-9 duration-500'
                        : phase === 'cracking'
                          ? '-translate-x-4 duration-700'
                          : 'translate-x-0 duration-500'
                  }`}
                >
                  {/* โครงไม้โชจิคุมิโกะและกระดาษวาชิเรืองแสง */}
                  <div className="relative h-[82%] w-[82%] rounded border border-amber-500/40 bg-[#1a1622]/75 p-2.5 shadow-inner overflow-hidden">
                    <div
                      className="pointer-events-none absolute inset-0 transition-opacity duration-700"
                      style={{
                        opacity: isCracking ? 0.35 : 0.08,
                        background: `linear-gradient(90deg, transparent 20%, ${activeBeamPrimary}88 100%)`,
                      }}
                    />
                    <div className="relative grid grid-cols-3 grid-rows-4 gap-1.5 h-full w-full">
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="border border-amber-400/25 rounded-sm bg-gradient-to-br from-amber-100/[0.04] to-transparent"
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* ประตูขวา */}
                <div
                  className={`absolute inset-y-0 right-0 w-1/2 z-20 bg-gradient-to-l from-[#090d18] via-[#131726] to-[#241016] border-l-2 border-amber-400/75 flex items-center justify-start pl-4 md:pl-8 transition-transform ease-out ${
                    phase === 'opening'
                      ? 'translate-x-full duration-[900ms]'
                      : isGarganta
                        ? 'translate-x-9 duration-500'
                        : phase === 'cracking'
                          ? 'translate-x-4 duration-700'
                          : 'translate-x-0 duration-500'
                  }`}
                >
                  <div className="relative h-[82%] w-[82%] rounded border border-amber-500/40 bg-[#1a1622]/75 p-2.5 shadow-inner overflow-hidden">
                    <div
                      className="pointer-events-none absolute inset-0 transition-opacity duration-700"
                      style={{
                        opacity: isCracking ? 0.35 : 0.08,
                        background: `linear-gradient(-90deg, transparent 20%, ${activeBeamPrimary}88 100%)`,
                      }}
                    />
                    <div className="relative grid grid-cols-3 grid-rows-4 gap-1.5 h-full w-full">
                      {Array.from({ length: 12 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="border border-amber-400/25 rounded-sm bg-gradient-to-bl from-amber-100/[0.04] to-transparent"
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* แสงลอดผ่านช่องประตู & รอยแยก Garganta เมื่อสุ่มได้ SS/UR */}
                <div
                  className={`pointer-events-none absolute inset-y-4 left-1/2 -translate-x-1/2 z-20 transition-all duration-700 ${
                    phase === 'opening'
                      ? 'w-96 opacity-100 blur-2xl'
                      : isGarganta
                        ? 'w-24 opacity-100 blur-md animate-garganta-pulse'
                        : phase === 'cracking'
                          ? 'w-12 opacity-90 blur-md'
                          : 'w-1 opacity-0'
                  } ${topVisual.isRainbow && isCracking ? 'ur-rainbow-aura' : ''}`}
                  style={
                    !(topVisual.isRainbow && isCracking)
                      ? {
                          background: `linear-gradient(180deg, transparent 0%, ${activeBeamSecondary} 25%, ${activeBeamPrimary} 50%, ${activeBeamSecondary} 75%, transparent 100%)`,
                        }
                      : undefined
                  }
                />

                {/* วงแหวนยันต์ + ป้ายเซ็นไกมง + ผีเสื้อนรกโคจรรอบนอก (ไม่บังตัวอักษร) */}
                <div className="relative z-30 flex flex-col items-center text-center space-y-4 px-6">
                  <div className="relative flex items-center justify-center w-64 h-64 md:w-72 md:h-72">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <SenkaimonRuneRing
                        color={activeBeamPrimary}
                        glow={activeBeamSecondary}
                        fast={isCracking}
                      />
                    </div>

                    {/* ป้ายตราประทับเซ็นไกมงตรงกลาง */}
                    <div
                      className="relative z-10 pixel-frame px-6 py-3.5 transition-all duration-500"
                      style={{
                        backgroundColor: 'rgba(6, 10, 22, 0.94)',
                        borderColor: isCracking ? activeBeamPrimary : 'rgba(251, 191, 36, 0.65)',
                        boxShadow: isCracking
                          ? `0 0 28px ${activeBeamPrimary}88, inset 0 0 18px ${activeBeamPrimary}33`
                          : '0 8px 24px rgba(0,0,0,0.75)',
                      }}
                    >
                      <div
                        className="text-[11px] tracking-[0.28em] font-bold"
                        style={{ color: isGarganta ? activeBeamSecondary : '#fb7185' }}
                      >
                        {isGarganta ? 'ประตูการ์กันตา' : 'ประตูเซ็นไกมง'}
                      </div>
                      <div className="text-xl font-black text-amber-200 mt-0.5 tracking-wide">
                        {isGarganta ? 'รอยแยกมิติ!' : 'เซ็นไกมง'}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5">
                        {isGarganta ? 'แรงกดดันวิญญาณระดับสูงปะทุ' : 'ประตูข้ามมิติ'}
                      </div>
                    </div>

                    {/* ผีเสื้อนรก 3 ตัวบินโคจรเหนือป้ายและปีกซ้าย-ขวา (ชัดเจน ไม่ทับข้อความ) */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                      <div className="animate-butterfly-lead-top">
                        <HellButterfly className="w-12 h-12" glowColor={activeBeamPrimary} />
                      </div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                      <div className="animate-butterfly-arc-left">
                        <HellButterfly className="w-9 h-9" glowColor={activeBeamSecondary} />
                      </div>
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                      <div className="animate-butterfly-arc-right">
                        <HellButterfly className="w-8 h-8" glowColor={activeBeamSecondary} />
                      </div>
                    </div>
                  </div>

                  <div className="pixel-slot bg-[#0b0814]/95 px-5 py-2.5">
                    {phase === 'butterfly' && (
                      <p className="text-sm font-bold text-rose-200 animate-pulse">
                        ผีเสื้อนรกกำลังนำทาง... ร่ายคาถาเปิดประตูมิติระหว่างโลกมนุษย์และโซลโซไซตี้
                      </p>
                    )}
                    {phase === 'cracking' && (
                      <p className={`text-sm md:text-base font-black animate-pulse ${topVisual.textClass}`}>
                        {hasSpecial
                          ? 'แรงกดดันวิญญาณมหาศาลกำลังสั่นสะเทือนประตูเซ็นไกมง!'
                          : topVisual.gateTitle}
                      </p>
                    )}
                    {phase === 'garganta' && highestTheme && (
                      <p
                        className="text-sm md:text-base font-black animate-pulse"
                        style={{ color: highestTheme.secondaryColor }}
                      >
                        มิติฉีกขาด! สัมผัสได้ถึงแรงกดดันวิญญาณระดับสูงกำลังพุ่งเข้ามา!
                      </p>
                    )}
                    {phase === 'opening' && (
                      <p className="text-sm md:text-base font-extrabold text-amber-200 animate-pulse">
                        ประตูเซ็นไกมงเปิดออกเต็มพิกัด! เงาของนักรบกำลังปรากฏตัว...
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* เฟสสรุปผลการเปิดประตูมิติ (เริ่มจากเงาให้ผู้เล่นกดเปิดลุ้นเอง) */}
            {isRevealed && (
              <div className="relative z-30 w-full space-y-5">
                <div className="flex flex-col items-center text-center gap-1">
                  <div className="flex items-center gap-2">
                    <div className="animate-butterfly-hover">
                      <HellButterfly
                        className="w-8 h-8"
                        glowColor={allRevealed ? topVisual.auraColor : '#fbbf24'}
                      />
                    </div>
                    <h3
                      className={`text-lg md:text-2xl font-black tracking-tight ${
                        allRevealed ? topVisual.textClass : 'text-amber-300'
                      }`}
                    >
                      {!allRevealed
                        ? `แตะเงาตัวละครเพื่อเปิดลุ้น! (${revealedCount}/${units.length})`
                        : highestRarity === 'UR'
                          ? '🌈 มหัศจรรย์เซ็นไกมง! อัญเชิญนักรบระดับ UR สีรุ้งสำเร็จ!'
                          : `✨ เปิดประตูเซ็นไกมงสำเร็จ! (สูงสุด: ระดับ ${highestRarity})`}
                    </h3>
                    <div className="animate-butterfly-hover">
                      <HellButterfly
                        className="w-8 h-8"
                        glowColor={allRevealed ? topVisual.secondaryColor : '#fb7185'}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-300">
                    {!allRevealed
                      ? 'กดที่การ์ดเงาเพื่อเปิดเผยตัวตนของนักรบ หรือกดเปิดทั้งหมดด้านล่าง'
                      : `นักรบวิญญาณเข้าสู่กองทัพพร้อมออกรบแล้ว (+${units.length} ตัว)`}
                  </p>
                </div>

                <div
                  className={`grid mx-auto ${
                    units.length === 1
                      ? 'grid-cols-1 max-w-[270px] gap-3'
                      : units.length <= 3
                        ? 'grid-cols-1 sm:grid-cols-3 max-w-2xl gap-3'
                        : units.length > 5
                          ? 'grid-cols-2 sm:grid-cols-5 gap-2.5'
                          : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3'
                  }`}
                >
                  {units.map((u, idx) => {
                    const isCardOpen = Boolean(revealedIndices[idx]);
                    const vis = getRarityVisual(u.rarity);
                    const rarityClass = String(u.rarity || 'C').toLowerCase();
                    const fac = FACTION_LABELS[u.faction] || FACTION_LABELS.reaper;
                    const factionClass = FACTION_CARD_CLASSES[u.faction] || FACTION_CARD_CLASSES.reaper;
                    const canReplayCutin = u.rarity === 'SS' || u.rarity === 'UR';
                    const isCompactTen = units.length > 5;

                    if (!isCardOpen) {
                      return (
                        <button
                          key={u.instanceId || `senkai_hidden_${idx}`}
                          type="button"
                          onClick={() => handleRevealCard(idx, u)}
                          style={{ animationDelay: `${idx * 60}ms` }}
                          className={`animate-card-emerge relative rounded-[2px] border-2 border-amber-500/55 hover:border-amber-300 bg-[#0d0a16] text-center flex flex-col items-center cursor-pointer transition hover:-translate-y-1 shadow-lg ${
                            isCompactTen ? 'p-2' : 'p-3'
                          }`}
                        >
                          <div className="w-full flex items-center justify-between text-[10px] mb-1 font-pixel">
                            <span className="text-slate-500">#??</span>
                            <span className="px-1.5 py-0.5 rounded-[3px] border border-amber-500/60 bg-amber-500/15 text-amber-300 text-[10px] font-bold">
                              ?
                            </span>
                          </div>

                          <div
                            className={`relative flex items-center justify-center ${
                              isCompactTen ? 'my-1 w-16 h-16' : 'my-2 w-24 h-24'
                            }`}
                          >
                            <div
                              className="absolute -inset-1 rounded-full pointer-events-none opacity-65"
                              style={{
                                background:
                                  'radial-gradient(circle, rgba(251,191,36,0.28) 0%, transparent 72%)',
                              }}
                            />
                            <img
                              src={u.image}
                              alt="เงาตัวละครปริศนา"
                              referrerPolicy="no-referrer"
                              style={{
                                filter:
                                  'brightness(0) contrast(2) drop-shadow(0 0 8px rgba(251, 191, 36, 0.5))',
                              }}
                              className={`relative object-contain [image-rendering:pixelated] select-none pointer-events-none ${
                                isCompactTen ? 'w-14 h-14' : 'w-20 h-20'
                              }`}
                            />
                            <span className="absolute bottom-0 right-0 w-5 h-5 pixel-slot-active font-pixel text-[10px] font-bold text-amber-300 flex items-center justify-center">
                              ?
                            </span>
                          </div>

                          <div className="font-pixel font-bold text-xs text-slate-300 tracking-widest">
                            ???
                          </div>
                          <span className="mt-1 px-2 py-0.5 pixel-btn-gold font-bold text-[10px]">
                            กดเพื่อเปิดลุ้น
                          </span>

                          <div className="grid grid-cols-2 gap-1 my-1.5 pt-1 border-t border-white/10 text-[10px] font-pixel tabular-nums w-full text-slate-500">
                            <div className="flex items-center gap-1">
                              <PixelSwordIcon className="w-3 h-3 shrink-0 opacity-60" />
                              <span>??</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <PixelShieldIcon className="w-3 h-3 shrink-0 opacity-60" />
                              <span>??</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <PixelBootIcon className="w-3 h-3 shrink-0 opacity-60" />
                              <span>??</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <PixelTargetIcon className="w-3 h-3 shrink-0 opacity-60" />
                              <span>??</span>
                            </div>
                          </div>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={u.instanceId || `senkai_u_${u.id}_${idx}`}
                        className={`animate-card-emerge summon-result-card summon-result-card--${rarityClass} ${factionClass} rounded-[4px] border-2 text-center flex flex-col items-center ${
                          isCompactTen ? 'p-2' : 'p-3'
                        } ${vis.isRainbow ? 'ur-rainbow-border' : ''}`}
                      >
                        <div className="w-full flex items-center justify-between text-[10px] mb-1">
                          <span className="text-slate-400 font-pixel">
                            #{String(u.templateId ?? u.id ?? idx + 1).padStart(2, '0')}
                          </span>
                          <span className={`summon-rarity-badge rounded-[3px] border font-pixel ${vis.badgeClass}`}>
                            {u.rarity}
                          </span>
                        </div>

                        <div
                          className={`relative flex items-center justify-center ${
                            isCompactTen ? 'my-1 w-16 h-16' : 'my-2 w-24 h-24'
                          }`}
                        >
                          {vis.hasGlow && (
                            <div
                              style={
                                vis.isRainbow
                                  ? undefined
                                  : { background: `radial-gradient(circle, ${vis.auraColor}66 0%, transparent 72%)` }
                              }
                              className={`absolute -inset-2 rounded-full pointer-events-none animate-pulse ${vis.avatarRing}`}
                            />
                          )}
                          <img
                            src={u.image}
                            alt={u.name}
                            referrerPolicy="no-referrer"
                            style={vis.hasGlow ? { filter: vis.avatarShadow } : undefined}
                            className={`relative object-contain [image-rendering:pixelated] ${
                              isCompactTen ? 'w-14 h-14' : 'w-20 h-20'
                            }`}
                          />
                        </div>

                        <div className="font-bold text-xs text-white truncate w-full">{u.name}</div>
                        <span className={`mt-0.5 px-1.5 py-0.5 rounded-[3px] border text-[10px] font-bold truncate max-w-full ${fac.cls}`}>
                          {fac.name}
                        </span>
                        {/* Summon card unique permanent stats icon grid */}
                        <div className="grid grid-cols-2 gap-1 my-1 pt-1 border-t border-white/10 text-[10px] font-pixel tabular-nums w-full">
                          <div className="flex items-center gap-1 text-rose-300">
                            <PixelSwordIcon className="w-3 h-3 shrink-0" />
                            <span>{u.baseAtk || 20}</span>
                          </div>
                          <div className="flex items-center gap-1 text-amber-300">
                            <PixelShieldIcon className="w-3 h-3 shrink-0" />
                            <span>{u.def || 15}</span>
                          </div>
                          <div className="flex items-center gap-1 text-sky-300">
                            <PixelBootIcon className="w-3 h-3 shrink-0" />
                            <span>{u.speed || 110}</span>
                          </div>
                          <div className="flex items-center gap-1 text-emerald-300">
                            <PixelTargetIcon className="w-3 h-3 shrink-0" />
                            <span>{u.crt || 10}%</span>
                          </div>
                        </div>

                        {canReplayCutin && (
                          <button
                            type="button"
                            onClick={() => setReplayUnit(u)}
                            className="pixel-btn mt-1.5 w-full py-1 px-2 text-[10px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> คัทอิน {u.rarity}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  {!allRevealed ? (
                    <>
                      <button
                        type="button"
                        onClick={handleRevealAll}
                        className="pixel-btn-gold px-6 py-2.5 font-black text-sm flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>เปิดทั้งหมด ({units.length - revealedCount})</span>
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="pixel-btn px-5 py-2.5 font-bold text-xs text-slate-200 cursor-pointer"
                      >
                        รับเข้ากองทัพทันที
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={onClose}
                      className="pixel-btn-gold px-7 py-2.5 font-black text-sm flex items-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" /> รับเข้ากองทัพ
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
