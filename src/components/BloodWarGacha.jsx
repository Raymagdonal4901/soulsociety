import React from 'react';
import { Flame, Sword, Skull, Sparkles, BookOpen, Zap, Coins, Shield } from 'lucide-react';
import { REAPER_POOL } from '../data/reapers';
import { CHARACTER_POOL } from '../data/characters';
import { ARRANCAR_POOL } from '../data/arrancars';
import { UNIFIED_SUMMON_TIERS, getRarityVisual } from '../data/rarityEffects';
import { HellButterfly } from './SenkaimonModal';

const TOTAL_POOL_COUNT = REAPER_POOL.length + CHARACTER_POOL.length + ARRANCAR_POOL.length;
const MAX_UNIFIED_SLOTS = 35;
const PULL_COST = 40;

const FACTION_PILLS = [
  {
    id: 'reaper',
    label: 'ยมทูต',
    count: REAPER_POOL.length,
    icon: Shield,
    cls: 'border-sky-500/45 bg-sky-950/35 text-sky-300 hover:bg-sky-900/45',
  },
  {
    id: 'captain',
    label: 'หัวหน้าหน่วย',
    count: CHARACTER_POOL.length,
    icon: BookOpen,
    cls: 'border-amber-500/45 bg-amber-950/35 text-amber-300 hover:bg-amber-900/45',
  },
  {
    id: 'arrancar',
    label: 'อารันคาร์',
    count: ARRANCAR_POOL.length,
    icon: Skull,
    cls: 'border-rose-500/45 bg-rose-950/35 text-rose-300 hover:bg-rose-900/45',
  },
];

const FEATURED_PREVIEWS = [
  { src: '/arrancars/arrancar_01.png', rarity: 'UR', label: 'Ulquiorra' },
  { src: '/arrancars/arrancar_07.png', rarity: 'UR', label: 'Grimmjow' },
  { src: '/arrancars/arrancar_30.png', rarity: 'SS', label: 'Starrk' },
  { src: '/captains/captain_11.png', rarity: 'S', label: 'Yamamoto' },
  { src: '/reapers/reaper_07.png', rarity: 'B', label: 'Kaen' },
];

export function BloodWarGacha({
  tokens,
  reaperCount,
  captainCount,
  arrancarCount,
  onSummon,
  lastSummonBatch,
  onOpenCodex,
}) {
  const totalOwned = reaperCount + captainCount + arrancarCount;
  const remainingSlots = Math.max(0, MAX_UNIFIED_SLOTS - totalOwned);
  const maxMulti = Math.min(5, Math.max(1, remainingSlots));

  return (
    <section className="relative overflow-hidden rounded-2xl border border-red-900/60 bg-gradient-to-br from-slate-950 via-red-950/30 to-slate-950 shadow-2xl">
      {/* พื้นหลังรัศมีพลังวิญญาณประตูมิติ */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-fuchsia-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />

      {/* แถบหัวข้อ Senkaimon Shrine */}
      <div className="relative border-b border-red-900/40 bg-slate-950/80 px-4 py-3.5 md:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 via-amber-500 to-fuchsia-600 text-white shadow-lg shadow-rose-900/40">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded bg-rose-600/25 border border-rose-500/50 px-2 py-0.5 text-[10px] font-bold tracking-widest text-rose-300 uppercase">
                穿界門 • SENKAIMON UNIFIED GATE
              </span>
              <span className="text-[11px] text-amber-300/90 font-medium">
                ประตูมิติเชื่อม โลกมนุษย์ ⇄ โซลโซไซตี้ • ผีเสื้อนรกนำทางสุ่มรวม {TOTAL_POOL_COUNT} ตัวละคร
              </span>
            </div>
            <h2 className="text-base md:text-xl font-extrabold tracking-tight text-white mt-0.5">
              แท่นอัญเชิญประตูมิติเซ็นไกมง • สุ่มรวมทุกฝ่าย
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="rounded-lg border border-amber-500/35 bg-slate-900/90 px-3 py-1.5 text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-amber-400" /> {tokens} $SOUL
          </div>
          <span className="rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-bold text-slate-200">
            ทัพรวม: {totalOwned}/{MAX_UNIFIED_SLOTS}
          </span>
        </div>
      </div>

      {/* เวทีสุ่มรวม + ปุ่มดูคลัง 3 ฝ่าย */}
      <div className="relative p-4 md:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            {FACTION_PILLS.map((pill) => {
              const Icon = pill.icon;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => onOpenCodex(pill.id)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${pill.cls}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {pill.label} ({pill.count})
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-slate-400">
            คลิกที่ฝ่ายเพื่อเปิดดูรายชื่อทั้งหมด ({TOTAL_POOL_COUNT} แบบ)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* ซ้าย: ประตูมิติเซ็นไกมง & อัตราการออก */}
          <div className="lg:col-span-7 rounded-2xl border border-rose-500/50 bg-gradient-to-br from-slate-900 via-rose-950/35 to-slate-950 p-4 md:p-5 flex flex-col justify-between gap-4 shadow-[0_0_28px_rgba(244,63,94,0.16)]">
            <div className="space-y-3.5">
              {/* มินิซุ้มประตูเซ็นไกมง + ผีเสื้อนรก */}
              <div className="relative rounded-xl border border-amber-500/35 bg-slate-950/85 px-4 py-3 flex items-center justify-between gap-3 overflow-hidden">
                <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full ur-rainbow-aura opacity-25 blur-xl" />
                <div className="flex items-center gap-3 relative z-10">
                  <div className="animate-butterfly-hover shrink-0">
                    <HellButterfly className="w-11 h-11" glowColor="#fb7185" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                      <span>ประตูมิติเซ็นไกมง (穿界門)</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded ur-rainbow-badge">UR สีรุ้ง</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      ส่ง <span className="text-rose-300 font-semibold">ผีเสื้อนรก</span> นำทางเปิดประตูข้ามมิติจากโลกมนุษย์สู่โซลโซไซตี้ • ระดับ <span className="text-emerald-300 font-bold">B ขึ้นไป</span> มีแสงออร่าประจำระดับ!
                    </p>
                  </div>
                </div>
                <span className="relative z-10 text-xs font-bold px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200 shrink-0">
                  ว่าง {remainingSlots} ช่อง
                </span>
              </div>

              {/* อัตราการดรอประดับ C ถึง UR */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[...UNIFIED_SUMMON_TIERS].reverse().map((tier) => (
                  <div
                    key={tier.rarity}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-bold flex items-center gap-1 ${tier.rateCls}`}
                  >
                    <span>{tier.rarity === 'UR' ? '🌈 UR' : tier.label}</span>
                    <span className="opacity-85">• {tier.weight}%</span>
                  </div>
                ))}
              </div>

              {/* ตัวอย่างนักรบเด่นประจำตู้ (มีแสงออร่าระดับ B - UR) */}
              <div className="grid grid-cols-5 gap-2">
                {FEATURED_PREVIEWS.map((pv, i) => {
                  const vis = getRarityVisual(pv.rarity);
                  return (
                    <div
                      key={i}
                      className={`relative rounded-xl p-2 flex flex-col items-center justify-center ${vis.cardClass}`}
                    >
                      <span className={`self-end rounded border px-1.5 py-0.2 text-[9px] font-black mb-1 ${vis.badgeClass}`}>
                        {vis.isRainbow ? '🌈 UR' : pv.rarity}
                      </span>
                      <div className="relative flex items-center justify-center">
                        {vis.hasGlow && (
                          <div
                            style={
                              vis.isRainbow
                                ? undefined
                                : { background: `radial-gradient(circle, ${vis.auraColor}55 0%, transparent 72%)` }
                            }
                            className={`absolute -inset-1 rounded-full pointer-events-none ${vis.avatarRing}`}
                          />
                        )}
                        <img
                          src={pv.src}
                          alt={pv.label}
                          style={vis.hasGlow ? { filter: vis.avatarShadow } : undefined}
                          className="relative w-12 h-12 md:w-14 md:h-14 object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <span className="text-[10px] text-slate-300 font-semibold truncate w-full text-center mt-1">
                        {pv.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ปุ่มเปิดประตูเซ็นไกมง x1 และ x5 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => onSummon(1)}
                disabled={remainingSlots <= 0 || tokens < PULL_COST}
                className="bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white px-4 py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer disabled:cursor-not-allowed"
              >
                <Sword className="w-4 h-4" />
                เปิดประตูเซ็นไกมง x1 ({PULL_COST} $SOUL)
              </button>

              <button
                type="button"
                onClick={() => onSummon(maxMulti)}
                disabled={remainingSlots <= 0 || tokens < PULL_COST}
                className="bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white px-4 py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer disabled:cursor-not-allowed"
              >
                <Zap className="w-4 h-4" />
                เปิดประตูใหญ่รวดเดียว x{maxMulti} ({maxMulti * PULL_COST} $SOUL)
              </button>
            </div>
          </div>

          {/* ขวา: ผลการเปิดประตูเซ็นไกมงล่าสุด */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-950/90 p-4 flex flex-col justify-between min-h-[260px]">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> นักรบที่ก้าวข้ามประตูมิติล่าสุด
              </span>
              {lastSummonBatch && (
                <span className="text-[11px] text-slate-400">+{lastSummonBatch.units.length} ตัว</span>
              )}
            </div>

            {lastSummonBatch && lastSummonBatch.units.length > 0 ? (
              <div className="my-auto py-3">
                <div
                  className={`grid gap-2.5 ${
                    lastSummonBatch.units.length === 1
                      ? 'grid-cols-1 max-w-[230px] mx-auto'
                      : 'grid-cols-2 sm:grid-cols-3'
                  }`}
                >
                  {lastSummonBatch.units.map((u) => {
                    const vis = getRarityVisual(u.rarity);
                    return (
                      <div key={u.id} className={`relative rounded-xl p-2.5 text-center ${vis.cardClass}`}>
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="text-slate-400 font-mono">#{String(u.templateId).padStart(2, '0')}</span>
                          <span className={`px-1.5 py-0.2 rounded border font-black ${vis.badgeClass}`}>
                            {vis.isRainbow ? '🌈 UR' : `ระดับ ${u.rarity}`}
                          </span>
                        </div>
                        <div className="relative flex justify-center py-1">
                          {vis.hasGlow && (
                            <div
                              style={
                                vis.isRainbow
                                  ? undefined
                                  : { background: `radial-gradient(circle, ${vis.auraColor}58 0%, transparent 72%)` }
                              }
                              className={`absolute inset-1 rounded-full pointer-events-none ${vis.avatarRing}`}
                            />
                          )}
                          <img
                            src={u.image}
                            alt={u.name}
                            style={vis.hasGlow ? { filter: vis.avatarShadow } : undefined}
                            className={`relative ${
                              lastSummonBatch.units.length === 1 ? 'w-20 h-20' : 'w-14 h-14'
                            } object-contain [image-rendering:pixelated]`}
                          />
                        </div>
                        <div className="font-bold text-xs text-white truncate mt-1">{u.name}</div>
                        {u.squad && <div className="text-[10px] text-sky-300/90 truncate">{u.squad}</div>}
                        <div className="text-[10px] text-emerald-400 font-bold mt-0.5">Base {u.baseAtk} ATK</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="my-auto py-8 text-center space-y-2.5">
                <div className="mx-auto w-16 h-16 rounded-full border-2 border-dashed border-rose-500/45 flex items-center justify-center bg-rose-950/20">
                  <HellButterfly className="w-10 h-10" glowColor="#fb7185" />
                </div>
                <div className="text-sm font-bold text-slate-200">ผีเสื้อนรกพร้อมเปิดประตูเซ็นไกมง</div>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  สุ่มรวม <strong className="text-white">{TOTAL_POOL_COUNT} ตัวละคร</strong> (ยมทูต • หัวหน้าหน่วย • อารันคาร์) ลุ้นแสงออร่าระดับ B ขึ้นไป จนถึง{' '}
                  <span className="ur-rainbow-text font-black">UR สีรุ้ง!</span>
                </p>
              </div>
            )}

            <div className="text-[11px] text-slate-500 text-center border-t border-slate-800/80 pt-2">
              รวม 3 ฝ่าย {TOTAL_POOL_COUNT} แบบ • B (เขียว) • A (ม่วง) • S (ทอง) • SS (แดงชาด) • UR (สีรุ้ง)
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
