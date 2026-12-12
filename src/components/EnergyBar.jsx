import React, { useEffect, useState } from 'react';
import { Clock3, Coins, Plus, Zap } from 'lucide-react';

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

function PixelSoulPotionIcon({ className = 'w-24 h-24' }) {
  return (
    <svg
      viewBox="0 0 64 64"
      shapeRendering="crispEdges"
      role="img"
      aria-label="ยาเติมพลังงานวิญญาณ"
      className={className}
    >
      <rect x="25" y="5" width="14" height="5" fill="#fef08a" />
      <rect x="23" y="10" width="18" height="5" fill="#d97706" />
      <rect x="25" y="15" width="14" height="5" fill="#f5f3ff" />
      <rect x="21" y="20" width="22" height="5" fill="#8b5cf6" />
      <rect x="17" y="25" width="30" height="5" fill="#6d28d9" />
      <rect x="15" y="30" width="34" height="22" fill="#4c1d95" />
      <rect x="17" y="25" width="30" height="7" fill="#a78bfa" />
      <rect x="19" y="32" width="26" height="18" fill="#7c3aed" />
      <rect x="22" y="35" width="20" height="12" fill="#22d3ee" opacity=".72" />
      <rect x="25" y="38" width="14" height="6" fill="#c4b5fd" />
      <rect x="28" y="34" width="8" height="14" fill="#f5f3ff" />
      <rect x="30" y="31" width="4" height="20" fill="#fef08a" />
      <rect x="20" y="52" width="24" height="5" fill="#2e1065" />
      <rect x="24" y="57" width="16" height="3" fill="#fbbf24" />
      <rect x="10" y="34" width="5" height="5" fill="#67e8f9" />
      <rect x="49" y="27" width="5" height="5" fill="#c4b5fd" />
      <rect x="54" y="38" width="4" height="4" fill="#fef08a" />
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
  const nextRefillCost = energyState?.nextRefillCost ?? null;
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
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#FACC15]/70 bg-[#231D3B] px-2.5 py-1 shadow-[0_0_14px_rgba(168,85,247,0.28)]">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-cyan-300/60 bg-gradient-to-b from-cyan-900 to-purple-950 text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.45)]">
            <Zap className="h-4 w-4 fill-cyan-300/25" />
          </div>
          <div className="min-w-[116px] sm:min-w-[144px]">
            <div
              className="relative h-4 overflow-hidden rounded-full border border-[#FACC15]/80 bg-[#141024]"
              role="progressbar"
              aria-label="พลังงาน"
              aria-valuemin={0}
              aria-valuemax={maxEnergy}
              aria-valuenow={Math.min(displayedEnergy, maxEnergy)}
            >
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-400 transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,1)] tabular-nums">
                {energyState ? `${displayedEnergy}/${maxEnergy}` : '...'}
              </span>
            </div>
            <div className="mt-0.5 text-center text-[9px] font-bold text-slate-300 tabular-nums leading-none">
              {compactTimerText}
            </div>
          </div>
          <button
            type="button"
            disabled={!energyState || nextRefillCost === null}
            onClick={() => setConfirmOpen(true)}
            aria-label="เติมพลังงาน"
            title={nextRefillCost === null ? 'ใช้สิทธิ์เติมครบแล้ว' : `เติม +5 Energy (${nextRefillCost} $SOUL)`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-amber-200 text-slate-950 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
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
              disabled={!energyState || nextRefillCost === null}
              onClick={() => setConfirmOpen(true)}
              aria-label="เติมพลังงาน"
              title={nextRefillCost === null ? 'ใช้สิทธิ์เติมครบแล้ว' : `เติม +5 Energy (${nextRefillCost} $SOUL)`}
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
              เติม {energyState?.refillsUsed || 0}/2 · บอสรายวัน{' '}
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
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !loading && setConfirmOpen(false)}
        >
          <div
            className="energy-refill-popup relative w-full max-w-[470px] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-[4px] border-2 border-amber-300 p-4 text-purple-50 shadow-[0_0_0_2px_#09050f,0_0_38px_rgba(124,58,237,0.55)] sm:p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="energy-filigree-corner energy-filigree-tl" />
            <div className="energy-filigree-corner energy-filigree-tr" />
            <div className="energy-filigree-corner energy-filigree-bl" />
            <div className="energy-filigree-corner energy-filigree-br" />

            <div className="relative z-10 border-b-2 border-amber-400/55 pb-3 text-center">
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-1 -translate-x-1/2 text-5xl font-black text-amber-200/[0.07]"
              >
                魂
              </span>
              <div className="flex items-center justify-center gap-2">
                <span className="h-px w-10 bg-gradient-to-r from-transparent to-amber-300" />
                <span className="font-pixel text-[10px] font-black tracking-[0.24em] text-amber-200">
                  SOUL REAPER ENERGY
                </span>
                <span className="h-px w-10 bg-gradient-to-l from-transparent to-amber-300" />
              </div>
              <h3 className="mt-2 text-xl font-black text-amber-100 drop-shadow-[0_2px_0_#2e1065]">
                เติมพลังงาน
              </h3>
            </div>

            <div className="relative z-10 mt-3 rounded-[4px] border-2 border-purple-300/55 bg-[#090713]/90 p-3 shadow-[inset_0_2px_0_rgba(255,255,255,0.08)]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center border border-cyan-200/60 bg-purple-950 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.55)]">
                    <Zap className="h-5 w-5 fill-cyan-200/20" />
                  </span>
                  <div>
                    <div className="font-pixel text-[10px] font-black tracking-wider text-cyan-100">
                      SPIRIT ENERGY
                    </div>
                    <div className="text-[9px] text-purple-300">
                      {getTierLabel(energyState?.tier)} · {regenLabel}
                    </div>
                  </div>
                </div>
                <span className="font-pixel text-sm font-black text-amber-100 tabular-nums">
                  {displayedEnergy}/{maxEnergy}
                </span>
              </div>
              <div
                className="mt-2 h-3 overflow-hidden border-2 border-purple-200/45 bg-slate-950 p-[2px]"
                role="progressbar"
                aria-label="พลังงาน"
                aria-valuemin={0}
                aria-valuemax={maxEnergy}
                aria-valuenow={Math.min(displayedEnergy, maxEnergy)}
              >
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-violet-500 to-purple-300 shadow-[0_0_10px_rgba(34,211,238,0.7)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between font-pixel text-[9px]">
                <span className="inline-flex items-center gap-1 text-cyan-200">
                  <Clock3 className="h-3 w-3" />
                  {nextRegenAt ? formatCountdown(nextRegenAt - serverNow) : 'FULL'}
                </span>
                <span className="text-amber-200">RESET 07:00 · {dailyResetLabel}</span>
              </div>
            </div>

            <div className="relative z-10 mt-3 grid grid-cols-[92px_1fr] items-center gap-3 rounded-[4px] border-2 border-amber-400/55 bg-[#211143]/90 p-3">
              <div className="flex h-24 items-center justify-center bg-[#0a0712]/80 shadow-[inset_0_0_18px_rgba(124,58,237,0.45)]">
                <PixelSoulPotionIcon className="h-20 w-20 drop-shadow-[0_0_12px_rgba(34,211,238,0.75)]" />
              </div>
              <div>
                <div className="font-pixel text-[10px] font-black tracking-[0.16em] text-purple-200">
                  SPIRIT REFILL
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-amber-100 drop-shadow-[0_2px_0_#451a03]">
                    +5
                  </span>
                  <span className="font-pixel text-sm font-black text-cyan-100">ENERGY</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-purple-200">
                  เติมพลังงานทันที · พลังงานสามารถเกิน Max Cap ชั่วคราว
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-3 flex items-center justify-between rounded-[4px] border border-amber-300/55 bg-[#090713]/90 px-3 py-2">
              <div>
                <div className="font-pixel text-[9px] font-black text-purple-300">
                  DAILY REFILL
                </div>
                <div className="text-xs font-bold text-amber-100">
                  {energyState?.refillsUsed || 0}/2 · Resets 07:00
                </div>
              </div>
              <div className="flex items-center gap-1.5 border border-amber-300/65 bg-amber-950/80 px-2.5 py-1.5 font-pixel text-sm font-black text-amber-200">
                <Coins className="h-4 w-4" />
                {nextRefillCost ?? '-'} $SOUL
              </div>
            </div>

            {error && <p className="relative z-10 mt-3 text-center text-xs font-bold text-rose-300">{error}</p>}
            <div className="relative z-10 mt-4 flex gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => setConfirmOpen(false)}
                className="flex-1 border-2 border-purple-300/45 bg-purple-950 px-3 py-2.5 text-sm font-bold text-purple-100 hover:bg-purple-900 disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={loading || nextRefillCost === null || tokens < nextRefillCost}
                onClick={confirmRefill}
                className="pixel-btn-gold flex-[1.35] px-3 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="inline-flex items-center justify-center gap-2">
                  <Zap className="h-4 w-4" />
                  {loading ? 'กำลังเติม...' : `ยืนยันจ่าย ${nextRefillCost ?? '-'} $SOUL`}
                </span>
              </button>
            </div>
            <div className="relative z-10 mt-2 text-center font-pixel text-[9px] text-purple-300">
              ยอดคงเหลือ {tokens.toLocaleString()} $SOUL
            </div>
          </div>
        </div>
      )}
    </>
  );
}
