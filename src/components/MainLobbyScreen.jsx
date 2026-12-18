import React, { useState, useEffect } from 'react';
import {
  Menu,
  HelpCircle,
  BookOpen,
  ChevronRight,
  Plus,
  RefreshCw,
  X,
  Wallet,
  ClipboardList,
  CheckCircle2,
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
import { TeamManageModal } from './TeamManageModal';
import { ZoneSelectionModal } from './ZoneSelectionModal';
import { canUnitEquipWeapon, resolveWeaponDisplay } from '../data/weapons';
import { getRarityVisual } from '../data/rarityEffects';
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
  PixelCompassIcon,
  PixelGiftIcon,
  PixelMailIcon,
  PixelChatIcon,
  PixelMaskIcon,
  PixelBagIcon,
} from './PixelIcons';

const SERVER_NOTICES = [
  'คุณ Luzian อัญเชิญได้ Vesper Caelum [UR] จากประตูเซ็นไกมง!',
  'คุณ Senkage ตีบวก [เงาซากุระพันเล่ม] สู่ระดับ +10 สำเร็จ!',
  'คุณ Pantera ชนะต่อเนื่อง 10 นัดในลานประลอง 5v5!',
  'กิลด์ตระกูลเซ็นคาเงะ ปราบ [เมโนส กรันเด้] สำเร็จ!',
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
  battleLineupIds = [],
  setBattleLineupIds,
  onOpenInventoryModal,
  onOpenMarketplaceModal,
  onOpenArenaModal,
  energyState,
  energyError,
  energyActionLoading = false,
  onRefillEnergy,
  onStartDailyBossBounty,
  zoneStars = {},
  zoneSubProgress = {},
  getTotalPower,
  onEnterZoneBattle,
  walletConnected = true,
  walletAddress = '0x7A4C8E21D9B03F9F2B',
  onToggleWallet,
  onOpenDivisionModal,
  onOpenSpriteSandbox,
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
  const [showDailyQuestsModal, setShowDailyQuestsModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [meridianModalUnitId, setMeridianModalUnitId] = useState(null);
  const [claimedDailyQuests, setClaimedDailyQuests] = useState(() => {
    try {
      const dayKey = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      const raw = localStorage.getItem(`bleach_daily_quests_${dayKey}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [animatedUnitId, setAnimatedUnitId] = useState(null);
  const [selectedZone, setSelectedZone] = useState(1);
  const [selectedSubStage, setSelectedSubStage] = useState(1);
  const [mapInitialBounty, setMapInitialBounty] = useState(false);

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
      const soulAmt = Math.floor(Math.random() * 16) + 15; // 15-30 $SOUL/วัน เพื่อสมดุลเศรษฐกิจ
      setTokens((t) => t + soulAmt);

      const roll = Math.random();
      let secReward;
      if (roll < 0.4) {
        const ore = Math.floor(Math.random() * 4) + 3;
        setResources((r) => ({ ...r, reishiOre: (r.reishiOre || 0) + ore }));
        secReward = { name: `แร่เรชิ +${ore}`, icon: 'ore' };
      } else if (roll < 0.8) {
        const shard = Math.floor(Math.random() * 4) + 3;
        setResources((r) => ({ ...r, soulShard: (r.soulShard || 0) + shard }));
        secReward = { name: `เศษวิญญาณ +${shard}`, icon: 'shard' };
      } else if (roll < 0.93) {
        setResources((r) => ({ ...r, hellTicket: (r.hellTicket || 0) + 1 }));
        secReward = { name: `บัตรนรก +1`, icon: 'ticket' };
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

  const orderedTeamIds =
    battleLineupIds && battleLineupIds.length > 0 ? battleLineupIds : squadIds;
  const activeSquadUnits = orderedTeamIds
    .map((id) =>
      enrichedUnits.find((unit) => (unit.instanceId || unit.id) === id && !unit.isStaked)
    )
    .filter(Boolean);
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

  const handleEquipWeaponToUnit = (unit, weapon) => {
    if (!setAllUnits || !setWeapons || !unit) return;
    if (weapon && !canUnitEquipWeapon(unit, weapon)) {
      setToastMsg(`ตัวละครนี้ถือได้เฉพาะอาวุธประจำตัวของตัวเอง`);
      return;
    }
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
    if (mask) {
      setToastMsg('ไม่สามารถกดสวมใส่หน้ากากฮอลโลว์ในหน้านี้ได้ (ใช้งานผ่านปุ่มหน้ากากในฉากต่อสู้)');
      return;
    }
    const uid = unit.instanceId || unit.id;
    const mid = null;
    const isAlreadyEquipped = false;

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

  const highestRank = enrichedUnits.reduce((best, unit) => {
    const order = { UR: 6, SS: 5, S: 4, A: 3, B: 2, C: 1 };
    const r = String(unit?.rarity || 'C').toUpperCase();
    return (order[r] || 1) > (order[best] || 1) ? r : best;
  }, 'C');
  const shortWalletAddress = walletAddress && walletAddress.length > 10
    ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4).toUpperCase()}`
    : walletAddress;
  const leaderUnit = activeSquadUnits[0] || enrichedUnits[0] || null;

  const DAILY_QUESTS = [
    {
      id: 'dq_checkin',
      title: 'รายงานตัวเข้าสู่เซเรเทย์',
      desc: 'เชื่อมต่อเข้าสู่เซเรเทย์ประจำวัน (รีเซ็ต 07:00 น.)',
      ready: true,
      rewardText: '+100 $SOUL',
      claim: () => {
        setTokens((t) => t + 100);
        setToastMsg('รับรางวัลภารกิจ: +100 $SOUL');
      },
    },
    {
      id: 'dq_squad',
      title: 'เตรียมพร้อมกองกำลังพิทักษ์',
      desc: `จัดทีมอย่างน้อย 3 ตัวละคร (${activeSquadUnits.length}/3)`,
      ready: activeSquadUnits.length >= 3,
      rewardText: '+80 $SOUL · +8 แร่เรชิ',
      claim: () => {
        setTokens((t) => t + 80);
        setResources((r) => ({ ...r, reishiOre: (r.reishiOre || 0) + 8 }));
        setToastMsg('รับรางวัลภารกิจ: +80 $SOUL, +8 แร่เรชิ');
      },
    },
    {
      id: 'dq_power',
      title: 'สะสมพลังวิญญาณครบชุด',
      desc: `ครอบครองดาบฟันวิญญาณในคลัง (${enrichedWeapons.length}/1)`,
      ready: enrichedWeapons.length >= 1,
      rewardText: '+120 $SOUL · +1 บัตรนรก',
      claim: () => {
        setTokens((t) => t + 120);
        setResources((r) => ({ ...r, hellTicket: (r.hellTicket || 0) + 1 }));
        setToastMsg('รับรางวัลภารกิจ: +120 $SOUL, +1 บัตรนรก');
      },
    },
  ];

  const handleClaimDailyQuest = (quest) => {
    if (!quest?.ready || claimedDailyQuests[quest.id]) return;
    quest.claim();
    const nextClaimed = { ...claimedDailyQuests, [quest.id]: true };
    setClaimedDailyQuests(nextClaimed);
    try {
      const dayKey = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      localStorage.setItem(`bleach_daily_quests_${dayKey}`, JSON.stringify(nextClaimed));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#09070f] select-none flex flex-col justify-between">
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
      {/* ZONE 1: TOP HUD (Responsive Mobile Portrait / Landscape / PC)  */}
      {/* ============================================================== */}
      <header className="relative z-30 w-full safe-top safe-x pb-1.5 sm:py-2 bg-[#141024]/95 border-b-2 border-[#FACC15]/80 shadow-[0_4px_20px_rgba(0,0,0,0.8)] lobby-landscape-header">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-1.5 md:gap-2 text-xs">
          {/* Row 1 on mobile: Profile + $SOUL + System Icons */}
          <div className="flex items-center justify-between gap-1.5 min-w-0 md:contents">
            {/* Left: Player Profile & Rank */}
            <button
              type="button"
              onClick={() => leaderUnit && handleCharacterClick(leaderUnit)}
              className="flex items-center gap-1.5 sm:gap-2.5 rounded-lg bg-[#231D3B] border border-[#FACC15]/75 hover:border-[#FACC15] px-1.5 sm:px-2.5 py-1 cursor-pointer transition text-left shrink-0"
              title="ดูข้อมูลหัวหน้าหน่วย"
            >
              <div className="w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-md bg-[#141024] border border-[#FACC15]/80 overflow-hidden flex items-center justify-center shrink-0">
                {leaderUnit ? (
                  <CharacterAvatar char={leaderUnit} sizeClass="w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10" noMargin />
                ) : (
                  <SoulSealIcon className="w-6 h-6 sm:w-8 sm:h-8" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs md:text-sm font-black text-white leading-tight truncate">
                  หัวหน้าหน่วย
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#FACC15] leading-tight whitespace-nowrap">
                  ({highestRank}-Rank) · LV.11
                </div>
              </div>
            </button>

            {/* Mobile-only compact $SOUL + 4 icon buttons on Row 1 */}
            <div className="flex md:hidden items-center gap-1 min-w-0 shrink-0">
              <div className="rounded-md bg-[#231D3B] border border-[#FACC15]/75 px-2 py-1 flex items-center gap-1 font-black text-[11px] text-[#FACC15] tabular-nums whitespace-nowrap">
                <PixelCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{tokens.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowMailModal(true)}
                className="relative rounded-md bg-[#231D3B] border border-purple-400/50 p-1.5 cursor-pointer"
                title="กล่องจดหมาย"
              >
                <PixelMailIcon className="w-3.5 h-3.5" />
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-600 border border-white rounded-sm text-white text-[9px] font-bold flex items-center justify-center">
                  1
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowChatModal(true)}
                className="rounded-md bg-[#231D3B] border border-purple-400/50 p-1.5 cursor-pointer"
                title="แชทโลก"
              >
                <PixelChatIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenCodex?.('all')}
                className="rounded-md bg-[#231D3B] border border-purple-400/50 p-1.5 text-amber-200 cursor-pointer"
                title="สารานุกรมเซเรเทย์"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-300" />
              </button>
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="rounded-md bg-[#231D3B] border border-purple-400/50 p-1.5 text-amber-300 cursor-pointer"
                title="คู่มือระบบ"
              >
                <Menu className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Row 2 on mobile (Center + Right on desktop): Energy Bar + Wallet */}
          <div className="flex items-center justify-between gap-1.5 min-w-0 md:contents">
            {/* Center: Energy Bar */}
            <div className="flex-1 md:flex-none min-w-0">
              <EnergyBar
                variant="compact"
                energyState={energyState}
                tokens={tokens}
                maskFragments={resources.hollowMaskFragments || 0}
                error={energyError}
                loading={energyActionLoading}
                onRefill={onRefillEnergy}
              />
            </div>

            {/* Mobile-only compact Wallet pill */}
            <button
              type="button"
              onClick={() => onToggleWallet?.()}
              className="flex md:hidden items-center gap-1 rounded-md bg-[#231D3B] border border-[#FACC15]/70 px-2 py-1 text-[10px] font-bold text-slate-100 cursor-pointer shrink-0"
              title={walletConnected ? 'คลิกเพื่อสลับสถานะ Wallet' : 'คลิกเพื่อเชื่อมต่อ Wallet'}
            >
              <Wallet className="w-3 h-3 text-[#FACC15] shrink-0" />
              <span className="tabular-nums">{walletConnected ? shortWalletAddress : 'Wallet'}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  walletConnected
                    ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.95)]'
                    : 'bg-slate-500'
                }`}
              />
            </button>

            {/* Desktop Right: $SOUL + Wallet + System Shortcuts */}
            <div className="hidden md:flex items-center gap-1.5 lg:gap-2 shrink-0">
              <div className="rounded-lg bg-[#231D3B] border border-[#FACC15]/75 px-2.5 py-1.5 flex items-center gap-1.5 font-black text-[#FACC15] tabular-nums whitespace-nowrap">
                <PixelCoinIcon className="w-4 h-4 shrink-0" />
                <span>{tokens.toLocaleString()} $SOUL</span>
              </div>

              <button
                type="button"
                onClick={() => onToggleWallet?.()}
                className="rounded-lg bg-[#231D3B] border border-[#FACC15]/70 hover:border-[#FACC15] px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-100 cursor-pointer transition whitespace-nowrap"
                title={walletConnected ? 'คลิกเพื่อสลับสถานะ Wallet' : 'คลิกเพื่อเชื่อมต่อ Wallet'}
              >
                <Wallet className="w-3.5 h-3.5 text-[#FACC15]" />
                <span className="tabular-nums">{walletConnected ? shortWalletAddress : 'เชื่อมต่อ Wallet'}</span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    walletConnected
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]'
                      : 'bg-slate-500'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setShowMailModal(true)}
                className="relative rounded-md bg-[#231D3B] border border-purple-400/50 hover:border-[#FACC15] p-1.5 cursor-pointer"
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
                className="rounded-md bg-[#231D3B] border border-purple-400/50 hover:border-[#FACC15] p-1.5 cursor-pointer"
                title="แชทโลก"
              >
                <PixelChatIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenCodex?.('all')}
                className="rounded-md bg-[#231D3B] border border-purple-400/50 hover:border-[#FACC15] px-2 py-1.5 text-amber-200 flex items-center gap-1 cursor-pointer"
                title="สารานุกรมเซเรเทย์"
              >
                <BookOpen className="w-4 h-4 text-amber-300" />
                <span className="hidden xl:inline font-bold">สารานุกรม</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="rounded-md bg-[#231D3B] border border-purple-400/50 hover:border-[#FACC15] p-1.5 text-amber-300 cursor-pointer"
                title="คู่มือระบบ"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================== */}
      {/* ZONE 2: LEFT QUICK MENU (Compact Icon Rail on Mobile, Full PC) */}
      {/* ============================================================== */}
      <div className="relative z-20 flex items-start justify-between px-2 sm:px-4 pt-2 sm:pt-3 pointer-events-none">
        {/* Left Quick Menu: Compact square icon rail on mobile so heroes stay 100% visible */}
        <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 w-14 md:w-56">
          <button
            type="button"
            onClick={() => setShowLuckyBoxModal(true)}
            className="group rounded-lg bg-[#141024]/92 hover:bg-[#231D3B] border border-[#FACC15]/75 md:border-2 hover:border-[#FACC15] p-1.5 md:px-3 md:py-2 flex flex-col md:flex-row items-center gap-0.5 md:gap-2.5 text-center md:text-left shadow-[0_4px_16px_rgba(0,0,0,0.75)] cursor-pointer transition"
            title="กล่องสุ่มนำโชค (รีเซ็ต 07:00)"
          >
            <div className="w-8 h-8 md:w-9 md:h-9 rounded-md bg-[#231D3B] border border-[#FACC15]/60 flex items-center justify-center shrink-0">
              <PixelGiftIcon className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <span className="md:hidden text-[9px] font-black text-amber-200 leading-tight truncate w-full">
              สุ่มฟรี
            </span>
            <div className="hidden md:block min-w-0">
              <div className="text-xs sm:text-sm font-black text-white group-hover:text-[#FACC15] truncate">
                กล่องสุ่มนำโชค
              </div>
              <div className="text-[10px] font-bold text-amber-200/80 truncate">
                (รีเซ็ต 07:00)
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setShowDailyQuestsModal(true)}
            className="group relative rounded-lg bg-[#141024]/92 hover:bg-[#231D3B] border border-[#FACC15]/75 md:border-2 hover:border-[#FACC15] p-1.5 md:px-3 md:py-2 flex flex-col md:flex-row items-center gap-0.5 md:gap-2.5 text-center md:text-left shadow-[0_4px_16px_rgba(0,0,0,0.75)] cursor-pointer transition"
            title={`ภารกิจรายวัน (${Object.keys(claimedDailyQuests).length}/3)`}
          >
            <div className="w-8 h-8 md:w-9 md:h-9 rounded-md bg-[#231D3B] border border-[#FACC15]/60 flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4 md:w-5 md:h-5 text-amber-300" />
            </div>
            <span className="md:hidden text-[9px] font-black text-emerald-300 leading-tight truncate w-full">
              ภารกิจ
            </span>
            <div className="hidden md:block min-w-0">
              <div className="text-xs sm:text-sm font-black text-white group-hover:text-[#FACC15] truncate">
                ภารกิจรายวัน
              </div>
              <div className="text-[10px] font-bold text-emerald-300/90 truncate">
                {Object.keys(claimedDailyQuests).length}/3 รับรางวัลแล้ว
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              const clearedMax = energyState?.highestClearedZone || 0;
              if (clearedMax >= 1) {
                setSelectedZone(clearedMax);
                setSelectedSubStage(10);
                setMapInitialBounty(true);
                setShowMapModal(true);
              } else if (onStartDailyBossBounty) {
                const unlockedSub1 = Math.min(10, Math.max(0, Number(zoneSubProgress?.[1] || 0)) + 1);
                setSelectedZone(1);
                setSelectedSubStage(unlockedSub1);
                setMapInitialBounty(false);
                setShowMapModal(true);
              } else {
                onOpenDivisionModal(11);
              }
            }}
            className="group rounded-lg bg-[#141024]/92 hover:bg-[#231D3B] border border-[#FACC15]/75 md:border-2 hover:border-[#FACC15] p-1.5 md:px-3 md:py-2 flex flex-col md:flex-row items-center gap-0.5 md:gap-2.5 text-center md:text-left shadow-[0_4px_16px_rgba(0,0,0,0.75)] cursor-pointer transition"
            title="ปราบบอสประจำวัน"
          >
            <div className="w-8 h-8 md:w-9 md:h-9 rounded-md bg-[#231D3B] border border-rose-400/60 flex items-center justify-center shrink-0">
              <PixelSkullIcon className="w-5 h-5 md:w-6 md:h-6" />
            </div>
            <span className="md:hidden text-[9px] font-black text-rose-300 leading-tight truncate w-full">
              บอส
            </span>
            <div className="hidden md:block min-w-0">
              <div className="text-xs sm:text-sm font-black text-white group-hover:text-[#FACC15] truncate">
                ปราบบอสประจำวัน
              </div>
              <div className="text-[10px] font-bold text-rose-300 truncate">
                {energyState?.dailyBossBountyClaimed ? 'ปราบแล้ววันนี้' : '5 Energy · ล่ารางวัลใหญ่'}
              </div>
            </div>
          </button>
        </div>

        {/* Top-Right: Compact Server Notice Ticker */}
        <div className="pointer-events-auto hidden md:flex flex-col items-end gap-2">
          {tickerVisible && (
            <div className="rounded-lg bg-[#141024]/90 border border-[#FACC15]/55 px-3 py-1.5 flex items-center gap-2 text-[11px] max-w-sm shadow-lg">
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
        </div>
      </div>

      {/* ============================================================== */}
      {/* ZONE 3: 5-CHARACTER SHOWCASE STAGE                             */}
      {/* ============================================================== */}
      <div className="relative z-10 flex-1 min-h-0 w-full max-w-6xl mx-auto flex items-center justify-center pointer-events-none">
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
              className="pointer-events-none lobby-landscape-stage-slot"
            >
              {unit ? (
                <div
                  onClick={() => handleCharacterClick(unit)}
                  className="pointer-events-auto cursor-pointer group relative flex flex-col items-center transition-transform hover:-translate-y-2 select-none"
                >
                  <div className="relative z-10 flex flex-col items-center mb-0.5 sm:mb-1 transition-transform group-hover:scale-105">
                    <span className={`rounded-sm px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-black leading-none border ${
                      rarityVisual.isRainbow
                        ? 'ur-rainbow-badge border-white/80 tracking-[0.18em] shadow-[0_0_10px_rgba(244,114,182,0.75)]'
                        : rarityVisual.badgeClass
                    }`}>
                      {unit.rarity}
                    </span>
                    <div className={`pixel-frame-dark px-1.5 sm:px-2.5 py-0.5 flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-[11px] tabular-nums ${
                      unit.rarity === 'UR'
                        ? 'font-black text-white tracking-wide drop-shadow-[0_1px_2px_rgba(15,23,42,1)]'
                        : 'font-bold text-white'
                    }`}>
                      <span className="text-amber-300">Lv.{unit.level || 1}</span>
                      <span className="truncate max-w-[60px] sm:max-w-[92px]">{unit.name.split(' ')[0]}</span>
                    </div>
                  </div>
                  <div className={`relative z-10 ${isClicked ? 'animate-bounce' : ''}`}>
                    <div className={unit.faction === 'captain' ? '' : '-scale-x-100'}>
                      <CharacterAvatar
                        char={unit}
                        animated={true}
                        sizeClass={isCenter ? 'w-20 h-20 sm:w-28 sm:h-28' : 'w-16 h-16 sm:w-24 sm:h-24'}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedSquadSlotIndex(idx);
                        setShowTeamModal(true);
                      }}
                      aria-label={`เปลี่ยนตัวละครในช่องที่ ${idx + 1}`}
                      title={`เปลี่ยนตัวละครในช่องที่ ${idx + 1}`}
                      className="pointer-events-auto absolute -right-1.5 sm:-right-2 top-0.5 sm:top-1 z-20 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full border border-amber-200 bg-slate-950/90 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.65)] transition hover:scale-110 hover:bg-amber-500 hover:text-slate-950 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3 sm:h-4 sm:w-4" />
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
                  className="pointer-events-auto group flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 border-cyan-200/80 bg-slate-950/85 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.6)] cursor-pointer transition-all hover:scale-110 hover:border-white hover:bg-cyan-900/80 hover:shadow-[0_0_26px_rgba(34,211,238,0.9)]"
                >
                  <Plus className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={3} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* ZONE 4: 13 DIVISIONS SIDE DRAWER (Right edge on Mobile, Left PC)*/}
      {/* ============================================================== */}
      <div className="absolute right-0 md:left-0 md:right-auto top-[45%] md:top-1/2 -translate-y-1/2 z-40">
        <button
          type="button"
          onClick={() => setIsDrawerOpen(!isDrawerOpen)}
          className="rounded-l-xl md:rounded-l-none md:rounded-r-xl bg-[#1B1531]/95 hover:bg-[#231D3B] border-y-2 border-l-2 md:border-l-0 md:border-r-2 border-[#FACC15]/80 text-[#FACC15] py-2.5 sm:py-3 px-1.5 sm:px-2 flex flex-col items-center gap-1 sm:gap-1.5 shadow-[0_4px_18px_rgba(0,0,0,0.65)] cursor-pointer transition"
          title="13 หน่วยพิทักษ์เซเรเทย์"
        >
          <PixelToriiIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="[writing-mode:vertical-lr] tracking-widest text-[9px] sm:text-[10px] font-black">
            13 หน่วย
          </span>
          <ChevronRight
            className={`w-3.5 h-3.5 transition-transform rotate-180 md:rotate-0 ${isDrawerOpen ? 'md:rotate-180 !rotate-0' : ''}`}
          />
        </button>

        {isDrawerOpen && (
          <div className="absolute right-full md:left-full md:right-auto top-1/2 -translate-y-1/2 mr-2 md:mr-0 md:ml-2 w-[78vw] max-w-xs sm:w-80 pixel-frame p-3 space-y-2 max-h-[75dvh] overflow-y-auto z-50">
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
              <button
                type="button"
                onClick={() => {
                  onOpenInventoryModal?.();
                  setIsDrawerOpen(false);
                }}
                className="pixel-slot border-[#FACC15]/70 hover:border-[#FACC15] bg-[#231D3B] p-2 text-left flex items-center gap-2.5 cursor-pointer transition"
              >
                <div className="w-8 h-8 rounded bg-[#141024] border border-[#FACC15]/60 flex items-center justify-center shrink-0">
                  <PixelBagIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black text-[#FACC15] truncate">คลังเก็บของ / กระเป๋า</div>
                  <div className="text-[10px] text-slate-300 truncate">ดาบ • หน้ากาก • คัมภีร์ • วัตถุดิบ</div>
                </div>
              </button>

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
      {/* ZONE 5: BOTTOM NAVIGATION DOCK (Mobile 2-Tier / Desktop 1-Row) */}
      {/* ============================================================== */}
      <footer className="relative z-30 w-full safe-x safe-bottom pt-1.5 sm:py-2 bg-[#141024]/95 border-t-2 border-[#FACC15]/85 shadow-[0_-6px_24px_rgba(0,0,0,0.85)] flex flex-col-reverse lg:flex-row lg:items-center lg:justify-between gap-1.5 lg:gap-2.5 lobby-landscape-footer">
        {/* Left/Bottom: 8 Uniform Dock Items with hidden scrollbar & zero text collisions */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar w-full lg:w-auto py-0.5">
          <button
            type="button"
            onClick={() => {
              setSelectedSquadSlotIndex(null);
              setShowTeamModal(true);
            }}
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="จัดทีม (สูงสุด 5 ตัว)"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/team.png" alt="จัดทีม" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              จัดทีม
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInventoryModal?.()}
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="คลังเก็บของ / กระเป๋าอุปกรณ์"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/bag.png" alt="คลังเก็บของ" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              คลังของ
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setMeridianModalUnitId(
                activeSquadUnits[0]?.instanceId || activeSquadUnits[0]?.id || '__default__'
              )
            }
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="เปิดจุดชีพจรวิญญาณ 7 จุด"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/meridian.png" alt="ชีพจรวิญญาณ" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              ชีพจร
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenMarketplaceModal ? onOpenMarketplaceModal() : onOpenDivisionModal(8)
            }
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="ตลาดซื้อขาย NFT & ร้านค้าวิญญาณ"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/market.png" alt="ตลาด NFT" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              ตลาด NFT
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(12)}
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="โรงหลอม & หน้ากาก (หน่วย 12)"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/weapon.png" alt="อาวุธ" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              อาวุธ
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(1)}
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="ประตูเซ็นไกมง (หน่วย 1)"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/gacha.png" alt="สุ่ม" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              สุ่ม
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(4)}
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="หน่วยรักษาที่ 4"
          >
            <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-visible shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/heal.png" alt="รักษา" className="w-full h-full object-cover rounded-lg" />
              {injuredCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 border border-white text-white text-[9px] font-bold flex items-center justify-center leading-none">
                  {injuredCount}
                </span>
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              รักษา
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenDivisionModal(6)}
            className="group w-[60px] sm:w-[68px] flex flex-col items-center justify-center gap-1 px-0.5 py-1 rounded-lg hover:bg-[#231D3B]/90 border border-transparent hover:border-[#FACC15]/60 cursor-pointer transition shrink-0"
            title="กิลด์ตระกูลขุนนาง (หน่วย 6)"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden shadow-[0_2px_10px_rgba(0,0,0,0.65)] group-hover:brightness-110 transition">
              <img src="/icons/dock/guild.png" alt="กิลด์" className="w-full h-full object-cover" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-100 group-hover:text-[#FACC15] leading-none truncate w-full text-center">
              กิลด์
            </span>
          </button>
        </div>

        {/* Right/Top: Primary BATTLE CTA Row (Fits 100% cleanly on mobile portrait & landscape) */}
        <div className="flex items-center gap-2 w-full lg:w-auto shrink-0">
          <button
            type="button"
            onClick={() => (onOpenArenaModal ? onOpenArenaModal() : onOpenDivisionModal(9))}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#231D3B] border border-rose-400/70 hover:border-[#FACC15] text-xs font-black text-rose-200 hover:text-[#FACC15] cursor-pointer transition whitespace-nowrap shrink-0"
            title="ลานประลองเซเรเทย์ & ศึกชิงเก้าอี้หัวหน้าหน่วย 13"
          >
            <PixelSwordIcon className="w-4 h-4 shrink-0" />
            <span>ลานประลอง</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextUnlocked = Math.min(10, Math.max(1, (energyState?.highestClearedZone || 0) + 1));
              const isZoneCleared = nextUnlocked <= (energyState?.highestClearedZone || 0);
              const clearedSub = isZoneCleared
                ? 10
                : Math.max(0, Math.min(10, Number(zoneSubProgress?.[nextUnlocked] || 0)));
              const nextSub = nextUnlocked <= 3 ? Math.min(10, clearedSub + 1) : 1;
              setSelectedZone(nextUnlocked);
              setSelectedSubStage(nextSub);
              setMapInitialBounty(false);
              setShowMapModal(true);
            }}
            className="flex-1 lg:flex-none px-4 sm:px-6 py-2 rounded-xl bg-gradient-to-b from-[#6b21a8] via-[#4c1d95] to-[#2e1065] border-2 border-[#FACC15] shadow-[0_0_20px_rgba(250,204,21,0.45)] hover:brightness-115 flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <PixelSwordIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[#FACC15] shrink-0" />
            <div className="text-left leading-tight">
              <div className="text-xs sm:text-sm font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,1)] whitespace-nowrap">
                ออกรบ / เลือกโซน
              </div>
              <div className="text-[9px] sm:text-[10px] font-black tracking-[0.2em] text-[#FACC15] text-center">
                (BATTLE)
              </div>
            </div>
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
                    {enrichedWeapons
                      .filter((w) => canUnitEquipWeapon(u, w))
                      .map((w, idx) => {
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
                    {enrichedWeapons.filter((w) => canUnitEquipWeapon(u, w)).length === 0 && (
                      <div className="col-span-full text-xs text-slate-400">
                        ยังไม่มีอาวุธประจำตัวของ {u.name} ในคลัง
                      </div>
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
                      หน้ากากประจำตัวของ {u.name} (ใช้งานได้เฉพาะในฉากต่อสู้ · ไม่สามารถกดสวมใส่จากหน้านี้)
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
                              disabled
                              className="p-2 text-left flex items-center gap-2.5 rounded transition-all pixel-slot opacity-65 cursor-not-allowed border-slate-700/70"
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
                                  ) : (
                                    <span className="text-slate-400 font-bold">🔒 ไม่สามารถกดสวมใส่ได้ (ใช้ในฉากต่อสู้)</span>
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
      <TeamManageModal
        isOpen={showTeamModal}
        onClose={closeTeamModal}
        enrichedUnits={enrichedUnits}
        squadIds={squadIds}
        setSquadIds={setSquadIds}
        squadSlotIds={squadSlotIds}
        setSquadSlotIds={setSquadSlotIds}
        selectedSquadSlotIndex={selectedSquadSlotIndex}
        setSelectedSquadSlotIndex={setSelectedSquadSlotIndex}
        onOpenUpgrade={(uid) => setMeridianModalUnitId(uid)}
        onOpenGear={() => {
          closeTeamModal();
          onOpenDivisionModal(12);
        }}
      />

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  if (onOpenArenaModal) {
                    onOpenArenaModal();
                  } else {
                    onOpenDivisionModal(9);
                  }
                  setShowBattleModal(false);
                }}
                className="pixel-slot hover:border-[#FACC15] p-4 flex flex-col items-center text-center gap-2 cursor-pointer"
              >
                <PixelSwordIcon className="w-8 h-8" />
                <div className="text-sm font-black text-rose-300">ลานประลองเซเรเทย์</div>
                <div className="font-pixel text-[10px] text-amber-300">Ranked &amp; 13 หน่วย</div>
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

              <button
                type="button"
                onClick={() => {
                  setShowBattleModal(false);
                  onOpenSpriteSandbox?.();
                }}
                className="pixel-slot hover:border-cyan-400 p-4 flex flex-col items-center text-center gap-2 cursor-pointer"
              >
                <PixelBoltIcon className="w-8 h-8" />
                <div className="text-sm font-black text-cyan-300">จำลองต่อสู้ 2x4 Sprite</div>
                <div className="font-pixel text-[10px] text-purple-300">Sword Slash &amp; Kido Cast</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: Zone Selection Map (Zones 1-10 + Daily Boss Bounty)   */}
      {/* ============================================================== */}
      {showMapModal && (
        <ZoneSelectionModal
          isOpen={showMapModal}
          onClose={() => {
            setShowMapModal(false);
            setMapInitialBounty(false);
          }}
          selectedZone={selectedZone}
          onSelectZone={setSelectedZone}
          selectedSubStage={selectedSubStage}
          onSelectSubStage={setSelectedSubStage}
          highestClearedZone={energyState?.highestClearedZone || 0}
          zoneStars={zoneStars}
          zoneSubProgress={zoneSubProgress}
          energyState={energyState}
          energyError={energyError}
          energyActionLoading={energyActionLoading}
          onRefillEnergy={onRefillEnergy}
          tokens={tokens}
          walletConnected={walletConnected}
          walletAddress={walletAddress}
          leadUnit={leaderUnit}
          enrichedUnits={enrichedUnits}
          battleLineupIds={battleLineupIds}
          onUpdateBattleLineup={setBattleLineupIds}
          getTotalPower={getTotalPower}
          initialDailyBossBounty={mapInitialBounty}
          onEnterBattle={onEnterZoneBattle}
        />
      )}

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

      {showDailyQuestsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowDailyQuestsModal(false)}
        >
          <div
            className="max-w-lg w-full rounded-lg bg-[#141024] border-2 border-[#FACC15] p-4 space-y-3 shadow-2xl text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#FACC15]/40 pb-2">
              <h3 className="text-sm font-black text-[#FACC15] flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                <span>ภารกิจรายวัน (รีเซ็ต 07:00 น.)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowDailyQuestsModal(false)}
                className="p-1 rounded bg-[#231D3B] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {DAILY_QUESTS.map((q) => {
                const claimed = Boolean(claimedDailyQuests[q.id]);
                return (
                  <div
                    key={q.id}
                    className="rounded-md bg-[#231D3B] border border-purple-400/40 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white">{q.title}</div>
                      <div className="text-[11px] text-slate-300">{q.desc}</div>
                      <div className="text-[10px] font-bold text-[#FACC15] mt-0.5">
                        รางวัล: {q.rewardText}
                      </div>
                    </div>
                    {claimed ? (
                      <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-400/60 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> รับแล้ว
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!q.ready}
                        onClick={() => handleClaimDailyQuest(q)}
                        className="px-3 py-1.5 rounded bg-gradient-to-b from-[#FACC15] to-[#ca8a04] text-slate-950 text-xs font-black cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                      >
                        รับรางวัล
                      </button>
                    )}
                  </div>
                );
              })}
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
