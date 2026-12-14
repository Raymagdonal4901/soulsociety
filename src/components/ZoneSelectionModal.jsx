import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Crown,
  Lock,
  ShieldAlert,
  Sparkles,
  Star,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ZONE_TERRAINS } from '../data/combatSchema';
import { getZoneSelectionConfig, ZONE_SELECTION_DATA } from '../data/zoneSelectionConfig';
import { EnergyBar } from './EnergyBar';
import { CharacterAvatar } from './CharacterAvatar';
import {
  AFFINITY_CONFIG,
  MAX_TEAM_COST,
  calculateTeamCost,
  getUnitAffinity,
  getUnitAwakeningType,
  getUnitRank,
  getUnitTeamCost,
} from '../utils/relayBattleEngine';
import { calculateTeamSynergy, computeEffectiveCombatPower, getUnitDisplayStats } from '../utils/gameEconomy';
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

const ROSTER_FILTER_TABS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'ZANJUTSU', label: 'สายฟัน' },
  { id: 'HOHO', label: 'สายความเร็ว' },
  { id: 'KIDO', label: 'สายวิถีมาร' },
];

function getRankBadgeClass(rank = 'C') {
  const r = String(rank).toUpperCase();
  if (r === 'B') return 'bg-sky-600 text-white border-sky-300';
  if (r === 'A') return 'bg-purple-600 text-white border-purple-300';
  if (r === 'S' || r === 'SS' || r === 'UR') return 'bg-amber-400 text-slate-950 border-amber-200';
  return 'bg-slate-600 text-slate-100 border-slate-400';
}

function getAwakeningTag(unit) {
  const type = getUnitAwakeningType(unit);
  if (type === 'BANKAI') {
    return {
      label: 'บังไค',
      cls: 'bg-amber-950/90 text-amber-200 border-amber-400/60',
    };
  }
  if (type === 'HOLLOW_MASK') {
    return {
      label: 'หน้ากากฮอลโลว์',
      cls: 'bg-rose-950/90 text-rose-200 border-rose-400/65',
    };
  }
  return {
    label: 'มาตรฐาน',
    cls: 'bg-slate-900/90 text-slate-400 border-slate-600/60',
  };
}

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
  selectedSubStage = 1,
  onSelectSubStage,
  highestClearedZone = 0,
  zoneStars = {},
  zoneSubProgress = {},
  energyState,
  energyError,
  energyActionLoading,
  onRefillEnergy,
  tokens = 0,
  walletConnected = true,
  walletAddress = '0x7A4C8E21D9B03F9F2B',
  leadUnit = null,
  enrichedUnits = [],
  battleLineupIds = [],
  onUpdateBattleLineup,
  getTotalPower,
  initialDailyBossBounty = false,
  onEnterBattle,
}) {
  const [setupStep, setSetupStep] = useState('map'); // 'map' | 'team'
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(null);
  const [rosterFilter, setRosterFilter] = useState('all');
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

  // Sequential Sub-Stage Unlock Calculation (1-1 -> 1-2 -> ... -> 1-10 BOSS)
  const clearedSubForZone = isSelectedZoneCleared
    ? 10
    : Math.max(0, Math.min(10, Number(zoneSubProgress?.[selectedZone] || 0)));
  const unlockedMaxSubStage = activeZoneCfg.hasSubStages
    ? Math.min(10, clearedSubForZone + 1)
    : 1;
  const effectiveSubStage = isBountyActive
    ? 10
    : activeZoneCfg.hasSubStages
      ? Math.max(1, Math.min(unlockedMaxSubStage, Number(selectedSubStage) || 1))
      : 1;

  const isBossStage = isBountyActive || !activeZoneCfg.hasSubStages || effectiveSubStage === 10;

  const effectiveEnergyCost = isBountyActive ? 5 : activeZoneCfg.energyCost;
  const hasEnoughEnergy = liveEnergy.current >= effectiveEnergyCost;

  // Available non-staked units & ordered 5-slot Pre-Battle Lineup
  const availableRoster = useMemo(
    () => (enrichedUnits || []).filter((u) => !u.isStaked),
    [enrichedUnits]
  );

  const unitMap = useMemo(() => {
    const map = new Map();
    for (const u of availableRoster) {
      map.set(u.instanceId || u.id, u);
    }
    return map;
  }, [availableRoster]);

  const activeLineupIds = useMemo(() => {
    const valid = (battleLineupIds || []).filter((id) => unitMap.has(id)).slice(0, 5);
    if (valid.length > 0) return valid;
    return availableRoster.slice(0, 5).map((u) => u.instanceId || u.id);
  }, [battleLineupIds, unitMap, availableRoster]);

  const slottedUnits = useMemo(
    () => Array.from({ length: 5 }, (_, idx) => (activeLineupIds[idx] ? unitMap.get(activeLineupIds[idx]) || null : null)),
    [activeLineupIds, unitMap]
  );

  const activeTeamUnits = useMemo(
    () => activeLineupIds.map((id) => unitMap.get(id)).filter(Boolean),
    [activeLineupIds, unitMap]
  );

  const totalTeamPower = useMemo(
    () =>
      activeTeamUnits.reduce((sum, u) => {
        if (getTotalPower) return sum + getTotalPower(u);
        const disp = getUnitDisplayStats(u);
        return sum + computeEffectiveCombatPower(u, () => disp.atk);
      }, 0),
    [activeTeamUnits, getTotalPower]
  );

  const totalTeamCost = useMemo(() => calculateTeamCost(activeTeamUnits), [activeTeamUnits]);
  const isCostOverLimit = totalTeamCost > MAX_TEAM_COST;

  const teamSynergy = useMemo(() => calculateTeamSynergy(activeTeamUnits), [activeTeamUnits]);

  const filteredRoster = useMemo(() => {
    if (rosterFilter === 'all') return availableRoster;
    return availableRoster.filter((u) => getUnitAffinity(u) === rosterFilter);
  }, [availableRoster, rosterFilter]);

  const shortWallet = walletConnected
    ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
    : 'ไม่เชื่อมต่อ';

  if (!isOpen) return null;

  const getZoneDefaultSubStage = (zoneNum) => {
    if (zoneNum > 3) return 1;
    if (zoneNum <= (highestClearedZone || 0)) return 10;
    const cleared = Math.max(0, Math.min(10, Number(zoneSubProgress?.[zoneNum] || 0)));
    return Math.min(10, cleared + 1);
  };

  const handleZonePick = (zoneNum) => {
    setLocalError(null);
    onSelectZone?.(zoneNum);
    onSelectSubStage?.(getZoneDefaultSubStage(zoneNum));
    if (zoneNum > (highestClearedZone || 0)) {
      setDailyBossBountyMode(false);
    }
  };

  const commitLineup = (nextIds) => {
    const clean = Array.from(new Set(nextIds.filter((id) => unitMap.has(id)))).slice(0, 5);
    if (clean.length === 0) return;
    onUpdateBattleLineup?.(clean);
  };

  const handleSlotClick = (idx) => {
    setLocalError(null);
    if (selectedSlotIdx === null) {
      setSelectedSlotIdx(idx);
      return;
    }
    if (selectedSlotIdx === idx) {
      setSelectedSlotIdx(null);
      return;
    }

    // Swap or move units between two slots
    const next = [...activeLineupIds];
    const fromId = next[selectedSlotIdx] || null;
    const toId = next[idx] || null;
    if (fromId && toId) {
      next[selectedSlotIdx] = toId;
      next[idx] = fromId;
      commitLineup(next);
    } else if (fromId && !toId) {
      const without = next.filter((id) => id !== fromId);
      without.splice(Math.min(idx, without.length), 0, fromId);
      commitLineup(without);
    }
    setSelectedSlotIdx(null);
  };

  const handleMakeLead = (uid) => {
    setLocalError(null);
    const rest = activeLineupIds.filter((id) => id !== uid);
    commitLineup([uid, ...rest]);
    setSelectedSlotIdx(null);
  };

  const handleRemoveFromLineup = (uid) => {
    setLocalError(null);
    if (activeLineupIds.length <= 1) {
      setLocalError('ต้องมีตัวละครในทีมอย่างน้อย 1 ตัวก่อนเข้าสู่การต่อสู้');
      return;
    }
    commitLineup(activeLineupIds.filter((id) => id !== uid));
    setSelectedSlotIdx(null);
  };

  const handleRosterUnitClick = (uid) => {
    setLocalError(null);
    const existingIdx = activeLineupIds.indexOf(uid);

    if (selectedSlotIdx !== null) {
      const next = [...activeLineupIds];
      if (existingIdx !== -1) {
        if (selectedSlotIdx < next.length) {
          const displaced = next[selectedSlotIdx];
          next[selectedSlotIdx] = uid;
          next[existingIdx] = displaced;
        }
      } else if (selectedSlotIdx < next.length) {
        next[selectedSlotIdx] = uid;
      } else if (next.length < 5) {
        next.push(uid);
      } else {
        next[4] = uid;
      }
      commitLineup(next);
      setSelectedSlotIdx(null);
      return;
    }

    if (existingIdx !== -1) {
      handleRemoveFromLineup(uid);
      return;
    }

    if (activeLineupIds.length >= 5) {
      setLocalError('ทีมเต็ม 5 ตัวแล้ว กรุณาคลิกเลือกช่องในทีมด้านบนก่อนเพื่อสลับตัวละคร');
      return;
    }
    commitLineup([...activeLineupIds, uid]);
  };

  const handleProceedToTeamSetup = () => {
    setLocalError(null);
    if (!isSelectedZoneUnlocked) {
      setLocalError(`โซน ${selectedZone} ยังไม่ปลดล็อก กรุณาผ่านบอสโซน ${selectedZone - 1} ก่อน`);
      return;
    }
    if (!hasEnoughEnergy) {
      setLocalError(`พลังงานไม่พอ ต้องการ ${effectiveEnergyCost} Energy (คงเหลือ ${liveEnergy.current}/${liveEnergy.max})`);
      return;
    }
    setSetupStep('team');
  };

  const handleLaunch = async () => {
    if (entering) return;
    setLocalError(null);
    if (!isSelectedZoneUnlocked) {
      setLocalError(`โซน ${selectedZone} ยังไม่ปลดล็อก กรุณาผ่านบอสโซน ${selectedZone - 1} ก่อน`);
      return;
    }
    if (!hasEnoughEnergy) {
      setLocalError(`พลังงานไม่พอ ต้องการ ${effectiveEnergyCost} Energy (คงเหลือ ${liveEnergy.current}/${liveEnergy.max})`);
      return;
    }
    if (activeTeamUnits.length === 0) {
      setLocalError('กรุณาเลือกตัวละครลงทีมอย่างน้อย 1 ตัว');
      return;
    }
    if (isCostOverLimit) {
      setLocalError(
        `ค่า Cost ทีมเกินกำหนด (${totalTeamCost}/${MAX_TEAM_COST}) — Rank C=1, B=2, A=3, S=5 · กรุณาปรับทีมให้ไม่เกิน ${MAX_TEAM_COST}`
      );
      return;
    }

    setEntering(true);
    try {
      const result = await onEnterBattle?.({
        zoneStage: selectedZone,
        subStage: effectiveSubStage,
        dailyBossBounty: isBountyActive,
        lineupIds: activeLineupIds,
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

  const stageLabel = activeZoneCfg.hasSubStages && !isBountyActive
    ? `ด่าน ${selectedZone}-${effectiveSubStage}${effectiveSubStage === 10 ? ' (BOSS)' : ''}`
    : isBountyActive
      ? `บอสประจำวัน โซน ${selectedZone}`
      : `ด่านบอสโซน ${selectedZone}`;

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
              {setupStep === 'team' ? (
                <Users className="w-5 h-5 text-[#FACC15]" />
              ) : (
                <PixelCompassIcon className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-[#FACC15] tracking-wide">
                {setupStep === 'team'
                  ? `เตรียมทีมก่อนสู้จริง · โซน ${selectedZone}: ${activeZoneCfg.name} (${stageLabel})`
                  : 'หน้าต่างเลือกโซนการต่อสู้ (Zone Selection)'}
              </h2>
              <p className="text-[11px] text-slate-300">
                {setupStep === 'team'
                  ? 'ขั้นตอนที่ 2/2: จัดลำดับตัวลงสนาม 1–5 (ช่องที่ 1 ลงสนามก่อน) · บอสประจำด่านอยู่ตัวสุดท้ายเสมอ'
                  : `ปลดล็อกแล้ว ${unlockedMaxZone}/10 โซน · ผ่านด่านย่อยและบอสตามลำดับเพื่อเปิดด่านถัดไป`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Live 15-Point Team Cost HUD Badge */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-black tabular-nums ${
                isCostOverLimit
                  ? 'bg-rose-950/90 border-rose-400 text-rose-200'
                  : 'bg-[#231D3B] border-[#FACC15]/55 text-[#FACC15]'
              }`}
              title="กติกาจัดทีม: Rank C=1, B=2, A=3, S=5 (สูงสุด 15)"
            >
              {isCostOverLimit ? (
                <ShieldAlert className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              ) : (
                <Crown className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              )}
              <span>
                Team Cost: {totalTeamCost} / {MAX_TEAM_COST}
                {isCostOverLimit ? ' (เกินกำหนด)' : ''}
              </span>
            </div>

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

        {/* ============================================================== */}
        {/* STEP 1: ZONE & SUB-STAGE SELECTION                             */}
        {/* ============================================================== */}
        {setupStep === 'map' && (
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

            {/* RIGHT: Zone Details & Sequential Sub-Stage Selector */}
            <div className="rounded-xl bg-[#231D3B] border-2 border-[#FACC15]/60 p-3.5 sm:p-4 flex flex-col gap-3 justify-between">
              <div className="space-y-3">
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

                <div className="text-center space-y-1">
                  <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                    โซน {activeZoneCfg.zone}: {activeZoneCfg.name}
                  </h3>
                  <p className="text-xs text-slate-300">({activeZoneCfg.subtitle})</p>
                  <p className="text-[11px] text-emerald-300">{activeTerrain.buffSummary}</p>
                </div>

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

                {/* Sequential Sub-Stage Selector for Zones 1-3 */}
                {activeZoneCfg.hasSubStages && !isBountyActive && (
                  <div className="rounded-xl bg-[#141024] border border-purple-400/30 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-200">
                        เลือกด่านย่อย (ปลดล็อกตามลำดับ · 10 = บอส)
                      </span>
                      <span className="text-[#FACC15] font-bold tabular-nums">
                        {selectedZone}-{effectiveSubStage} ({unlockedMaxSubStage}/10)
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sub) => {
                        const isSubBoss = sub === 10;
                        const isSubUnlocked = isSelectedZoneUnlocked && sub <= unlockedMaxSubStage;
                        const isSubCleared = isSelectedZoneCleared || sub <= clearedSubForZone;
                        const isCurrentSub = effectiveSubStage === sub;
                        return (
                          <button
                            key={sub}
                            type="button"
                            disabled={!isSubUnlocked}
                            onClick={() => {
                              if (!isSubUnlocked) return;
                              setLocalError(null);
                              onSelectSubStage?.(sub);
                            }}
                            title={
                              !isSubUnlocked
                                ? `ต้องผ่านด่าน ${selectedZone}-${sub - 1} ก่อน`
                                : isSubBoss
                                  ? `ด่านบอส ${selectedZone}-10 (บอสอยู่ตัวสุดท้าย)`
                                  : `ด่าน ${selectedZone}-${sub}`
                            }
                            className={`py-1 px-1 rounded text-[10px] font-black border transition-colors flex items-center justify-center gap-0.5 tabular-nums ${
                              !isSubUnlocked
                                ? 'bg-[#0c0917] text-slate-600 border-slate-800 cursor-not-allowed opacity-70'
                                : isCurrentSub
                                  ? 'bg-[#FACC15] text-[#141024] border-[#FACC15] cursor-pointer'
                                  : isSubBoss
                                    ? 'bg-rose-950/70 text-rose-200 border-rose-500/60 hover:border-[#FACC15] cursor-pointer'
                                    : isSubCleared
                                      ? 'bg-emerald-950/55 text-emerald-200 border-emerald-500/50 hover:border-[#FACC15] cursor-pointer'
                                      : 'bg-[#231D3B] text-slate-200 border-purple-400/50 hover:border-[#FACC15] cursor-pointer'
                            }`}
                          >
                            {!isSubUnlocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                            <span>{isSubBoss ? `${selectedZone}-10 BOSS` : `${selectedZone}-${sub}`}</span>
                            {isSubUnlocked && isSubCleared && !isCurrentSub && (
                              <Check className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
                            )}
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

              {/* Bottom Target + Compact Squad Preview + Next Step CTA */}
              <div className="space-y-2 pt-2 border-t border-[#FACC15]/25">
                <div className="rounded-lg bg-[#141024] border border-[#FACC15]/30 px-2.5 py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex -space-x-1 shrink-0">
                      {Array.from({ length: 5 }, (_, idx) => {
                        const u = activeTeamUnits[idx] || null;
                        if (!u) {
                          return (
                            <div
                              key={`preview_empty_${idx}`}
                              className="w-7 h-7 rounded-md border border-dashed border-slate-700 bg-[#141024] flex items-center justify-center text-[9px] text-slate-600"
                            >
                              -
                            </div>
                          );
                        }
                        const rank = getUnitRank(u);
                        return (
                          <div
                            key={u.instanceId || u.id || idx}
                            className={`relative w-7 h-7 rounded-md overflow-hidden border ${
                              idx === 0 ? 'border-[#FACC15] z-10' : 'border-purple-400/50'
                            } bg-[#231D3B]`}
                          >
                            <CharacterAvatar char={u} sizeClass="w-full h-full" noMargin />
                            <span
                              className={`absolute top-0 left-0 px-1 text-[7px] font-black leading-tight rounded-br ${getRankBadgeClass(
                                rank
                              )}`}
                            >
                              {rank}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-amber-200 truncate">
                        ทีมที่เตรียม ({activeTeamUnits.length}/5) · Cost{' '}
                        <span className={isCostOverLimit ? 'text-rose-300' : 'text-[#FACC15]'}>
                          {totalTeamCost}/{MAX_TEAM_COST}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        พลังรบรวม {totalTeamPower.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!isSelectedZoneUnlocked}
                    onClick={() => setSetupStep('team')}
                    className="px-2 py-1 rounded bg-[#231D3B] hover:bg-[#2F274F] border border-[#FACC15]/60 text-[10px] font-black text-[#FACC15] whitespace-nowrap cursor-pointer disabled:opacity-45"
                  >
                    จัดทีมสู้
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span className="font-semibold">
                    เป้าหมาย:{' '}
                    <strong className="text-amber-200">
                      {isBossStage
                        ? `${activeZoneCfg.targetLabel} (บอสอยู่ตัวสุดท้าย)`
                        : `ผ่าน ${stageLabel} เพื่อปลดล็อกด่าน ${selectedZone}-${effectiveSubStage + 1}`}
                    </strong>
                  </span>
                </div>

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
                  onClick={handleProceedToTeamSetup}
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
                        <Users className="w-4 h-4" />
                        <span>ตั้งทีมสู้ &amp; เข้าสู่ {stageLabel} ({effectiveEnergyCost} Energy)</span>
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
        )}

        {/* ============================================================== */}
        {/* STEP 2: PRE-BATTLE TEAM SETUP (ตั้งทีมสู้ก่อนสู้จริง)            */}
        {/* ============================================================== */}
        {setupStep === 'team' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3">
            {/* Stage & Formation Summary Banner */}
            <div className="rounded-xl bg-[#1B1531] border border-[#FACC15]/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-md bg-[#FACC15] text-[#141024] text-xs font-black">
                  {stageLabel}
                </span>
                <div>
                  <div className="text-xs sm:text-sm font-black text-white">
                    โซน {activeZoneCfg.zone}: {activeZoneCfg.name}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {isBossStage
                      ? `พบลูกน้องแนวหน้าก่อน และพบ ${activeZoneCfg.bossName} (BOSS) เป็นตัวสุดท้าย`
                      : `ด่านย่อย ${selectedZone}-${effectiveSubStage} · ชนะเพื่อปลดล็อกด่าน ${selectedZone}-${effectiveSubStage + 1}`}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                <div
                  className={`px-2.5 py-1 rounded-lg border font-black flex items-center gap-1.5 ${
                    isCostOverLimit
                      ? 'bg-rose-950/90 border-rose-400 text-rose-200'
                      : 'bg-[#141024] border-[#FACC15]/60 text-[#FACC15]'
                  }`}
                >
                  <span>
                    Team Cost: {totalTeamCost} / {MAX_TEAM_COST}
                  </span>
                  <span className="text-[10px] font-bold opacity-85">
                    (C=1 · B=2 · A=3 · S=5)
                  </span>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-[#141024] border border-[#FACC15]/40">
                  <span className="text-slate-400 mr-1">พลังทีม:</span>
                  <span className="font-black text-[#FACC15]">{totalTeamPower.toLocaleString()}</span>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-[#141024] border border-purple-400/40 text-amber-200 font-bold">
                  {teamSynergy.active ? teamSynergy.title : `ทีม ${activeTeamUnits.length}/5 ตัว`}
                </div>
              </div>
            </div>

            {/* 5-Slot Pre-Battle Lineup (Slot #1 = Active Starter) */}
            <section className="rounded-xl bg-[#1B1531] border border-[#FACC15]/50 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-black text-[#FACC15] flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  <span>ลำดับทีมลงสนามจริง (คลิกช่องเพื่อสลับตำแหน่ง หรือเลือกจากคลังด้านล่าง)</span>
                </div>
                {selectedSlotIdx !== null && (
                  <span className="px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400 text-[11px] font-bold text-cyan-200">
                    กำลังเลือกช่อง #{selectedSlotIdx + 1} — คลิกช่องอื่นเพื่อสลับ หรือคลิกตัวละครด้านล่างเพื่อใส่
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {slottedUnits.map((unit, idx) => {
                  const isLead = idx === 0;
                  const isTargeted = selectedSlotIdx === idx;
                  const uid = unit ? unit.instanceId || unit.id : null;
                  const affKey = unit ? getUnitAffinity(unit) : null;
                  const affCfg = affKey ? AFFINITY_CONFIG[affKey] : null;
                  const disp = unit ? getUnitDisplayStats(unit) : null;

                  if (!unit) {
                    return (
                      <button
                        key={`prebattle_slot_${idx}`}
                        type="button"
                        onClick={() => handleSlotClick(idx)}
                        className={`rounded-lg min-h-[126px] p-2 border-2 border-dashed flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                          isTargeted
                            ? 'bg-cyan-950/45 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                            : 'bg-[#141024]/80 border-purple-400/35 hover:border-[#FACC15]'
                        }`}
                      >
                        <span className="text-[10px] font-bold text-slate-400">
                          สำรอง #{idx + 1}
                        </span>
                        <span className="text-2xl font-light text-[#FACC15] leading-none">+</span>
                        <span className="text-[10px] text-slate-400">ว่าง (กดเพื่อใส่)</span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={`prebattle_slot_${idx}_${uid}`}
                      onClick={() => handleSlotClick(idx)}
                      className={`relative rounded-lg min-h-[126px] p-2 bg-[#231D3B] border-2 flex flex-col justify-between transition cursor-pointer ${
                        isTargeted
                          ? 'border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.65)]'
                          : isLead
                            ? 'border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.35)]'
                            : 'border-purple-400/50 hover:border-[#FACC15]/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black leading-none ${
                            isLead
                              ? 'bg-[#FACC15] text-[#141024]'
                              : 'bg-[#141024] text-slate-200 border border-slate-600'
                          }`}
                        >
                          {isLead ? '#1 ตัวแรก' : `#${idx + 1} สำรอง`}
                        </span>

                        <div className="flex items-center gap-1">
                          {!isLead && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMakeLead(uid);
                              }}
                              title="ตั้งเป็นตัวแรกลงสนาม"
                              className="px-1 py-0.5 rounded bg-[#141024] border border-amber-400/50 text-amber-300 hover:bg-amber-400 hover:text-slate-950 text-[9px] font-black flex items-center gap-0.5 cursor-pointer"
                            >
                              <ArrowUp className="w-2.5 h-2.5" />
                              <span>นำทีม</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveFromLineup(uid);
                            }}
                            title="ถอดออกจากทีม"
                            className="w-4 h-4 rounded-full bg-[#141024] border border-rose-400/60 text-rose-300 hover:bg-rose-600 hover:text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 my-1">
                        <div className="relative w-11 h-11 shrink-0">
                          <CharacterAvatar char={unit} sizeClass="w-11 h-11" noMargin />
                          <span
                            className={`absolute -top-1 -left-1 px-1 py-0.5 rounded-[3px] border text-[8px] font-black leading-none shadow ${getRankBadgeClass(
                              getUnitRank(unit)
                            )}`}
                          >
                            {getUnitRank(unit)}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-black text-white truncate">{unit.name}</div>
                          <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                            <span className="px-1 py-0.5 rounded-[3px] bg-[#141024] border border-[#FACC15]/45 text-[9px] font-black text-[#FACC15] leading-none tabular-nums">
                              Cost {getUnitTeamCost(unit)}
                            </span>
                            {affCfg && (
                              <span className={`text-[9px] font-bold truncate ${affCfg.textClass}`}>
                                {affCfg.shortTh}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5">
                            <span
                              className={`inline-block px-1 py-0.5 rounded-[3px] border text-[8px] font-bold leading-none ${
                                getAwakeningTag(unit).cls
                              }`}
                            >
                              {getAwakeningTag(unit).label}
                            </span>
                          </div>
                        </div>
                      </div>

                      {disp && (
                        <div className="grid grid-cols-3 gap-1 text-center text-[9px] font-bold bg-[#141024]/85 rounded px-1 py-1 tabular-nums">
                          <span className="text-emerald-300">HP {disp.hp}</span>
                          <span className="text-amber-300">ATK {disp.atk}</span>
                          <span className="text-cyan-300">SPD {disp.spd}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Available Roster Grid */}
            <section className="rounded-xl bg-[#1B1531] border border-purple-400/35 p-3 flex-1 min-h-0 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-slate-200">
                  <Users className="w-4 h-4 text-[#FACC15]" />
                  <span>คลังตัวละครของคุณ ({filteredRoster.length})</span>
                  <span className="text-[10px] font-normal text-slate-400">
                    (สายฟัน &gt; สายความเร็ว &gt; สายวิถีมาร &gt; สายฟัน)
                  </span>
                </div>

                <div className="flex items-center gap-1 bg-[#141024] p-1 rounded-lg border border-purple-500/30">
                  {ROSTER_FILTER_TABS.map((tab) => {
                    const active = rosterFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setRosterFilter(tab.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold transition cursor-pointer ${
                          active
                            ? 'bg-[#231D3B] text-[#FACC15] border border-[#FACC15]/80'
                            : 'text-slate-300 hover:text-white border border-transparent'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 overflow-y-auto max-h-[240px] pr-1">
                {filteredRoster.map((u, idx) => {
                  const uid = u.instanceId || u.id;
                  const slotIdx = activeLineupIds.indexOf(uid);
                  const inLineup = slotIdx !== -1;
                  const affCfg = AFFINITY_CONFIG[getUnitAffinity(u)];
                  const disp = getUnitDisplayStats(u);

                  return (
                    <button
                      key={`roster_pre_${uid}_${idx}`}
                      type="button"
                      onClick={() => handleRosterUnitClick(uid)}
                      className={`rounded-lg p-2 bg-[#231D3B] border-2 text-left flex flex-col justify-between transition cursor-pointer ${
                        inLineup
                          ? 'border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.3)]'
                          : 'border-purple-500/30 hover:border-purple-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] border text-[9px] font-black leading-none ${getRankBadgeClass(
                              getUnitRank(u)
                            )}`}
                          >
                            {getUnitRank(u)}
                          </span>
                          <span className="px-1 py-0.5 rounded-[3px] bg-[#141024] border border-[#FACC15]/45 text-[9px] font-black text-[#FACC15] leading-none tabular-nums">
                            C{getUnitTeamCost(u)}
                          </span>
                        </div>
                        {inLineup ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#141024] text-[9px] font-black leading-none">
                            ช่อง #{slotIdx + 1}
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold text-emerald-300">+ ใส่ทีม</span>
                        )}
                      </div>

                      <div className="flex justify-center my-1">
                        <CharacterAvatar char={u} sizeClass="w-12 h-12" noMargin />
                      </div>

                      <div className="space-y-0.5 text-center">
                        <div className="text-[11px] font-bold text-white truncate">{u.name}</div>
                        <div className="flex items-center justify-center gap-1 flex-wrap">
                          {affCfg && (
                            <span className={`text-[9px] font-bold ${affCfg.textClass}`}>
                              {affCfg.shortTh}
                            </span>
                          )}
                          <span
                            className={`px-1 py-0.5 rounded-[3px] border text-[8px] font-bold leading-none ${
                              getAwakeningTag(u).cls
                            }`}
                          >
                            {getAwakeningTag(u).label}
                          </span>
                        </div>
                        <div className="text-[9px] text-slate-300 tabular-nums">
                          ATK {disp.atk} · SPD {disp.spd}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Errors & Bottom Action Strip */}
            {(localError || isCostOverLimit) && (
              <div className="rounded-lg bg-rose-950/75 border border-rose-500/60 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-300 shrink-0" />
                <span>
                  {localError ||
                    `ค่า Cost ทีมเกินกำหนด (${totalTeamCost}/${MAX_TEAM_COST}) — Rank C=1, B=2, A=3, S=5 · กรุณาปรับทีมให้ไม่เกิน ${MAX_TEAM_COST} ก่อนเริ่มสู้`}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#FACC15]/25">
              <button
                type="button"
                disabled={entering}
                onClick={() => {
                  setLocalError(null);
                  setSetupStep('map');
                }}
                className="px-4 py-2.5 rounded-xl bg-[#231D3B] hover:bg-[#2F274F] border border-purple-400/50 text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>กลับไปเลือกด่าน</span>
              </button>

              <button
                type="button"
                disabled={entering || activeTeamUnits.length === 0 || !hasEnoughEnergy || isCostOverLimit}
                onClick={handleLaunch}
                className={`px-6 py-2.5 rounded-xl border-2 font-black text-sm sm:text-base flex items-center gap-2 transition whitespace-nowrap ${
                  entering || activeTeamUnits.length === 0 || !hasEnoughEnergy || isCostOverLimit
                    ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-500 via-[#FACC15] to-amber-400 hover:brightness-110 border-amber-200 text-[#141024] shadow-[0_0_24px_rgba(250,204,21,0.4)] cursor-pointer'
                }`}
              >
                <PixelSwordIcon className="w-4 h-4" />
                <span>
                  {entering
                    ? 'กำลังเข้าสู่สมรภูมิ...'
                    : isCostOverLimit
                      ? `Team Cost เกินกำหนด (${totalTeamCost}/${MAX_TEAM_COST})`
                      : `ยืนยันทีม & เริ่มสู้จริง (${effectiveEnergyCost} Energy)`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
