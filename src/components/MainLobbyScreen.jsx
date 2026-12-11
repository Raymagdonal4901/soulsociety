import React, { useState, useEffect } from 'react';
import {
  Menu,
  HelpCircle,
  BookOpen,
  ChevronRight,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { CharacterAvatar, WeaponIcon, MaskIcon } from './CharacterAvatar';
import { EnergyBar } from './EnergyBar';
import { DivisionEmblemIcon } from './DivisionEmblemIcon';
import { AnimatedLobbyBackdrop } from './AnimatedLobbyBackdrop';
import { SakuraPetalsOverlay } from './SakuraPetalsOverlay';
import { SEIREITEI_DIVISIONS } from '../data/seireiteiDivisions';
import { enrichUnitStats, enrichWeaponStats, enrichMaskStats } from '../data/economySchema';
import { canUnitEquipMask } from '../data/masks';
import { getMaskEvolutionStats, getUnitDisplayStats } from '../utils/gameEconomy';
import { MeridianNodesModal } from './MeridianNodesModal';
import { resolveWeaponDisplay } from '../data/weapons';
import { getRarityVisual } from '../data/rarityEffects';
import { BATTLE_BACKDROPS, ZONE_TERRAINS } from '../data/combatSchema';
import seireiteiLobbyBackdrop from '../assets/images/seireitei_lobby_backdrop_1796697510009.jpg';
import {
  PixelCoinIcon,
  PixelTicketIcon,
  PixelShardIcon,
  PixelOreIcon,
  PixelSkullIcon,
  PixelBoltIcon,
  PixelToriiIcon,
  PixelSwordIcon,
  PixelShieldIcon,
  PixelBootIcon,
  PixelTargetIcon,
  PixelHammerIcon,
  PixelPotionIcon,
  PixelScrollIcon,
  PixelShopIcon,
  PixelCompassIcon,
  PixelGiftIcon,
  PixelMailIcon,
  PixelChatIcon,
  PixelGuildIcon,
  PixelMaskIcon,
} from './PixelIcons';

const SERVER_NOTICES = [
  'คุณ Luzian อัญเชิญได้ Vesper Caelum [UR] จากประตูเซ็นไกมง!',
  'คุณ Senkage ตีบวก [เงาซากุระพันเล่ม] สู่ระดับ +10 สำเร็จ!',
  'คุณ Pantera ชนะต่อเนื่อง 10 นัดในลานประลอง 5v5!',
  'กิลด์ตระกูลเซ็นคาเงะ ปราบ [เมโนส กรันเด้] สำเร็จ!',
];

const WORLD_MAP_HOTSPOTS = [
  { zone: 1, x: 12.5, y: 40, w: 15, h: 19 },
  { zone: 2, x: 11.5, y: 79, w: 15, h: 19 },
  { zone: 3, x: 31.5, y: 86, w: 16, h: 19 },
  { zone: 4, x: 33.5, y: 24.5, w: 15, h: 19 },
  { zone: 5, x: 49, y: 55, w: 16, h: 19 },
  { zone: 6, x: 65, y: 85, w: 16, h: 19 },
  { zone: 7, x: 89.5, y: 88.5, w: 15, h: 19 },
  { zone: 8, x: 89, y: 62.5, w: 15, h: 19 },
  { zone: 9, x: 56.5, y: 22.5, w: 16, h: 19 },
  { zone: 10, x: 83, y: 34, w: 17, h: 20 },
];

function SoulSealIcon({ className }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label="ตราวิญญาณ"
      className={className}
    >
      <circle cx="32" cy="32" r="27" stroke="#67e8f9" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="32" cy="32" r="21" stroke="#22d3ee" strokeWidth="1.5" />
      <path d="M32 9v8m0 30v8M9 32h8m30 0h8" stroke="#a5f3fc" strokeWidth="2" strokeLinecap="round" />
      <path
        d="m32 17 6.5 8.5L47 32l-8.5 6.5L32 47l-6.5-8.5L17 32l8.5-6.5L32 17Z"
        fill="#0e7490"
        fillOpacity=".25"
        stroke="#67e8f9"
        strokeWidth="1.5"
      />
      <path d="m32 24 8 8-8 8-8-8 8-8Z" fill="#cffafe" fillOpacity=".2" stroke="#cffafe" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="3" fill="#fef3c7" />
      <circle cx="32" cy="5" r="1.5" fill="#fef3c7" />
      <circle cx="59" cy="32" r="1.5" fill="#fef3c7" />
      <circle cx="32" cy="59" r="1.5" fill="#fef3c7" />
      <circle cx="5" cy="32" r="1.5" fill="#fef3c7" />
    </svg>
  );
}

export function MainLobbyScreen({
  tokens = 650,
  setTokens,
  resources = { soulShard: 80, reishiOre: 45, hollowCore: 8, hellTicket: 3, protectionScroll: 3 },
  setResources,
  allUnits = [],
  setAllUnits,
  weapons = [],
  setWeapons,
  masks = [],
  setMasks,
  squadIds = [],
  setSquadIds,
  squadSlotIds = [null, null, null, null, null],
  setSquadSlotIds,
  energyState,
  energyError,
  energyActionLoading = false,
  onRefillEnergy,
  onStartDailyBossBounty,
  onOpenDivisionModal,
  onStartTurnBasedCombat,
  onOpenCodex,
}) {
  const [tickerIndex, setTickerIndex] = useState(0);
  const [tickerVisible, setTickerVisible] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const [selectedInspectUnitId, setSelectedInspectUnitId] = useState(null);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [selectedSquadSlotIndex, setSelectedSquadSlotIndex] = useState(null);
  const [showBattleModal, setShowBattleModal] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [showMailModal, setShowMailModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [showLuckyBoxModal, setShowLuckyBoxModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [meridianModalUnitId, setMeridianModalUnitId] = useState(null);

  const [animatedUnitId, setAnimatedUnitId] = useState(null);
  const [selectedZone, setSelectedZone] = useState(1);
  const [selectedSubStage, setSelectedSubStage] = useState(1);

  const [luckyPhase, setLuckyPhase] = useState('picking'); // 'picking' | 'opening' | 'revealed'
  const [chosenEnvelopeIdx, setChosenEnvelopeIdx] = useState(null);
  const [luckyRewards, setLuckyRewards] = useState([]);
  const [nowTimestamp, setNowTimestamp] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowTimestamp(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const LUCKY_KEY = 'bleach_lucky_claim_ts';

  const getNextResetTimestamp = () => {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const ictDate = new Date(utc + 7 * 3600000);
    const resetToday = new Date(ictDate);
    resetToday.setHours(7, 0, 0, 0);
    if (ictDate.getTime() < resetToday.getTime()) {
      return resetToday.getTime() - 24 * 3600000;
    }
    return resetToday.getTime();
  };

  const getNextResetDeadline = () => {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const ictDate = new Date(utc + 7 * 3600000);
    const resetToday = new Date(ictDate);
    resetToday.setHours(7, 0, 0, 0);
    if (ictDate.getTime() < resetToday.getTime()) {
      return resetToday.getTime();
    }
    return resetToday.getTime() + 24 * 3600000;
  };

  const isLuckyOnCooldown = () => {
    const val = localStorage.getItem(LUCKY_KEY);
    if (!val) return false;
    return parseInt(val, 10) >= getNextResetTimestamp();
  };

  const formatCooldownTimeLeft = () => {
    const deadline = getNextResetDeadline();
    const diff = Math.max(0, deadline - nowTimestamp);
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePickEnvelope = (idx) => {
    if (isLuckyOnCooldown()) return;
    setChosenEnvelopeIdx(idx);
    setLuckyPhase('opening');

    setTimeout(() => {
      const soulAmt = Math.floor(Math.random() * 150) + 100;
      setTokens((t) => t + soulAmt);

      const roll = Math.random();
      let secReward;
      if (roll < 0.35) {
        const ore = Math.floor(Math.random() * 12) + 8;
        setResources((r) => ({ ...r, reishiOre: (r.reishiOre || 0) + ore }));
        secReward = { name: `แร่เรชิ +${ore}`, icon: 'ore' };
      } else if (roll < 0.7) {
        const shard = Math.floor(Math.random() * 8) + 5;
        setResources((r) => ({ ...r, soulShard: (r.soulShard || 0) + shard }));
        secReward = { name: `เศษวิญญาณ +${shard}`, icon: 'shard' };
      } else if (roll < 0.9) {
        const ticket = Math.random() < 0.25 ? 2 : 1;
        setResources((r) => ({ ...r, hellTicket: (r.hellTicket || 0) + ticket }));
        secReward = { name: `บัตรนรก +${ticket}`, icon: 'ticket' };
      } else {
        setResources((r) => ({ ...r, protectionScroll: (r.protectionScroll || 0) + 1 }));
        secReward = { name: `ยันต์กันแตก +1`, icon: 'scroll' };
      }

      const rewards = [
        { name: `$SOUL +${soulAmt}`, icon: 'soul' },
        secReward,
      ];

      setLuckyRewards(rewards);
      localStorage.setItem(LUCKY_KEY, Date.now().toString());
      setLuckyPhase('revealed');
      setToastMsg(`เปิดซองนำโชคสำเร็จ! ได้รับ 2 ไอเทม`);
    }, 850);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % SERVER_NOTICES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toastMsg) return undefined;
    const t = setTimeout(() => setToastMsg(null), 2800);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const enrichedUnits = allUnits.map(enrichUnitStats);
  const enrichedWeapons = weapons.map(enrichWeaponStats);
  const enrichedMasks = masks.map(enrichMaskStats);
  const selectedInspectUnit = selectedInspectUnitId
    ? enrichedUnits.find((u) => (u.instanceId || u.id) === selectedInspectUnitId) || null
    : null;

  const activeSquadUnits = enrichedUnits.filter(
    (unit) => squadIds.includes(unit.instanceId || unit.id) && !unit.isStaked
  );
  const selectedSlotUnitId = selectedSquadSlotIndex === null
    ? null
    : squadSlotIds[selectedSquadSlotIndex] || null;
  const teamSizeAfterReplacingSlot = Math.max(
    0,
    activeSquadUnits.length - (selectedSlotUnitId && squadIds.includes(selectedSlotUnitId) ? 1 : 0)
  );
  const squadSlotUnits = Array.from({ length: 5 }, (_, index) => {
    const slotId = squadSlotIds[index];
    return slotId == null
      ? null
      : enrichedUnits.find((unit) => (unit.instanceId || unit.id) === slotId && !unit.isStaked) || null;
  });

  const injuredCount = enrichedUnits.filter(
    (u) => u.injured || u.hp < 100 || u.stamina < 100
  ).length;

  const handleCharacterClick = (unit) => {
    const uid = unit.instanceId || unit.id;
    setAnimatedUnitId(uid);
    setTimeout(() => {
      setAnimatedUnitId(null);
      setSelectedInspectUnitId(uid);
    }, 240);
  };

  const closeTeamModal = () => {
    setShowTeamModal(false);
    setSelectedSquadSlotIndex(null);
  };

  const handleTeamUnitClick = (unitId) => {
    if (selectedSquadSlotIndex !== null) {
      if (!squadIds.includes(unitId) && teamSizeAfterReplacingSlot >= 5) return;
      setSquadSlotIds((currentSlots) => {
        const nextSlots = Array.from({ length: 5 }, (_, index) => currentSlots[index] ?? null);
        const previousIndex = nextSlots.indexOf(unitId);
        if (previousIndex !== -1) nextSlots[previousIndex] = null;
        nextSlots[selectedSquadSlotIndex] = unitId;
        return nextSlots;
      });
      setSquadIds((currentIds) => {
        const availableIds = currentIds.filter((id) =>
          enrichedUnits.some((unit) => (unit.instanceId || unit.id) === id && !unit.isStaked)
        );
        const replacementIds = selectedSlotUnitId && selectedSlotUnitId !== unitId
          ? availableIds.filter((id) => id !== selectedSlotUnitId)
          : availableIds;
        if (replacementIds.includes(unitId)) return replacementIds;
        if (replacementIds.length >= 5) return replacementIds;
        return [...replacementIds, unitId];
      });
      closeTeamModal();
      return;
    }

    setSquadIds((currentIds) => {
      const availableIds = currentIds.filter((id) =>
        enrichedUnits.some((unit) => (unit.instanceId || unit.id) === id && !unit.isStaked)
      );
      if (availableIds.includes(unitId)) {
        if (availableIds.length <= 1) return availableIds;
        return availableIds.filter((id) => id !== unitId);
      }
      if (availableIds.length >= 5) return availableIds;
      return [...availableIds, unitId];
    });
  };

  const handleEquipWeaponToUnit = (unit, weapon) => {
    if (!setAllUnits || !setWeapons || !unit) return;
    const uid = unit.instanceId || unit.id;
    const wid = weapon ? (weapon.instanceId || weapon.id) : null;
    const isAlreadyEquipped = wid && (unit.equippedWeaponId === wid || unit.equippedWeapon?.instanceId === wid || unit.equippedWeapon?.id === wid);

    setAllUnits((prev) =>
      prev.map((u) => {
        const curId = u.instanceId || u.id;
        if (curId === uid) {
          if (isAlreadyEquipped || !weapon) {
            return { ...u, equippedWeaponId: null, equippedWeapon: null };
          }
          return { ...u, equippedWeaponId: wid, equippedWeapon: weapon };
        }
        if (wid && (u.equippedWeaponId === wid || u.equippedWeapon?.instanceId === wid || u.equippedWeapon?.id === wid)) {
          return { ...u, equippedWeaponId: null, equippedWeapon: null };
        }
        return u;
      })
    );

    setWeapons((prev) =>
      prev.map((w) => {
        const wKey = w.instanceId || w.id;
        if (wid && wKey === wid) {
          return { ...w, equippedTo: isAlreadyEquipped ? null : uid };
        }
        if (w.equippedTo === uid) {
          return { ...w, equippedTo: null };
        }
        return w;
      })
    );

    if (isAlreadyEquipped || !weapon) {
      setToastMsg(`ถอดอาวุธจาก ${unit.name} แล้ว`);
    } else {
      setToastMsg(`สวม ${resolveWeaponDisplay(weapon).name} ให้ ${unit.name} แล้ว`);
    }
  };

  const handleEquipMaskToUnit = (unit, mask) => {
    if (!setAllUnits || !setMasks || !unit) return;
    if (mask && !canUnitEquipMask(unit)) {
      setToastMsg('อารันคาร์ไม่สามารถสวมหน้ากากฮอลโลว์เสริมได้');
      return;
    }
    if (mask && !canUnitEquipMask(unit, mask)) {
      setToastMsg(`ไม่สามารถใส่หน้ากากของคนอื่นได้! หน้ากากนี้เป็นของ ${mask.ownerName || 'ตัวละครอื่น'}`);
      return;
    }
    const uid = unit.instanceId || unit.id;
    const mid = mask ? (mask.instanceId || mask.id) : null;
    const isAlreadyEquipped = mid && (unit.equippedMaskId === mid || unit.equippedMask?.instanceId === mid || unit.equippedMask?.id === mid);

    setAllUnits((prev) =>
      prev.map((u) => {
        const curId = u.instanceId || u.id;
        if (curId === uid) {
          if (isAlreadyEquipped || !mask) {
            return { ...u, equippedMaskId: null, equippedMask: null };
          }
          return { ...u, equippedMaskId: mid, equippedMask: mask };
        }
        if (mid && (u.equippedMaskId === mid || u.equippedMask?.instanceId === mid || u.equippedMask?.id === mid)) {
          return { ...u, equippedMaskId: null, equippedMask: null };
        }
        return u;
      })
    );

    setMasks((prev) =>
      prev.map((m) => {
        const mKey = m.instanceId || m.id;
        if (mid && mKey === mid) {
          return { ...m, equippedTo: isAlreadyEquipped ? null : uid };
        }
        if (m.equippedTo === uid) {
          return { ...m, equippedTo: null };
        }
        return m;
      })
    );

    if (isAlreadyEquipped || !mask) {
      setToastMsg(`ถอดหน้ากากจาก ${unit.name} แล้ว`);
    } else {
      setToastMsg(`สวม ${mask.name} ให้ ${unit.name} แล้ว`);
    }
  };



  const STAGE_SLOTS = [
    { x: '15%', y: '65%', scale: 1.05, z: 12 },
    { x: '33%', y: '58%', scale: 1.02, z: 10 },
    { x: '50%', y: '68%', scale: 1.22, z: 20 },
    { x: '67%', y: '60%', scale: 1.04, z: 11 },
    { x: '85%', y: '66%', scale: 1.06, z: 13 },
  ];

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#09070f] select-none flex flex-col justify-between">
      {/* BACKGROUND */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-[#1a1636] via-[#2b1f44] to-[#1a1324]">
        <AnimatedLobbyBackdrop
          src={seireiteiLobbyBackdrop}
          fallbackSrc="/maps/seireitei_lobby_backdrop.jpg"
          alt="Seireitei Courtyard"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-indigo-950/25 pointer-events-none" />
      </div>

      <SakuraPetalsOverlay />

      {/* Inline Pixel Toast */}
      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[60] pixel-frame px-4 py-2 text-xs font-bold text-amber-200 flex items-center gap-2 shadow-2xl">
          <PixelCoinIcon className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* ZONE 1: TOP RESOURCE & SYSTEM BAR (Pixel RPG Bar)              */}
      {/* ============================================================== */}
      <header className="relative z-30 w-full px-3 py-1.5 pixel-frame-dark flex items-center justify-between gap-2 text-xs">
        {/* Left Resources */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Hell Ticket */}
          <div className="pixel-slot px-2 py-1 flex items-center gap-1.5 font-pixel tabular-nums">
            <PixelTicketIcon className="w-4 h-4 shrink-0" />
            <span className="font-bold text-rose-200">{resources.hellTicket || 0}</span>
            <button
              type="button"
              onClick={() => onOpenDivisionModal(13)}
              className="w-4 h-4 bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center font-black text-[11px] cursor-pointer"
              title="บัตรผ่านประตูนรก (หน่วย 13)"
            >
              +
            </button>
          </div>

          {/* $SOUL Coin */}
          <div className="pixel-slot px-2 py-1 flex items-center gap-1.5 font-pixel tabular-nums">
            <PixelCoinIcon className="w-4 h-4 shrink-0" />
            <span className="font-bold text-amber-300">{tokens.toLocaleString()}</span>
            <button
              type="button"
              onClick={() => {
                setTokens((t) => t + 200);
                setToastMsg('+200 $SOUL');
              }}
              className="w-4 h-4 bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center font-black text-[11px] cursor-pointer"
              title="รับ $SOUL เพิ่ม"
            >
              +
            </button>
          </div>

          {/* Soul Shard */}
          <div className="pixel-slot px-2 py-1 flex items-center gap-1.5 font-pixel tabular-nums">
            <PixelShardIcon className="w-4 h-4 shrink-0" />
            <span className="font-bold text-cyan-200">{resources.soulShard || 0}</span>
            <button
              type="button"
              onClick={() => onOpenDivisionModal(5)}
              className="w-4 h-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center font-black text-[11px] cursor-pointer"
              title="วิถีมาร (หน่วย 5)"
            >
              +
            </button>
          </div>

          {/* Stamina */}
          <div className="pixel-slot px-2 py-1 flex items-center gap-1.5 font-pixel tabular-nums">
            <PixelBoltIcon className="w-4 h-4 shrink-0" />
            <span className="font-bold text-emerald-200">81/300</span>
            <button
              type="button"
              onClick={() => onOpenDivisionModal(4)}
              className="w-4 h-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center font-black text-[11px] cursor-pointer"
              title="ฟื้นฟูสตามิน่า (หน่วย 4)"
            >
              +
            </button>
          </div>

          {/* Ore & Hollow Core */}
          <div className="hidden lg:flex items-center gap-3 pixel-slot px-2.5 py-1 font-pixel text-[11px] text-slate-200 tabular-nums">
            <span className="flex items-center gap-1">
              <PixelOreIcon className="w-4 h-4" /> {resources.reishiOre || 0}
            </span>
            <span className="flex items-center gap-1">
              <PixelSkullIcon className="w-4 h-4" /> {resources.hollowCore || 0}
            </span>
          </div>
        </div>

        {/* Right System Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowMailModal(true)}
            className="relative pixel-btn p-1.5 cursor-pointer"
            title="กล่องจดหมาย"
          >
            <PixelMailIcon className="w-4 h-4" />
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-600 border border-white rounded-sm text-white text-[10px] font-bold flex items-center justify-center">
              1
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowChatModal(true)}
            className="pixel-btn p-1.5 cursor-pointer"
            title="แชทโลก"
          >
            <PixelChatIcon className="w-4 h-4" />
          </button>



          <button
            type="button"
            onClick={() => onOpenCodex?.('all')}
            className="pixel-btn px-2.5 py-1.5 text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            title="สารานุกรมเซเรเทย์"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline font-bold">สารานุกรม</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="pixel-btn p-1.5 text-amber-300 cursor-pointer"
            title="คู่มือระบบ"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ============================================================== */}
      {/* ZONE 2: TOP-LEFT PROFILE & TOP-RIGHT EVENTS / TICKER           */}
      {/* ============================================================== */}
      <div className="relative z-20 flex items-start justify-between px-3 sm:px-4 pt-3 pointer-events-none">
        {/* Top-Left: Crisp Pixel Player Card */}
        <div className="pointer-events-auto pixel-frame p-2 flex items-center gap-2.5">
          <div className="relative w-12 h-12 pixel-slot overflow-hidden shrink-0 flex items-center justify-center">
            <SoulSealIcon className="w-10 h-10 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
            <div className="absolute bottom-0 inset-x-0 bg-black/90 text-center text-[10px] font-bold text-amber-300 leading-tight">
              LV.11
            </div>
          </div>

          <div className="flex flex-col min-w-[132px] gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white tracking-wide">AchowYz</span>
              <span className="text-[11px] font-bold text-amber-300">CAPTAIN</span>
            </div>

            <div className="pixel-meter h-2.5">
              <div className="h-full bg-emerald-400 w-[42%]" />
            </div>

            <div className="flex items-center gap-1 mt-0.5">
              <button
                type="button"
                onClick={() => onOpenCodex?.('all')}
                className="pixel-btn px-2 py-0.5 text-[10px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                title="สารานุกรมตัวละครและอาวุธ"
              >
                <BookOpen className="w-3 h-3 text-amber-400" />
                <span>สารานุกรม</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenDivisionModal(5)}
                className="pixel-btn px-2 py-0.5 text-[10px] font-bold text-sky-300 flex items-center gap-1 cursor-pointer"
                title="วิถีมาร (หน่วย 5)"
              >
                <PixelScrollIcon className="w-3 h-3" />
                <span>วิถีมาร</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="pixel-btn px-1.5 py-0.5 text-[10px] text-rose-300 cursor-pointer"
                title="คู่มือ"
              >
                <HelpCircle className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Top-Right: Ticker & Pixel Event Tiles */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {tickerVisible && (
            <div className="pixel-slot px-2.5 py-1 flex items-center gap-2 text-[11px] max-w-xs sm:max-w-md">
              <PixelScrollIcon className="w-4 h-4 shrink-0" />
              <span className="truncate text-amber-100 font-medium">
                {SERVER_NOTICES[tickerIndex]}
              </span>
              <button
                type="button"
                onClick={() => setTickerVisible(false)}
                className="text-slate-400 hover:text-white font-pixel text-[10px] cursor-pointer"
              >
                X
              </button>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setShowLuckyBoxModal(true)}
              className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              title="กล่องนำโชค"
            >
              <PixelGiftIcon className="w-6 h-6" />
              <span className="text-[10px] font-bold text-rose-200 leading-none">กล่องโชค</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenDivisionModal(2)}
              className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              title="ภารกิจลับ (หน่วย 2)"
            >
              <PixelScrollIcon className="w-6 h-6" />
              <span className="text-[10px] font-bold text-cyan-200 leading-none">ภารกิจ</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenDivisionModal(8)}
              className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              title="ตลาด P2P (หน่วย 8)"
            >
              <PixelShopIcon className="w-6 h-6" />
              <span className="text-[10px] font-bold text-amber-200 leading-none">ตลาด</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCodex?.('all')}
              className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              title="สารานุกรมทั้งหมด"
            >
              <BookOpen className="w-5 h-5 text-amber-300" />
              <span className="text-[10px] font-bold text-amber-200 leading-none">สารานุกรม</span>
            </button>
          </div>
          <EnergyBar
            energyState={energyState}
            tokens={tokens}
            maskFragments={resources.hollowMaskFragments || 0}
            error={energyError}
            loading={energyActionLoading}
            onRefill={onRefillEnergy}
          />
        </div>
      </div>

      {/* ============================================================== */}
      {/* ZONE 3: 5-CHARACTER SHOWCASE STAGE                             */}
      {/* ============================================================== */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto flex items-center justify-center pointer-events-none">
        {STAGE_SLOTS.map((slot, idx) => {
          const unit = squadSlotUnits[idx];
          const isCenter = idx === 2;
          const isClicked = unit && animatedUnitId === (unit.instanceId || unit.id);
          const rarityVisual = unit ? getRarityVisual(unit.rarity) : null;
          const slotId = unit?.instanceId || unit?.id || `squad-slot-${idx + 1}`;
          return (
            <div
              key={slotId}
              style={{
                position: 'absolute',
                left: slot.x,
                top: slot.y,
                transform: `translate(-50%, -50%) scale(${slot.scale})`,
                zIndex: slot.z,
              }}
              className="pointer-events-none"
            >
              {unit ? (
                <div
                  onClick={() => handleCharacterClick(unit)}
                  className="pointer-events-auto cursor-pointer group relative flex flex-col items-center transition-transform hover:-translate-y-2 select-none"
                >
                  <div className="relative z-10 flex flex-col items-center mb-1 transition-transform group-hover:scale-105">
                    <span className={`rounded-sm px-2 py-0.5 text-[10px] font-black leading-none border ${
                      rarityVisual.isRainbow
                        ? 'ur-rainbow-badge border-white/80 tracking-[0.18em] shadow-[0_0_10px_rgba(244,114,182,0.75)]'
                        : rarityVisual.badgeClass
                    }`}>
                      {unit.rarity}
                    </span>
                    <div className={`pixel-frame-dark px-2.5 py-0.5 flex items-center gap-1.5 text-[11px] tabular-nums ${
                      unit.rarity === 'UR'
                        ? 'font-black text-white tracking-wide drop-shadow-[0_1px_2px_rgba(15,23,42,1)]'
                        : 'font-bold text-white'
                    }`}>
                      <span className="text-amber-300">Lv.{unit.level || 1}</span>
                      <span className="truncate max-w-[92px]">{unit.name.split(' ')[0]}</span>
                    </div>
                  </div>
                  <div className={`relative z-10 ${isClicked ? 'animate-bounce' : ''}`}>
                    <CharacterAvatar
                      char={unit}
                      animated={true}
                      sizeClass={isCenter ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-20 h-20 sm:w-24 sm:h-24'}
                    />
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedSquadSlotIndex(idx);
                        setShowTeamModal(true);
                      }}
                      aria-label={`เปลี่ยนตัวละครในช่องที่ ${idx + 1}`}
                      title={`เปลี่ยนตัวละครในช่องที่ ${idx + 1}`}
                      className="pointer-events-auto absolute -right-2 top-1 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-amber-200 bg-slate-950/90 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.65)] transition hover:scale-110 hover:bg-amber-500 hover:text-slate-950 cursor-pointer"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSquadSlotIndex(idx);
                    setShowTeamModal(true);
                  }}
                  aria-label={`เพิ่มตัวละครในช่องที่ ${idx + 1}`}
                  title={`เพิ่มตัวละครในช่องที่ ${idx + 1}`}
                  className="pointer-events-auto group flex h-12 w-12 items-center justify-center rounded-full border-2 border-cyan-200/80 bg-slate-950/85 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.6)] cursor-pointer transition-all hover:scale-110 hover:border-white hover:bg-cyan-900/80 hover:shadow-[0_0_26px_rgba(34,211,238,0.9)]"
                >
                  <Plus className="h-8 w-8" strokeWidth={3} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* ZONE 4: 13 DIVISIONS PIXEL SIDE DRAWER                         */}
      {/* ============================================================== */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 z-40">
        <button
          type="button"
          onClick={() => setIsDrawerOpen(!isDrawerOpen)}
          className="pixel-btn-gold py-2.5 px-1.5 flex flex-col items-center gap-1.5 cursor-pointer"
          title="13 หน่วยพิทักษ์เซเรเทย์"
        >
          <PixelToriiIcon className="w-5 h-5" />
          <span className="[writing-mode:vertical-lr] tracking-widest text-[10px] font-black">
            13 หน่วย
          </span>
          <ChevronRight
            className={`w-3.5 h-3.5 transition-transform ${isDrawerOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isDrawerOpen && (
          <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 w-72 sm:w-80 pixel-frame p-3 space-y-2 max-h-[82vh] overflow-y-auto z-50">
            <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-2">
              <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                <PixelToriiIcon className="w-4 h-4" />
                <span>13 หน่วยพิทักษ์</span>
              </span>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {SEIREITEI_DIVISIONS.map((div) => (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => {
                    onOpenDivisionModal(div.id);
                    setIsDrawerOpen(false);
                  }}
                  className="pixel-slot hover:border-amber-400 p-2 text-left flex items-center gap-2.5 cursor-pointer transition"
                >
                  <DivisionEmblemIcon divisionId={div.id} className="w-8 h-8 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-white flex items-center gap-1.5">
                      <span className="font-pixel text-[10px] text-amber-400">#{div.number}</span>
                      <span className="truncate">{div.shortName}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {div.id === 1 ? 'สุ่ม & หลอมตัวละคร' : div.captain}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* ZONE 5: BOTTOM PIXEL ACTION BAR                                */}
      {/* ============================================================== */}
      <footer className="relative z-30 w-full px-3 py-2 pixel-frame-dark flex flex-wrap items-center justify-between gap-3">
        {/* Left: 6 Pixel Icon Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedSquadSlotIndex(null);
              setShowTeamModal(true);
            }}
            className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            title="จัดทีม 5 ตัวละคร"
          >
            <PixelShieldIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold text-amber-100 leading-none">ทีม</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(12)}
            className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            title="คลังดาบ & หน้ากาก (หน่วย 12)"
          >
            <PixelHammerIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold text-orange-100 leading-none">อาวุธ</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(4)}
            className="relative pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            title="หน่วยรักษาที่ 4"
          >
            <PixelPotionIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold text-emerald-100 leading-none">รักษา</span>
            {injuredCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-[3px] bg-rose-600 border border-white text-white font-pixel text-[10px] font-bold flex items-center justify-center leading-none">
                {injuredCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(6)}
            className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            title="กิลด์ตระกูลขุนนาง (หน่วย 6)"
          >
            <PixelGuildIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold text-amber-100 leading-none">กิลด์</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(8)}
            className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            title="ตลาด P2P (หน่วย 8)"
          >
            <PixelShopIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold text-amber-100 leading-none">ตลาด</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(1)}
            className="pixel-btn w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
            title="ประตูเซ็นไกมง (หน่วย 1)"
          >
            <DivisionEmblemIcon divisionId={1} className="w-5 h-5" />
            <span className="text-[10px] font-bold text-amber-200 leading-none">สุ่ม</span>
          </button>

          <button
            type="button"
            onClick={() => setMeridianModalUnitId(activeSquadUnits[0]?.instanceId || activeSquadUnits[0]?.id || '__default__')}
            className="pixel-btn-violet w-12 h-12 flex flex-col items-center justify-center gap-0.5 cursor-pointer border-amber-400/70"
            title="เปิดจุดชีพจรวิญญาณ 7 จุด"
          >
            <PixelBoltIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold text-[#FACC15] leading-none">ชีพจร</span>
          </button>
        </div>

        {/* Right: 2 Crisp Pixel Primary CTAs */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowBattleModal(true)}
            className="pixel-btn-gold px-4 sm:px-5 py-2.5 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
          >
            <PixelSwordIcon className="w-5 h-5" />
            <span>เข้าต่อสู้</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMapModal(true)}
            className="pixel-btn-crimson px-5 sm:px-6 py-2.5 font-black text-xs sm:text-base flex items-center gap-2 cursor-pointer"
          >
            <PixelCompassIcon className="w-5 h-5" />
            <span>เข้าผจญภัย</span>
          </button>
        </div>
      </footer>

      {/* ============================================================== */}
      {/* MODAL 1: Inspect Hero + Skills + Equip Weapon & Mask           */}
      {/* ============================================================== */}
      {selectedInspectUnit && (() => {
        const u = selectedInspectUnit;
        const rarityVis = getRarityVisual(u.rarity);
        const eqWeapon = u.equippedWeapon ? enrichWeaponStats(u.equippedWeapon) : null;
        const eqMask = u.equippedMask ? enrichMaskStats(u.equippedMask) : null;
        const eqMaskEvo = eqMask ? getMaskEvolutionStats(eqMask) : null;
        const mStats = getUnitDisplayStats(u);
        const mInfo = mStats.meridian;
        const bonusWeaponAtk = eqWeapon?.bonusAtk || 0;
        const maskActive = eqMask && (eqMask.durability ?? 100) > 0;
        const maskFlatAtk = maskActive ? (eqMaskEvo?.bonusAtk ?? eqMask.bonusAtk ?? 0) : 0;
        const maskAtkBonus = maskActive && eqMask?.trait?.atkPct ? Math.round((u.baseAtk || 28) * eqMask.trait.atkPct) : 0;
        const totalHp = mStats.hp + (maskActive ? eqMaskEvo?.hpBonus || 0 : 0);
        const totalDef = mStats.def + (maskActive ? eqMaskEvo?.defBonus || 0 : 0);
        const totalAtk = mStats.atk + bonusWeaponAtk + maskFlatAtk + maskAtkBonus;
        const totalSpd = mStats.spd;
        const auraCritBonus = (eqWeapon?.glowAuraUnlocked ? 5 : 0) + (maskActive ? eqMaskEvo?.critRateBonus || 0 : 0);
        const totalCrt = (u.crt || 12) + mInfo.critRatePct + Math.round((maskActive ? eqMask?.trait?.critPct || 0 : 0) * 100) + auraCritBonus;
        const canWearMask = canUnitEquipMask(u);
        const personalMasks = u.isModular
          ? enrichedMasks
          : enrichedMasks.filter((mask) => canUnitEquipMask(u, mask));

        const skillTitle =
          u.skillName ||
          (u.faction === 'arrancar'
            ? `Resurrección: ${u.resurreccionName || 'เซกุนด้า เอตาป้า'}`
            : 'วิถีทำลาย: คมดาบวิญญาณ');
        const skillDetail =
          u.skillDesc ||
          (u.faction === 'arrancar'
            ? `ปลดปล่อยพลังอารันคาร์ (${u.resurreccionName || 'Segunda Etapa'}) เพิ่ม ATK +${u.release2Bonus || 40} และปล่อยลำแสง Cero รุนแรงทะลุเกราะ`
            : 'ร่ายวิถีมารผสานดาบฟันวิญญาณ สร้างความเสียหายวิญญาณและเสริมพลังให้ตนเอง');

        return (
          <div
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
            onClick={() => setSelectedInspectUnitId(null)}
          >
            <div
              className="pixel-frame max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden p-4 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Unit Header */}
              <div className="flex items-center justify-between border-b-2 border-[#4d3e6d] pb-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="pixel-slot p-1.5 shrink-0">
                    <CharacterAvatar char={u} animated={true} sizeClass="w-16 h-16" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base sm:text-lg font-bold text-white truncate">{u.name}</h3>
                      <span className={`px-2 py-0.5 border text-xs font-bold ${rarityVis.badgeClass}`}>
                        ระดับ {u.rarity}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5 flex items-center gap-2 flex-wrap">
                      <span className="text-amber-300 font-bold">Lv.{u.level || 1}</span>
                      <span>·</span>
                      <span>{u.squad || (u.faction === 'arrancar' ? 'อารันคาร์' : 'หน่วยพิทักษ์')}</span>
                      <span>·</span>
                      <span className="text-purple-300 font-bold">ชีพจร {mInfo.level}/7</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInspectUnitId(null)}
                  className="pixel-btn p-1.5 text-slate-300 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="overflow-y-auto space-y-3 pr-1 flex-1">
                {/* Stats Grid */}
                <div className="grid grid-cols-5 gap-2 text-center text-xs tabular-nums">
                  <div className="pixel-slot p-2 flex flex-col items-center gap-1">
                    <PixelPotionIcon className="w-4 h-4" />
                    <span className="text-[10px] text-slate-400 font-bold">HP</span>
                    <span className="font-bold text-emerald-300">{totalHp}</span>
                  </div>
                  <div className="pixel-slot p-2 flex flex-col items-center gap-1">
                    <PixelSwordIcon className="w-4 h-4" />
                    <span className="text-[10px] text-slate-400 font-bold">ATK</span>
                    <span className="font-bold text-rose-300">{totalAtk}</span>
                  </div>
                  <div className="pixel-slot p-2 flex flex-col items-center gap-1">
                    <PixelShieldIcon className="w-4 h-4" />
                    <span className="text-[10px] text-slate-400 font-bold">DEF</span>
                    <span className="font-bold text-cyan-300">{totalDef}</span>
                  </div>
                  <div className="pixel-slot p-2 flex flex-col items-center gap-1">
                    <PixelBootIcon className="w-4 h-4" />
                    <span className="text-[10px] text-slate-400 font-bold">SPD</span>
                    <span className="font-bold text-emerald-300">{totalSpd}</span>
                  </div>
                  <div className="pixel-slot p-2 flex flex-col items-center gap-1">
                    <PixelTargetIcon className="w-4 h-4" />
                    <span className="text-[10px] text-slate-400 font-bold">CRT</span>
                    <span className="font-bold text-amber-300">{totalCrt}%</span>
                  </div>
                </div>

                {/* Skill & Description */}
                <div className="pixel-slot p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-sky-300 font-bold">
                      {u.kidoType || (u.faction === 'arrancar' ? 'RESURRECCIÓN' : 'HADO')} · Lv.{u.kidoLevel || 1}
                    </span>
                    {u.faction === 'arrancar' && (
                      <span className="text-fuchsia-300 font-bold">
                        ร่าง 2 +{u.release2Bonus || 40} ATK
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-amber-200">{skillTitle}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{skillDetail}</p>
                </div>

                {/* Equip Weapons Directly */}
                <div className="pixel-slot p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <PixelSwordIcon className="w-4 h-4" />
                      <span>ดาบฟันวิญญาณ ({eqWeapon ? resolveWeaponDisplay(eqWeapon).name : 'ยังไม่สวมใส่'})</span>
                    </span>
                    {eqWeapon && (
                      <button
                        type="button"
                        onClick={() => handleEquipWeaponToUnit(u, null)}
                        className="pixel-btn px-2 py-0.5 text-[11px] font-bold text-rose-300 cursor-pointer"
                      >
                        ถอดออก
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {enrichedWeapons.map((w, idx) => {
                      const wKey = w.instanceId || w.id || idx;
                      const isCur = u.equippedWeaponId === wKey || u.equippedWeapon?.instanceId === wKey || u.equippedWeapon?.id === wKey;
                      const holder = w.equippedTo && w.equippedTo !== (u.instanceId || u.id);
                      return (
                        <button
                          key={wKey}
                          type="button"
                          onClick={() => handleEquipWeaponToUnit(u, w)}
                          className={`p-2 text-left flex items-center gap-2.5 cursor-pointer ${
                            isCur ? 'pixel-slot-active' : 'pixel-btn'
                          }`}
                        >
                          <WeaponIcon weapon={w} sizeClass="w-9 h-9" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">
                              {resolveWeaponDisplay(w).name}
                            </div>
                            <div className="text-[11px] text-amber-300">
                              +{w.bonusAtk} ATK · +{w.upgradeLv || 1}
                              {isCur ? ' · สวมอยู่' : holder ? ' · ผู้อื่นใช้อยู่' : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                    {enrichedWeapons.length === 0 && (
                      <div className="col-span-full text-xs text-slate-400">ยังไม่มีอาวุธในคลัง</div>
                    )}
                  </div>
                </div>

                {/* Arrancar release form replaces the mask section */}
                {u.faction === 'arrancar' ? (
                  <div className="pixel-slot p-3 space-y-2 border-fuchsia-500/55">
                    <div className="flex items-center gap-2 text-xs font-bold text-fuchsia-300">
                      <PixelSkullIcon className="w-4 h-4" />
                      <span>ร่างปลดปล่อยประจำตัว</span>
                    </div>
                    <div className="flex items-center gap-3 p-2 pixel-slot-active">
                      <img
                        src={u.release2Image || u.image}
                        alt={u.resurreccionName || 'ร่างปลดปล่อยอารันคาร์'}
                        className="w-20 h-20 object-contain [image-rendering:pixelated] drop-shadow-[0_0_12px_rgba(217,70,239,0.55)]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-black text-fuchsia-200">
                          {u.resurreccionName || 'เซกุนด้า เอตาป้า'}
                        </div>
                        <div className="text-[11px] text-slate-300 mt-1">
                          ร่างปลดปล่อยขั้นสองของ {u.name}
                        </div>
                        <div className="text-xs font-bold text-amber-300 mt-1">
                          +{u.release2Bonus || 40} ATK · เสริมพลัง Cero
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-fuchsia-200/90 bg-fuchsia-950/35 p-1.5 rounded border border-fuchsia-500/30">
                      อารันคาร์ใช้ร่างปลดปล่อยแทนหน้ากาก และไม่สามารถสวมหน้ากากได้
                    </div>
                  </div>
                ) : (
                  <div className="pixel-slot p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                        <PixelMaskIcon className="w-4 h-4" />
                        <span>
                          หน้ากากฮอลโลว์ ({eqMask ? `${eqMask.name} (ของ ${eqMask.ownerName || u.name})` : canWearMask ? 'ยังไม่สวมใส่' : 'สวมไม่ได้'})
                        </span>
                      </span>
                      {eqMask && (
                        <button
                          type="button"
                          onClick={() => handleEquipMaskToUnit(u, null)}
                          className="pixel-btn px-2 py-0.5 text-[11px] font-bold text-rose-300 cursor-pointer"
                        >
                          ถอดออก
                        </button>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-300 bg-purple-950/40 p-1.5 rounded border border-purple-500/30">
                      แสดงเฉพาะหน้ากากประจำตัวของ {u.name} เท่านั้น
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                      {personalMasks
                        .map((m, idx) => {
                          const mKey = m.instanceId || m.id || idx;
                          const isCur = u.equippedMaskId === mKey || u.equippedMask?.instanceId === mKey || u.equippedMask?.id === mKey;
                          const isOwner = canUnitEquipMask(u, m);
                          return (
                            <button
                              key={mKey}
                              type="button"
                              disabled={!canWearMask || !isOwner}
                              onClick={() => handleEquipMaskToUnit(u, m)}
                              className={`p-2 text-left flex items-center gap-2.5 rounded transition-all ${
                                isCur
                                  ? 'pixel-slot-active border-amber-400 ring-2 ring-amber-400/50 cursor-pointer'
                                  : isOwner
                                    ? 'pixel-btn border-purple-400/70 hover:border-amber-300 cursor-pointer bg-purple-950/40'
                                    : 'pixel-slot opacity-50 cursor-not-allowed border-slate-700/60'
                              }`}
                            >
                              <div className="flex flex-col items-center shrink-0">
                                <MaskIcon mask={m} sizeClass="w-10 h-10" />
                                <span
                                  className={`text-[9px] font-black tracking-tight text-center truncate max-w-[72px] mt-0.5 leading-tight ${
                                    isOwner ? 'text-amber-300' : 'text-slate-400'
                                  }`}
                                  title={`ของ ${m.ownerName}`}
                                >
                                  {m.ownerName}
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold text-white truncate">
                                  {m.name} Lv.{m.maskLevel || 1}/20
                                </div>
                                <div className="text-[11px] font-bold text-amber-300 truncate">
                                  👤 ของ: <span className="text-amber-200">{m.ownerName}</span> · <span className="text-emerald-300">+{getMaskEvolutionStats(m).hpBonus} HP</span>
                                </div>
                                <div className="text-[10px] truncate mt-0.5">
                                  {isCur ? (
                                    <span className="text-emerald-300 font-black">✓ สวมใส่อยู่</span>
                                  ) : isOwner ? (
                                    <span className="text-purple-300 font-bold">★ หน้ากากประจำตัว (กดใส่)</span>
                                  ) : (
                                    <span className="text-rose-400 font-medium">✕ ของคนอื่น (ใส่ไม่ได้)</span>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      {personalMasks.length === 0 && (
                        <div className="col-span-full text-xs text-slate-400">
                          ยังไม่มีหน้ากากประจำตัวของ {u.name} ในคลัง
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Shortcuts */}
              <div className="grid grid-cols-3 gap-2 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMeridianModalUnitId(u.instanceId || u.id);
                    setSelectedInspectUnitId(null);
                  }}
                  className="pixel-btn-violet py-2 text-xs font-bold text-[#FACC15] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PixelBoltIcon className="w-4 h-4" />
                  <span>ชีพจร ({mInfo.level}/7)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenDivisionModal(5);
                    setSelectedInspectUnitId(null);
                  }}
                  className="pixel-btn py-2 text-xs font-bold text-sky-300 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PixelScrollIcon className="w-4 h-4" />
                  <span>อัปเกรดวิถีมาร</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenDivisionModal(12);
                    setSelectedInspectUnitId(null);
                  }}
                  className="pixel-btn-gold py-2 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PixelHammerIcon className="w-4 h-4" />
                  <span>โรงหลอม</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================== */}
      {/* MODAL 2: Team / Squad Selection                                */}
      {/* ============================================================== */}
      {showTeamModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeTeamModal}
        >
          <div
            className="pixel-frame max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[#4d3e6d] pb-2">
              <h3 className="text-sm sm:text-base font-bold text-amber-300 flex items-center gap-2">
                <PixelShieldIcon className="w-5 h-5" />
                <span>
                  {selectedSquadSlotIndex === null
                    ? `จัดทีม (สูงสุด 5 ตัว • ${activeSquadUnits.length}/5)`
                    : `${selectedSlotUnitId ? 'เลือกตัวละครแทนในช่องที่' : 'เลือกตัวละครใส่ช่องที่'} ${selectedSquadSlotIndex + 1}`}
                </span>
              </h3>
              <button
                type="button"
                onClick={closeTeamModal}
                className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 overflow-y-auto flex-1 pr-1">
              {enrichedUnits.filter((unit) => !unit.isStaked).map((u, idx) => {
                const uid = u.instanceId || u.id;
                const unitKey = u.instanceId || `u_${u.id}_${idx}`;
                const inSquad = squadIds.includes(uid);
                return (
                  <button
                    key={unitKey}
                    type="button"
                    disabled={!inSquad && teamSizeAfterReplacingSlot >= 5}
                    onClick={() => handleTeamUnitClick(uid)}
                    className={`p-2.5 text-left cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 transition flex flex-col justify-between ${
                      inSquad ? 'pixel-slot-active' : 'pixel-slot hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between font-pixel text-[10px]">
                      <span className="font-bold text-amber-300">ระดับ {u.rarity}</span>
                      <span className={inSquad ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                        {selectedSquadSlotIndex !== null
                          ? inSquad ? 'เลือกวางในช่องนี้' : 'เลือกตัวละครนี้'
                          : inSquad ? 'อยู่ในทีม • กดถอด' : 'กดเพื่อใส่ทีม'}
                      </span>
                    </div>
                    <div className="flex justify-center my-1">
                      <CharacterAvatar char={u} sizeClass="w-12 h-12" />
                    </div>
                    <div className="text-xs font-bold text-white truncate text-center">{u.name}</div>
                    <div className="flex items-center justify-center gap-2 font-pixel text-[10px] text-slate-300 mt-1 tabular-nums">
                      <span>ATK {u.atk}</span>
                      <span>SPD {u.speed}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={closeTeamModal}
              className="pixel-btn-gold w-full py-2.5 text-xs font-black cursor-pointer"
            >
              {selectedSquadSlotIndex === null ? 'บันทึกทีม' : 'ยกเลิก'}
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: Battle Modes                                          */}
      {/* ============================================================== */}
      {showBattleModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowBattleModal(false)}
        >
          <div
            className="pixel-frame max-w-xl w-full p-4 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-2">
              <h3 className="text-base font-black text-amber-300 flex items-center gap-2">
                <PixelSwordIcon className="w-5 h-5" />
                <span>เลือกโหมดต่อสู้</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowBattleModal(false)}
                className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  onOpenDivisionModal(9);
                  setShowBattleModal(false);
                }}
                className="pixel-slot hover:border-rose-400 p-4 flex flex-col items-center text-center gap-2 cursor-pointer"
              >
                <PixelSwordIcon className="w-8 h-8" />
                <div className="text-sm font-black text-rose-300">ประลอง PvP 5v5</div>
                <div className="font-pixel text-[10px] text-slate-400">หน่วยที่ 9</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenDivisionModal(11);
                  setShowBattleModal(false);
                }}
                className="pixel-slot hover:border-red-400 p-4 flex flex-col items-center text-center gap-2 cursor-pointer"
              >
                <PixelSkullIcon className="w-8 h-8" />
                <div className="text-sm font-black text-red-300">เรดบอสฮอลโลว์</div>
                <div className="font-pixel text-[10px] text-slate-400">หน่วยที่ 11</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenDivisionModal(3);
                  setShowBattleModal(false);
                }}
                className="pixel-slot hover:border-amber-400 p-4 flex flex-col items-center text-center gap-2 cursor-pointer"
              >
                <PixelShieldIcon className="w-8 h-8" />
                <div className="text-sm font-black text-amber-300">ป้องกันกำแพง</div>
                <div className="font-pixel text-[10px] text-slate-400">หน่วยที่ 3</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: Adventure World Map (Zone 1-10)                       */}
      {/* ============================================================== */}
      {showMapModal && (() => {
        const activeTerrain = ZONE_TERRAINS[selectedZone] || ZONE_TERRAINS[1];
        const activeBackdrop = BATTLE_BACKDROPS[activeTerrain.bgTheme];
        return (
          <div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
            onClick={() => setShowMapModal(false)}
          >
            <div
              className="pixel-frame max-w-5xl w-full max-h-[95vh] flex flex-col p-3 sm:p-4 gap-3 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-2 shrink-0">
                <h3 className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-2">
                  <PixelCompassIcon className="w-5 h-5" />
                  <span>แผนที่ผจญภัยเซเรเทย์ (Zone 1-10)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowMapModal(false)}
                  className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 min-h-0 flex items-center justify-center">
                <div
                  style={{ width: 'min(100%, calc(62vh * 16 / 9))' }}
                  className="relative aspect-video mx-auto pixel-slot overflow-hidden"
                >
                  <img
                    src="/assets/aistudio/Gemini_Generated_Image_ajy05fajy05fajy0_c2c30a58.jpg"
                    alt="แผนที่ผจญภัยเซเรเทย์ Zone 1-10"
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />

                  {WORLD_MAP_HOTSPOTS.map((spot) => {
                    const isSelected = selectedZone === spot.zone;
                    const isBossZone = spot.zone === 10;
                    return (
                      <button
                        key={spot.zone}
                        type="button"
                        onClick={() => {
                          if (selectedZone !== spot.zone) setSelectedSubStage(1);
                          setSelectedZone(spot.zone);
                        }}
                        onDoubleClick={() => {
                          setShowMapModal(false);
                          onStartTurnBasedCombat(
                            spot.zone,
                            null,
                            spot.zone >= 1 && spot.zone <= 3 ? selectedSubStage : 1
                          );
                        }}
                        style={{
                          left: `${spot.x}%`,
                          top: `${spot.y}%`,
                          width: `${spot.w}%`,
                          height: `${spot.h}%`,
                          transform: 'translate(-50%, -50%)',
                        }}
                        title={`โซนที่ ${spot.zone}: ${ZONE_TERRAINS[spot.zone]?.name || ''}`}
                        className={`group absolute cursor-pointer transition-all duration-150 ${
                          isSelected
                            ? 'bg-amber-400/15 z-20 scale-[1.03]'
                            : 'hover:bg-amber-300/15 z-10'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 py-0.5 pixel-btn-gold font-pixel text-[10px] font-bold whitespace-nowrap">
                            ZONE {spot.zone}
                          </span>
                        )}

                        <span
                          className={`absolute top-1 right-1 px-1.5 py-0.5 rounded-[3px] font-pixel text-[10px] font-bold leading-none ${
                            isBossZone
                              ? 'bg-rose-600 text-white border border-amber-300'
                              : isSelected
                                ? 'bg-[#09070f]/95 text-amber-300 border border-amber-400'
                                : 'bg-[#09070f]/85 text-slate-200 border border-slate-500'
                          }`}
                        >
                          {isBossZone ? `BOSS ${spot.zone * 3}` : `Lv.${spot.zone * 3}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="shrink-0 pixel-slot p-2.5 sm:p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {activeBackdrop?.image && (
                    <img
                      src={activeBackdrop.image}
                      alt={activeTerrain.name}
                      className="w-20 h-12 object-cover border-2 border-amber-500/70 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-black text-amber-300">
                        {selectedZone >= 1 && selectedZone <= 3
                          ? `โซนที่ ${selectedZone}-${selectedSubStage}: ${activeTerrain.name}`
                          : `โซนที่ ${selectedZone}: ${activeTerrain.name}`}
                      </span>
                      <span className="font-pixel text-[10px] text-rose-300">
                        {selectedZone === 10
                          ? `BOSS Lv.${selectedZone * 3}`
                          : selectedZone >= 1 && selectedZone <= 3 && selectedSubStage === 10
                            ? 'BOSS x5'
                            : selectedZone >= 1 && selectedZone <= 3
                              ? `x${selectedSubStage <= 3 ? 2 : selectedSubStage <= 6 ? 3 : 4}`
                              : `Lv.${selectedZone * 3}`}
                      </span>
                    </div>
                    <div className="text-[11px] text-emerald-300 truncate">
                      {activeTerrain.buffSummary}
                    </div>
                    {selectedZone >= 1 && selectedZone <= 3 && (
                      <div className="flex items-center gap-1 flex-wrap mt-1.5">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setSelectedSubStage(sub)}
                            className={`px-1.5 py-0.5 font-pixel text-[10px] font-bold cursor-pointer ${
                              selectedSubStage === sub
                                ? 'pixel-btn-gold'
                                : sub === 10
                                  ? 'pixel-btn-crimson'
                                  : 'pixel-btn text-slate-300'
                            }`}
                          >
                            {selectedZone}-{sub}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap justify-end shrink-0">
                  {energyState?.dailyBossBountyAvailable &&
                    selectedZone <= energyState.highestClearedZone &&
                    onStartDailyBossBounty && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMapModal(false);
                          onStartDailyBossBounty(selectedZone);
                        }}
                        className="pixel-btn-violet px-3 py-2.5 font-black text-xs flex items-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <PixelSkullIcon className="w-4 h-4 text-amber-200" />
                        <span>บอสรายวัน · 5 Energy</span>
                      </button>
                    )}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => {
                          if (selectedZone !== z) setSelectedSubStage(1);
                          setSelectedZone(z);
                        }}
                        className={`w-6 h-6 font-pixel text-[10px] font-bold cursor-pointer ${
                          selectedZone === z
                            ? 'pixel-btn-gold'
                            : z === 10
                              ? 'pixel-btn-crimson'
                              : 'pixel-btn text-slate-300'
                        }`}
                      >
                        {z}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMapModal(false);
                      onStartTurnBasedCombat(
                        selectedZone,
                        null,
                        selectedZone >= 1 && selectedZone <= 3 ? selectedSubStage : 1
                      );
                    }}
                    className="pixel-btn-crimson px-4 py-2.5 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <PixelSwordIcon className="w-4 h-4" />
                    <span>
                      ลุยเลย (
                      {selectedZone >= 1 && selectedZone <= 3
                        ? `${selectedZone}-${selectedSubStage}`
                        : `โซน ${selectedZone}`}
                      )
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ============================================================== */}
      {/* MODAL 5: Lucky Box (5 Envelopes / Cards + 2 Rewards + 07:00 Reset) */}
      {/* ============================================================== */}
      {showLuckyBoxModal && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (luckyPhase !== 'opening') setShowLuckyBoxModal(false);
          }}
        >
          <div
            className="pixel-frame max-w-lg w-full p-5 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[#4d3e6d] pb-2">
              <h3 className="text-base font-bold text-amber-300 flex items-center gap-2">
                <PixelGiftIcon className="w-5 h-5" />
                <span>กล่องสุ่มนำโชค (รีเซต 07:00 น.)</span>
              </h3>
              {luckyPhase !== 'opening' && (
                <button
                  type="button"
                  onClick={() => setShowLuckyBoxModal(false)}
                  className="pixel-btn p-1.5 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {isLuckyOnCooldown() && luckyPhase !== 'revealed' ? (
              <div className="pixel-slot p-6 space-y-3">
                <div className="w-16 h-16 mx-auto pixel-slot flex items-center justify-center opacity-60">
                  <PixelGiftIcon className="w-10 h-10 text-amber-400" />
                </div>
                <div className="text-sm font-bold text-amber-200">คุณเปิดการ์ดยมทูตของรอบนี้ไปแล้ว</div>
                <div className="text-xs text-slate-400">คูลดาวน์ 24 ชม. (รีเซตทุกวันเวลา 07:00 น. ตามเวลาไทย)</div>
                <div className="pixel-slot py-2 px-3 font-pixel text-sm font-bold text-rose-300 inline-block tabular-nums">
                  รีเซตใน: {formatCooldownTimeLeft()}
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(LUCKY_KEY);
                      setLuckyPhase('picking');
                      setToastMsg('รีเซตคูลดาวน์กล่องสุ่มนำโชคสำหรับทดสอบแล้ว!');
                    }}
                    className="pixel-btn py-1.5 px-3 text-[11px] font-bold text-amber-300 cursor-pointer"
                  >
                    🔄 [ปุ่มเทส] รีเซตคูลดาวน์ทันที
                  </button>
                </div>
              </div>
            ) : luckyPhase === 'picking' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300">
                  เลือกการ์ดยมทูต 1 ใน 5 ใบด้านล่างเพื่อปลดปล่อยพลังงานวิญญาณและรับของรางวัลสุดพิเศษ 2 ชิ้น!
                </p>
                <div className="grid grid-cols-5 gap-2 py-2">
                  {[0, 1, 2, 3, 4].map((cardIdx) => (
                    <button
                      key={cardIdx}
                      type="button"
                      onClick={() => handlePickEnvelope(cardIdx)}
                      className="pixel-btn hover:pixel-btn-gold p-2 flex flex-col items-center justify-center gap-1.5 cursor-pointer group transition-transform hover:-translate-y-2 rounded-[4px]"
                    >
                      <div className="w-16 h-24 sm:w-20 sm:h-28 pixel-slot overflow-hidden flex items-center justify-center group-hover:scale-105 transition-transform border-amber-400 shadow-lg relative">
                        <img
                          src="/assets/aistudio/Gemini_Generated_Image_gv5jdagv5jdagv5j_125498b9.jpg"
                          alt="การ์ดยมทูต"
                          className="w-full h-full object-cover [image-rendering:pixelated]"
                        />
                      </div>
                      <span className="font-pixel text-[10px] font-bold text-amber-200">การ์ด #{cardIdx + 1}</span>
                    </button>
                  ))}
                </div>
                <div className="pt-1 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(LUCKY_KEY);
                      setToastMsg('ล้างสถานะคูลดาวน์แล้ว');
                    }}
                    className="text-[10px] text-slate-400 hover:text-amber-300 cursor-pointer underline"
                  >
                    [เทส] เคลียร์สถานะการเปิด
                  </button>
                </div>
              </div>
            ) : luckyPhase === 'opening' ? (
              <div className="py-8 space-y-4">
                <div className="w-20 h-28 mx-auto pixel-slot-active overflow-hidden flex items-center justify-center animate-bounce shadow-xl border-2 border-amber-400">
                  <img
                    src="/assets/aistudio/Gemini_Generated_Image_gv5jdagv5jdagv5j_125498b9.jpg"
                    alt="เปิดการ์ดยมทูต"
                    className="w-full h-full object-cover [image-rendering:pixelated] animate-pulse"
                  />
                </div>
                <div className="text-sm font-black text-amber-300 animate-pulse">
                  กำลังพลิกการ์ดยมทูตใบที่ ${(chosenEnvelopeIdx ?? 0) + 1} ...
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <div className="text-sm font-bold text-amber-300 animate-fade-in">
                  🎉 พลิกการ์ดยมทูตสำเร็จ! ได้รับของรางวัล 2 ชิ้น:
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {luckyRewards.map((rw, i) => (
                    <div key={i} className="pixel-slot-active p-3.5 flex flex-col items-center text-center gap-1.5 animate-card-emerge">
                      <div className="w-10 h-10 pixel-slot flex items-center justify-center">
                        {rw.icon === 'soul' ? (
                          <PixelCoinIcon className="w-6 h-6 text-amber-300" />
                        ) : rw.icon === 'ore' ? (
                          <PixelOreIcon className="w-6 h-6 text-orange-300" />
                        ) : rw.icon === 'shard' ? (
                          <PixelShardIcon className="w-6 h-6 text-cyan-300" />
                        ) : rw.icon === 'ticket' ? (
                          <PixelTicketIcon className="w-6 h-6 text-rose-300" />
                        ) : (
                          <PixelScrollIcon className="w-6 h-6 text-emerald-300" />
                        )}
                      </div>
                      <div className="text-xs font-black text-white">{rw.name}</div>
                      <span className="text-[10px] font-pixel text-amber-200">ไอเทมโบนัส</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLuckyPhase('picking');
                    setShowLuckyBoxModal(false);
                  }}
                  className="pixel-btn-gold w-full py-2.5 font-black text-xs cursor-pointer"
                >
                  รับรางวัล &amp; ปิดหน้าต่าง
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: Mail                                                  */}
      {/* ============================================================== */}
      {showMailModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowMailModal(false)}
        >
          <div
            className="pixel-frame max-w-md w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-2">
              <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                <PixelMailIcon className="w-4 h-4" />
                <span>กล่องจดหมาย</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowMailModal(false)}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="pixel-slot p-3 space-y-2">
              <div className="text-xs font-black text-white">ของขวัญต้อนรับเซเรเทย์</div>
              <div className="flex items-center gap-4 font-pixel text-xs text-amber-300">
                <span className="flex items-center gap-1">
                  <PixelCoinIcon className="w-4 h-4" /> +150
                </span>
                <span className="flex items-center gap-1 text-rose-300">
                  <PixelTicketIcon className="w-4 h-4" /> +2
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTokens((t) => t + 150);
                  setResources((r) => ({ ...r, hellTicket: (r.hellTicket || 0) + 2 }));
                  setToastMsg('รับของขวัญ +150 $SOUL และ +2 บัตร');
                  setShowMailModal(false);
                }}
                className="pixel-btn-gold w-full py-2 text-xs font-black cursor-pointer"
              >
                รับของขวัญ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 7: World Chat                                            */}
      {/* ============================================================== */}
      {showChatModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowChatModal(false)}
        >
          <div
            className="pixel-frame max-w-md w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-2">
              <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                <PixelChatIcon className="w-4 h-4" />
                <span>แชทโลกเซเรเทย์</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowChatModal(false)}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2 max-h-[180px] overflow-y-auto text-xs font-pixel">
              <div className="pixel-slot p-2">
                <span className="text-amber-400 font-bold">[Luzian]:</span> ใครมีหน้ากากวาสโตขายบ้าง?
              </div>
              <div className="pixel-slot p-2">
                <span className="text-cyan-400 font-bold">[Senkage]:</span> กิลด์หน่วย 6 เปิดรับสมาชิกครับ
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 8: Game Guide                                            */}
      {/* ============================================================== */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="pixel-frame max-w-md w-full p-4 space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-2">
              <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-amber-400" />
                <span>คู่มือเกม</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="pixel-btn p-1 text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-2 text-slate-200">
              <div className="pixel-slot p-2 flex items-center gap-2">
                <PixelShieldIcon className="w-4 h-4 shrink-0" />
                <span>จัดทีม 5 ตัวละครเพื่อยืนบนเวทีและลงสู้</span>
              </div>
              <div className="pixel-slot p-2 flex items-center gap-2">
                <PixelToriiIcon className="w-4 h-4 shrink-0" />
                <span>เปิด 13 หน่วยพิทักษ์ด้านซ้ายเพื่อสุ่มและตีบวก</span>
              </div>
              <div className="pixel-slot p-2 flex items-center gap-2">
                <PixelCompassIcon className="w-4 h-4 shrink-0" />
                <span>กด &quot;เข้าผจญภัย&quot; เพื่อเลือกโซน 1-10</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {meridianModalUnitId !== null && (
        <MeridianNodesModal
          initialUnitId={meridianModalUnitId === '__default__' ? null : meridianModalUnitId}
          allUnits={allUnits}
          setAllUnits={setAllUnits}
          squadIds={squadIds}
          resources={resources}
          setResources={setResources}
          tokens={tokens}
          setTokens={setTokens}
          setWeapons={setWeapons}
          setMasks={setMasks}
          onClose={() => setMeridianModalUnitId(null)}
        />
      )}
    </div>
  );
}
