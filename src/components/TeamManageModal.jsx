import React, { useMemo, useState } from 'react';
import { Flame, Heart, Shield, Sparkles, Sword, Users, X, Zap } from 'lucide-react';
import { CharacterAvatar } from './CharacterAvatar';
import {
  PixelBoltIcon,
  PixelMaskIcon,
  PixelShieldIcon,
  PixelSwordIcon,
} from './PixelIcons';
import { resolveWeaponDisplay } from '../data/weapons';
import {
  calculateTeamSynergy,
  computeEffectiveCombatPower,
  getMaskEvolutionStats,
  getUnitDisplayStats,
} from '../utils/gameEconomy';
import {
  MAX_TEAM_COST,
  calculateTeamCost,
  getUnitRank,
  getUnitTeamCost,
} from '../utils/relayBattleEngine';

const FILTER_TABS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'bankai', label: 'บังไค A/S' },
  { id: 'kido', label: 'วิถีมาร B/C' },
];

function getRankBadgeClass(rank = 'C') {
  const r = String(rank).toUpperCase();
  if (r === 'B') return 'bg-sky-600 text-white border-sky-300';
  if (r === 'A') return 'bg-purple-600 text-white border-purple-300';
  if (r === 'S' || r === 'SS' || r === 'UR') return 'bg-amber-400 text-slate-950 border-amber-200';
  return 'bg-slate-600 text-slate-100 border-slate-400';
}

function MeridianDots({ unlocked = 0, total = 7, size = 'sm' }) {
  const dotCls = size === 'md' ? 'w-2.5 h-2.5' : 'w-1.5 h-1.5';
  return (
    <div className="flex items-center gap-0.5" title={`ชีพจรวิญญาณ ${unlocked}/${total} จุด`}>
      {Array.from({ length: total }, (_, idx) => {
        const lit = idx < unlocked;
        return (
          <span
            key={idx}
            className={`${dotCls} rounded-full border ${
              lit
                ? 'bg-[#FACC15] border-amber-200 shadow-[0_0_5px_rgba(250,204,21,0.85)]'
                : 'bg-[#141024] border-slate-600/80'
            }`}
          />
        );
      })}
    </div>
  );
}

function getUnitTotalStats(unit) {
  const disp = getUnitDisplayStats(unit);
  const weaponAtk = unit?.equippedWeapon?.bonusAtk || 0;
  const maskInfo = unit?.equippedMask ? getMaskEvolutionStats(unit.equippedMask) : null;
  const maskAtk = maskInfo?.bonusAtk || 0;
  const maskHp = maskInfo?.hpBonus || 0;
  const maskDef = maskInfo?.defBonus || 0;

  return {
    hp: disp.hp + maskHp,
    atk: disp.atk + weaponAtk + maskAtk,
    def: disp.def + maskDef,
    spd: disp.spd,
    sp: disp.maxSp,
    meridianLevel: disp.meridian?.level ?? unit?.meridianLevel ?? 0,
    pathTitle: disp.meridian?.pathTitle || '',
  };
}

export function TeamManageModal({
  isOpen,
  onClose,
  enrichedUnits = [],
  squadIds = [],
  setSquadIds,
  squadSlotIds = [null, null, null, null, null],
  setSquadSlotIds,
  selectedSquadSlotIndex = null,
  setSelectedSquadSlotIndex,
  onOpenUpgrade,
  onOpenGear,
}) {
  const [filterTab, setFilterTab] = useState('all');
  const [inspectUnitId, setInspectUnitId] = useState(null);
  const [teamNotice, setTeamNotice] = useState(null);

  const rosterUnits = useMemo(
    () => enrichedUnits.filter((unit) => !unit.isStaked),
    [enrichedUnits]
  );

  const unitById = useMemo(() => {
    const map = new Map();
    for (const u of rosterUnits) {
      map.set(u.instanceId || u.id, u);
    }
    return map;
  }, [rosterUnits]);

  const activeSquadIds = useMemo(
    () => squadIds.filter((id) => unitById.has(id)).slice(0, 5),
    [squadIds, unitById]
  );

  // Build 5 synchronized team slots (slots 0-2 = แนวหน้า, slots 3-4 = แนวหลัง)
  const resolvedSlots = useMemo(() => {
    const slots = [null, null, null, null, null];
    const placed = new Set();

    for (let i = 0; i < 5; i += 1) {
      const sid = squadSlotIds[i];
      if (sid != null && activeSquadIds.includes(sid) && !placed.has(sid)) {
        slots[i] = sid;
        placed.add(sid);
      }
    }

    for (const uid of activeSquadIds) {
      if (placed.has(uid)) continue;
      const openIdx = slots.findIndex((s) => s === null);
      if (openIdx >= 0) {
        slots[openIdx] = uid;
        placed.add(uid);
      }
    }

    return slots.map((uid) => (uid != null ? unitById.get(uid) || null : null));
  }, [activeSquadIds, squadSlotIds, unitById]);

  const activeSquadUnits = useMemo(
    () => activeSquadIds.map((id) => unitById.get(id)).filter(Boolean),
    [activeSquadIds, unitById]
  );

  const filteredRoster = useMemo(() => {
    if (filterTab === 'bankai') {
      return rosterUnits.filter((u) => ['A', 'S', 'SS', 'UR'].includes(String(u.rarity).toUpperCase()));
    }
    if (filterTab === 'kido') {
      return rosterUnits.filter((u) => ['B', 'C'].includes(String(u.rarity).toUpperCase()));
    }
    return rosterUnits;
  }, [filterTab, rosterUnits]);

  const activeInspectUnit = useMemo(() => {
    if (inspectUnitId && unitById.has(inspectUnitId)) {
      return unitById.get(inspectUnitId);
    }
    return activeSquadUnits[0] || rosterUnits[0] || null;
  }, [inspectUnitId, unitById, activeSquadUnits, rosterUnits]);

  if (!isOpen) return null;

  const totalCombatPower = activeSquadUnits.reduce((sum, u) => {
    const stats = getUnitTotalStats(u);
    const enginePower = computeEffectiveCombatPower(u, () => stats.atk);
    return sum + enginePower + Math.round(stats.hp * 0.35 + stats.def * 1.4 + stats.spd * 1.2);
  }, 0);

  const totalTeamCost = calculateTeamCost(activeSquadUnits);
  const isCostOverLimit = totalTeamCost > MAX_TEAM_COST;

  const synergy = calculateTeamSynergy(activeSquadUnits);
  const synergyText = synergy.active
    ? `${synergy.title} (+${Math.round((synergy.bossDamageMultiplier - 1) * 100)}% Boss DMG)`
    : `แรงดันวิญญาณ +${activeSquadUnits.length * 2}% (${activeSquadUnits.length}/5)`;

  const showTempNotice = (msg) => {
    setTeamNotice(msg);
    setTimeout(() => setTeamNotice(null), 2200);
  };

  const assignUnitToSlot = (uid, targetSlotIdx) => {
    const nextSlots = resolvedSlots.map((u) => (u ? u.instanceId || u.id : null));
    const existingIdx = nextSlots.indexOf(uid);
    const displacedId = nextSlots[targetSlotIdx];

    if (existingIdx !== -1 && existingIdx !== targetSlotIdx) {
      nextSlots[existingIdx] = displacedId;
    }
    nextSlots[targetSlotIdx] = uid;

    const nextIds = nextSlots.filter(Boolean);
    setSquadSlotIds(nextSlots);
    setSquadIds(nextIds);
    setSelectedSquadSlotIndex(null);
    setInspectUnitId(uid);
  };

  const toggleUnitInTeam = (uid) => {
    const inTeam = activeSquadIds.includes(uid);
    const currentSlots = resolvedSlots.map((u) => (u ? u.instanceId || u.id : null));

    if (inTeam) {
      if (activeSquadIds.length <= 1) {
        showTempNotice('ต้องมีตัวละครในทีมอย่างน้อย 1 ตัว');
        return;
      }
      const nextSlots = currentSlots.map((id) => (id === uid ? null : id));
      setSquadSlotIds(nextSlots);
      setSquadIds(activeSquadIds.filter((id) => id !== uid));
      return;
    }

    if (activeSquadIds.length >= 5) {
      showTempNotice('ทีมเต็มแล้ว (สูงสุด 5 ตัว) กรุณาถอดออกก่อนหรือคลิกช่องที่ต้องการแทนที่');
      return;
    }

    const openIdx = currentSlots.findIndex((s) => s === null);
    if (openIdx >= 0) {
      assignUnitToSlot(uid, openIdx);
    }
  };

  const handleRosterCardClick = (uid) => {
    setInspectUnitId(uid);
    if (selectedSquadSlotIndex !== null) {
      assignUnitToSlot(uid, selectedSquadSlotIndex);
    }
  };

  const inspectStats = activeInspectUnit ? getUnitTotalStats(activeInspectUnit) : null;
  const inspectUid = activeInspectUnit ? activeInspectUnit.instanceId || activeInspectUnit.id : null;
  const isInspectInTeam = Boolean(inspectUid && activeSquadIds.includes(inspectUid));
  const equippedWeaponDisplay = activeInspectUnit?.equippedWeapon
    ? resolveWeaponDisplay(activeInspectUnit.equippedWeapon)
    : null;
  const equippedMaskName = activeInspectUnit?.equippedMask?.name || null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden rounded-lg bg-[#141024] border-2 border-[#FACC15] shadow-[0_0_40px_rgba(0,0,0,0.95)] text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Inner ornate gold hairline border */}
        <div className="pointer-events-none absolute inset-1 border border-[#FACC15]/30 rounded-[6px]" />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-[#1c1633] via-[#231D3B] to-[#1c1633] border-b border-[#FACC15]/60 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <PixelShieldIcon className="w-5 h-5 text-[#FACC15]" />
            <h3 className="text-sm sm:text-base font-black text-[#FACC15] tracking-wide">
              จัดทีม (สูงสุด 5 ตัว • {activeSquadUnits.length}/5)
            </h3>
            <span
              className={`px-2 py-0.5 rounded border text-[11px] font-black tabular-nums ${
                isCostOverLimit
                  ? 'bg-rose-950/90 border-rose-400 text-rose-200'
                  : 'bg-[#141024] border-[#FACC15]/55 text-[#FACC15]'
              }`}
              title="Rank C=1, B=2, A=3, S=5"
            >
              Team Cost: {totalTeamCost} / {MAX_TEAM_COST}
              {isCostOverLimit ? ' (เกินกำหนด)' : ''}
            </span>
            {selectedSquadSlotIndex !== null && (
              <span className="px-2 py-0.5 rounded bg-cyan-950/90 border border-cyan-400 text-[10px] font-bold text-cyan-200">
                กำลังเลือกใส่ช่องที่ {selectedSquadSlotIndex + 1} ({selectedSquadSlotIndex < 3 ? 'แนวหน้า' : 'แนวหลัง'})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างจัดทีม"
            className="p-1.5 rounded bg-[#141024] border border-[#FACC15]/50 hover:border-[#FACC15] text-slate-300 hover:text-white cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {teamNotice && (
          <div className="relative z-10 mx-4 mt-2 px-3 py-1 rounded bg-rose-950/90 border border-rose-400/70 text-[11px] font-bold text-rose-200 text-center">
            {teamNotice}
          </div>
        )}

        {/* Body */}
        <div className="relative z-10 flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* ============================================================== */}
          {/* ZONE 1: ACTIVE TEAM BAR (5 Slots + Total Power & Synergy)      */}
          {/* ============================================================== */}
          <section className="rounded-lg bg-[#1a1430] border border-[#FACC15]/45 p-2.5 sm:p-3">
            <div className="text-[11px] font-bold text-slate-300 mb-2 tracking-wide">
              ช่องจัดทีม (ACTIVE TEAM)
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
              {/* 5 Horizontal Formation Slots (3 แนวหน้า + 2 แนวหลัง) */}
              <div className="lg:col-span-8 grid grid-cols-5 gap-1.5 sm:gap-2.5">
                {resolvedSlots.map((slotUnit, idx) => {
                  const rowLabel = idx < 3 ? 'แนวหน้า' : 'แนวหลัง';
                  const slotUid = slotUnit ? slotUnit.instanceId || slotUnit.id : null;
                  const isTargeted = selectedSquadSlotIndex === idx;
                  const isInspected = Boolean(slotUid && slotUid === inspectUid);

                  if (!slotUnit) {
                    return (
                      <button
                        key={`team_slot_${idx}`}
                        type="button"
                        onClick={() => setSelectedSquadSlotIndex(isTargeted ? null : idx)}
                        className={`relative rounded-md min-h-[104px] sm:min-h-[116px] p-1.5 flex flex-col items-center justify-center gap-1 border-2 border-dashed transition cursor-pointer ${
                          isTargeted
                            ? 'bg-cyan-950/40 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                            : 'bg-[#141024]/80 border-purple-400/40 hover:border-[#FACC15]'
                        }`}
                      >
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none ${
                            idx < 3
                              ? 'bg-[#231D3B] text-amber-200 border border-[#FACC15]/40'
                              : 'bg-[#231D3B] text-cyan-200 border border-cyan-400/40'
                          }`}
                        >
                          {rowLabel}
                        </span>
                        <span className="text-2xl font-light text-[#FACC15] leading-none mt-1">+</span>
                        <span className="text-[10px] font-bold text-slate-400">ว่าง</span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={`team_slot_${idx}_${slotUid}`}
                      onClick={() => {
                        setInspectUnitId(slotUid);
                        if (selectedSquadSlotIndex !== null && selectedSquadSlotIndex !== idx) {
                          assignUnitToSlot(slotUid, selectedSquadSlotIndex);
                        }
                      }}
                      className={`group relative rounded-md min-h-[104px] sm:min-h-[116px] p-1.5 bg-[#231D3B] border-2 flex flex-col items-center justify-between cursor-pointer transition ${
                        isTargeted
                          ? 'border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.6)]'
                          : isInspected
                            ? 'border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.5)]'
                            : 'border-[#FACC15]/75 hover:border-[#FACC15]'
                      }`}
                    >
                      {/* Top row: Rank + Cost left, Row pill center, Remove button right */}
                      <div className="w-full flex items-center justify-between gap-1">
                        <div className="flex items-center gap-0.5">
                          <span
                            className={`px-1 py-0.5 rounded-[3px] border text-[9px] font-black leading-none ${getRankBadgeClass(
                              getUnitRank(slotUnit)
                            )}`}
                          >
                            {getUnitRank(slotUnit)}
                          </span>
                          <span className="px-1 py-0.5 rounded-[3px] bg-[#141024] border border-[#FACC15]/45 text-[8px] font-black text-[#FACC15] leading-none tabular-nums">
                            {getUnitTeamCost(slotUnit)}
                          </span>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none ${
                            idx < 3
                              ? 'bg-[#141024] text-amber-200 border border-[#FACC15]/60'
                              : 'bg-[#141024] text-cyan-200 border border-cyan-400/60'
                          }`}
                        >
                          {rowLabel}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleUnitInTeam(slotUid);
                          }}
                          title="ถอดออกจากทีม"
                          className="w-4 h-4 rounded-full bg-[#141024]/90 border border-rose-400/50 text-rose-300 hover:bg-rose-600 hover:text-white flex items-center justify-center opacity-80 sm:opacity-0 group-hover:opacity-100 transition cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>

                      <div className="my-0.5 flex items-center justify-center">
                        <CharacterAvatar char={slotUnit} sizeClass="w-12 h-12 sm:w-14 sm:h-14" noMargin />
                      </div>

                      <div className="w-full text-[10px] sm:text-[11px] font-bold text-white text-center truncate">
                        {slotUnit.name}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Summary: Total Combat Power & Team Synergy Buff */}
              <div className="lg:col-span-4 flex flex-col justify-center gap-2">
                <div className="rounded-md bg-[#231D3B] border border-[#FACC15]/70 px-3 py-2.5 flex items-center gap-2.5 shadow-[inset_0_1px_0_rgba(250,204,21,0.18)]">
                  <div className="w-8 h-8 rounded bg-[#141024] border border-[#FACC15]/50 flex items-center justify-center shrink-0">
                    <PixelSwordIcon className="w-4 h-4 text-[#FACC15]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-300">พลังรบรวมทีม (Total Combat Power)</div>
                    <div className="text-sm sm:text-base font-black text-[#FACC15] tabular-nums">
                      พลังรบรวมทีม: {totalCombatPower.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="rounded-md bg-[#231D3B] border border-purple-400/55 px-3 py-2.5 flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-[#141024] border border-amber-400/45 flex items-center justify-center shrink-0">
                    <Flame className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-300">บัฟทีม (Team Synergy Buff)</div>
                    <div className="text-xs font-bold text-amber-200 truncate" title={synergyText}>
                      บัฟทีม: {synergyText}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* BOTTOM SPLIT: ZONE 2 (ROSTER GRID) + ZONE 3 (QUICK INSPECT)    */}
          {/* ============================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            {/* ZONE 2: Character Roster Grid */}
            <section className="lg:col-span-8 rounded-lg bg-[#1a1430] border border-[#FACC15]/35 p-2.5 sm:p-3 flex flex-col min-h-[300px]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                  <Users className="w-4 h-4 text-[#FACC15]" />
                  <span>คลังยมทูต (CHARACTER ROSTER)</span>
                  <span className="text-[10px] text-slate-400">({filteredRoster.length})</span>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1 bg-[#141024] p-1 rounded-md border border-purple-500/35">
                  {FILTER_TABS.map((tab) => {
                    const active = filterTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilterTab(tab.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold transition cursor-pointer ${
                          active
                            ? 'bg-[#231D3B] text-[#FACC15] border border-[#FACC15]/80 shadow'
                            : 'text-slate-300 hover:text-white border border-transparent'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 overflow-y-auto max-h-[310px] pr-1">
                {filteredRoster.map((u, idx) => {
                  const uid = u.instanceId || u.id;
                  const unitKey = u.instanceId || `roster_${u.id}_${idx}`;
                  const inSquad = activeSquadIds.includes(uid);
                  const isSelected = uid === inspectUid;
                  const stats = getUnitTotalStats(u);

                  return (
                    <button
                      key={unitKey}
                      type="button"
                      onClick={() => handleRosterCardClick(uid)}
                      onDoubleClick={() => toggleUnitInTeam(uid)}
                      title="คลิกเพื่อดูข้อมูล • ดับเบิลคลิกเพื่อใส่/ถอดจากทีม"
                      className={`relative rounded-md p-2 bg-[#231D3B] border-2 flex flex-col justify-between text-left transition cursor-pointer ${
                        isSelected
                          ? 'border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.45)]'
                          : inSquad
                            ? 'border-[#FACC15]/60 hover:border-[#FACC15]'
                            : 'border-purple-500/30 hover:border-purple-300/70'
                      }`}
                    >
                      {/* Top Row: Rank + Cost Badge (Left) + Meridian 7-Node Dots (Right) */}
                      <div className="flex items-start justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] border text-[10px] font-black leading-none ${getRankBadgeClass(
                              getUnitRank(u)
                            )}`}
                          >
                            {getUnitRank(u)}
                          </span>
                          <span className="px-1 py-0.5 rounded-[3px] bg-[#141024] border border-[#FACC15]/45 text-[9px] font-black text-[#FACC15] leading-none tabular-nums">
                            C{getUnitTeamCost(u)}
                          </span>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <MeridianDots unlocked={stats.meridianLevel} total={7} size="sm" />
                          {inSquad && (
                            <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-slate-950 text-[9px] font-black leading-none shadow">
                              อยู่ในทีม
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Chibi Character Sprite */}
                      <div className="flex justify-center my-1.5">
                        <CharacterAvatar char={u} sizeClass="w-12 h-12 sm:w-14 sm:h-14" noMargin />
                      </div>

                      {/* Name & ATK / SPD */}
                      <div>
                        <div className="text-[11px] font-bold text-white text-center truncate">
                          {u.name}
                        </div>
                        <div className="flex items-center justify-center gap-2 text-[10px] text-slate-300 mt-0.5 tabular-nums">
                          <span>ATK {stats.atk}</span>
                          <span>SPD {stats.spd}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ZONE 3: Quick Inspect Panel */}
            <aside className="lg:col-span-4 rounded-lg bg-[#1a1430] border border-[#FACC15]/45 p-3 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="text-[11px] font-bold text-slate-300 tracking-wide">
                  ข้อมูลตัวละคร (QUICK INSPECT)
                </div>

                {activeInspectUnit && inspectStats ? (
                  <>
                    {/* Character Preview + Rank + Meridian Nodes */}
                    <div className="flex items-center gap-3 rounded-md bg-[#231D3B] border border-purple-400/35 p-2.5">
                      <div className="relative shrink-0 w-16 h-16 flex items-center justify-center">
                        <div className="absolute -bottom-1 w-14 h-3 rounded-full bg-purple-500/40 border border-purple-300/60 blur-[1px]" />
                        <CharacterAvatar char={activeInspectUnit} animated sizeClass="w-16 h-16" noMargin />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-sm font-black text-white truncate">
                          {activeInspectUnit.name}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-200">
                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] border text-[9px] font-black leading-none ${getRankBadgeClass(
                              activeInspectUnit.rarity
                            )}`}
                          >
                            ระดับ {activeInspectUnit.rarity}
                          </span>
                          <span className="truncate text-slate-300">
                            {activeInspectUnit.squad || activeInspectUnit.roleLabel || 'ยมทูต'}
                          </span>
                        </div>
                        <div className="text-[11px] text-amber-200 font-bold flex items-center gap-1.5">
                          <span>ชีพจรวิญญาณ: {inspectStats.meridianLevel}/7 จุด</span>
                        </div>
                        <MeridianDots unlocked={inspectStats.meridianLevel} total={7} size="md" />
                      </div>
                    </div>

                    {/* 5 Core Combat Stats: HP, ATK, DEF, SPD, SP */}
                    <div className="rounded-md bg-[#231D3B] border border-purple-400/30 p-2.5 grid grid-cols-3 gap-x-2 gap-y-2 text-xs tabular-nums">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-rose-300 font-bold">
                          <Heart className="w-3.5 h-3.5" /> HP
                        </span>
                        <span className="font-black text-white">{inspectStats.hp.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-amber-300 font-bold">
                          <Sword className="w-3.5 h-3.5" /> ATK
                        </span>
                        <span className="font-black text-white">{inspectStats.atk.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-sky-300 font-bold">
                          <Shield className="w-3.5 h-3.5" /> DEF
                        </span>
                        <span className="font-black text-white">{inspectStats.def.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-cyan-300 font-bold">
                          <Zap className="w-3.5 h-3.5" /> SPD
                        </span>
                        <span className="font-black text-white">{inspectStats.spd.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-purple-300 font-bold">
                          <Sparkles className="w-3.5 h-3.5" /> SP
                        </span>
                        <span className="font-black text-white">{inspectStats.sp.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Equipped Gear Strip (Zanpakuto & Hollow Mask) */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={onOpenGear}
                        title="คลิกเพื่อจัดการดาบฟันวิญญาณ (หน่วย 12)"
                        className="rounded-md bg-[#231D3B] border border-purple-400/35 hover:border-[#FACC15]/75 px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer transition"
                      >
                        <PixelSwordIcon className="w-4 h-4 text-[#FACC15] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[9px] text-slate-400">ดาบฟันวิญญาณ</div>
                          <div className="text-[11px] font-bold text-slate-100 truncate">
                            {equippedWeaponDisplay ? equippedWeaponDisplay.name : 'ยังไม่ได้สวมใส่'}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={onOpenGear}
                        title="คลิกเพื่อจัดการหน้ากากฮอลโลว์ (หน่วย 12)"
                        className="rounded-md bg-[#231D3B] border border-purple-400/35 hover:border-[#FACC15]/75 px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer transition"
                      >
                        <PixelMaskIcon className="w-4 h-4 text-purple-300 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[9px] text-slate-400">หน้ากากฮอลโลว์</div>
                          <div className="text-[11px] font-bold text-slate-100 truncate">
                            {equippedMaskName || 'ยังไม่ได้สวมใส่'}
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* Action Buttons Pair: ใส่ทีม/ถอดออกจากทีม + อัปเกรด */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!isInspectInTeam && activeSquadIds.length >= 5}
                        onClick={() => toggleUnitInTeam(inspectUid)}
                        className={`py-2 px-3 rounded-md text-xs font-black border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          isInspectInTeam
                            ? 'bg-gradient-to-b from-[#662230] to-[#3f141e] border-rose-400/75 text-rose-100 hover:brightness-115'
                            : 'bg-gradient-to-b from-emerald-700 to-emerald-900 border-emerald-400/80 text-white hover:brightness-115'
                        }`}
                      >
                        {isInspectInTeam ? 'ถอดออกจากทีม' : 'ใส่ทีม'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenUpgrade(inspectUid)}
                        className="py-2 px-3 rounded-md text-xs font-black bg-gradient-to-b from-[#2f3b6e] to-[#1e2547] border border-sky-400/75 text-sky-100 hover:border-[#FACC15] hover:brightness-115 flex items-center justify-center gap-1 cursor-pointer transition"
                      >
                        <PixelBoltIcon className="w-3.5 h-3.5 text-[#FACC15]" />
                        <span>อัปเกรด</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="rounded-md bg-[#231D3B] p-6 text-center text-xs text-slate-400">
                    ไม่พบตัวละครในคลัง
                  </div>
                )}
              </div>

              {/* Bottom Large Gold Save Team Button */}
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-md bg-gradient-to-b from-[#FACC15] via-[#eab308] to-[#ca8a04] border border-amber-200 text-slate-950 text-sm font-black tracking-wide shadow-[0_0_16px_rgba(250,204,21,0.45)] hover:brightness-110 cursor-pointer transition"
              >
                บันทึกทีม
              </button>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
