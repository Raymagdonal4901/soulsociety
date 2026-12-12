import React, { useEffect, useMemo, useState } from 'react';
import { Lock, ShieldAlert, Sparkles, Star, Wallet, X } from 'lucide-react';
import { ZONE_TERRAINS } from '../data/combatSchema';
import { getZoneSelectionConfig, ZONE_SELECTION_DATA } from '../data/zoneSelectionConfig';
import { EnergyBar } from './EnergyBar';
import {
  PixelCoinIcon,
  PixelCompassIcon,
  PixelFlaskIcon,
  PixelJewelIcon,
  PixelMaskIcon,
  PixelOreIcon,
  PixelScrollIcon,
  PixelShardIcon,
  PixelSkullIcon,
  PixelSwordIcon,
  PixelTicketIcon,
} from './PixelIcons';

const DIFFICULTY_BADGE_CLASSES = {
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
  sky: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
  amber: 'bg-amber-500/15 text-[#FACC15] border-[#FACC15]/50',
  orange: 'bg-orange-500/15 text-orange-300 border-orange-400/50',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-400/50',
  crimson: 'bg-fuchsia-500/20 text-fuchsia-200 border-[#FACC15]/70',
};

const RARITY_CARD_STYLES = {
  C: 'border-slate-500/50 bg-[#141024]/90',
  B: 'border-sky-400/60 bg-sky-950/35',
  A: 'border-purple-400/70 bg-purple-950/40',
  S: 'border-[#FACC15]/80 bg-amber-950/35',
  SS: 'border-fuchsia-400/85 bg-fuchsia-950/40',
};

function LootDropIcon({ icon, className = 'w-8 h-8' }) {
  switch (icon) {
    case 'ore':
      return <PixelOreIcon className={className} />;
    case 'shard':
    case 'spirit':
      return <PixelShardIcon className={className} />;
    case 'ink':
      return <PixelFlaskIcon className={className} />;
    case 'scroll':
      return <PixelScrollIcon className={className} />;
    case 'sword':
      return <PixelSwordIcon className={className} />;
    case 'ticket':
      return <PixelTicketIcon className={className} />;
    case 'mask':
      return <PixelMaskIcon className={className} />;
    case 'jewel':
      return <PixelJewelIcon className={className} />;
    case 'kingCore':
      return <PixelSkullIcon className={`${className} text-[#FACC15]`} />;
    case 'core':
    default:
      return <PixelSkullIcon className={`${className} text-purple-300`} />;
  }
}

function buildCurvedSegmentPath(p1, p2, idx) {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const bend = idx % 2 === 0 ? 5.5 : -5.5;
  const cx = Math.max(4, Math.min(96, mx - (dy * bend) / 40));
  const cy = Math.max(4, Math.min(96, my + (dx * bend) / 40));
  return `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`;
}

export function ZoneSelectionModal({
  isOpen,
  onClose,
  selectedZone = 1,
  onSelectZone,
  selectedSubStage = 10,
  onSelectSubStage,
  highestClearedZone = 0,
  zoneStars = {},
  energyState,
  energyError,
  energyActionLoading,
  onRefillEnergy,
  tokens = 0,
  walletConnected = true,
  walletAddress = '0x7A4C8E21D9B03F9F2B',
  leadUnit = null,
  initialDailyBossBounty = false,
  onEnterBattle,
}) {
  const [dailyBossBountyMode, setDailyBossBountyMode] = useState(() =>
    Boolean(
      initialDailyBossBounty &&
        energyState?.dailyBossBountyAvailable &&
        selectedZone <= highestClearedZone
    )
  );
  const [localError, setLocalError] = useState(null);
  const [entering, setEntering] = useState(false);
  const [clockTick, setClockTick] = useState(() => ({
    perf: typeof performance !== 'undefined' ? performance.now() : 0,
    wall: Date.now(),
  }));

  useEffect(() => {
    if (!isOpen) return undefined;
    const id = setInterval(
      () =>
        setClockTick({
          perf: typeof performance !== 'undefined' ? performance.now() : 0,
          wall: Date.now(),
        }),
      1000
    );
    return () => clearInterval(id);
  }, [isOpen]);

  const unlockedMaxZone = Math.min(10, Math.max(1, (highestClearedZone || 0) + 1));

  const liveEnergy = useMemo(() => {
    if (!energyState) return { current: 20, max: 20 };
    const max = Math.max(1, energyState.maxEnergy || 20);
    if (energyState.energy >= max || !energyState.nextRegenAt) {
      return { current: Math.max(0, energyState.energy || 0), max };
    }
    const elapsedSinceFetch = Math.max(0, clockTick.perf - (energyState.receivedAtPerformance || 0));
    const currentNow = (energyState.serverNow || clockTick.wall) + elapsedSinceFetch;
    if (currentNow < energyState.nextRegenAt) {
      return { current: Math.max(0, energyState.energy || 0), max };
    }
    const interval = Math.max(1000, energyState.regenIntervalMs || 72 * 60 * 1000);
    const extraGained = 1 + Math.floor((currentNow - energyState.nextRegenAt) / interval);
    return {
      current: Math.min(max, (energyState.energy || 0) + extraGained),
      max,
    };
  }, [energyState, clockTick]);

  const activeZoneCfg = getZoneSelectionConfig(selectedZone);
  const activeTerrain = ZONE_TERRAINS[selectedZone] || ZONE_TERRAINS[1];
  const isSelectedZoneUnlocked = selectedZone <= unlockedMaxZone;
  const isSelectedZoneCleared = selectedZone <= (highestClearedZone || 0);
  const canUseBountyOnSelected =
    isSelectedZoneCleared && Boolean(energyState?.dailyBossBountyAvailable);
  const isBountyActive = dailyBossBountyMode && canUseBountyOnSelected;

  const effectiveEnergyCost = isBountyActive ? 5 : activeZoneCfg.energyCost;
  const hasEnoughEnergy = liveEnergy.current >= effectiveEnergyCost;

  const shortWallet = walletConnected
    ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
    : 'ไม่เชื่อมต่อ';

  if (!isOpen) return null;

  const handleZonePick = (zoneNum) => {
    setLocalError(null);
    onSelectZone?.(zoneNum);
    if (zoneNum >= 1 && zoneNum <= 3) {
      onSelectSubStage?.(10);
    } else {
      onSelectSubStage?.(1);
    }
    if (zoneNum > (highestClearedZone || 0)) {
      setDailyBossBountyMode(false);
    }
  };

  const handleLaunch = async () => {
    if (entering) return;
    setLocalError(null);
    if (!isSelectedZoneUnlocked) {
      setLocalError(`โซน ${selectedZone} ยังไม่ปลดล็อก กรุณาผ่านบอสโซน ${selectedZone - 1} ก่อน`);
      return;
    }
    if (!hasEnoughEnergy) {
      setLocalError(`พลังงานไม่เพียงพอ ต้องการ ${effectiveEnergyCost} Energy (คงเหลือ ${liveEnergy.current}/${liveEnergy.max})`);
      return;
    }

    setEntering(true);
    try {
      const subStageToRun =
        isBountyActive
          ? 10
          : activeZoneCfg.hasSubStages
            ? Math.max(1, Math.min(10, Number(selectedSubStage) || 10))
            : 1;
      const result = await onEnterBattle?.({
        zoneStage: selectedZone,
        subStage: subStageToRun,
        dailyBossBounty: isBountyActive,
      });
      if (result && result.ok === false) {
        setLocalError(result.error || 'ไม่สามารถเข้าสู่การต่อสู้ได้');
        return;
      }
      onClose?.();
    } finally {
      setEntering(false);
    }
  };

  const displayDrops = isBountyActive
    ? [
        { id: 'bounty_mask_box', label: 'กล่องสุ่มหน้ากากฮอลโลว์', icon: 'mask', rarity: 'S' },
        ...activeZoneCfg.lootDrops.slice(0, 3),
      ]
    : activeZoneCfg.lootDrops;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={() => {
        if (!entering) onClose?.();
      }}
    >
      <div
        className="w-full max-w-6xl max-h-[95vh] rounded-2xl bg-[#141024] border-2 border-[#FACC15]/80 shadow-[0_0_40px_rgba(250,204,21,0.18)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header HUD */}
        <div className="px-3 sm:px-5 py-2.5 bg-[#1B1531] border-b border-[#FACC15]/35 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#231D3B] border border-[#FACC15]/70 flex items-center justify-center shrink-0">
              <PixelCompassIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-[#FACC15] tracking-wide">
                หน้าต่างเลือกโซนการต่อสู้ (Zone Selection)
              </h2>
              <p className="text-[11px] text-slate-300">
                ปลดล็อกแล้ว {unlockedMaxZone}/10 โซน · ผ่านบอสโซนก่อนหน้าเพื่อเปิดโซนถัดไป
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {energyState && (
              <EnergyBar
                variant="compact"
                energyState={energyState}
                tokens={tokens}
                actionLoading={energyActionLoading}
                error={energyError}
                onRefill={onRefillEnergy}
              />
            )}

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#231D3B] border border-[#FACC15]/45 text-xs font-bold text-[#FACC15] tabular-nums">
              <PixelCoinIcon className="w-4 h-4 shrink-0" />
              <span>{tokens.toLocaleString()} $SOUL</span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#231D3B] border border-purple-400/35 text-xs font-semibold text-slate-200">
              <Wallet className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>{shortWallet}</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  walletConnected ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างเลือกโซน"
              className="w-8 h-8 rounded-lg bg-[#231D3B] hover:bg-[#2F274F] border border-[#FACC15]/50 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Left World Map + Right Zone Details */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[1.58fr_1fr] gap-3 sm:gap-4">
          {/* LEFT: World Map Node Graph */}
          <div className="flex flex-col gap-2.5 min-w-0">
            <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-[#0E0B1A] border-2 border-[#FACC15]/55 shadow-inner">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_ajy05fajy05fajy0_c2c30a58.jpg"
                alt="แผนที่โซลโซไซตี้และฮูเอโกมุนโด โซน 1-10"
                className="w-full h-full object-cover select-none pointer-events-none brightness-[0.86] contrast-[1.05]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#141024]/75 via-transparent to-[#141024]/35 pointer-events-none" />

              {/* SVG Route Connector Lines */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none z-10"
              >
                <defs>
                  <linearGradient id="zonePathUnlocked" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#FACC15" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#C084FC" stopOpacity="0.95" />
                  </linearGradient>
                </defs>
                {ZONE_SELECTION_DATA.slice(0, -1).map((fromZone, idx) => {
                  const toZone = ZONE_SELECTION_DATA[idx + 1];
                  const isRouteUnlocked = toZone.zone <= unlockedMaxZone;
                  const d = buildCurvedSegmentPath(fromZone.mapPos, toZone.mapPos, idx);
                  return (
                    <g key={`route-${fromZone.zone}-${toZone.zone}`}>
                      {isRouteUnlocked && (
                        <path
                          d={d}
                          fill="none"
                          stroke="#FACC15"
                          strokeOpacity="0.28"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      )}
                      <path
                        d={d}
                        fill="none"
                        stroke={isRouteUnlocked ? 'url(#zonePathUnlocked)' : '#475569'}
                        strokeOpacity={isRouteUnlocked ? '0.95' : '0.6'}
                        strokeWidth={isRouteUnlocked ? '0.95' : '0.65'}
                        strokeDasharray={isRouteUnlocked ? undefined : '1.8 1.5'}
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Zone Nodes 1-10 */}
              {ZONE_SELECTION_DATA.map((zoneCfg) => {
                const isUnlocked = zoneCfg.zone <= unlockedMaxZone;
                const isCleared = zoneCfg.zone <= (highestClearedZone || 0);
                const isSelected = selectedZone === zoneCfg.zone;
                const stars = isCleared ? Math.max(1, Math.min(3, zoneStars[zoneCfg.zone] ?? 3)) : 0;

                return (
                  <button
                    key={zoneCfg.zone}
                    type="button"
                    onClick={() => handleZonePick(zoneCfg.zone)}
                    style={{
                      left: `${zoneCfg.mapPos.x}%`,
                      top: `${zoneCfg.mapPos.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    title={`โซน ${zoneCfg.zone}: ${zoneCfg.name}`}
                    className={`group absolute flex flex-col items-center cursor-pointer transition-transform duration-150 ${
                      isSelected ? 'z-30 scale-105' : 'z-20 hover:scale-105'
                    }`}
                  >
                    {/* Active Exploring Avatar + Badge */}
                    {isSelected && (
                      <div className="mb-1 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#141024]/95 border border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.5)]">
                        {leadUnit?.image && (
                          <img
                            src={leadUnit.image}
                            alt={leadUnit.name || 'ทีมผู้เล่น'}
                            className="w-4 h-4 rounded-full object-cover bg-[#231D3B]"
                          />
                        )}
                        <span className="text-[9px] font-black text-[#FACC15] whitespace-nowrap">
                          {isUnlocked ? 'กำลังสำรวจ' : 'ล็อกอยู่'}
                        </span>
                      </div>
                    )}

                    {/* Node Orb */}
                    <div
                      className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 transition-all ${
                        !isUnlocked
                          ? 'bg-[#18132B]/95 border-slate-500/80 text-slate-300'
                          : isSelected
                            ? 'bg-gradient-to-br from-purple-600 to-amber-500 border-[#FACC15] text-white shadow-[0_0_18px_rgba(250,204,21,0.75)]'
                            : isCleared
                              ? 'bg-gradient-to-br from-indigo-700 to-purple-700 border-[#FACC15]/85 text-[#FACC15]'
                              : 'bg-gradient-to-br from-amber-500 to-purple-600 border-[#FACC15] text-white animate-pulse'
                      }`}
                    >
                      {!isUnlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-300" />
                      ) : zoneCfg.zone === 10 ? (
                        <PixelSkullIcon className="w-4 h-4" />
                      ) : (
                        <span className="text-xs font-black">{zoneCfg.zone}</span>
                      )}
                      {!isUnlocked && (
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#141024] border border-slate-500 flex items-center justify-center">
                          <PixelSkullIcon className="w-2.5 h-2.5 text-rose-400" />
                        </span>
                      )}
                    </div>

                    {/* Zone Label Pill */}
                    <div
                      className={`mt-1 px-1.5 py-0.5 rounded bg-[#141024]/92 border text-[9px] sm:text-[10px] font-bold whitespace-nowrap shadow ${
                        isSelected
                          ? 'border-[#FACC15] text-[#FACC15]'
                          : isUnlocked
                            ? 'border-purple-400/50 text-slate-100'
                            : 'border-slate-600/60 text-slate-400'
                      }`}
                    >
                      โซน {zoneCfg.zone}: {zoneCfg.name}
                    </div>

                    {/* Completion Stars */}
                    {isUnlocked && (
                      <div className="flex items-center gap-0.5 mt-0.5 bg-[#141024]/80 px-1 rounded">
                        {[1, 2, 3].map((starIdx) => (
                          <Star
                            key={starIdx}
                            className={`w-2.5 h-2.5 ${
                              starIdx <= stars
                                ? 'text-[#FACC15] fill-[#FACC15]'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom Quick Zone Strip 1-10 */}
            <div className="rounded-xl bg-[#231D3B] border border-[#FACC15]/35 p-2 flex items-center justify-between gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-bold text-slate-300 whitespace-nowrap px-1">
                ทางลัดโซน:
              </span>
              <div className="flex items-center gap-1 flex-nowrap">
                {ZONE_SELECTION_DATA.map((z) => {
                  const unlocked = z.zone <= unlockedMaxZone;
                  const cleared = z.zone <= (highestClearedZone || 0);
                  const active = selectedZone === z.zone;
                  return (
                    <button
                      key={z.zone}
                      type="button"
                      onClick={() => handleZonePick(z.zone)}
                      className={`px-2 py-1 rounded-md text-[11px] font-black border cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1 ${
                        active
                          ? 'bg-[#FACC15] text-[#141024] border-[#FACC15]'
                          : !unlocked
                            ? 'bg-[#141024] text-slate-500 border-slate-700 hover:border-slate-500'
                            : cleared
                              ? 'bg-purple-900/60 text-amber-200 border-[#FACC15]/45 hover:border-[#FACC15]'
                              : 'bg-indigo-900/60 text-white border-purple-400/60 hover:border-[#FACC15]'
                      }`}
                    >
                      {!unlocked && <Lock className="w-2.5 h-2.5" />}
                      <span>{z.zone}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Zone Details & Battle Controls */}
          <div className="rounded-xl bg-[#231D3B] border-2 border-[#FACC15]/60 p-3.5 sm:p-4 flex flex-col gap-3 justify-between">
            <div className="space-y-3">
              {/* Section Heading */}
              <div className="flex items-center justify-between border-b border-[#FACC15]/25 pb-2">
                <span className="text-xs font-black tracking-wider text-[#FACC15]">
                  ข้อมูลโซน (Zone Details)
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    DIFFICULTY_BADGE_CLASSES[activeZoneCfg.difficultyTone] ||
                    DIFFICULTY_BADGE_CLASSES.amber
                  }`}
                >
                  {activeZoneCfg.difficulty}
                </span>
              </div>

              {/* Zone Name & Buff */}
              <div className="text-center space-y-1">
                <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                  โซน {activeZoneCfg.zone}: {activeZoneCfg.name}
                </h3>
                <p className="text-xs text-slate-300">({activeZoneCfg.subtitle})</p>
                <p className="text-[11px] text-emerald-300">{activeTerrain.buffSummary}</p>
              </div>

              {/* Energy Cost & $SOUL Reward Boxes */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#141024] border border-purple-400/35 p-2.5 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-950/80 border border-purple-400/50 flex items-center justify-center shrink-0">
                    <PixelFlaskIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-semibold">ใช้พลังงาน:</div>
                    <div className="text-xs sm:text-sm font-black text-sky-300 tabular-nums">
                      {effectiveEnergyCost} Energy
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#141024] border border-[#FACC15]/40 p-2.5 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-950/60 border border-[#FACC15]/50 flex items-center justify-center shrink-0">
                    <PixelCoinIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-400 font-semibold">รางวัล:</div>
                    <div className="text-xs sm:text-sm font-black text-[#FACC15] tabular-nums">
                      {activeZoneCfg.soulRewardMin} - {activeZoneCfg.soulRewardMax} $SOUL
                    </div>
                  </div>
                </div>
              </div>

              {/* Sub-Stage Selector for Zones 1-3 */}
              {activeZoneCfg.hasSubStages && !isBountyActive && (
                <div className="rounded-xl bg-[#141024] border border-purple-400/30 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-200">เลือกด่านย่อย (ด่าน 10 = บอสโซน)</span>
                    <span className="text-[#FACC15] font-bold">
                      {selectedZone}-{selectedSubStage}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sub) => {
                      const isSubBoss = sub === 10;
                      const isCurrentSub = selectedSubStage === sub;
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => onSelectSubStage?.(sub)}
                          className={`py-1 rounded text-[10px] font-black border cursor-pointer transition-colors ${
                            isCurrentSub
                              ? 'bg-[#FACC15] text-[#141024] border-[#FACC15]'
                              : isSubBoss
                                ? 'bg-rose-950/70 text-rose-200 border-rose-500/60 hover:border-[#FACC15]'
                                : 'bg-[#231D3B] text-slate-300 border-slate-700 hover:border-purple-400'
                          }`}
                        >
                          {isSubBoss ? `${selectedZone}-10 BOSS` : `${selectedZone}-${sub}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Daily Boss Bounty Switch */}
              <div
                className={`rounded-xl border p-2.5 transition-colors ${
                  isBountyActive
                    ? 'bg-purple-950/60 border-[#FACC15]'
                    : 'bg-[#141024] border-purple-400/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PixelSkullIcon className="w-4 h-4 text-[#FACC15] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-200 truncate">
                        ปราบบอสประจำวัน (Daily Boss Bounty)
                      </div>
                      <div className="text-[10px] text-slate-300">
                        ใช้ 5 Energy · จำกัด 1 ครั้ง/วัน · กล่องสุ่มหน้ากากฮอลโลว์
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isBountyActive}
                    disabled={!canUseBountyOnSelected}
                    onClick={() => {
                      if (!canUseBountyOnSelected) return;
                      setDailyBossBountyMode((prev) => !prev);
                    }}
                    className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 ${
                      !canUseBountyOnSelected
                        ? 'bg-slate-800 border-slate-700 opacity-50 cursor-not-allowed'
                        : isBountyActive
                          ? 'bg-[#FACC15] border-[#FACC15] cursor-pointer'
                          : 'bg-[#231D3B] border-purple-400/60 cursor-pointer'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full transition-transform ${
                        isBountyActive
                          ? 'translate-x-5 bg-[#141024]'
                          : 'translate-x-1 bg-slate-300'
                      }`}
                    />
                  </button>
                </div>

                {!isSelectedZoneCleared ? (
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    * ปลดล็อกโหมดนี้เมื่อผ่านด่านบอสโซน {selectedZone} สำเร็จ
                  </p>
                ) : !energyState?.dailyBossBountyAvailable ? (
                  <p className="mt-1.5 text-[10px] text-emerald-300 font-semibold">
                    ✓ รับสิทธิ์ปราบบอสประจำวันของวันนี้แล้ว (รีเซ็ต 07:00 น.)
                  </p>
                ) : (
                  <p className="mt-1.5 text-[10px] text-[#FACC15] font-semibold flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {isBountyActive
                        ? 'เปิดโหมดบอสประจำวัน: การันตีดรอปกล่องสุ่มหน้ากากฮอลโลว์!'
                        : 'เปิดสวิตช์เพื่อล่าบอสประจำวันและรับกล่องสุ่มหน้ากากฮอลโลว์'}
                    </span>
                  </p>
                )}
              </div>

              {/* Loot Drops Grid */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-200 flex items-center justify-between">
                  <span>ไอเทมที่ดรอป (Loot Drops)</span>
                  <span className="text-[10px] text-slate-400">{activeZoneCfg.dropSummary}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2">
                  {displayDrops.map((drop) => (
                    <div
                      key={drop.id}
                      className={`rounded-lg border p-2 flex flex-col items-center justify-center text-center gap-1 ${
                        RARITY_CARD_STYLES[drop.rarity] || RARITY_CARD_STYLES.C
                      }`}
                    >
                      <LootDropIcon icon={drop.icon} className="w-7 h-7" />
                      <span className="text-[10px] font-bold text-slate-100 leading-tight">
                        {drop.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Target + Error + Enter Battle CTA */}
            <div className="space-y-2 pt-2 border-t border-[#FACC15]/25">
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-semibold">
                  เป้าหมาย:{' '}
                  <strong className="text-amber-200">
                    {isBountyActive
                      ? `ปราบบอสประจำวัน: ${activeZoneCfg.bossName}`
                      : activeZoneCfg.targetLabel}
                  </strong>
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                * แพ้ในด่านคืนพลังงานเหลือหักสุทธิ 1 Energy · ผ่านบอสโซนเพื่อปลดล็อกโซนถัดไป
              </p>

              {(localError || (!isSelectedZoneUnlocked) || (!hasEnoughEnergy && isSelectedZoneUnlocked)) && (
                <div className="rounded-lg bg-rose-950/75 border border-rose-500/60 px-2.5 py-1.5 text-[11px] text-rose-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
                    <span>
                      {localError ||
                        (!isSelectedZoneUnlocked
                          ? `ล็อกอยู่: ต้องผ่านด่านบอสโซน ${selectedZone - 1} ก่อน`
                          : `พลังงานไม่พอ (ต้องการ ${effectiveEnergyCost} Energy)`)}
                    </span>
                  </div>
                  {isSelectedZoneUnlocked && !hasEnoughEnergy && onRefillEnergy && (
                    <button
                      type="button"
                      disabled={energyActionLoading}
                      onClick={() => onRefillEnergy()}
                      className="px-2 py-0.5 rounded bg-[#FACC15] text-[#141024] font-black text-[10px] whitespace-nowrap cursor-pointer"
                    >
                      +5 Energy
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={entering || !isSelectedZoneUnlocked || !hasEnoughEnergy}
                onClick={handleLaunch}
                className={`w-full py-2.5 px-4 rounded-xl border-2 font-black transition-all flex flex-col items-center justify-center ${
                  !isSelectedZoneUnlocked || !hasEnoughEnergy || entering
                    ? 'bg-slate-800/80 border-slate-600 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-500 via-[#FACC15] to-amber-400 hover:brightness-110 border-amber-200 text-[#141024] shadow-[0_0_24px_rgba(250,204,21,0.35)] cursor-pointer'
                }`}
              >
                <span className="text-sm sm:text-base flex items-center gap-2">
                  {!isSelectedZoneUnlocked ? (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>โซนถูกล็อก</span>
                    </>
                  ) : (
                    <>
                      <PixelSwordIcon className="w-4 h-4" />
                      <span>
                        {entering
                          ? 'กำลังเข้าสู่สมรภูมิ...'
                          : isBountyActive
                            ? `ล่าบอสประจำวัน (${effectiveEnergyCost} Energy)`
                            : `เข้าสู่การต่อสู้ (${effectiveEnergyCost} Energy)`}
                      </span>
                    </>
                  )}
                </span>
                <span className="text-[10px] font-bold opacity-85 tabular-nums">
                  พลังงานคงเหลือ: {liveEnergy.current}/{liveEnergy.max}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
