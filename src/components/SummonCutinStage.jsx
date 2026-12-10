import React, { useEffect, useRef, useState } from 'react';
import { FastForward, ChevronRight, Sparkles, Flame } from 'lucide-react';
import { resolveSummonTheme } from '../data/summonThemes';
import { resolveArrancarDisplay } from '../data/arrancars';

function drawSixPointCrystal(ctx, x, y, radius, rot, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(radius * 0.28, -radius * 0.78);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(-radius * 0.28, -radius * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPetal(ctx, x, y, size, rot, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.85, -size * 0.4, size * 0.7, size * 0.65, 0, size);
  ctx.bezierCurveTo(-size * 0.7, size * 0.65, -size * 0.85, -size * 0.4, 0, -size);
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx, x, y, len, rot, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#09090b';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-len, 0);
  ctx.quadraticCurveTo(0, -len * 0.34, len, 0);
  ctx.quadraticCurveTo(0, len * 0.28, -len, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function MotifCrestSvg({ theme }) {
  const c1 = theme.primaryColor;
  const c2 = theme.secondaryColor;

  if (theme.motif === 'emerald_moon_wings') {
    return (
      <svg viewBox="0 0 320 240" className="w-[340px] h-[250px] opacity-80 pointer-events-none">
        <defs>
          <radialGradient id="ulqGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={c1} stopOpacity="0.45" />
            <stop offset="100%" stopColor={c1} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="160" cy="120" r="96" fill="url(#ulqGlow)" />
        {/* ปีกค้างคาว Murciélago คู่ใหญ่ */}
        <path
          d="M150 125 C115 78, 52 46, 18 68 C48 92, 42 126, 26 154 C62 140, 88 152, 98 176 C118 152, 136 144, 152 142 Z"
          fill="#020617"
          stroke={c1}
          strokeWidth="2.5"
        />
        <path
          d="M170 125 C205 78, 268 46, 302 68 C272 92, 278 126, 294 154 C258 140, 232 152, 222 176 C202 152, 184 144, 168 142 Z"
          fill="#020617"
          stroke={c1}
          strokeWidth="2.5"
        />
        <circle cx="160" cy="120" r="68" fill="none" stroke={c2} strokeWidth="1.5" strokeDasharray="6 6" />
      </svg>
    );
  }

  if (theme.motif === 'panther_claw_cero') {
    return (
      <svg viewBox="0 0 320 240" className="w-[340px] h-[250px] opacity-85 pointer-events-none">
        <circle cx="160" cy="120" r="76" fill="none" stroke={c1} strokeWidth="2" strokeDasharray="10 5" />
        <circle cx="160" cy="120" r="56" fill="none" stroke={theme.accentColor} strokeWidth="1.4" opacity="0.7" />
        {/* รอยกรงเล็บ 4 แนวฉีกมิติ */}
        {[-36, -12, 12, 36].map((offset, idx) => (
          <path
            key={idx}
            d={`M${45 + offset} 185 Q160 ${105 + offset * 0.4} ${275 + offset * 0.5} 45`}
            fill="none"
            stroke={idx % 2 === 0 ? c2 : c1}
            strokeWidth={idx === 1 || idx === 2 ? '3.5' : '2'}
            strokeLinecap="round"
          />
        ))}
      </svg>
    );
  }

  if (theme.motif === 'ocean_maelstrom') {
    return (
      <svg viewBox="0 0 320 240" className="w-[340px] h-[250px] opacity-85 pointer-events-none">
        <circle cx="160" cy="120" r="78" fill="none" stroke={c1} strokeWidth="2.4" />
        <circle cx="160" cy="120" r="62" fill="none" stroke={c2} strokeWidth="1.6" strokeDasharray="14 6" />
        <path
          d="M35 168 Q95 112 160 148 T285 118"
          fill="none"
          stroke={c1}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M42 184 Q110 138 175 168 T280 142"
          fill="none"
          stroke={c2}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (theme.motif === 'amethyst_scythes') {
    return (
      <svg viewBox="0 0 320 240" className="w-[340px] h-[250px] opacity-85 pointer-events-none">
        <path d="M55 45 C120 85, 120 155, 55 195 C95 155, 95 85, 55 45 Z" fill={c1} fillOpacity="0.28" stroke={c2} strokeWidth="2" />
        <path d="M265 45 C200 85, 200 155, 265 195 C225 155, 225 85, 265 45 Z" fill={c1} fillOpacity="0.28" stroke={c2} strokeWidth="2" />
        <circle cx="160" cy="120" r="68" fill="none" stroke={c1} strokeWidth="1.8" strokeDasharray="8 6" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 240" className="w-[340px] h-[250px] opacity-80 pointer-events-none">
      <circle cx="160" cy="120" r="78" fill="none" stroke={c1} strokeWidth="2" strokeDasharray="12 6" />
      <circle cx="160" cy="120" r="60" fill="none" stroke={c2} strokeWidth="1.4" strokeDasharray="4 6" />
      <polygon
        points="160,34 234,162 86,162"
        fill="none"
        stroke={c1}
        strokeOpacity="0.45"
        strokeWidth="1.6"
      />
      <polygon
        points="160,206 234,78 86,78"
        fill="none"
        stroke={c2}
        strokeOpacity="0.45"
        strokeWidth="1.6"
      />
    </svg>
  );
}

/**
 * เวทีอนิเมชั่นเปิดตัวเฉพาะตัวสำหรับ SS และ UR (60fps Canvas VFX + Silhouette Flash + R1/R2 Showcase)
 */
export function SummonCutinStage({ unit, index, totalSpecials, onNext, onSkipAll }) {
  const theme = resolveSummonTheme(unit);
  const [beat, setBeat] = useState('chant'); // chant -> reveal
  const [previewStage, setPreviewStage] = useState(2); // โชว์ร่าง Segunda Etapa ได้ในคัทอิน
  const canvasRef = useRef(null);

  useEffect(() => {
    const t = setTimeout(() => setBeat('reveal'), 680);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !theme) return undefined;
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

    const w = () => canvas.width / dpr;
    const h = () => canvas.height / dpr;

    const particles = Array.from({ length: 58 }, (_, i) => ({
      x: Math.random() * w(),
      y: Math.random() * h(),
      vx: (Math.random() - 0.5) * 1.8,
      vy: (Math.random() - 0.5) * 1.8,
      size: 2 + Math.random() * 5.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.05,
      alpha: 0.35 + Math.random() * 0.65,
      phase: i * 0.37,
    }));

    const slashes = Array.from({ length: 7 }, (_, i) => ({
      angle: -0.65 + (i - 3) * 0.24,
      offset: (i - 3) * 28,
      speed: 0.04 + i * 0.008,
      progress: i * 0.14,
    }));

    const startTime = performance.now();

    const render = (now) => {
      const t = (now - startTime) * 0.001;
      const cw = w();
      const ch = h();
      const cx = cw / 2;
      const cy = ch / 2;

      ctx.clearRect(0, 0, cw, ch);

      // แสงแกนกลางประจำธาตุ
      const pulse = 0.85 + Math.sin(t * 3.4) * 0.15;
      const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(cw, ch) * 0.45 * pulse);
      aura.addColorStop(0, `${theme.primaryColor}48`);
      aura.addColorStop(0.55, `${theme.secondaryColor}1c`);
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, cw, ch);

      // เอฟเฟคพิเศษเฉพาะแต่ละตัวละคร
      if (theme.motif === 'emerald_moon_wings') {
        // จันทราฮูเอโกมุนโด้มุมขวาบน
        const moonX = cw * 0.82;
        const moonY = ch * 0.22;
        ctx.save();
        ctx.fillStyle = `${theme.secondaryColor}33`;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(moonX - 10, moonY - 5, 29, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // สายฟ้า Lanza del Relámpago
        if (Math.sin(t * 5.2) > 0.35) {
          ctx.save();
          ctx.strokeStyle = theme.secondaryColor;
          ctx.lineWidth = 2.2;
          ctx.shadowBlur = 14;
          ctx.shadowColor = theme.primaryColor;
          ctx.beginPath();
          let lx = cx + Math.sin(t * 17) * 140;
          ctx.moveTo(lx, 0);
          for (let py = 20; py <= ch; py += 26) {
            lx += Math.sin(py * 0.2 + t * 22) * 16;
            ctx.lineTo(lx, py);
          }
          ctx.stroke();
          ctx.restore();
        }
      } else if (theme.motif === 'panther_claw_cero' || theme.motif === 'amethyst_scythes') {
        // รอยฟันกรงเล็บ / คมเคียวจันทราเสี้ยว
        slashes.forEach((s, idx) => {
          const prog = (t * 0.85 + s.progress) % 1.4;
          if (prog <= 1) {
            ctx.save();
            ctx.translate(cx, cy + s.offset);
            ctx.rotate(s.angle);
            const grad = ctx.createLinearGradient(-cw * 0.45, 0, cw * 0.45, 0);
            grad.addColorStop(0, 'transparent');
            grad.addColorStop(0.5, idx % 2 === 0 ? theme.secondaryColor : theme.primaryColor);
            grad.addColorStop(1, 'transparent');
            ctx.strokeStyle = grad;
            ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
            ctx.lineWidth = theme.motif === 'panther_claw_cero' ? 3.5 : 4.5;
            ctx.beginPath();
            ctx.moveTo(-cw * 0.42, 0);
            ctx.quadraticCurveTo(0, theme.motif === 'amethyst_scythes' ? -28 : 8, cw * 0.42, 0);
            ctx.stroke();
            ctx.restore();
          }
        });
      } else if (theme.motif === 'ocean_maelstrom' || theme.motif === 'emerald_lance_spiral') {
        // คลื่นเกลียวมหาสมุทร / เกลียวหอกวายุ
        for (let r = 0; r < 4; r += 1) {
          ctx.save();
          ctx.strokeStyle = r % 2 === 0 ? theme.primaryColor : theme.secondaryColor;
          ctx.globalAlpha = 0.25 + r * 0.08;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let x = 0; x <= cw; x += 14) {
            const waveY =
              cy +
              55 +
              r * 18 +
              Math.sin(x * 0.02 + t * (2.6 + r * 0.4) + r) * (18 + r * 4);
            if (x === 0) ctx.moveTo(x, waveY);
            else ctx.lineTo(x, waveY);
          }
          ctx.stroke();
          ctx.restore();
        }
      } else if (theme.motif === 'wolf_cero_barrage') {
        // ลำแสง Cero Metralleta พุ่งทะยาน
        for (let b = 0; b < 5; b += 1) {
          const prog = (t * 1.4 + b * 0.22) % 1;
          const bx = prog * (cw + 160) - 80;
          const by = ch * (0.2 + b * 0.15);
          ctx.save();
          ctx.strokeStyle = b % 2 === 0 ? theme.secondaryColor : theme.primaryColor;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 1 - prog * 0.6;
          ctx.beginPath();
          ctx.moveTo(bx - 65, by + 12);
          ctx.lineTo(bx, by);
          ctx.stroke();
          ctx.restore();
        }
      }

      // อนุภาคประจำธาตุ
      particles.forEach((p) => {
        p.rot += p.vRot;
        if (theme.motif === 'glacial_crystals' || theme.motif === 'crimson_petals') {
          p.y += 0.95 + p.size * 0.12;
          p.x += Math.sin(t * 2 + p.phase) * 0.65;
          if (p.y > ch + 20) {
            p.y = -15;
            p.x = Math.random() * cw;
          }
        } else if (theme.motif === 'respira_miasma' || theme.motif === 'skull_legion') {
          p.y -= 0.8 + p.size * 0.08;
          p.x += Math.cos(t * 1.6 + p.phase) * 0.55;
          if (p.y < -20) {
            p.y = ch + 15;
            p.x = Math.random() * cw;
          }
        } else {
          p.x += p.vx;
          p.y += p.vy - 0.35;
          if (p.x < -15) p.x = cw + 15;
          if (p.x > cw + 15) p.x = -15;
          if (p.y < -15) p.y = ch + 15;
          if (p.y > ch + 15) p.y = -15;
        }

        if (theme.motif === 'emerald_moon_wings') {
          drawFeather(ctx, p.x, p.y, p.size * 2.1, p.rot, theme.primaryColor, p.alpha * 0.8);
        } else if (theme.motif === 'glacial_crystals') {
          drawSixPointCrystal(ctx, p.x, p.y, p.size * 1.4, p.rot, theme.secondaryColor, p.alpha * 0.85);
        } else if (theme.motif === 'crimson_petals') {
          drawPetal(ctx, p.x, p.y, p.size * 1.25, p.rot, p.phase % 2 > 1 ? theme.primaryColor : theme.secondaryColor, p.alpha * 0.82);
        } else if (theme.motif === 'respira_miasma') {
          ctx.save();
          ctx.globalAlpha = p.alpha * 0.35;
          ctx.fillStyle = p.phase % 2 > 1 ? theme.primaryColor : '#1e293b';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = p.alpha * 0.85;
          ctx.fillStyle = p.phase % 2 > 1 ? theme.secondaryColor : theme.primaryColor;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  if (!unit || !theme) return null;

  const isUR = unit.rarity === 'UR';
  const r1Display = resolveArrancarDisplay(unit, 1);
  const r2Display = resolveArrancarDisplay(unit, 2);
  const activeImg = previewStage === 2 && r2Display.image ? r2Display.image : r1Display.image || unit.image;

  return (
    <div
      className="relative w-full min-h-[450px] md:min-h-[490px] flex flex-col justify-between overflow-hidden rounded-2xl border"
      style={{
        background: theme.bgGradient,
        borderColor: theme.borderGlow,
        boxShadow: `0 0 42px ${theme.borderGlow}55, inset 0 0 40px ${theme.primaryColor}22`,
      }}
    >
      {/* 60fps Canvas VFX เฉพาะตัวละคร */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 w-full h-full z-0" />

      {/* คันจิพื้นหลังขนาดใหญ่ */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-0 select-none overflow-hidden"
        aria-hidden="true"
      >
        <span
          className="text-[120px] md:text-[175px] font-black tracking-widest opacity-[0.09] leading-none"
          style={{ color: theme.secondaryColor }}
        >
          {theme.kanjiTitle}
        </span>
      </div>

      {/* แถบบนของคัทอิน */}
      <div className="relative z-20 flex items-center justify-between px-4 md:px-6 pt-4 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-3 py-1 rounded-lg text-[11px] font-black tracking-wider border ${
              isUR
                ? 'ur-rainbow-badge border-white/70'
                : 'bg-rose-500/25 text-rose-100 border-rose-400/70'
            }`}
          >
            {theme.rankBadge}
          </span>
          {totalSpecials > 1 && (
            <span className="px-2.5 py-1 rounded-lg bg-black/60 border border-white/15 text-[11px] font-bold text-slate-200 tabular-nums">
              ไฮไลต์ {index + 1} / {totalSpecials}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onSkipAll}
          className="px-3 py-1.5 rounded-lg bg-black/65 hover:bg-black/85 border border-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" /> ข้ามไปสรุปผล
        </button>
      </div>

      {/* เวทีตัวละคร & บทร่าย Resurrección */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-3 text-center">
        {/* แถบคัทอินบทร่ายปลดปล่อย */}
        <div
          className="animate-cutin-slash max-w-2xl w-full rounded-xl border px-4 py-2 mb-3 backdrop-blur-md shadow-xl"
          style={{
            background: 'linear-gradient(90deg, rgba(2,6,23,0.92), rgba(15,23,42,0.85), rgba(2,6,23,0.92))',
            borderColor: `${theme.primaryColor}88`,
          }}
        >
          <div className="text-[11px] font-extrabold tracking-widest uppercase" style={{ color: theme.secondaryColor }}>
            {theme.domainTitle}
          </div>
          <p className="text-xs md:text-sm font-bold text-white mt-0.5">
            “{theme.chant}”
          </p>
        </div>

        {/* วงแหวนพลัง + ลาย SVG เฉพาะตัว + สไปรท์เปิดเผย */}
        <div className="relative flex items-center justify-center my-1">
          {/* คลื่นพลังวิญญาณแผ่ขยาย */}
          <div
            className="pointer-events-none absolute w-40 h-40 rounded-full border-2 animate-shockwave"
            style={{ borderColor: theme.secondaryColor }}
          />
          <div
            className="pointer-events-none absolute w-52 h-52 rounded-full border border-dashed animate-senkaimon-spin opacity-60"
            style={{ borderColor: theme.primaryColor }}
          />

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <MotifCrestSvg theme={theme} />
          </div>

          <div
            className={`relative z-10 flex items-center justify-center w-44 h-44 md:w-48 md:h-48 ${
              beat === 'reveal' ? 'animate-hero-float' : ''
            }`}
          >
            <img
              key={activeImg}
              src={activeImg}
              alt={unit.name}
              referrerPolicy="no-referrer"
              style={{
                color: theme.primaryColor,
                filter: `drop-shadow(0 0 18px ${theme.primaryColor}) drop-shadow(0 0 30px ${theme.secondaryColor}88)`,
              }}
              className="animate-cutin-reveal w-36 h-36 md:w-44 md:h-44 object-contain [image-rendering:pixelated]"
            />
          </div>
        </div>

        {/* ชื่อตัวละคร + ปุ่มสลับพรีวิวร่าง 1 / ร่าง 2 */}
        <div className="space-y-1.5 mt-1">
          <h2
            className={`text-2xl md:text-3xl font-black tracking-tight ${
              isUR ? 'ur-rainbow-text' : 'text-white'
            }`}
          >
            {unit.name}
          </h2>
          <div className="text-xs md:text-sm font-bold" style={{ color: theme.secondaryColor }}>
            {unit.squad} • {unit.resurreccionName || theme.weaponLabel}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-black/65 border border-emerald-400/50 text-xs font-extrabold text-emerald-300 tabular-nums">
              Base {unit.baseAtk} ATK
            </span>
            {unit.release2Bonus > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-black/65 border border-amber-400/50 text-xs font-extrabold text-amber-300 tabular-nums">
                Segunda Etapa +{unit.release2Bonus} ATK
              </span>
            )}
            {r2Display.image && r2Display.image !== r1Display.image && (
              <div className="inline-flex rounded-lg bg-black/75 border border-white/20 p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewStage(1)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                    previewStage === 1 ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  ร่างปกติ
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewStage(2)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                    previewStage === 2
                      ? 'text-slate-950 font-black'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  style={previewStage === 2 ? { backgroundColor: theme.secondaryColor } : undefined}
                >
                  <Flame className="w-3 h-3" /> เซกุนด้า เอตาป้า
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ปุ่มไปต่อ */}
      <div className="relative z-20 flex items-center justify-center px-4 pb-5 pt-2">
        <button
          type="button"
          onClick={onNext}
          className="px-7 py-2.5 rounded-xl font-black text-sm text-slate-950 shadow-xl flex items-center gap-2 transition hover:brightness-110 cursor-pointer"
          style={{
            background: `linear-gradient(90deg, ${theme.secondaryColor}, ${theme.primaryColor})`,
            boxShadow: `0 0 24px ${theme.borderGlow}`,
          }}
        >
          <Sparkles className="w-4 h-4" />
          {index + 1 < totalSpecials ? 'ชมนักรบระดับสูงถัดไป' : 'เข้าสู่หน้าสรุปผลการอัญเชิญ'}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
