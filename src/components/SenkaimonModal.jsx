import React, { useEffect, useState } from 'react';
import { Sparkles, X, FastForward } from 'lucide-react';
import { getHighestRarity, getRarityVisual } from '../data/rarityEffects';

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

/**
 * อนิเมชั่นประตูมิติเซ็นไกมง (Senkaimon) เชื่อมโลกมนุษย์ <-> โซลโซไซตี้ พร้อมผีเสื้อนรกนำทางเปิดประตู
 */
export function SenkaimonModal({ session, onClose }) {
  const [phase, setPhase] = useState('butterfly'); // butterfly -> cracking -> opening -> revealed

  useEffect(() => {
    if (!session) return undefined;
    const t1 = setTimeout(() => setPhase('cracking'), 1100);
    const t2 = setTimeout(() => setPhase('opening'), 2100);
    const t3 = setTimeout(() => setPhase('revealed'), 3050);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [session]);

  if (!session || !session.units?.length) return null;

  const units = session.units;
  const highestRarity = getHighestRarity(units);
  const topVisual = getRarityVisual(highestRarity);
  const isRevealed = phase === 'revealed';
  const isOpening = phase === 'opening' || isRevealed;
  const isCracking = phase === 'cracking' || isOpening;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto"
      onClick={isRevealed ? onClose : undefined}
    >
      <div
        className={`relative w-full max-w-4xl rounded-3xl border overflow-hidden shadow-2xl transition-all duration-700 ${
          topVisual.isRainbow && isCracking
            ? 'ur-rainbow-border'
            : isCracking
              ? 'border-amber-400/70 bg-slate-950'
              : 'border-red-900/70 bg-slate-950'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* แถบบนแสดงการเดินทางระหว่างสองภพ */}
        <div className="relative z-20 flex items-center justify-between px-4 md:px-6 py-3 border-b border-white/10 bg-slate-950/85">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[10px] font-bold text-sky-300">
              โลกมนุษย์ (Karakura)
            </span>
            <span className="text-rose-400 text-xs font-black">⇄ ผีเสื้อนรกนำทาง ⇄</span>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-bold text-amber-300">
              โซลโซไซตี้ (Soul Society)
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isRevealed ? (
              <button
                type="button"
                onClick={() => setPhase('revealed')}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 transition cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" /> เปิดประตูทันที
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* เวทีประตูมิติเซ็นไกมง */}
        <div className="relative min-h-[430px] md:min-h-[470px] flex flex-col items-center justify-center p-4 md:p-7 overflow-hidden bg-[radial-gradient(ellipse_at_center,_rgba(127,29,29,0.28)_0%,_rgba(15,23,42,0.96)_65%,_#020617_100%)]">
          {/* รัศมีวงล้อพลังมิติ (เปิดออกมาเมื่อประตูแง้ม) */}
          <div
            className={`pointer-events-none absolute w-[460px] h-[460px] rounded-full blur-2xl transition-all duration-1000 ${
              isCracking ? 'opacity-90 scale-110' : 'opacity-25 scale-75'
            } ${topVisual.isRainbow ? 'ur-rainbow-aura' : `bg-gradient-to-tr ${topVisual.gateBeamGradient}`}`}
          />

          {/* เสาซุ้มประตูโทริอิ / เซ็นไกมง */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-red-800 via-red-900 to-black border-b-2 border-amber-500/60 z-10 shadow-lg" />
          <div className="pointer-events-none absolute left-2 md:left-6 inset-y-0 w-4 bg-gradient-to-r from-red-950 via-red-800 to-red-950 border-r border-amber-500/40 z-10" />
          <div className="pointer-events-none absolute right-2 md:right-6 inset-y-0 w-4 bg-gradient-to-r from-red-950 via-red-800 to-red-950 border-l border-amber-500/40 z-10" />

          {/* บานประตูโชจิเซ็นไกมง ซ้าย-ขวา (ค่อยๆ แง้มแล้วเลื่อนเปิด) */}
          {!isRevealed && (
            <>
              <div
                className={`absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-slate-950 via-slate-900 to-red-950/95 border-r-2 border-amber-500/70 flex items-center justify-end pr-4 transition-transform ease-out ${
                  phase === 'opening'
                    ? '-translate-x-full duration-[950ms]'
                    : phase === 'cracking'
                      ? '-translate-x-5 duration-700'
                      : 'translate-x-0 duration-500'
                }`}
              >
                <div className="grid grid-cols-3 gap-2 opacity-30 h-4/5 w-4/5 p-3 border border-amber-500/40 rounded">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div key={idx} className="border border-amber-300/40 rounded-sm bg-black/40" />
                  ))}
                </div>
              </div>

              <div
                className={`absolute inset-y-0 right-0 w-1/2 z-20 bg-gradient-to-l from-slate-950 via-slate-900 to-red-950/95 border-l-2 border-amber-500/70 flex items-center justify-start pl-4 transition-transform ease-out ${
                  phase === 'opening'
                    ? 'translate-x-full duration-[950ms]'
                    : phase === 'cracking'
                      ? 'translate-x-5 duration-700'
                      : 'translate-x-0 duration-500'
                }`}
              >
                <div className="grid grid-cols-3 gap-2 opacity-30 h-4/5 w-4/5 p-3 border border-amber-500/40 rounded">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div key={idx} className="border border-amber-300/40 rounded-sm bg-black/40" />
                  ))}
                </div>
              </div>

              {/* แสงลอดผ่านช่องประตูตอนเริ่มแง้ม + ยันต์ผนึกเซ็นไกมง */}
              <div
                className={`pointer-events-none absolute inset-y-4 left-1/2 -translate-x-1/2 z-30 transition-all duration-700 ${
                  phase === 'opening'
                    ? 'w-72 opacity-95 blur-xl'
                    : phase === 'cracking'
                      ? 'w-14 opacity-95 blur-md'
                      : 'w-1 opacity-0'
                } ${topVisual.isRainbow ? 'ur-rainbow-aura' : `bg-gradient-to-b ${topVisual.gateBeamGradient}`}`}
              />

              {/* ผีเสื้อนรกบินนำทาง & ป้ายเซ็นไกมงตรงกลาง */}
              <div className="relative z-30 flex flex-col items-center text-center space-y-4 px-6">
                <div className="relative flex items-center justify-center w-44 h-44">
                  <div
                    className={`absolute inset-0 rounded-full border-2 border-dashed transition-all duration-700 animate-senkaimon-spin ${
                      topVisual.isRainbow && isCracking
                        ? 'border-fuchsia-300 shadow-[0_0_30px_rgba(244,114,182,0.85)]'
                        : isCracking
                          ? 'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.65)]'
                          : 'border-rose-500/60'
                    }`}
                  />
                  <div className="rounded-2xl border border-amber-400/60 bg-slate-950/90 px-4 py-3 shadow-xl">
                    <div className="text-[11px] tracking-[0.28em] text-rose-400 font-bold">穿界門</div>
                    <div className="text-lg font-black text-amber-300 mt-0.5">เซ็นไกมง</div>
                    <div className="text-[10px] text-slate-400">ประตูข้ามมิติ</div>
                  </div>

                  {/* ผีเสื้อนรก 3 ตัวบินเข้ามานำทาง */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="animate-butterfly-path1">
                      <HellButterfly className="w-14 h-14" glowColor={isCracking ? topVisual.auraColor : '#fb7185'} />
                    </div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="animate-butterfly-path2">
                      <HellButterfly className="w-9 h-9" glowColor={isCracking ? topVisual.secondaryColor : '#f97316'} />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-black/75 border border-white/15 px-5 py-2.5 backdrop-blur-sm">
                  {phase === 'butterfly' && (
                    <p className="text-sm font-bold text-rose-200 animate-pulse">
                      🦋 ผีเสื้อนรกกำลังนำทาง... เตรียมเปิดประตูมิติระหว่างโลกมนุษย์และโซลโซไซตี้
                    </p>
                  )}
                  {phase === 'cracking' && (
                    <p className={`text-sm md:text-base font-black animate-pulse ${topVisual.textClass}`}>
                      {topVisual.gateTitle}
                    </p>
                  )}
                  {phase === 'opening' && (
                    <p className="text-sm md:text-base font-extrabold text-amber-200 animate-pulse">
                      🚪 ประตูเซ็นไกมงกำลังเปิดออก! พบแสงพลังวิญญาณระดับ {highestRarity}!
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {/* เฟสเปิดเผยตัวละครที่ออกมาจากประตูมิติ */}
          {isRevealed && (
            <div className="relative z-30 w-full space-y-5">
              <div className="flex flex-col items-center text-center gap-1">
                <div className="flex items-center gap-2">
                  <div className="animate-butterfly-hover">
                    <HellButterfly className="w-8 h-8" glowColor={topVisual.auraColor} />
                  </div>
                  <h3 className={`text-lg md:text-2xl font-black tracking-tight ${topVisual.textClass}`}>
                    {highestRarity === 'UR'
                      ? '🌈 มหัศจรรย์เซ็นไกมง! อัญเชิญนักรบระดับ UR สีรุ้งสำเร็จ!'
                      : `✨ เปิดประตูเซ็นไกมงสำเร็จ! (สูงสุด: ระดับ ${highestRarity})`}
                  </h3>
                  <div className="animate-butterfly-hover">
                    <HellButterfly className="w-8 h-8" glowColor={topVisual.secondaryColor} />
                  </div>
                </div>
                <p className="text-xs text-slate-300">
                  นักรบวิญญาณข้ามห้วงดังไกเข้าสู่กองทัพและเตรียมออกล่าบนแผนที่ 2.5D แล้ว (+{units.length} ตัว)
                </p>
              </div>

              <div
                className={`grid gap-3 mx-auto ${
                  units.length === 1
                    ? 'grid-cols-1 max-w-[260px]'
                    : units.length <= 3
                      ? 'grid-cols-1 sm:grid-cols-3 max-w-2xl'
                      : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                }`}
              >
                {units.map((u, idx) => {
                  const vis = getRarityVisual(u.rarity);
                  const fac = FACTION_LABELS[u.faction] || FACTION_LABELS.reaper;
                  return (
                    <div
                      key={u.id}
                      style={{ animationDelay: `${idx * 95}ms` }}
                      className={`animate-card-emerge relative rounded-2xl p-3 text-center flex flex-col items-center ${vis.cardClass}`}
                    >
                      <div className="w-full flex items-center justify-between text-[10px] mb-1.5">
                        <span className="text-slate-400 font-mono">#{String(u.templateId).padStart(2, '0')}</span>
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-black ${vis.badgeClass}`}>
                          {vis.isRainbow ? '🌈 UR' : `ระดับ ${u.rarity}`}
                        </span>
                      </div>

                      <div className="relative my-2 flex items-center justify-center w-24 h-24">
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
                          style={vis.hasGlow ? { filter: vis.avatarShadow } : undefined}
                          className="relative w-20 h-20 object-contain [image-rendering:pixelated]"
                        />
                      </div>

                      <div className="font-bold text-xs md:text-sm text-white truncate w-full">{u.name}</div>
                      <span className={`mt-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${fac.cls}`}>
                        {fac.name} {u.squad ? `• ${u.squad}` : ''}
                      </span>
                      <div className="mt-1.5 text-xs font-extrabold text-emerald-400">
                        Base {u.baseAtk} ATK
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-500 hover:brightness-110 text-white px-7 py-2.5 rounded-xl font-extrabold text-sm shadow-lg flex items-center gap-2 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> รับเข้ากองทัพ & เดินทางต่อ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
