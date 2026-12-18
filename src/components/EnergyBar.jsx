import React, { useEffect, useState } from 'react';
import { Clock3, Plus, Sparkles, Zap } from 'lucide-react';
import { PixelCoinIcon } from './PixelIcons';

function formatCountdown(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
}

function getTierLabel(tier) {
  if (tier === 'captain') return 'CAPTAIN';
  if (tier === 'standard') return 'NFT';
  return 'FREE';
}

function SpiritEnergyOrbIcon({ className = 'w-9 h-9' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="พลังงานวิญญาณ"
      className={`inline-block shrink-0 select-none ${className}`}
    >
      <defs>
        <radialGradient id="spiritOrbGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e879f9" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#7c3aed" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#3b0764" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="spiritBoltFill" x1="20" y1="8" x2="20" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#f0abfc" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill="url(#spiritOrbGlow)" />
      <circle cx="20" cy="20" r="11.5" fill="#180d2c" stroke="#c084fc" strokeWidth="1.5" />
      <ellipse
        cx="20"
        cy="20"
        rx="16.5"
        ry="6.5"
        transform="rotate(-28 20 20)"
        stroke="#e879f9"
        strokeWidth="1.35"
        strokeOpacity="0.88"
      />
      <ellipse
        cx="20"
        cy="20"
        rx="15"
        ry="5.5"
        transform="rotate(24 20 20)"
        stroke="#67e8f9"
        strokeWidth="1"
        strokeOpacity="0.7"
      />
      <path
        d="M21.8 10.5L14.5 21H19.6L18.1 29.5L25.6 18.8H20.4L21.8 10.5Z"
        fill="url(#spiritBoltFill)"
        stroke="#fdf4ff"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="12" r="1.1" fill="#f0abfc" />
      <circle cx="32.5" cy="26.5" r="1" fill="#67e8f9" />
    </svg>
  );
}

function OrnateCornerFret({ position = 'tl', small = false }) {
  const posCls =
    position === 'tl'
      ? small ? 'top-0.5 left-0.5' : 'top-1 left-1'
      : position === 'tr'
        ? small ? 'top-0.5 right-0.5 -scale-x-100' : 'top-1 right-1 -scale-x-100'
        : position === 'bl'
          ? small ? 'bottom-0.5 left-0.5 -scale-y-100' : 'bottom-1 left-1 -scale-y-100'
          : small ? 'bottom-0.5 right-0.5 -scale-x-100 -scale-y-100' : 'bottom-1 right-1 -scale-x-100 -scale-y-100';

  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pointer-events-none absolute z-20 ${small ? 'w-3.5 h-3.5' : 'w-6 h-6'} ${posCls}`}
    >
      <path
        d="M1 1 H20 V3 H7 V7 H14 V11 H9 V9 H11 V8 H5 V20 H1 Z"
        fill="#e7c36a"
      />
      <path d="M2 2 H18 V3 H3 V18 H2 Z" fill="#fef08a" />
      {!small && (
        <>
          <rect x="2" y="2" width="4" height="4" fill="#c084fc" />
          <rect x="3" y="3" width="2" height="2" fill="#f5d0fe" />
        </>
      )}
    </svg>
  );
}

function GoldTassel({ side = 'left' }) {
  return (
    <svg
      viewBox="0 0 18 36"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`pointer-events-none w-3.5 h-7 shrink-0 ${side === 'right' ? '-scale-x-100' : ''}`}
    >
      <rect x="7" y="0" width="4" height="8" fill="#b45309" />
      <rect x="8" y="0" width="2" height="8" fill="#fbbf24" />
      <rect x="5" y="8" width="8" height="4" fill="#d97706" />
      <rect x="6" y="9" width="6" height="2" fill="#fde047" />
      <rect x="4" y="12" width="10" height="4" fill="#b45309" />
      <rect x="5" y="13" width="8" height="2" fill="#f59e0b" />
      <rect x="5" y="16" width="2" height="16" fill="#d97706" />
      <rect x="8" y="16" width="2" height="18" fill="#fbbf24" />
      <rect x="11" y="16" width="2" height="15" fill="#b45309" />
    </svg>
  );
}

export function EnergyBar({
  energyState,
  tokens = 0,
  maskFragments = 0,
  error = null,
  loading = false,
  onRefill,
  variant = 'card',
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [tick, setTick] = useState(() => performance.now());

  useEffect(() => {
    const timer = setInterval(() => setTick(performance.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const serverNow = energyState
    ? energyState.serverNow + Math.max(0, tick - energyState.receivedAtPerformance)
    : 0;
  let displayedEnergy = energyState?.energy || 0;
  let nextRegenAt = energyState?.nextRegenAt || null;

  if (energyState && displayedEnergy < energyState.maxEnergy) {
    const elapsedIntervals = Math.max(
      0,
      Math.floor((serverNow - energyState.lastRegenAt) / energyState.regenIntervalMs)
    );
    displayedEnergy = Math.min(energyState.maxEnergy, displayedEnergy + elapsedIntervals);
    nextRegenAt = displayedEnergy < energyState.maxEnergy
      ? energyState.lastRegenAt + (elapsedIntervals + 1) * energyState.regenIntervalMs
      : null;
  }

  const maxEnergy = energyState?.maxEnergy || 0;
  const nextRefillCost = energyState?.nextRefillCost ?? (energyState?.refillsUsed === 0 ? 30 : 60);
  const progress = maxEnergy > 0 ? Math.min(100, (displayedEnergy / maxEnergy) * 100) : 0;
  const regenLabel = nextRegenAt
    ? `+1 ใน ${formatCountdown(nextRegenAt - serverNow)}`
    : displayedEnergy > maxEnergy
      ? 'พลังงานเกินขีดจำกัด'
      : 'พลังงานเต็มแล้ว';
  const dailyResetLabel = energyState
    ? formatCountdown(energyState.dailyResetAt - serverNow)
    : '--:--:--';

  const confirmRefill = async () => {
    if (loading || nextRefillCost === null || tokens < nextRefillCost || !onRefill) return;
    const succeeded = await onRefill();
    if (succeeded) setConfirmOpen(false);
  };

  const compactTimerText = nextRegenAt
    ? formatCountdown(nextRegenAt - serverNow)
    : `รีเซ็ต 07:00 (${dailyResetLabel})`;

  return (
    <>
      {variant === 'compact' ? (
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 px-1 sm:px-1.5 py-0.5 min-w-0">
          <SpiritEnergyOrbIcon className="h-6 w-6 sm:h-8 sm:w-8 md:h-9 md:w-9 drop-shadow-[0_0_10px_rgba(192,132,252,0.7)]" />
          <div className="min-w-[108px] sm:min-w-[148px] md:min-w-[164px] flex-1">
            <div className="flex items-center justify-between sm:justify-center gap-1 text-[10px] sm:text-xs font-black text-white tracking-tight tabular-nums leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              <span className="truncate">
                <span className="hidden sm:inline">พลังงานวิญญาณ: </span>
                <span className="sm:hidden">พลังงาน </span>
                {energyState ? `${displayedEnergy}/${maxEnergy}` : '...'}
              </span>
              <span className="sm:hidden text-[9px] font-semibold text-slate-300 shrink-0">
                {nextRegenAt ? compactTimerText : 'เต็ม'}
              </span>
            </div>
            <div
              className="mt-1 relative h-2 sm:h-2.5 overflow-hidden rounded-full border border-purple-400/50 bg-[#0b0816] shadow-inner"
              role="progressbar"
              aria-label="พลังงานวิญญาณ"
              aria-valuemin={0}
              aria-valuemax={maxEnergy}
              aria-valuenow={Math.min(displayedEnergy, maxEnergy)}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-400 to-fuchsia-300 shadow-[0_0_8px_rgba(192,132,252,0.85)] transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="hidden sm:block mt-0.5 text-center text-[10px] font-semibold text-slate-300 tabular-nums leading-none">
              {nextRegenAt ? compactTimerText : 'พลังงานเต็มแล้ว'}
            </div>
          </div>
          <button
            type="button"
            disabled={!energyState}
            onClick={() => setConfirmOpen(true)}
            aria-label="เติมพลังงาน"
            title={`เติม +5 Energy (${nextRefillCost} $SOUL)`}
            className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-b from-[#eed07b] to-[#c7993c] border border-amber-200/80 text-[#141024] shadow-[0_2px_8px_rgba(232,198,112,0.35)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={3} />
          </button>
        </div>
      ) : (
        <section className="pointer-events-auto w-full max-w-[360px] rounded-lg border-2 border-amber-400/80 bg-[#160f25]/95 p-2.5 shadow-[0_0_18px_rgba(168,85,247,0.28)]">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-400/60 bg-purple-950 text-amber-300">
              <Zap className="h-5 w-5 fill-amber-300/20" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-[10px] font-black tracking-wider">
                <span className="text-purple-200">ENERGY · {energyState ? getTierLabel(energyState.tier) : '...'}</span>
                <span className="text-amber-200 tabular-nums">
                  {energyState ? `${displayedEnergy}/${maxEnergy}` : 'กำลังซิงก์'}
                </span>
              </div>
              <div
                className="mt-1 h-2.5 overflow-hidden rounded-full border border-purple-300/40 bg-slate-950"
                role="progressbar"
                aria-label="พลังงาน"
                aria-valuemin={0}
                aria-valuemax={maxEnergy}
                aria-valuenow={Math.min(displayedEnergy, maxEnergy)}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-700 via-purple-500 to-amber-300 transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              disabled={!energyState}
              onClick={() => setConfirmOpen(true)}
              aria-label="เติมพลังงาน"
              title={`เติม +5 Energy (${nextRefillCost} $SOUL)`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-2 border-amber-300 bg-purple-900 text-amber-100 transition hover:bg-amber-400 hover:text-purple-950 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-5 w-5" strokeWidth={3} />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[9px] font-bold">
            <span className="text-cyan-200 tabular-nums">{regenLabel}</span>
            <span className="inline-flex items-center gap-1 text-amber-200 tabular-nums">
              <Clock3 className="h-3 w-3" />
              รีเซ็ต 07:00 อีก {dailyResetLabel}
            </span>
            <span className="text-purple-200">
              เติมแล้ว {energyState?.refillsUsed || 0} ครั้ง · บอสรายวัน{' '}
              {energyState?.dailyBossBountyClaimed
                ? 'รับแล้ว'
                : energyState?.dailyBossBountyAvailable ? 'พร้อมล่า' : 'ยังไม่ปลดล็อก'}
              {maskFragments > 0 ? ` · เศษหน้ากาก ${maskFragments}` : ''}
            </span>
          </div>
          {error && <div className="mt-1 text-[10px] font-bold text-rose-300">{error}</div>}
        </section>
      )}

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => !loading && setConfirmOpen(false)}
        >
          <div
            className="energy-refill-popup relative w-full max-w-[490px] max-h-[calc(100vh-2rem)] overflow-visible rounded-lg border-2 border-[#d4af37] px-5 pb-5 pt-6 text-purple-50 shadow-[0_0_0_2px_#09050f,0_16px_50px_rgba(0,0,0,0.9),0_0_40px_rgba(124,58,237,0.4)] sm:px-7 sm:pb-6"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Outer Ornate Gold Fret Corners with Gem Accents */}
            <OrnateCornerFret position="tl" />
            <OrnateCornerFret position="tr" />
            <OrnateCornerFret position="bl" />
            <OrnateCornerFret position="br" />

            {/* Top Hanging Scroll Rod + Gold Tassels + Plaque */}
            <div className="relative z-20 -mt-9 mb-3 flex flex-col items-center">
              <div className="relative flex items-start justify-center w-64 sm:w-72">
                <div className="absolute top-2.5 inset-x-0 h-2 rounded-full bg-gradient-to-b from-[#f3d678] via-[#b47b2b] to-[#683e10] border border-[#fef08a]/60 shadow" />
                <div className="relative flex w-full items-start justify-between px-3 pt-3">
                  <GoldTassel side="left" />
                  <div className="-mt-2.5 px-4 py-1 rounded-sm bg-gradient-to-b from-[#2b1d3d] to-[#150e24] border border-[#e7c36a] shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                    <span className="text-[10px] sm:text-[11px] font-black tracking-[0.18em] text-[#fef08a] whitespace-nowrap">
                      SOUL REAPER ENERGY
                    </span>
                  </div>
                  <GoldTassel side="right" />
                </div>
              </div>

              <h3 className="-mt-2 text-2xl sm:text-[26px] font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-[#fffbeb] via-[#fde68a] to-[#d97706] drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]">
                เติมพลังงาน
              </h3>

              <div className="mt-2 flex w-full items-center gap-2">
                <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#d4af37]/75 to-[#fde047]" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[#fde047]" />
                <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#d4af37]/75 to-[#fde047]" />
              </div>
            </div>

            {/* Card 1: SPIRIT ENERGY Progress */}
            <div className="energy-card-ornate relative z-10 rounded bg-gradient-to-b from-[#1a2042]/95 to-[#12142b]/95 p-3.5">
              <OrnateCornerFret position="tl" small />
              <OrnateCornerFret position="tr" small />
              <OrnateCornerFret position="bl" small />
              <OrnateCornerFret position="br" small />

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded border border-cyan-300/80 bg-gradient-to-br from-[#211a4d] to-[#120e2b] text-cyan-200 shadow-[0_0_12px_rgba(56,189,248,0.55)]">
                    <Zap className="h-5 w-5 fill-cyan-200/25" />
                  </span>
                  <div>
                    <div className="text-xs font-black tracking-wider text-cyan-300">
                      SPIRIT ENERGY
                    </div>
                    <div className="text-[11px] font-semibold text-slate-300">
                      {getTierLabel(energyState?.tier)} · {regenLabel}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-lg font-black text-white tabular-nums">
                  <Zap className="h-4 w-4 text-purple-300 fill-purple-400/60" />
                  <span>
                    {displayedEnergy} / {maxEnergy}
                  </span>
                </div>
              </div>

              <div
                className="mt-2.5 relative h-3 overflow-hidden rounded-full border border-slate-500/75 bg-[#090814] p-[2px]"
                role="progressbar"
                aria-label="พลังงาน"
                aria-valuemin={0}
                aria-valuemax={maxEnergy}
                aria-valuenow={Math.min(displayedEnergy, maxEnergy)}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-purple-400 shadow-[0_0_12px_rgba(192,132,252,0.85)] transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-slate-300 tabular-nums">
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Clock3 className="h-3.5 w-3.5 text-cyan-300" />
                  {nextRegenAt ? formatCountdown(nextRegenAt - serverNow) : 'FULL'}
                </span>
                <span>RESET 07:00 · {dailyResetLabel}</span>
              </div>
            </div>

            {/* Card 2: SPIRIT REFILL Hero (+5 Energy Potion Flask) */}
            <div className="energy-card-ornate relative z-10 mt-3 grid grid-cols-[100px_1fr] items-center gap-3 rounded bg-gradient-to-br from-[#271b4d]/95 via-[#1f1740]/95 to-[#171230]/95 px-4 py-3.5">
              <OrnateCornerFret position="tl" small />
              <OrnateCornerFret position="tr" small />
              <OrnateCornerFret position="bl" small />
              <OrnateCornerFret position="br" small />

              <div className="flex h-24 w-24 items-center justify-center">
                <img
                  src="/icons/energy_flask.png"
                  alt="ขวดพลังงานวิญญาณ"
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 object-contain drop-shadow-[0_0_18px_rgba(192,132,252,0.75)] select-none pointer-events-none"
                />
              </div>

              <div>
                <div className="text-[11px] font-black tracking-[0.16em] text-purple-200/90">
                  SPIRIT REFILL
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="relative text-4xl font-black text-transparent bg-clip-text bg-gradient-to-b from-[#fffbeb] via-[#fde047] to-[#d97706] drop-shadow-[0_2px_0_#3b1c06]">
                    +5
                  </span>
                  <span className="text-lg font-black tracking-wide text-[#fef08a] inline-flex items-center gap-1">
                    ENERGY
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  </span>
                </div>
                <p className="mt-1 text-xs leading-snug text-slate-200">
                  เติมพลังงานทันที · พลังงานสามารถเกิน Max Cap ชั่วคราว
                </p>
              </div>
            </div>

            {/* Card 3: ENERGY REFILL Price Summary */}
            <div className="energy-card-ornate relative z-10 mt-3 flex items-center justify-between rounded bg-[#141028]/95 px-4 py-2.5">
              <OrnateCornerFret position="tl" small />
              <OrnateCornerFret position="tr" small />
              <OrnateCornerFret position="bl" small />
              <OrnateCornerFret position="br" small />

              <div>
                <div className="text-[10px] font-black tracking-wider text-purple-300">
                  ENERGY REFILL
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-100">
                  เติมแล้ว {energyState?.refillsUsed || 0} ครั้ง · ซื้อได้ไม่จำกัด
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded border border-[#d4af37]/80 bg-gradient-to-b from-[#2b1d12] to-[#1a110a] px-3 py-1.5 text-sm font-black text-[#fef08a] shadow-inner tabular-nums">
                <PixelCoinIcon className="h-5 w-5" />
                <span>{nextRefillCost ?? '-'} $SOUL</span>
              </div>
            </div>

            {error && <p className="relative z-10 mt-2.5 text-center text-xs font-bold text-rose-300">{error}</p>}

            {/* Action Buttons */}
            <div className="relative z-10 mt-4 flex gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded border border-purple-400/60 bg-gradient-to-b from-[#452b75] to-[#271747] px-4 py-2.5 text-sm font-black text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={loading || nextRefillCost === null || tokens < nextRefillCost}
                onClick={confirmRefill}
                className="flex-[1.35] rounded border-2 border-[#fef08a] bg-gradient-to-b from-[#ffe57f] via-[#eab308] to-[#b45309] px-4 py-2.5 text-sm font-black text-[#1a0f04] shadow-[0_0_20px_rgba(250,204,21,0.45),inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  <Zap className="h-4 w-4 fill-amber-950/20" />
                  {loading ? 'กำลังเติม...' : `ยืนยันจ่าย ${nextRefillCost ?? '-'} $SOUL`}
                </span>
              </button>
            </div>

            <div className="relative z-10 mt-2.5 text-center text-[11px] font-semibold text-slate-300 tabular-nums">
              ยอดคงเหลือ {tokens.toLocaleString()} $SOUL
            </div>
          </div>
        </div>
      )}
    </>
  );
}
