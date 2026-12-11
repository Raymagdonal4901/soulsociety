import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Heart, Lock, Minus, Plus, RotateCcw, Search, Shield, Sparkles, Star, User } from 'lucide-react';
import { enrichMaskStats } from '../data/economySchema';
import {
  MASK_EVOLUTION_MILESTONES,
  MASK_MAX_EVOLUTION_LEVEL,
  MASK_SOUL_CORES,
  MASK_SPIRIT_JEWELS,
  devourMaskSouls,
  getMaskEvolutionStats,
  previewMaskDevour,
} from '../utils/gameEconomy';
import { MaskIcon } from './CharacterAvatar';
import { PixelCoinIcon } from './PixelIcons';

const getMaskKey = (mask) => mask?.instanceId || (mask?.id != null ? String(mask.id) : null);

function SoulCoreTierIcon({ tierId, className = 'w-10 h-10' }) {
  if (tierId === 'white') {
    return (
      <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect x="8" y="8" width="16" height="16" fill="#cbd5e1" opacity="0.14" />
        {/* Sharp 16-bit pixel white bone-crystal shard */}
        <rect x="14" y="3" width="4" height="2" fill="#0f172a" />
        <rect x="12" y="5" width="8" height="2" fill="#0f172a" />
        <rect x="10" y="7" width="12" height="14" fill="#0f172a" />
        <rect x="12" y="21" width="8" height="4" fill="#0f172a" />
        <rect x="14" y="25" width="4" height="4" fill="#0f172a" />
        <rect x="14" y="5" width="4" height="2" fill="#f8fafc" />
        <rect x="12" y="7" width="8" height="14" fill="#cbd5e1" />
        <rect x="12" y="7" width="4" height="14" fill="#f8fafc" />
        <rect x="14" y="9" width="2" height="10" fill="#ffffff" />
        <rect x="16" y="13" width="4" height="8" fill="#94a3b8" />
        <rect x="14" y="21" width="4" height="4" fill="#94a3b8" />
        <rect x="15" y="25" width="2" height="2" fill="#64748b" />
      </svg>
    );
  }
  if (tierId === 'purple') {
    return (
      <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={className} aria-hidden="true">
        {/* Sharp 16-bit pixel purple spirit orb with wisps */}
        <rect x="15" y="3" width="4" height="2" fill="#f0abfc" />
        <rect x="17" y="5" width="4" height="2" fill="#c084fc" />
        <rect x="9" y="8" width="14" height="18" fill="#1e1035" />
        <rect x="7" y="10" width="18" height="14" fill="#1e1035" />
        <rect x="9" y="10" width="14" height="14" fill="#7e22ce" />
        <rect x="11" y="9" width="10" height="16" fill="#9333ea" />
        <rect x="11" y="11" width="8" height="10" fill="#c084fc" />
        <rect x="12" y="12" width="4" height="4" fill="#fdf4ff" />
        <rect x="15" y="18" width="6" height="5" fill="#581c87" />
        <rect x="7" y="15" width="2" height="4" fill="#a855f7" />
        <rect x="23" y="13" width="2" height="5" fill="#e879f9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={className} aria-hidden="true">
      {/* Sharp 16-bit pixel golden boss soul core */}
      <rect x="10" y="4" width="12" height="24" fill="#18181b" />
      <rect x="6" y="8" width="20" height="16" fill="#18181b" />
      <rect x="4" y="12" width="24" height="8" fill="#18181b" />
      <rect x="11" y="5" width="10" height="22" fill="#3f3f46" />
      <rect x="7" y="9" width="18" height="14" fill="#52525b" />
      {/* Gold trim corners */}
      <rect x="12" y="4" width="8" height="2" fill="#facc15" />
      <rect x="12" y="26" width="8" height="2" fill="#ca8a04" />
      <rect x="4" y="13" width="2" height="6" fill="#facc15" />
      <rect x="26" y="13" width="2" height="6" fill="#facc15" />
      {/* Blazing core gem */}
      <rect x="11" y="11" width="10" height="10" fill="#dc2626" />
      <rect x="12" y="12" width="8" height="8" fill="#f97316" />
      <rect x="13" y="13" width="6" height="6" fill="#facc15" />
      <rect x="14" y="14" width="3" height="3" fill="#fef9c3" />
      {/* Crimson corner eyes */}
      <rect x="15" y="7" width="2" height="2" fill="#fb7185" />
      <rect x="8" y="18" width="2" height="2" fill="#fb7185" />
      <rect x="22" y="18" width="2" height="2" fill="#fb7185" />
    </svg>
  );
}

function SpiritJewelIcon({ jewelId, className = 'w-8 h-8' }) {
  const palette =
    jewelId === 'crimson'
      ? { glow: '#f43f5e', light: '#fecdd3', mid: '#e11d48', dark: '#881337' }
      : jewelId === 'emerald'
        ? { glow: '#10b981', light: '#a7f3d0', mid: '#059669', dark: '#064e3b' }
        : { glow: '#a855f7', light: '#f3e8ff', mid: '#9333ea', dark: '#4c1d95' };

  return (
    <svg viewBox="0 0 28 28" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <rect x="10" y="3" width="8" height="22" fill="#0f0a1e" />
      <rect x="6" y="7" width="16" height="14" fill="#0f0a1e" />
      <rect x="11" y="4" width="6" height="20" fill={palette.mid} />
      <rect x="7" y="8" width="14" height="12" fill={palette.mid} />
      <rect x="11" y="4" width="6" height="4" fill={palette.light} />
      <rect x="8" y="8" width="5" height="6" fill={palette.light} opacity="0.85" />
      <rect x="15" y="14" width="6" height="6" fill={palette.dark} />
      <rect x="11" y="19" width="6" height="4" fill={palette.dark} />
      <rect x="11" y="11" width="6" height="6" fill={palette.glow} />
      <rect x="12" y="11" width="3" height="3" fill="#ffffff" opacity="0.85" />
    </svg>
  );
}

function MaskRitualAltar({ mask, evoLevel = 1, isDevouring = false }) {
  const isReleased = evoLevel >= 10;
  const isFullHollow = evoLevel >= 15;
  const isResurreccion = evoLevel >= 20;

  return (
    <div className="relative w-full flex flex-col items-center justify-center py-1 select-none">
      <div className="relative w-full max-w-[300px] aspect-[1.25/1] flex items-center justify-center">
        {/* Background 16-Bit Stone Ritual Altar + Purple Spiritual Flames + Left Arrow SVG */}
        <svg
          viewBox="0 0 300 240"
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="ritualVortexGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isResurreccion ? '#fde047' : '#e879f9'} stopOpacity="0.62" />
              <stop offset="48%" stopColor="#9333ea" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#141024" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="pedestalStone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="60%" stopColor="#31294a" />
              <stop offset="100%" stopColor="#1a142d" />
            </linearGradient>
          </defs>

          {/* Curved Energy Arrow from Left Current Mask Card -> Center of Floating Mask */}
          <g className="hidden lg:inline">
            <path
              d="M -12 145 L 26 145 Q 38 145 38 132 L 38 108 Q 38 96 52 96 L 76 96"
              fill="none"
              stroke="#c084fc"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.72"
            />
            <path
              d="M -12 145 L 26 145 Q 38 145 38 132 L 38 108 Q 38 96 52 96 L 76 96"
              fill="none"
              stroke="#fae8ff"
              strokeWidth="2"
              strokeLinecap="round"
              className="soul-pipe-flow"
            />
            <polygon points="73,89 86,96 73,103" fill="#e9d5ff" />
          </g>

          {/* Ambient Violet Vortex Backlight Centered Behind Mask */}
          <circle cx="150" cy="96" r={isDevouring ? 86 : 74} fill="url(#ritualVortexGlow)" />

          {/* Floor Magic Ritual Circle */}
          <ellipse cx="150" cy="196" rx="116" ry="28" fill="#1b1233" stroke="#7e22ce" strokeWidth="1.5" opacity="0.85" />
          <ellipse cx="150" cy="196" rx="95" ry="21" fill="none" stroke="#c084fc" strokeWidth="1" strokeDasharray="8 6" opacity="0.65" />

          {/* Stepped 16-bit Stone Pedestal */}
          <ellipse cx="150" cy="188" rx="74" ry="17" fill="#292142" stroke="#5b4a7e" strokeWidth="1.5" />
          <ellipse cx="150" cy="178" rx="64" ry="15" fill="url(#pedestalStone)" stroke="#7c68a6" strokeWidth="1.5" />
          <path d="M 96 156 L 204 156 L 210 176 Q 150 190 90 176 Z" fill="#2c2447" stroke="#5b4a7e" strokeWidth="1.3" />
          {/* Pedestal side Soul Reaper rune inlays */}
          <rect x="108" y="164" width="6" height="6" fill="#a855f7" opacity="0.55" shapeRendering="crispEdges" />
          <rect x="186" y="164" width="6" height="6" fill="#a855f7" opacity="0.55" shapeRendering="crispEdges" />
          <ellipse cx="150" cy="156" rx="54" ry="13" fill="#3a2f5c" stroke="#FACC15" strokeWidth="1.4" />
          <ellipse cx="150" cy="156" rx="42" ry="9" fill="#6b21a8" opacity="0.78" />
          <ellipse cx="150" cy="156" rx="28" ry="6" fill="#f0abfc" opacity={isDevouring ? '0.96' : '0.76'} />

          {/* Rising 16-bit Pixel Purple Spiritual Flames from Pedestal Basin */}
          <g shapeRendering="crispEdges">
            <g className="soul-flame-outer" opacity="0.86">
              <rect x="122" y="144" width="56" height="12" fill="#9333ea" />
              <rect x="128" y="134" width="44" height="10" fill="#a855f7" />
              <rect x="134" y="124" width="12" height="10" fill="#a855f7" />
              <rect x="154" y="122" width="12" height="12" fill="#a855f7" />
              <rect x="144" y="114" width="12" height="20" fill="#c084fc" />
              <rect x="148" y="106" width="4" height="8" fill="#c084fc" />
            </g>
            <g className="soul-flame-mid" opacity="0.92">
              <rect x="132" y="146" width="36" height="10" fill="#d946ef" />
              <rect x="138" y="136" width="24" height="10" fill="#e879f9" />
              <rect x="144" y="126" width="12" height="10" fill="#f0abfc" />
              <rect x="148" y="118" width="4" height="8" fill="#f5d0fe" />
            </g>
            <g className="soul-flame-core">
              <rect x="140" y="148" width="20" height="8" fill="#fdf4ff" />
              <rect x="145" y="138" width="10" height="10" fill="#ffffff" />
            </g>
            {/* Rising Pixel Soul Embers */}
            <rect x="118" y="126" width="3" height="3" fill="#e879f9" className="soul-ember-1" />
            <rect x="178" y="124" width="3" height="3" fill="#fde047" className="soul-ember-2" />
            <rect x="132" y="112" width="3" height="3" fill="#f5d0fe" className="soul-ember-3" />
            <rect x="166" y="110" width="3" height="3" fill="#c084fc" className="soul-ember-1" />
          </g>

          {/* Front Glowing Altar Shield Crystal */}
          <path d="M 140 162 L 160 162 L 158 184 L 150 190 L 142 184 Z" fill="#1e1736" stroke="#FACC15" strokeWidth="1.3" />
          <polygon points="150,166 155,175 150,184 145,175" fill="#e879f9" />
        </svg>

        {/* Floating Target Mask + Concentric Orbiting Portal Effects */}
        <div
          className={`absolute left-1/2 top-[40%] -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center ${
            isDevouring ? 'scale-110' : ''
          } transition-transform duration-300`}
        >
          {/* Outer Rotating Portal Ring (Concentric Around Mask) */}
          <svg
            viewBox="0 0 160 160"
            className="w-36 h-36 sm:w-40 sm:h-40 mask-vortex-spin overflow-visible"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r="62"
              fill="none"
              stroke={isResurreccion ? '#facc15' : '#c084fc'}
              strokeWidth="2.4"
              strokeDasharray="24 10 12 8"
              opacity="0.78"
            />
            <path
              d="M 80 12 A 68 68 0 0 1 142 54"
              fill="none"
              stroke={isResurreccion ? '#fde047' : '#e879f9'}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M 80 148 A 68 68 0 0 1 18 106"
              fill="none"
              stroke={isResurreccion ? '#fde047' : '#e879f9'}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.55"
            />
            <circle cx="80" cy="18" r="2.8" fill="#fae8ff" />
            <circle cx="142" cy="80" r="2.5" fill="#c084fc" />
            <circle cx="18" cy="80" r="2.5" fill="#c084fc" />
            <circle cx="80" cy="142" r="2.8" fill="#e879f9" />
          </svg>

          {/* Inner Counter-Rotating Rune Ring & Floating Soul Sparks */}
          <svg
            viewBox="0 0 160 160"
            className="absolute inset-0 w-36 h-36 sm:w-40 sm:h-40 mask-vortex-spin-reverse overflow-visible"
            aria-hidden="true"
          >
            <circle
              cx="80"
              cy="80"
              r="48"
              fill="none"
              stroke={isFullHollow ? '#fde047' : '#e879f9'}
              strokeWidth="2"
              strokeDasharray="16 12"
              opacity="0.88"
            />
            <circle cx="38" cy="54" r="2.2" fill="#f0abfc" />
            <circle cx="122" cy="54" r="2.2" fill="#fde047" />
            <circle cx="42" cy="112" r="2" fill="#c084fc" />
            <circle cx="118" cy="112" r="2" fill="#fae8ff" />
          </svg>

          {/* Centered Floating Mask */}
          <div
            className={`absolute inset-0 flex items-center justify-center ${
              isDevouring ? '' : 'mask-hover-float'
            }`}
          >
            <div
              className="relative flex items-center justify-center rounded-full p-2"
              style={{
                boxShadow: isResurreccion
                  ? '0 0 32px rgba(250, 204, 21, 0.72), 0 0 18px rgba(192, 132, 252, 0.75)'
                  : isReleased
                    ? '0 0 26px rgba(192, 132, 252, 0.8)'
                    : '0 0 18px rgba(168, 85, 247, 0.5)',
              }}
            >
              {mask ? <MaskIcon mask={mask} sizeClass="w-20 h-20 sm:w-22 sm:h-22" /> : null}
            </div>
          </div>

          {isReleased && (
            <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-[3px] border border-[#FACC15]/75 bg-[#141024]/95 text-[10px] font-black text-[#FACC15] tracking-wide whitespace-nowrap">
              {isResurreccion ? '✦ ร่างสมบูรณ์ Lv.20' : isFullHollow ? '✦ กลืนกินสมบูรณ์' : '✦ ออร่าปลดปล่อย'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function HollowMaskEvolutionPanel({
  tokens = 0,
  setTokens,
  resources = {},
  setResources,
  allUnits = [],
  setAllUnits,
  masks = [],
  setMasks,
  selectedMaskId,
  onSelectMaskId,
}) {
  const [coreCounts, setCoreCounts] = useState({ white: 0, purple: 0, gold: 0 });
  const [activeSocketIdx, setActiveSocketIdx] = useState(null);
  const [maskQuery, setMaskQuery] = useState('');
  const [maskFilter, setMaskFilter] = useState('all'); // 'all' | 'equipped'
  const [isDevouring, setIsDevouring] = useState(false);
  const [notice, setNotice] = useState(null);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const enrichedMasks = useMemo(() => masks.map(enrichMaskStats), [masks]);

  const activeMask = useMemo(
    () =>
      enrichedMasks.find((m) => getMaskKey(m) === selectedMaskId) ||
      enrichedMasks.find((m) => m.equippedTo) ||
      enrichedMasks[0] ||
      null,
    [enrichedMasks, selectedMaskId]
  );

  const activeMaskKey = getMaskKey(activeMask);
  const stats = useMemo(() => getMaskEvolutionStats(activeMask || {}), [activeMask]);
  const preview = useMemo(
    () => previewMaskDevour(activeMask || {}, coreCounts),
    [activeMask, coreCounts]
  );

  const unitOwnerMap = useMemo(() => {
    const map = new Map();
    for (const u of allUnits) {
      map.set(u.instanceId || u.id, u.name);
    }
    return map;
  }, [allUnits]);

  const filteredMasks = useMemo(() => {
    const q = maskQuery.trim().toLowerCase();
    return enrichedMasks.filter((m) => {
      if (maskFilter === 'equipped' && !m.equippedTo) return false;
      if (!q) return true;
      return (
        (m.name || '').toLowerCase().includes(q) ||
        (m.ownerName || '').toLowerCase().includes(q) ||
        (m.ownerSquad || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedMasks, maskFilter, maskQuery]);

  const isMaxLevel = stats.level >= MASK_MAX_EVOLUTION_LEVEL;
  const hasEnoughSoul = tokens >= preview.totalSoulCost;
  const canDevour =
    Boolean(activeMask) &&
    !isMaxLevel &&
    !isDevouring &&
    preview.totalCores > 0 &&
    preview.gainExp > 0 &&
    hasEnoughSoul;

  const currentExpPct = isMaxLevel
    ? 100
    : stats.nextExp > 0
      ? Math.min(100, Math.round((stats.exp / stats.nextExp) * 100))
      : 0;
  const previewExpBarPct = isMaxLevel
    ? 100
    : stats.nextExp > 0
      ? Math.min(100, Math.round(((stats.exp + preview.gainExp) / stats.nextExp) * 100))
      : 0;

  const handleAdjustCore = (coreId, delta, maxAvailable) => {
    if (isMaxLevel) return;
    setCoreCounts((prev) => {
      const nextVal = Math.max(0, Math.min(maxAvailable, (prev[coreId] || 0) + delta));
      return { ...prev, [coreId]: nextVal };
    });
  };

  const handleSetCoreCount = (coreId, count) => {
    if (isMaxLevel) return;
    setCoreCounts((prev) => ({ ...prev, [coreId]: Math.max(0, count) }));
  };

  const handleSelectMask = (key) => {
    onSelectMaskId?.(key);
    setCoreCounts({ white: 0, purple: 0, gold: 0 });
    setActiveSocketIdx(null);
    setNotice(null);
  };

  const syncUpdatedMaskToState = (updatedMask) => {
    const key = getMaskKey(updatedMask);
    setMasks((prev) => prev.map((m) => (getMaskKey(m) === key ? updatedMask : m)));
    if (setAllUnits) {
      setAllUnits((prev) =>
        prev.map((u) =>
          u.equippedMaskId === key || getMaskKey(u.equippedMask) === key
            ? { ...u, equippedMask: updatedMask }
            : u
        )
      );
    }
  };

  const handleDevourEvolution = () => {
    if (!activeMask || isDevouring) return;
    const res = devourMaskSouls(activeMask, coreCounts, resources, tokens);
    if (!res.success) {
      setNotice({ ok: false, text: res.error });
      return;
    }

    setTokens(res.remainingSoul);
    if (setResources) {
      setResources((prev) => {
        const next = { ...prev };
        for (const [k, used] of Object.entries(res.consumedResources)) {
          if (used > 0) {
            next[k] = Math.max(0, (next[k] || 0) - used);
          }
        }
        return next;
      });
    }

    setIsDevouring(true);
    setNotice(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      syncUpdatedMaskToState(res.updatedMask);
      setCoreCounts({ white: 0, purple: 0, gold: 0 });
      setIsDevouring(false);

      const milestoneNote =
        res.unlockedMilestones?.length > 0
          ? ` · ปลดล็อก [${res.unlockedMilestones.map((m) => m.titleTh).join(', ')}]`
          : '';

      setNotice({
        ok: true,
        text: res.preview.leveledUp
          ? `วิวัฒนาการสำเร็จ 100%! ${activeMask.name} เลื่อนสู่ Lv.${res.preview.endLevel}/20 (+${res.preview.gainExp.toLocaleString()} EXP)${milestoneNote}`
          : `กลืนกินวิญญาณสำเร็จ 100%! ${activeMask.name} ได้รับ +${res.preview.gainExp.toLocaleString()} EXP`,
      });
    }, 450);
  };

  const handleEquipJewelToSocket = (socketIdx, jewelId) => {
    if (!activeMask) return;
    const currentSocket = stats.sockets[socketIdx];
    if (!currentSocket?.unlocked) return;

    const jewelMeta = jewelId ? MASK_SPIRIT_JEWELS.find((j) => j.id === jewelId) || null : null;
    const nextJewels = [0, 1, 2].map((i) =>
      i === socketIdx ? (jewelMeta ? jewelMeta.id : null) : stats.sockets[i]?.jewel?.id || null
    );
    const nextSockets = [0, 1, 2].map((i) =>
      i === socketIdx ? jewelMeta : stats.sockets[i]?.jewel || null
    );

    const updatedMask = { ...activeMask, jewels: nextJewels, sockets: nextSockets };
    syncUpdatedMaskToState(updatedMask);
    setActiveSocketIdx(null);

    setNotice({
      ok: true,
      text: jewelMeta
        ? `ติดตั้ง ${jewelMeta.name} (${jewelMeta.effectShort}) ลงในช่องที่ ${socketIdx + 1} สำเร็จ`
        : `ถอดอัญมณีออกจากช่องที่ ${socketIdx + 1} แล้ว`,
    });
  };

  const handleRepairActiveMask = () => {
    if (!activeMask) return;
    if (tokens < 25) {
      setNotice({ ok: false, text: 'ต้องการ 25 $SOUL เพื่อซ่อมความทนทานหน้ากาก' });
      return;
    }
    setTokens((t) => t - 25);
    syncUpdatedMaskToState({ ...activeMask, durability: 100, cooldownUntil: 0 });
    setNotice({ ok: true, text: `ซ่อม ${activeMask.name} กลับสู่ความทนทาน 100/100 สำเร็จ` });
  };

  return (
    <div className="space-y-3.5 text-slate-100">
      {/* Inline Status Feedback */}
      {notice && (
        <div
          className={`px-3 py-2 border text-xs font-bold flex items-center justify-between gap-2 rounded-[4px] ${
            notice.ok
              ? 'bg-emerald-950/75 border-emerald-400 text-emerald-200'
              : 'bg-rose-950/75 border-rose-400 text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-200 hover:text-white cursor-pointer text-xs font-pixel"
          >
            ✕
          </button>
        </div>
      )}

      {/* ==================== 3-COLUMN MASK EVOLUTION STAGE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.16fr_1fr] gap-3.5 items-stretch">
        {/* ==================== COLUMN 1: CURRENT MASK ==================== */}
        <div className="flex flex-col gap-2">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 text-sm sm:text-base font-black text-[#FACC15]">
              <span className="h-[1px] w-6 bg-[#FACC15]/45" />
              <span>หน้ากากปัจจุบัน</span>
              <span className="h-[1px] w-6 bg-[#FACC15]/45" />
            </div>
            <div className="text-[11px] text-purple-200/80">(Current Mask)</div>
          </div>

          <div className="mask-evo-card rounded-[6px] p-3.5 flex-1 flex flex-col justify-between gap-3">
            {activeMask ? (
              <>
                {/* Top Golden-Framed Mask Avatar Slot + Purple Spirit Wisps */}
                <div className="flex flex-col items-center text-center pt-1">
                  <div className="relative flex items-center justify-center w-28 h-28 rounded-[4px] border-2 border-[#FACC15] bg-[#141024] shadow-[inset_0_0_18px_rgba(147,51,234,0.38),0_0_14px_rgba(250,204,21,0.22)]">
                    <span className="absolute top-0.5 left-0.5 w-1.5 h-1.5 bg-[#FACC15]" />
                    <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-[#FACC15]" />
                    <span className="absolute bottom-0.5 left-0.5 w-1.5 h-1.5 bg-[#FACC15]" />
                    <span className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 bg-[#FACC15]" />
                    <div
                      className="absolute inset-2 rounded-full pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(192,132,252,0.34) 0%, rgba(124,58,237,0.12) 65%, transparent 78%)',
                      }}
                    />
                    <div className="relative z-10 soul-flame-mid">
                      <MaskIcon mask={activeMask} sizeClass="w-20 h-20" />
                    </div>
                  </div>

                  <div className="text-base sm:text-lg font-black text-white leading-tight mt-2">
                    {activeMask.name}
                  </div>
                  <div className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-[#FACC15]">
                    <User className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                    <span>ของ: {activeMask.ownerName}</span>
                    {activeMask.durability < 100 && (
                      <button
                        type="button"
                        onClick={handleRepairActiveMask}
                        className="ml-1 px-1.5 py-0.5 rounded bg-emerald-900/70 border border-emerald-400/60 text-[10px] text-emerald-200 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        <span>ซ่อม 25</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Level & EXP Bar */}
                <div className="space-y-1.5 pt-1 border-t border-purple-400/25">
                  <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                    <span className="text-white">
                      Lv. <span className="text-[#FACC15]">{stats.level}</span> / {MASK_MAX_EVOLUTION_LEVEL}
                      {preview.leveledUp && (
                        <span className="ml-1.5 text-emerald-400">→ Lv.{preview.endLevel}</span>
                      )}
                    </span>
                    <span className="text-purple-200">
                      {isMaxLevel ? 'EXP: MAX' : `EXP: ${stats.exp.toLocaleString()} / ${stats.nextExp.toLocaleString()}`}
                    </span>
                  </div>

                  <div className="relative h-3 w-full rounded-[3px] border border-purple-300/45 bg-[#141024] p-[1.5px] overflow-hidden">
                    {preview.gainExp > 0 && !isMaxLevel && (
                      <div
                        className="absolute inset-y-[1.5px] left-[1.5px] rounded-[2px] bg-[#FACC15]/55 transition-[width] duration-200"
                        style={{ width: `calc(${previewExpBarPct}% - 3px)` }}
                      />
                    )}
                    <div
                      className="relative h-full rounded-[2px] bg-gradient-to-r from-violet-500 via-fuchsia-400 to-pink-300 transition-[width] duration-300"
                      style={{ width: `${currentExpPct}%` }}
                    />
                  </div>
                </div>

                {/* Stat Breakdown List */}
                <div className="space-y-1.5 text-xs tabular-nums pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-200 font-bold">
                      <Heart className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      <span>พลังชีวิต (HP):</span>
                    </span>
                    <span className="font-black text-white">
                      +{stats.hpBonus}
                      {preview.leveledUp && (
                        <span className="text-emerald-400 ml-1">→ +{preview.endStats.hpBonus}</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-200 font-bold">
                      <Shield className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      <span>พลังป้องกัน (DEF):</span>
                    </span>
                    <span className="font-black text-white">
                      +{stats.defBonus}
                      {preview.leveledUp && (
                        <span className="text-emerald-400 ml-1">→ +{preview.endStats.defBonus}</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-200 font-bold">
                      <Flame className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      <span>แรงดันวิญญาณ (Reiatsu):</span>
                    </span>
                    <span className="font-black text-white">
                      +{stats.reiatsuBonus}
                      {preview.leveledUp && (
                        <span className="text-emerald-400 ml-1">→ +{preview.endStats.reiatsuBonus}</span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-200 font-bold">
                      <Shield className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      <span>ต้านทานธาตุวิถีมาร:</span>
                    </span>
                    <span className="font-black text-white">
                      +{stats.kidoResPct}%
                      {preview.leveledUp && (
                        <span className="text-emerald-400 ml-1">→ +{preview.endStats.kidoResPct}%</span>
                      )}
                    </span>
                  </div>

                  {(stats.critRateBonus > 0 || stats.hpRegenPct > 0 || stats.kidoDmgPct > 0) && (
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-purple-400/20">
                      {stats.critRateBonus > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-400/50 text-[10px] font-bold text-rose-200">
                          Crit +{stats.critRateBonus}%
                        </span>
                      )}
                      {stats.hpRegenPct > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-400/50 text-[10px] font-bold text-emerald-200">
                          ฟื้นฟู +{stats.hpRegenPct}% HP
                        </span>
                      )}
                      {stats.kidoDmgPct > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-950/60 border border-purple-400/50 text-[10px] font-bold text-purple-200">
                          วิถีมาร +{stats.kidoDmgPct}%
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Next Milestone Unlock Alert */}
                <div className="rounded-[4px] border border-[#FACC15]/45 bg-[#141024]/90 p-2.5 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                  <div className="text-[11px] leading-snug text-[#FACC15] font-bold">
                    {stats.nextMilestone ? (
                      <>
                        เมื่อถึง Lv.{stats.nextMilestone.level}: {stats.nextMilestone.fullDesc}
                      </>
                    ) : (
                      <span>
                        ปลดล็อกขั้นวิวัฒนาการทั้งหมดครบถ้วนแล้ว (ร่างสมบูรณ์ Lv.20)
                      </span>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">ไม่พบหน้ากากในคลัง</div>
            )}
          </div>
        </div>

        {/* ==================== COLUMN 2: RITUAL ALTAR, MILESTONES & SPIRIT SOCKETS ==================== */}
        <div className="flex flex-col justify-between gap-2.5">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 text-sm sm:text-base font-black text-[#FACC15]">
              <span className="h-[1px] w-6 bg-[#FACC15]/45" />
              <span>วิวัฒนาการหน้ากาก</span>
              <span className="h-[1px] w-6 bg-[#FACC15]/45" />
            </div>
            <div className="text-[11px] text-purple-200/80">(Mask Evolution &amp; Devour)</div>
          </div>

          {/* Center Ritual Pedestal */}
          <MaskRitualAltar
            mask={activeMask}
            evoLevel={stats.level}
            isDevouring={isDevouring}
          />

          {/* 4-Stage Milestone Progression Path */}
          <div className="relative px-1 pt-1">
            <div className="grid grid-cols-4 gap-1.5 text-center relative">
              {MASK_EVOLUTION_MILESTONES.map((ms, idx) => {
                const reached = stats.level >= ms.level;
                const isNext = stats.nextMilestone?.level === ms.level;
                return (
                  <div key={ms.level} className="relative flex flex-col items-center">
                    {idx < MASK_EVOLUTION_MILESTONES.length - 1 && (
                      <span
                        className={`hidden sm:block absolute top-2.5 -right-2 text-xs font-black ${
                          reached ? 'text-[#FACC15]' : 'text-purple-400/60'
                        }`}
                        aria-hidden="true"
                      >
                        →
                      </span>
                    )}
                    <div
                      className={`text-xs font-black tabular-nums ${
                        reached
                          ? 'text-[#FACC15]'
                          : isNext
                            ? 'text-amber-200'
                            : 'text-slate-300'
                      }`}
                    >
                      Lv.{ms.level}
                    </div>
                    <div
                      className={`text-[10px] font-bold leading-tight ${
                        reached ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {ms.code}
                    </div>
                    <div className="text-[9px] text-purple-200/90 leading-tight mt-0.5">
                      ({ms.titleTh})
                    </div>
                    <div className="mt-1 flex items-center justify-center h-3.5">
                      {reached ? (
                        <Star className="w-3.5 h-3.5 text-[#FACC15] fill-[#FACC15]" />
                      ) : isNext ? (
                        <span className="text-[11px] font-black text-[#FACC15]">▲</span>
                      ) : (
                        <Star className="w-3 h-3 text-slate-500" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Spirit Jewel Sockets Box */}
          <div className="mask-evo-subcard rounded-[6px] p-3 space-y-2.5">
            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-black text-slate-100">
              <span className="h-[1px] w-6 bg-purple-400/50" />
              <span>ช่องอัญมณีวิญญาณ</span>
              <span className="h-[1px] w-6 bg-purple-400/50" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {stats.sockets.map((socket) => {
                const isSelectedSocket = activeSocketIdx === socket.index;
                return (
                  <button
                    key={socket.index}
                    type="button"
                    disabled={!socket.unlocked}
                    onClick={() =>
                      setActiveSocketIdx(isSelectedSocket ? null : socket.index)
                    }
                    className={`rounded-[5px] p-2 flex flex-col items-center justify-center text-center gap-1 min-h-[86px] border transition ${
                      !socket.unlocked
                        ? 'bg-[#141024]/75 border-slate-700/80 opacity-65 cursor-not-allowed'
                        : isSelectedSocket
                          ? 'bg-[#2c224d] border-[#FACC15] ring-2 ring-[#FACC15]/40 cursor-pointer'
                          : 'bg-[#191330] border-purple-400/55 hover:border-[#FACC15] cursor-pointer'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-[4px] border border-purple-300/35 bg-[#141024] flex items-center justify-center">
                      {!socket.unlocked ? (
                        <Lock className="w-4 h-4 text-slate-400" />
                      ) : socket.jewel ? (
                        <SpiritJewelIcon jewelId={socket.jewel.id} className="w-8 h-8" />
                      ) : (
                        <Plus className="w-4 h-4 text-[#FACC15]" />
                      )}
                    </div>

                    {!socket.unlocked ? (
                      <>
                        <span className="text-[11px] font-bold text-slate-300">ล็อค</span>
                        <span className="text-[9px] text-slate-400 leading-tight">
                          [ปลดล็อกที่ Lv.{socket.unlockLevel}]
                        </span>
                      </>
                    ) : socket.jewel ? (
                      <>
                        <span className="text-[11px] font-black text-white leading-tight truncate max-w-full">
                          {socket.jewel.name}
                        </span>
                        <span className="text-[10px] font-bold text-[#FACC15] leading-tight">
                          [{socket.jewel.effectShort}]
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[11px] font-bold text-amber-200">ช่องว่าง</span>
                        <span className="text-[9px] text-purple-200 leading-tight">
                          [กดใส่อัญมณี]
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Inline Jewel Picker when an unlocked socket is clicked */}
            {activeSocketIdx !== null && stats.sockets[activeSocketIdx]?.unlocked && (
              <div className="rounded-[4px] border border-[#FACC15]/60 bg-[#141024] p-2 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#FACC15]">
                    เลือกอัญมณีสำหรับช่องที่ {activeSocketIdx + 1}
                  </span>
                  {stats.sockets[activeSocketIdx].jewel && (
                    <button
                      type="button"
                      onClick={() => handleEquipJewelToSocket(activeSocketIdx, null)}
                      className="text-rose-300 hover:text-rose-200 cursor-pointer underline"
                    >
                      ถอดอัญมณีออก
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {MASK_SPIRIT_JEWELS.map((jewel) => {
                    const isCurrent = stats.sockets[activeSocketIdx]?.jewel?.id === jewel.id;
                    return (
                      <button
                        key={jewel.id}
                        type="button"
                        onClick={() => handleEquipJewelToSocket(activeSocketIdx, jewel.id)}
                        className={`p-1.5 rounded-[4px] border text-left flex items-center gap-1.5 cursor-pointer ${
                          isCurrent
                            ? 'bg-[#2c224d] border-[#FACC15]'
                            : 'bg-[#231D3B] border-purple-400/40 hover:border-[#FACC15]'
                        }`}
                      >
                        <SpiritJewelIcon jewelId={jewel.id} className="w-6 h-6 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] font-black text-white truncate">
                            {jewel.name}
                          </div>
                          <div className="text-[9px] font-bold text-[#FACC15] truncate">
                            {jewel.effectShort}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ==================== COLUMN 3: SOUL CORE MATERIALS & CTA ==================== */}
        <div className="flex flex-col gap-2">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 text-sm sm:text-base font-black text-[#FACC15]">
              <span className="h-[1px] w-6 bg-[#FACC15]/45" />
              <span>แกนวิญญาณที่ใช้</span>
              <span className="h-[1px] w-6 bg-[#FACC15]/45" />
            </div>
            <div className="text-[11px] text-purple-200/80">(Soul Core Materials)</div>
          </div>

          <div className="mask-evo-card rounded-[6px] p-3 flex-1 flex flex-col justify-between gap-2.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-white">วัตถุดิบกลืนกินวิญญาณ</span>
                {preview.totalCores > 0 && (
                  <button
                    type="button"
                    onClick={() => setCoreCounts({ white: 0, purple: 0, gold: 0 })}
                    className="text-[11px] text-purple-300 hover:text-white cursor-pointer underline"
                  >
                    ล้างจำนวน
                  </button>
                )}
              </div>

              {MASK_SOUL_CORES.map((core) => {
                const owned = Math.max(0, Math.floor(Number(resources[core.resourceKey]) || 0));
                const qty = Math.max(0, Math.min(owned, coreCounts[core.id] || 0));
                const isSelected = qty > 0;

                return (
                  <div
                    key={core.id}
                    className={`rounded-[5px] border p-2.5 transition ${
                      isSelected
                        ? 'bg-[#2a2248] border-[#FACC15]'
                        : 'bg-[#191330] border-purple-400/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 shrink-0 rounded-[4px] border border-purple-300/35 bg-[#141024] flex items-center justify-center">
                        <SoulCoreTierIcon tierId={core.id} className="w-9 h-9" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-white truncate">
                            {core.name} ({core.tierLabel})
                          </span>
                          {isSelected && <span className="text-xs font-black text-[#FACC15]">✓</span>}
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-1 tabular-nums">
                          <span className="text-xs font-bold text-slate-200">
                            ใช้ <span className={isSelected ? 'text-[#FACC15]' : 'text-white'}>{qty}</span> / {owned}
                          </span>
                          <span className="text-xs font-black text-emerald-300">
                            +{core.expPerUnit.toLocaleString()} EXP
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity Stepper Controls */}
                    <div className="mt-2 pt-1.5 border-t border-purple-400/20 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-purple-200 tabular-nums">
                        ค่าธรรมเนียม {core.soulCostPerUnit} $SOUL / ชิ้น
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={qty <= 0 || isMaxLevel}
                          onClick={() => handleAdjustCore(core.id, -1, owned)}
                          aria-label={`ลด ${core.name}`}
                          className="w-6 h-6 rounded-[3px] border border-purple-300/45 bg-[#141024] text-white flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-black text-[#FACC15] tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          disabled={qty >= owned || isMaxLevel}
                          onClick={() => handleAdjustCore(core.id, 1, owned)}
                          aria-label={`เพิ่ม ${core.name}`}
                          className="w-6 h-6 rounded-[3px] border border-purple-300/45 bg-[#141024] text-white flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={owned <= 0 || qty === owned || isMaxLevel}
                          onClick={() => handleSetCoreCount(core.id, owned)}
                          className="px-1.5 h-6 rounded-[3px] border border-[#FACC15]/55 bg-[#141024] text-[10px] font-black text-[#FACC15] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          MAX
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* EXP Preview Progress Strip */}
            <div className="space-y-1.5 pt-1 border-t border-purple-400/25">
              <div className="flex items-center justify-between gap-2 text-xs font-black tabular-nums">
                <span className="text-[#FACC15]">EXP +{preview.gainExp.toLocaleString()}</span>
                <span className="text-purple-200 text-[11px]">
                  {isMaxLevel
                    ? 'ระดับสูงสุด Lv.20'
                    : preview.leveledUp
                      ? `(จะถึง Lv.${preview.endLevel} · สำเร็จ 100%)`
                      : '(สำเร็จ 100%)'}
                </span>
              </div>

              <div className="h-3 w-full rounded-[3px] border border-purple-300/45 bg-[#141024] p-[1.5px] overflow-hidden">
                <div
                  className="h-full rounded-[2px] bg-gradient-to-r from-violet-500 via-fuchsia-400 to-[#FACC15] transition-[width] duration-300"
                  style={{ width: `${preview.gainExp > 0 ? previewExpBarPct : currentExpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Fee vs Balance Coin Badge & Primary CTA */}
          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-center gap-2 text-xs font-bold tabular-nums flex-wrap">
              <span
                className={`px-2 py-1 rounded-[4px] border bg-[#141024] inline-flex items-center gap-1 ${
                  hasEnoughSoul ? 'border-[#FACC15]/60 text-slate-200' : 'border-rose-400 text-rose-300'
                }`}
              >
                <PixelCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  ค่าธรรมเนียม: <strong className="text-[#FACC15]">{preview.totalSoulCost.toLocaleString()} $SOUL</strong>
                </span>
              </span>
              <span className="text-slate-200 inline-flex items-center gap-1 px-2 py-1 rounded-[4px] border border-purple-400/40 bg-[#141024]">
                <span>มี:</span>
                <PixelCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <strong className="text-white">{tokens.toLocaleString()} $SOUL</strong>
              </span>
            </div>

            <button
              type="button"
              disabled={!canDevour}
              onClick={handleDevourEvolution}
              className="soul-forge-cta w-full py-2.5 px-4 flex flex-col items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <span className="text-sm sm:text-base font-black tracking-wide">
                {isMaxLevel
                  ? 'วิวัฒนาการถึงระดับสูงสุด (Lv.20) แล้ว'
                  : isDevouring
                    ? 'กำลังกลืนกินวิญญาณ...'
                    : 'กลืนกินวิญญาณวิวัฒนาการ'}
              </span>
              <span className="text-[11px] font-bold text-amber-950/90 tabular-nums">
                {isMaxLevel
                  ? 'ปลดล็อกทุกขั้นวิวัฒนาการแล้ว'
                  : `รับ EXP +${preview.gainExp.toLocaleString()} | สำเร็จ 100% ไม่ล้มเหลว`}
              </span>
            </button>

            <div className="text-center text-[11px] font-bold text-emerald-300">
              ✓ การอัปเกรดหน้ากากไม่มีโอกาสล้มเหลว มั่นคง 100%
            </div>
          </div>
        </div>
      </div>

      {/* ==================== MASK SELECTOR DRAWER ==================== */}
      <div className="mask-evo-subcard rounded-[6px] p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-black text-[#FACC15]">
            เลือกหน้ากากประจำตัว ({filteredMasks.length} ชิ้น)
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={maskQuery}
                onChange={(e) => setMaskQuery(e.target.value)}
                placeholder="ค้นหาชื่อหน้ากาก หรือเจ้าของ..."
                className="pl-7 pr-2 py-1 text-xs bg-[#141024] border border-purple-400/50 rounded-[4px] text-white placeholder:text-slate-500 w-48"
              />
            </div>
            <button
              type="button"
              onClick={() => setMaskFilter(maskFilter === 'all' ? 'equipped' : 'all')}
              className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                maskFilter === 'equipped' ? 'pixel-btn-gold' : 'pixel-btn text-slate-200'
              }`}
            >
              {maskFilter === 'equipped' ? 'เฉพาะที่สวมใส่อยู่' : 'ทั้งหมด'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
          {filteredMasks.map((m, idx) => {
            const key = getMaskKey(m);
            const selected = key === activeMaskKey;
            const mStats = getMaskEvolutionStats(m);
            const holderName = m.equippedTo ? unitOwnerMap.get(m.equippedTo) : null;
            return (
              <button
                key={key || `mask_picker_${idx}`}
                type="button"
                onClick={() => handleSelectMask(key)}
                className={`p-2 text-left flex items-center gap-2.5 rounded-[4px] border cursor-pointer transition ${
                  selected
                    ? 'bg-[#2b224b] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.2)]'
                    : 'bg-[#17122b] border-purple-400/35 hover:border-[#FACC15]/70'
                }`}
              >
                <div className="flex flex-col items-center shrink-0">
                  <MaskIcon mask={m} sizeClass="w-9 h-9" />
                  <span className="text-[9px] font-black text-[#FACC15] truncate max-w-[68px] text-center leading-tight mt-0.5">
                    {m.ownerName}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate">
                    {m.name} Lv.{mStats.level}/20
                  </div>
                  <div className="text-[10px] text-emerald-300 font-bold tabular-nums">
                    +{mStats.hpBonus} HP · +{mStats.defBonus} DEF · +{mStats.reiatsuBonus} SP
                  </div>
                  <div className="text-[10px] text-purple-200 truncate">
                    ของ: {m.ownerName}
                    {holderName ? ' · สวมอยู่' : ''}
                  </div>
                </div>
              </button>
            );
          })}
          {filteredMasks.length === 0 && (
            <div className="col-span-full text-xs text-slate-400 text-center py-4">
              ไม่พบหน้ากากที่ตรงกับคำค้นหา
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
