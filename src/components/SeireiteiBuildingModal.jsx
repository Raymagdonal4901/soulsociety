import React, { useEffect, useState } from 'react';
import { X, Play, RotateCcw, BookOpen } from 'lucide-react';
import { SEIREITEI_DIVISIONS } from '../data/seireiteiDivisions';
import {
  FUSION_RULES,
  HIGH_RISK_DUNGEON_CONFIG,
  RAID_BOSS_TEMPLATES,
  enrichMaskStats,
  enrichUnitStats,
  enrichWeaponStats,
} from '../data/economySchema';
import {
  calculateStakingBuffs,
  getBlacksmithUpgradeRates,
} from '../utils/gameEconomy';
import { resolveWeaponDisplay } from '../data/weapons';
import { DivisionEmblemIcon } from './DivisionEmblemIcon';
import { CharacterAvatar, WeaponIcon, MaskIcon } from './CharacterAvatar';
import { SenkaimonModal, HellButterfly } from './SenkaimonModal';
import { MarketplacePanel } from './MarketplacePanel';
import {
  UNIFIED_SUMMON_TIERS,
  SENKAIMON_PITY_LIMITS,
  RARITY_RANK_SCORE,
  getRarityVisual,
  rollUnifiedSummonBatch,
} from '../data/rarityEffects';
import { REAPER_POOL } from '../data/reapers';
import { CHARACTER_POOL } from '../data/characters';
import { ARRANCAR_POOL } from '../data/arrancars';
import {
  PixelCoinIcon,
  PixelTicketIcon,
  PixelShardIcon,
  PixelOreIcon,
  PixelSkullIcon,
  PixelBoltIcon,
  PixelToriiIcon,
  PixelFlaskIcon,
  PixelButterflyIcon,
  PixelSwordIcon,
  PixelShieldIcon,
  PixelBootIcon,
  PixelHammerIcon,
  PixelPotionIcon,
  PixelScrollIcon,
  PixelCrownIcon,
  PixelCompassIcon,
  PixelGuildIcon,
  PixelMaskIcon,
} from './PixelIcons';

function rollSuccess(rate) {
  return Math.random() < rate;
}

const RARITY_DOT_COLOR = {
  UR: 'bg-gradient-to-tr from-rose-400 via-amber-300 to-cyan-400',
  SS: 'bg-rose-500',
  S: 'bg-amber-400',
  A: 'bg-purple-400',
  B: 'bg-emerald-400',
  C: 'bg-sky-400',
};

export function SeireiteiBuildingModal({
  initialDivisionId = 1,
  onClose,
  tokens = 650,
  setTokens,
  resources = { soulShard: 60, reishiOre: 35, hollowCore: 6, hellTicket: 2, protectionScroll: 2 },
  setResources,
  allUnits = [],
  setAllUnits,
  weapons = [],
  setWeapons,
  masks = [],
  setMasks,
  _squadIds = [],
  patrolZoneStage = 1,
  setPatrolZoneStage,
  patrolRunning = false,
  setPatrolRunning,
  _raidState,
  setRaidState,
  guildState,
  setGuildState,
  market,
  onMarketBuy,
  onMarketList,
  onMarketCancel,
  onMarketUpdatePrice,
  onMarketInstantSell,
  onStartTurnBasedCombat,
  pityState: externalPityState,
  setPityState: setExternalPityState,
  onOpenCodex,
}) {
  const [activeDivId, _setActiveDivId] = useState(initialDivisionId || 1);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [notice, setNotice] = useState(null); // { ok: boolean, text: string }

  // Division 1 state (Summon & Fusion)
  const [div1Tab, setDiv1Tab] = useState('summon'); // 'summon' | 'fuse'
  const [fuseTier, setFuseTier] = useState('C');
  const [fuseSelectedIds, setFuseSelectedIds] = useState([]);
  const [gachaResult, setGachaResult] = useState(null);
  const [fusionResult, setFusionResult] = useState(null);
  const [senkaimonSession, setSenkaimonSession] = useState(null);
  const [localPityState, setLocalPityState] = useState({ pitySS: 0, pityUR: 0 });
  const activePityState = externalPityState || localPityState;

  // Division 2 state (Expedition missions)
  const [expeditions, setExpeditions] = useState([
    {
      id: 'exp_1',
      title: 'ลาดตระเวนเซ็นไกมง',
      reqSpd: 105,
      durationSec: 30,
      rewardSoul: 45,
      rewardOre: 3,
      rewardTicket: 1,
      assignedUnitId: null,
      finishTs: 0,
    },
    {
      id: 'exp_2',
      title: 'แทรกซึมการ์กันต้า',
      reqSpd: 115,
      durationSec: 60,
      rewardSoul: 90,
      rewardCore: 1,
      rewardTicket: 2,
      assignedUnitId: null,
      finishTs: 0,
    },
    {
      id: 'exp_3',
      title: 'สอดแนมฮูเอโกมุนโด้',
      reqSpd: 125,
      durationSec: 120,
      rewardSoul: 180,
      rewardCore: 2,
      rewardTicket: 3,
      assignedUnitId: null,
      finishTs: 0,
    },
  ]);

  // Division 3 state (Wave Defense)
  const [defenseWave, setDefenseWave] = useState(1);
  const [wallHp, setWallHp] = useState(1000);
  const [defenseLog, setDefenseLog] = useState([
    'กำแพงเซเรเทย์ 1,000/1,000 HP พร้อมปะทะระลอกที่ 1',
  ]);
  const [isDefending, setIsDefending] = useState(false);

  // Division 4 state (Infirmary)
  const [freeRestCooldownUntil, setFreeRestCooldownUntil] = useState(0);

  // Division 5 state (Kido Scripture Library)
  const [selectedKidoUnitId, setSelectedKidoUnitId] = useState(null);

  // Division 7 state (Armor Forge)
  const [armorGear, setArmorGear] = useState([
    { id: 'arm_1', name: 'เกราะอกเหล็กวิญญาณ', defBonus: 30, hpBonus: 150, costOre: 15, costSoul: 40, level: 1 },
    { id: 'arm_2', name: 'เครื่องรางเกราะสะท้อน', defBonus: 45, hpBonus: 220, costOre: 20, costSoul: 65, level: 0 },
    { id: 'arm_3', name: 'เกราะแขนพิทักษ์ชีพ', defBonus: 25, hpBonus: 120, costOre: 10, costSoul: 30, level: 1 },
  ]);

  // Division 9 state (PvP Arena)
  const [pvpRankPoints, setPvpRankPoints] = useState(1480);
  const [pvpOpponent] = useState({
    name: 'กัปตันเคียวราคุ',
    rp: 1475,
    team: ['Aizen', 'Grimmjow', 'Ulquiorra', 'Hitsugaya', 'Yamamoto'],
  });
  const [pvpLog, setPvpLog] = useState('');

  // Division 12 state (Zanpakuto Forge & Visored Mask)
  const [div12Tab, setDiv12Tab] = useState('smith');
  const [selectedWeaponId, setSelectedWeaponId] = useState(() => weapons[0]?.id || null);
  const [useProtScroll, setUseProtScroll] = useState(false);

  // Division 13 state (Hell Dungeon & Staking)
  const [div13Tab, setDiv13Tab] = useState('staking');

  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const showNotice = (text, ok = true) => {
    setNotice({ ok, text });
  };

  const enrichedUnits = allUnits.map(enrichUnitStats);
  const enrichedWeapons = weapons.map(enrichWeaponStats);
  const enrichedMasks = masks.map(enrichMaskStats);
  const stakingBuffs = calculateStakingBuffs(enrichedUnits, enrichedWeapons);

  const currentDiv = SEIREITEI_DIVISIONS.find((d) => d.id === activeDivId) || SEIREITEI_DIVISIONS[0];

  // --- Division 1 Handlers ---
  const handleDiv1Summon = (count) => {
    const cost = count * 40;
    if (tokens < cost) {
      showNotice(`ต้องการ ${cost} $SOUL`, false);
      return;
    }
    setNotice(null);
    setTokens((t) => t - cost);

    const pool = [...REAPER_POOL, ...CHARACTER_POOL, ...ARRANCAR_POOL];
    const { units: summoned, nextPityState } = rollUnifiedSummonBatch(count, activePityState, pool);

    if (setExternalPityState) {
      setExternalPityState(nextPityState);
    } else {
      setLocalPityState(nextPityState);
    }

    setAllUnits((prev) => [...prev, ...summoned]);
    setGachaResult(summoned);
    setSenkaimonSession({
      id: `senkai_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      units: summoned,
    });
  };

  const handleDiv1Fuse = () => {
    if (fuseSelectedIds.length !== 3) return;
    const rule = FUSION_RULES[fuseTier];
    if (tokens < rule.costSoul) {
      showNotice(`ต้องการ ${rule.costSoul} $SOUL`, false);
      return;
    }

    setNotice(null);
    setTokens((t) => t - rule.costSoul);
    setAllUnits((prev) => prev.filter((u) => !fuseSelectedIds.includes(u.instanceId || String(u.id))));

    const possibleNext = rule.nextOptions;
    const targetRarity = possibleNext[Math.floor(Math.random() * possibleNext.length)];
    const candidatePool = [...REAPER_POOL, ...CHARACTER_POOL, ...ARRANCAR_POOL].filter(
      (u) => u.rarity === targetRarity
    );
    const resultTemplate =
      candidatePool[Math.floor(Math.random() * candidatePool.length)] || CHARACTER_POOL[0];

    const inferredFaction =
      resultTemplate.faction ||
      (resultTemplate.image?.includes('/arrancars/')
        ? 'arrancar'
        : resultTemplate.image?.includes('/captains/')
          ? 'captain'
          : 'reaper');

    const newUnit = {
      ...resultTemplate,
      templateId: resultTemplate.templateId ?? resultTemplate.id,
      faction: inferredFaction,
      instanceId: `fused_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      level: 1,
      exp: 0,
      equippedWeaponId: null,
      equippedMaskId: null,
      isStaked: false,
      injured: false,
      kidoLevel: 1,
    };

    setAllUnits((prev) => [newUnit, ...prev]);
    setFuseSelectedIds([]);
    setFusionResult(newUnit);
    showNotice(`หลอมสำเร็จ: [${newUnit.rarity}] ${newUnit.name}`, true);
  };

  // --- Division 2 Handlers ---
  const handleStartExpedition = (expId, unitId) => {
    setExpeditions((prev) =>
      prev.map((exp) =>
        exp.id === expId
          ? { ...exp, assignedUnitId: unitId, finishTs: Date.now() + exp.durationSec * 1000 }
          : exp
      )
    );
  };

  const handleSpeedUpExpedition = (expId, cost = 20) => {
    if (tokens < cost) {
      showNotice(`ต้องการ ${cost} $SOUL`, false);
      return;
    }
    setTokens((t) => t - cost);
    setExpeditions((prev) =>
      prev.map((exp) => (exp.id === expId ? { ...exp, finishTs: Date.now() } : exp))
    );
  };

  const handleClaimExpedition = (exp) => {
    setTokens((t) => t + exp.rewardSoul);
    setResources((r) => ({
      ...r,
      hellTicket: (r.hellTicket || 0) + (exp.rewardTicket || 0),
      reishiOre: (r.reishiOre || 0) + (exp.rewardOre || 0),
      hollowCore: (r.hollowCore || 0) + (exp.rewardCore || 0),
    }));

    setExpeditions((prev) =>
      prev.map((item) =>
        item.id === exp.id ? { ...item, assignedUnitId: null, finishTs: 0 } : item
      )
    );
    showNotice(
      `รับรางวัล +${exp.rewardSoul} $SOUL${exp.rewardTicket ? ` · +${exp.rewardTicket} บัตร` : ''}`,
      true
    );
  };

  // --- Division 3 Handlers ---
  const handleRunWaveDefense = () => {
    setIsDefending(true);
    setTimeout(() => {
      const dmg = Math.floor(Math.random() * 80) + 40;
      const newWall = Math.max(0, wallHp - dmg);
      setWallHp(newWall);

      const rewardSoul = 35 + defenseWave * 15;
      setTokens((t) => t + rewardSoul);
      setResources((r) => ({
        ...r,
        reishiOre: (r.reishiOre || 0) + 2,
        soulShard: (r.soulShard || 0) + 5,
      }));

      setDefenseLog((prev) => [
        `[W${defenseWave}] ชนะ +${rewardSoul} $SOUL (กำแพง -${dmg} HP)`,
        ...prev.slice(0, 5),
      ]);

      setDefenseWave((w) => (w < 10 ? w + 1 : 1));
      setIsDefending(false);
    }, 500);
  };

  // --- Division 4 Handlers ---
  const handleHealAllSoul = () => {
    if (tokens < 50) {
      showNotice('ต้องการ 50 $SOUL', false);
      return;
    }
    setTokens((t) => t - 50);
    setAllUnits((prev) => prev.map((u) => ({ ...u, hp: 100, stamina: 100, injured: false })));
    showNotice('ฟื้นฟูทั้งทีม 100% สำเร็จ', true);
  };

  const handleFreeRestAll = () => {
    setAllUnits((prev) =>
      prev.map((u) => ({
        ...u,
        hp: Math.min(100, (u.hp || 100) + 30),
        stamina: Math.min(100, (u.stamina || 100) + 35),
        injured: false,
      }))
    );
    setFreeRestCooldownUntil(Date.now() + 60 * 1000);
    showNotice('พักฟื้นทั้งทีมสำเร็จ (+30 HP / +35 STM)', true);
  };

  // --- Division 5 Handlers ---
  const handleUpgradeKido = (unitId) => {
    if (tokens < 35 || (resources.soulShard || 0) < 15) {
      showNotice('ต้องการ 35 $SOUL และ 15 เศษวิญญาณ', false);
      return;
    }
    setTokens((t) => t - 35);
    setResources((r) => ({ ...r, soulShard: Math.max(0, (r.soulShard || 0) - 15) }));

    setAllUnits((prev) =>
      prev.map((u) => {
        if ((u.instanceId || u.id) === unitId) {
          return {
            ...u,
            kidoLevel: (u.kidoLevel || 1) + 1,
            baseAtk: (u.baseAtk || 25) + 4,
            def: (u.def || 15) + 3,
            speed: (u.speed || 110) + 2,
          };
        }
        return u;
      })
    );
    showNotice('อัปเกรดวิถีมารสำเร็จ (+ATK/+DEF/+SPD)', true);
  };

  // --- Division 6 Handlers ---
  const handleDonateGuild = () => {
    if (tokens < 50) {
      showNotice('ต้องการ 50 $SOUL', false);
      return;
    }
    setTokens((t) => t - 50);
    if (setGuildState) {
      setGuildState((prev) => ({
        ...prev,
        myContribution: (prev.myContribution || 0) + 50,
      }));
    }
    showNotice('บริจาคเข้ากิลด์สำเร็จ (+50 เกียรติยศ)', true);
  };

  // --- Division 7 Handlers ---
  const handleUpgradeArmor = (armId) => {
    const arm = armorGear.find((a) => a.id === armId);
    if (!arm) return;
    if (tokens < arm.costSoul || (resources.reishiOre || 0) < arm.costOre) {
      showNotice(`ต้องการ ${arm.costSoul} $SOUL และ ${arm.costOre} แร่`, false);
      return;
    }

    setTokens((t) => t - arm.costSoul);
    setResources((r) => ({ ...r, reishiOre: Math.max(0, (r.reishiOre || 0) - arm.costOre) }));
    setArmorGear((prev) =>
      prev.map((a) => (a.id === armId ? { ...a, level: a.level + 1 } : a))
    );
    showNotice(`ตีบวก ${arm.name} +${arm.level + 1} สำเร็จ`, true);
  };

  // --- Division 8 uses real-time MarketplacePanel ---

  // --- Division 9 Handlers ---
  const handlePvpBattle = () => {
    const win = Math.random() > 0.35;
    if (win) {
      const rpGain = 25;
      const soulGain = 60;
      setPvpRankPoints((rp) => rp + rpGain);
      setTokens((t) => t + soulGain);
      setPvpLog(`WIN +${rpGain} RP · +${soulGain} $SOUL`);
    } else {
      const rpLoss = 12;
      setPvpRankPoints((rp) => Math.max(1000, rp - rpLoss));
      setPvpLog(`LOSE -${rpLoss} RP`);
    }
  };

  // --- Division 11 Handlers ---
  const handleAttackRaid = (bossId) => {
    const boss = RAID_BOSS_TEMPLATES.find((b) => b.id === bossId) || RAID_BOSS_TEMPLATES[0];
    const dmg = Math.floor(Math.random() * 450) + 350;
    const soulDrop = Math.floor(dmg * 0.15);

    setTokens((t) => t + soulDrop);
    setResources((r) => ({ ...r, hollowCore: (r.hollowCore || 0) + 1 }));

    if (setRaidState) {
      setRaidState((prev) => ({
        ...prev,
        playerDamage: (prev.playerDamage || 0) + dmg,
      }));
    }
    showNotice(`โจมตี ${boss.name} -${dmg} HP (+${soulDrop} $SOUL)`, true);
  };

  // --- Division 12 Handlers ---
  const handleUpgradeSword = () => {
    const sword = enrichedWeapons.find((w) => w.id === selectedWeaponId);
    if (!sword) return;
    const rateInfo = getBlacksmithUpgradeRates(sword.upgradeLv);
    if (tokens < rateInfo.costSoul || (resources.reishiOre || 0) < rateInfo.costOre) {
      showNotice(`ต้องการ ${rateInfo.costSoul} $SOUL และ ${rateInfo.costOre} แร่`, false);
      return;
    }

    setTokens((t) => t - rateInfo.costSoul);
    setResources((r) => ({ ...r, reishiOre: Math.max(0, (r.reishiOre || 0) - rateInfo.costOre) }));

    const success = rollSuccess(rateInfo.successRate);
    if (success) {
      setWeapons((prev) =>
        prev.map((w) =>
          w.id === sword.id ? { ...w, upgradeLv: w.upgradeLv + 1, bonusAtk: w.bonusAtk + 8 } : w
        )
      );
      showNotice(`ตีบวกสำเร็จ: ${resolveWeaponDisplay(sword).name} +${sword.upgradeLv + 1}`, true);
    } else if (useProtScroll && (resources.protectionScroll || 0) > 0) {
      setResources((r) => ({ ...r, protectionScroll: r.protectionScroll - 1 }));
      showNotice('ล้มเหลว (ยันต์กันแตกป้องกันไว้ได้)', false);
    } else {
      setWeapons((prev) =>
        prev.map((w) =>
          w.id === sword.id ? { ...w, upgradeLv: Math.max(0, w.upgradeLv - 1) } : w
        )
      );
      showNotice('ตีบวกล้มเหลว (-1 ระดับ)', false);
    }
  };

  const pitySSPct = Math.min(
    100,
    Math.round(((activePityState.pitySS || 0) / SENKAIMON_PITY_LIMITS.SS) * 100)
  );
  const pityURPct = Math.min(
    100,
    Math.round(((activePityState.pityUR || 0) / SENKAIMON_PITY_LIMITS.UR) * 100)
  );

  const fusionCandidates = enrichedUnits.filter((u) => u.rarity === fuseTier && !u.isStaked);
  const selectedFusionUnits = fusionCandidates.filter((u) =>
    fuseSelectedIds.includes(u.instanceId || String(u.id))
  );

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div
          className={`pixel-frame ${activeDivId === 8 ? 'max-w-5xl' : 'max-w-4xl'} w-full max-h-[92vh] flex flex-col overflow-hidden relative`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Pixel Top Bar */}
          <div className="px-4 py-3 border-b-2 border-[#352a48] bg-[#0d0a15] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="pixel-slot p-1 shrink-0">
                <DivisionEmblemIcon divisionId={currentDiv.id} className="w-9 h-9" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-black text-amber-200 truncate">
                  {currentDiv.id === 1
                    ? 'หน่วยที่ 1 · ประตูเซ็นไกมง'
                    : `หน่วยที่ ${currentDiv.number} · ${currentDiv.shortName}`}
                </h2>
                {currentDiv.id !== 1 && (
                  <p className="text-[11px] text-slate-400 truncate">
                    หัวหน้าหน่วย: <span className="text-slate-200 font-bold">{currentDiv.captain}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="pixel-slot px-2.5 py-1 flex items-center gap-1.5 text-xs font-pixel tabular-nums">
                <PixelCoinIcon className="w-4 h-4 shrink-0" />
                <span className="text-amber-300 font-bold">{tokens.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="pixel-btn p-1.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>




          {/* Inline Pixel Feedback Bar */}
          {notice && (
            <div
              className={`mx-4 mt-3 px-3 py-2 border-2 text-xs font-bold flex items-center justify-between gap-2 ${
                notice.ok
                  ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200'
                  : 'bg-rose-950/70 border-rose-500 text-rose-200'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-slate-300 hover:text-white cursor-pointer font-pixel text-[10px]"
              >
                [X]
              </button>
            </div>
          )}

          {/* Main Content */}
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
            {/* ==================== DIVISION 1: GACHA & FUSION ==================== */}
            {activeDivId === 1 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b-2 border-[#2a213b] pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDiv1Tab('summon');
                      setNotice(null);
                    }}
                    className={`px-3.5 py-2 text-xs font-black flex items-center gap-2 cursor-pointer ${
                      div1Tab === 'summon' ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <PixelToriiIcon className="w-4 h-4 shrink-0" />
                    <span>สุ่มตัวละคร</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiv1Tab('fuse');
                      setNotice(null);
                    }}
                    className={`px-3.5 py-2 text-xs font-black flex items-center gap-2 cursor-pointer ${
                      div1Tab === 'fuse' ? 'pixel-btn-violet' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <PixelFlaskIcon className="w-4 h-4 shrink-0" />
                    <span>หลอมตัวซ้ำ</span>
                  </button>
                  {onOpenCodex && (
                    <button
                      type="button"
                      onClick={() => onOpenCodex('captain')}
                      className="pixel-btn px-3.5 py-2 text-xs font-black text-amber-200 flex items-center gap-1.5 cursor-pointer ml-auto whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>สารานุกรม</span>
                    </button>
                  )}
                </div>

                {div1Tab === 'summon' && (
                  <div className="space-y-4">
                    {/* Pixel Summon Altar */}
                    <div className="pixel-slot p-4 space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="pixel-slot p-2 animate-butterfly-hover shrink-0">
                            <HellButterfly className="w-9 h-9" glowColor="#fbbf24" />
                          </div>
                          <div>
                            <div className="text-sm sm:text-base font-black text-amber-300 flex items-center gap-2">
                              <span>ประตูเซ็นไกมง</span>
                              <span className="font-pixel text-[10px] px-1.5 py-0.5 ur-rainbow-badge">
                                UR+
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              อัญเชิญยมทูต · กัปตัน · อารันคาร์
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-slate-300 font-pixel">
                          <PixelTicketIcon className="w-4 h-4" />
                          <span>{resources.hellTicket || 0}</span>
                        </div>
                      </div>

                      {/* 3 Visual Icon Summon Action Cards */}
                      <div className="grid grid-cols-3 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleDiv1Summon(1)}
                          className="pixel-btn p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer text-amber-200"
                        >
                          <PixelToriiIcon className="w-7 h-7" />
                          <span className="font-pixel text-sm font-bold">x1</span>
                          <span className="flex items-center gap-1 text-xs font-pixel text-amber-300 tabular-nums">
                            <PixelCoinIcon className="w-3.5 h-3.5" /> 40
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDiv1Summon(5)}
                          className="pixel-btn-gold p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PixelButterflyIcon className="w-7 h-7" />
                          <span className="font-pixel text-sm font-bold">x5</span>
                          <span className="flex items-center gap-1 text-xs font-pixel tabular-nums">
                            <PixelCoinIcon className="w-3.5 h-3.5" /> 200
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDiv1Summon(10)}
                          className="pixel-btn-crimson p-3 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PixelCrownIcon className="w-7 h-7" />
                          <span className="font-pixel text-sm font-bold">x10</span>
                          <span className="flex items-center gap-1 text-xs font-pixel text-amber-200 tabular-nums">
                            <PixelCoinIcon className="w-3.5 h-3.5" /> 400
                          </span>
                        </button>
                      </div>

                      {/* Pity Meters & Clean Unboxed Rate Strip */}
                      <div className="pt-3 border-t-2 border-[#2a213b] space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] font-pixel tabular-nums">
                          <div className="space-y-1">
                            <div className="flex justify-between text-rose-300">
                              <span>SS+ PITY</span>
                              <span>
                                {activePityState.pitySS}/{SENKAIMON_PITY_LIMITS.SS}
                              </span>
                            </div>
                            <div className="pixel-meter h-3">
                              <div
                                className="h-full bg-rose-500 transition-all"
                                style={{ width: `${pitySSPct}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between ur-rainbow-text font-bold">
                              <span>UR PITY</span>
                              <span>
                                {activePityState.pityUR}/{SENKAIMON_PITY_LIMITS.UR}
                              </span>
                            </div>
                            <div className="pixel-meter h-3">
                              <div
                                className="h-full ur-rainbow-badge transition-all"
                                style={{ width: `${pityURPct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Flat square-dot drop rate legend (zero capsules) */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-pixel text-slate-300 tabular-nums">
                          {[...UNIFIED_SUMMON_TIERS].reverse().map((tier) => (
                            <span key={tier.rarity} className="inline-flex items-center gap-1">
                              <span
                                className={`inline-block w-2 h-2 ${
                                  RARITY_DOT_COLOR[tier.rarity] || 'bg-slate-400'
                                }`}
                              />
                              <span>
                                {tier.rarity} {tier.weight}%
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Latest Summon Result */}
                    {!senkaimonSession && gachaResult && gachaResult.length > 0 && (
                      <div className="pixel-slot p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                            <PixelButterflyIcon className="w-4 h-4" />
                            <span>ผลอัญเชิญล่าสุด ({gachaResult.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSenkaimonSession({
                                id: `senkai_replay_${Date.now()}`,
                                units: gachaResult,
                              })
                            }
                            className="pixel-btn px-2.5 py-1 text-[11px] font-bold text-amber-200 flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            <span>ฉากอัญเชิญ</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-h-[240px] overflow-y-auto">
                          {[...gachaResult]
                            .sort(
                              (a, b) =>
                                (RARITY_RANK_SCORE[b.rarity] || 0) -
                                (RARITY_RANK_SCORE[a.rarity] || 0)
                            )
                            .map((u, i) => {
                              const vis = getRarityVisual(u.rarity);
                              return (
                                <div
                                  key={u.instanceId || i}
                                  className={`p-2 flex flex-col items-center text-center border-2 ${vis.cardClass}`}
                                >
                                  <div className="w-full flex items-center justify-between mb-1">
                                    <span
                                      className={`w-2.5 h-2.5 ${
                                        RARITY_DOT_COLOR[u.rarity] || 'bg-slate-400'
                                      }`}
                                    />
                                    <span className="font-pixel text-[9px] font-bold text-amber-200">
                                      {u.rarity}
                                    </span>
                                  </div>
                                  <CharacterAvatar char={u} sizeClass="w-11 h-11" />
                                  <span className="text-[11px] font-bold text-white truncate w-full mt-1">
                                    {u.name}
                                  </span>
                                  <span className="text-[10px] text-emerald-300 font-pixel flex items-center gap-1 tabular-nums">
                                    <PixelSwordIcon className="w-3 h-3" />
                                    {u.baseAtk || 20}
                                  </span>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {div1Tab === 'fuse' && (
                  <div className="space-y-3">
                    {/* Tier Selector & Cost */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex gap-1.5">
                        {['C', 'B', 'A'].map((tier) => (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => {
                              setFuseTier(tier);
                              setFuseSelectedIds([]);
                              setFusionResult(null);
                            }}
                            className={`px-3 py-1.5 text-xs font-pixel font-bold cursor-pointer ${
                              fuseTier === tier
                                ? 'pixel-btn-violet'
                                : 'pixel-btn text-slate-300'
                            }`}
                          >
                            {tier}
                          </button>
                        ))}
                      </div>

                      <div className="text-xs font-bold text-purple-200 flex items-center gap-2">
                        <span>{FUSION_RULES[fuseTier].label}</span>
                        <span className="flex items-center gap-1 font-pixel text-amber-300">
                          <PixelCoinIcon className="w-3.5 h-3.5" />
                          {FUSION_RULES[fuseTier].costSoul}
                        </span>
                      </div>
                    </div>

                    {/* Visual 3-Slot Pixel Alchemy Altar */}
                    <div className="pixel-slot p-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {[0, 1, 2].map((slotIdx) => {
                          const unit = selectedFusionUnits[slotIdx];
                          return (
                            <div
                              key={slotIdx}
                              className={`w-12 h-12 flex items-center justify-center ${
                                unit ? 'pixel-slot-active' : 'pixel-slot'
                              }`}
                            >
                              {unit ? (
                                <CharacterAvatar char={unit} sizeClass="w-10 h-10" />
                              ) : (
                                <span className="font-pixel text-xs text-slate-600">+</span>
                              )}
                            </div>
                          );
                        })}

                        <span className="font-pixel text-sm text-amber-400 px-1">-&gt;</span>

                        <div className="w-12 h-12 pixel-slot-active flex items-center justify-center">
                          {fusionResult ? (
                            <CharacterAvatar char={fusionResult} sizeClass="w-10 h-10" />
                          ) : (
                            <PixelFlaskIcon className="w-6 h-6" />
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={fuseSelectedIds.length !== 3}
                        onClick={handleDiv1Fuse}
                        className="pixel-btn-violet px-4 py-2 text-xs font-black flex items-center gap-2 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <PixelFlaskIcon className="w-4 h-4" />
                        <span>หลอม ({fuseSelectedIds.length}/3)</span>
                      </button>
                    </div>

                    {/* Candidate Units Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-h-[240px] overflow-y-auto pr-1">
                      {fusionCandidates.map((u) => {
                        const uid = u.instanceId || String(u.id);
                        const isSelected = fuseSelectedIds.includes(uid);
                        return (
                          <button
                            key={uid}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setFuseSelectedIds(fuseSelectedIds.filter((x) => x !== uid));
                              } else if (fuseSelectedIds.length < 3) {
                                setFuseSelectedIds([...fuseSelectedIds, uid]);
                              }
                            }}
                            className={`p-2 flex flex-col items-center cursor-pointer transition ${
                              isSelected ? 'pixel-slot-active' : 'pixel-slot hover:border-slate-500'
                            }`}
                          >
                            <CharacterAvatar char={u} sizeClass="w-9 h-9" />
                            <div className="text-[11px] font-bold text-white truncate w-full text-center mt-1">
                              {u.name}
                            </div>
                            <div className="text-[10px] font-pixel text-purple-300">
                              {u.rarity} · Lv.{u.level}
                            </div>
                          </button>
                        );
                      })}
                      {fusionCandidates.length === 0 && (
                        <div className="col-span-full py-6 text-center text-xs text-slate-500">
                          ไม่มีตัวละครระดับ {fuseTier} ที่ว่างอยู่
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================== DIVISION 2: EXPEDITIONS ==================== */}
            {activeDivId === 2 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelBootIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-cyan-300">ภารกิจลอบเร้น</div>
                      <div className="text-[11px] text-slate-400">ส่งหน่วยลับล่าบัตรนรก &amp; แร่</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 font-pixel text-xs text-slate-300">
                    <span className="flex items-center gap-1">
                      <PixelTicketIcon className="w-4 h-4" /> {resources.hellTicket || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <PixelOreIcon className="w-4 h-4" /> {resources.reishiOre || 0}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {expeditions.map((exp) => {
                    const isRunning = exp.assignedUnitId && exp.finishTs > nowTs;
                    const isFinished = exp.assignedUnitId && exp.finishTs <= nowTs;
                    const remainingSec = Math.max(0, Math.ceil((exp.finishTs - nowTs) / 1000));
                    const pct = Math.min(
                      100,
                      Math.round(((exp.durationSec - remainingSec) / exp.durationSec) * 100)
                    );

                    return (
                      <div key={exp.id} className="pixel-slot p-3 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-white">{exp.title}</span>
                            <span className="font-pixel text-[10px] text-cyan-300 flex items-center gap-1">
                              <PixelBootIcon className="w-3.5 h-3.5" /> {exp.reqSpd}+
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] font-pixel text-amber-300">
                            <span className="flex items-center gap-1">
                              <PixelCoinIcon className="w-3.5 h-3.5" /> +{exp.rewardSoul}
                            </span>
                            {exp.rewardTicket && (
                              <span className="flex items-center gap-1 text-rose-300">
                                <PixelTicketIcon className="w-3.5 h-3.5" /> +{exp.rewardTicket}
                              </span>
                            )}
                          </div>
                        </div>

                        {isRunning && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-[10px] font-pixel text-cyan-300">
                              <span>ACTIVE</span>
                              <span>{remainingSec}s</span>
                            </div>
                            <div className="pixel-meter h-3">
                              <div className="h-full bg-cyan-400 transition-all" style={{ width: `${pct}%` }} />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSpeedUpExpedition(exp.id, 20)}
                              className="pixel-btn w-full py-1.5 text-[11px] font-bold text-amber-300 flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <PixelBoltIcon className="w-3.5 h-3.5" />
                              <span>เร่งจบ (-20)</span>
                            </button>
                          </div>
                        )}

                        {isFinished && (
                          <button
                            type="button"
                            onClick={() => handleClaimExpedition(exp)}
                            className="pixel-btn-emerald w-full py-2 text-xs font-black cursor-pointer"
                          >
                            รับรางวัล +{exp.rewardSoul}
                          </button>
                        )}

                        {!exp.assignedUnitId && (
                          <button
                            type="button"
                            onClick={() => handleStartExpedition(exp.id, 'unit_fast')}
                            className="pixel-btn w-full py-2 text-xs font-bold text-cyan-200 cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <PixelBootIcon className="w-4 h-4" />
                            <span>ส่งออกปฏิบัติการ</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== DIVISION 3: WAVE DEFENSE ==================== */}
            {activeDivId === 3 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelShieldIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-rose-300">ป้องกันกำแพงเซเรเทย์</div>
                      <div className="text-[11px] text-slate-400">สกัดฮอลโลว์ ระลอก 1-10</div>
                    </div>
                  </div>
                  <div className="text-right font-pixel tabular-nums">
                    <div className="text-[10px] text-slate-400">WALL HP</div>
                    <div className="text-sm font-bold text-emerald-400">{wallHp}/1000</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="pixel-slot p-3.5 space-y-3">
                    <div className="flex items-center justify-between text-xs font-pixel">
                      <span className="text-white">WAVE {defenseWave}/10</span>
                      <span className="text-rose-400">HOLLOW SWARM</span>
                    </div>
                    <div className="pixel-meter h-3">
                      <div
                        className="h-full bg-rose-500 transition-all"
                        style={{ width: `${(defenseWave / 10) * 100}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isDefending}
                      onClick={handleRunWaveDefense}
                      className="pixel-btn-crimson w-full py-2.5 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <PixelSwordIcon className="w-4 h-4" />
                      <span>{isDefending ? 'กำลังปะทะ...' : `ต้านทานระลอก ${defenseWave}`}</span>
                    </button>
                  </div>

                  <div className="pixel-slot p-3 space-y-2">
                    <div className="text-[11px] font-bold text-slate-400">บันทึกล่าสุด</div>
                    <div className="space-y-1.5 max-h-[130px] overflow-y-auto text-[11px] font-pixel text-slate-300">
                      {defenseLog.map((log, i) => (
                        <div key={i} className="bg-[#09070f] border border-[#2a213b] px-2 py-1">
                          {log}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== DIVISION 4: INFIRMARY ==================== */}
            {activeDivId === 4 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelPotionIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-emerald-300">หน่วยรักษาที่ 4</div>
                      <div className="text-[11px] text-slate-400">ฟื้นฟู HP และ Stamina</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleFreeRestAll}
                      disabled={nowTs < freeRestCooldownUntil}
                      className="pixel-btn px-3 py-2 text-xs font-bold text-emerald-300 disabled:opacity-40 cursor-pointer"
                    >
                      {nowTs < freeRestCooldownUntil
                        ? `${Math.ceil((freeRestCooldownUntil - nowTs) / 1000)}s`
                        : 'พักฟื้นฟรี'}
                    </button>
                    <button
                      type="button"
                      onClick={handleHealAllSoul}
                      className="pixel-btn-emerald px-3.5 py-2 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <PixelPotionIcon className="w-4 h-4" />
                      <span>รักษา 100% (50)</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {enrichedUnits.map((u, idx) => {
                    const uid = u.instanceId || `heal_${u.id}_${idx}`;
                    return (
                      <div key={uid} className="pixel-slot p-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CharacterAvatar char={u} sizeClass="w-10 h-10" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{u.name}</div>
                            <div className="text-[10px] font-pixel text-slate-400 tabular-nums">
                              HP {u.hp} · STM {u.stamina}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`w-2.5 h-2.5 shrink-0 ${
                            u.injured ? 'bg-rose-500' : 'bg-emerald-400'
                          }`}
                          title={u.injured ? 'บาดเจ็บ' : 'พร้อมรบ'}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ==================== DIVISION 5: KIDO LIBRARY ==================== */}
            {activeDivId === 5 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelScrollIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-sky-300">หอคัมภีร์วิถีมาร</div>
                      <div className="text-[11px] text-slate-400">เพิ่ม ATK / DEF / SPD ถาวร</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 font-pixel text-xs text-cyan-300">
                    <PixelShardIcon className="w-4 h-4" />
                    <span>{resources.soulShard || 0}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="pixel-slot p-2.5 space-y-1.5 max-h-[300px] overflow-y-auto">
                    {enrichedUnits.map((u, idx) => {
                      const uid = u.instanceId || `kido_${u.id}_${idx}`;
                      const isSelected = selectedKidoUnitId === uid;
                      return (
                        <button
                          key={uid}
                          type="button"
                          onClick={() => setSelectedKidoUnitId(uid)}
                          className={`w-full p-2 text-left flex items-center gap-2 cursor-pointer ${
                            isSelected ? 'pixel-slot-active' : 'pixel-slot hover:border-slate-500'
                          }`}
                        >
                          <CharacterAvatar char={u} sizeClass="w-8 h-8" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{u.name}</div>
                            <div className="text-[10px] font-pixel text-sky-400">
                              Lv.{u.kidoLevel || 1}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="md:col-span-2 pixel-slot p-3.5 flex flex-col justify-between gap-3">
                    {(() => {
                      const activeUnit =
                        enrichedUnits.find(
                          (u) => (u.instanceId || `kido_${u.id}`) === selectedKidoUnitId
                        ) || enrichedUnits[0];
                      if (!activeUnit) return <div className="text-xs text-slate-500">ไม่มีตัวละคร</div>;

                      const currentLv = activeUnit.kidoLevel || 1;
                      return (
                        <>
                          <div className="flex items-center gap-3">
                            <CharacterAvatar char={activeUnit} sizeClass="w-14 h-14" />
                            <div>
                              <div className="text-sm font-black text-white">{activeUnit.name}</div>
                              <div className="text-xs font-bold text-sky-300">{activeUnit.skillName}</div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-center font-pixel tabular-nums">
                            <div className="pixel-slot p-2">
                              <div className="text-[10px] text-slate-400">KIDO</div>
                              <div className="text-sm font-bold text-amber-300">Lv.{currentLv}</div>
                            </div>
                            <div className="pixel-slot p-2">
                              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                                <PixelSwordIcon className="w-3 h-3" /> ATK
                              </div>
                              <div className="text-sm font-bold text-rose-300">{activeUnit.atk}</div>
                            </div>
                            <div className="pixel-slot p-2">
                              <div className="text-[10px] text-slate-400 flex items-center justify-center gap-1">
                                <PixelBootIcon className="w-3 h-3" /> SPD
                              </div>
                              <div className="text-sm font-bold text-cyan-300">{activeUnit.speed}</div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleUpgradeKido(activeUnit.instanceId || activeUnit.id)}
                            className="pixel-btn-gold w-full py-2.5 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <PixelScrollIcon className="w-4 h-4" />
                            <span>ฝึกวิถีมาร (35 🪙 + 15 💎)</span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* ==================== DIVISION 6: GUILD ==================== */}
            {activeDivId === 6 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelGuildIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-amber-300">สมาพันธ์ขุนนางคุจิกิ</div>
                      <div className="text-[11px] text-slate-400">บัฟสเตตัสกิลด์ถาวร</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDonateGuild}
                    className="pixel-btn-gold px-3.5 py-2 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <PixelCoinIcon className="w-4 h-4" />
                    <span>บริจาค (50)</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5 font-pixel tabular-nums text-center">
                  <div className="pixel-slot p-3">
                    <div className="text-[10px] text-slate-400">ATK BUFF</div>
                    <div className="text-base font-bold text-rose-300 mt-1">+15%</div>
                  </div>
                  <div className="pixel-slot p-3">
                    <div className="text-[10px] text-slate-400">$SOUL DROP</div>
                    <div className="text-base font-bold text-amber-300 mt-1">+12%</div>
                  </div>
                  <div className="pixel-slot p-3">
                    <div className="text-[10px] text-slate-400">HONOR</div>
                    <div className="text-base font-bold text-cyan-300 mt-1">
                      {guildState?.myContribution || 320}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==================== DIVISION 7: ARMOR FORGE ==================== */}
            {activeDivId === 7 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelShieldIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-orange-300">โรงหลอมเกราะวิญญาณ</div>
                      <div className="text-[11px] text-slate-400">เพิ่ม DEF &amp; HP ทั้งทีม</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 font-pixel text-xs text-orange-300">
                    <PixelOreIcon className="w-4 h-4" /> {resources.reishiOre || 0}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {armorGear.map((arm) => (
                    <div key={arm.id} className="pixel-slot p-3 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-white">{arm.name}</span>
                          <span className="font-pixel text-[11px] text-amber-300">+{arm.level}</span>
                        </div>
                        <div className="mt-2 flex items-center gap-3 text-[11px] font-pixel">
                          <span className="text-emerald-400">+{arm.defBonus * (arm.level || 1)} DEF</span>
                          <span className="text-rose-400">+{arm.hpBonus * (arm.level || 1)} HP</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUpgradeArmor(arm.id)}
                        className="pixel-btn-gold w-full py-2 text-xs font-black cursor-pointer"
                      >
                        ตีบวก ({arm.costSoul}🪙 + {arm.costOre}🪨)
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== DIVISION 8: REAL-TIME P2P MARKETPLACE ==================== */}
            {activeDivId === 8 && (
              <MarketplacePanel
                tokens={tokens}
                allUnits={allUnits}
                weapons={weapons}
                masks={masks}
                resources={resources}
                market={market}
                onBuyListing={onMarketBuy}
                onListItem={onMarketList}
                onCancelListing={onMarketCancel}
                onUpdatePrice={onMarketUpdatePrice}
                onInstantSell={onMarketInstantSell}
                onNotify={showNotice}
              />
            )}

            {/* ==================== DIVISION 9: PVP ARENA ==================== */}
            {activeDivId === 9 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelSwordIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-rose-300">ลานประลอง 5v5</div>
                      <div className="text-[11px] text-slate-400">ชิงแต้มอันดับและ $SOUL</div>
                    </div>
                  </div>
                  <div className="text-right font-pixel tabular-nums">
                    <div className="text-[10px] text-slate-400">RANK RP</div>
                    <div className="text-sm font-bold text-amber-300">{pvpRankPoints} RP</div>
                  </div>
                </div>

                <div className="pixel-slot p-3.5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{pvpOpponent.name}</span>
                    <span className="font-pixel text-cyan-300">{pvpOpponent.rp} RP</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-pixel">
                    {pvpOpponent.team.join(' · ')}
                  </div>

                  <button
                    type="button"
                    onClick={handlePvpBattle}
                    className="pixel-btn-crimson w-full py-2.5 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PixelSwordIcon className="w-4 h-4" />
                    <span>เริ่มประลอง 5v5</span>
                  </button>

                  {pvpLog && (
                    <div className="bg-[#09070f] border border-amber-500/40 p-2 text-xs font-pixel text-center text-amber-300">
                      {pvpLog}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ==================== DIVISION 10: AUTO-PATROL ==================== */}
            {activeDivId === 10 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelCompassIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-emerald-300">ลาดตระเวนอัตโนมัติ</div>
                      <div className="text-[11px] text-slate-400">ประจำการโซน 1-10</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPatrolRunning(!patrolRunning)}
                    className={`px-3.5 py-2 text-xs font-black cursor-pointer ${
                      patrolRunning ? 'pixel-btn-crimson' : 'pixel-btn-emerald'
                    }`}
                  >
                    {patrolRunning ? 'หยุดลาดตระเวน' : 'เริ่มลาดตระเวน'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setPatrolZoneStage(z)}
                      className={`p-2.5 text-left cursor-pointer ${
                        patrolZoneStage === z ? 'pixel-slot-active' : 'pixel-slot'
                      }`}
                    >
                      <div className="text-xs font-black text-white">โซน {z}</div>
                      <div className="text-[10px] font-pixel text-emerald-400">+{z * 12} EXP/h</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== DIVISION 11: RAID BOSS ==================== */}
            {activeDivId === 11 && (
              <div className="space-y-3">
                <div className="pixel-slot p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PixelSkullIcon className="w-7 h-7 shrink-0" />
                    <div>
                      <div className="text-sm font-black text-rose-300">ลานบอสฮอลโลว์</div>
                      <div className="text-[11px] text-slate-400">จู่โจมชิง $SOUL &amp; แกนฮอลโลว์</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 font-pixel text-xs text-rose-300">
                    <PixelSkullIcon className="w-4 h-4" /> {resources.hollowCore || 0}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {RAID_BOSS_TEMPLATES.map((b) => (
                    <div key={b.id} className="pixel-slot p-3 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-white">{b.name}</span>
                          <span className="font-pixel text-[10px] text-rose-400">Lv.{b.level}</span>
                        </div>
                        <div className="text-[11px] font-pixel text-amber-300 flex items-center gap-1 mt-1">
                          <PixelCoinIcon className="w-3.5 h-3.5" /> {b.rewardPoolSoul}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAttackRaid(b.id)}
                        className="pixel-btn-crimson w-full py-2 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PixelSwordIcon className="w-4 h-4" />
                        <span>จู่โจม</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ==================== DIVISION 12: FORGE & MASK LAB ==================== */}
            {activeDivId === 12 && (
              <div className="space-y-3">
                <div className="flex gap-2 border-b-2 border-[#2a213b] pb-2.5">
                  <button
                    type="button"
                    onClick={() => setDiv12Tab('smith')}
                    className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      div12Tab === 'smith' ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <PixelHammerIcon className="w-4 h-4" />
                    <span>ตีดาบ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiv12Tab('mask')}
                    className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      div12Tab === 'mask' ? 'pixel-btn-violet' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <PixelMaskIcon className="w-4 h-4" />
                    <span>หน้ากาก</span>
                  </button>
                </div>

                {div12Tab === 'smith' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-300 font-bold">เลือกดาบฟันวิญญาณ</span>
                      <label className="flex items-center gap-1.5 text-purple-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useProtScroll}
                          onChange={(e) => setUseProtScroll(e.target.checked)}
                        />
                        <span>ยันต์กันแตก ({resources.protectionScroll || 0})</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[220px] overflow-y-auto">
                      {enrichedWeapons.map((w, idx) => {
                        const isSel = selectedWeaponId === w.id;
                        return (
                          <button
                            key={w.instanceId || `weap_${w.id}_${idx}`}
                            type="button"
                            onClick={() => setSelectedWeaponId(w.id)}
                            className={`p-2.5 text-left flex items-center gap-3 cursor-pointer ${
                              isSel ? 'pixel-slot-active' : 'pixel-slot'
                            }`}
                          >
                            <WeaponIcon weapon={w} sizeClass="w-10 h-10" />
                            <div className="min-w-0">
                              <div className="text-xs font-black text-white truncate">
                                {resolveWeaponDisplay(w).name}
                              </div>
                              <div className="text-[10px] font-pixel text-amber-300">
                                +{w.upgradeLv} · +{w.bonusAtk} ATK
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleUpgradeSword}
                      className="pixel-btn-gold w-full py-2.5 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <PixelHammerIcon className="w-4 h-4" />
                      <span>ตีบวกดาบฟันวิญญาณ</span>
                    </button>
                  </div>
                )}

                {div12Tab === 'mask' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto">
                    {enrichedMasks.map((m, idx) => (
                      <div
                        key={m.instanceId || `mask_${m.id}_${idx}`}
                        className="pixel-slot p-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex flex-col items-center shrink-0">
                            <MaskIcon mask={m} sizeClass="w-10 h-10" />
                            <span className="text-[9px] font-black text-amber-300 truncate max-w-[64px] text-center mt-0.5">
                              {m.ownerName}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{m.name}</div>
                            <div className="text-[10px] text-amber-300 font-bold truncate">
                              👤 ของ: {m.ownerName} ({m.ownerSquad})
                            </div>
                            <div className="text-[10px] font-pixel text-purple-300">
                              {m.durability}/100
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (tokens < 25) {
                              showNotice('ต้องการ 25 $SOUL', false);
                              return;
                            }
                            setTokens((t) => t - 25);
                            setMasks((prev) =>
                              prev.map((item) => (item.id === m.id ? { ...item, durability: 100 } : item))
                            );
                            showNotice(`ซ่อม ${m.name} 100/100 สำเร็จ`, true);
                          }}
                          className="pixel-btn-violet px-2.5 py-1.5 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>25</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ==================== DIVISION 13: STAKING & HELL RIFT ==================== */}
            {activeDivId === 13 && (
              <div className="space-y-3">
                <div className="flex gap-2 border-b-2 border-[#2a213b] pb-2.5">
                  <button
                    type="button"
                    onClick={() => setDiv13Tab('staking')}
                    className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      div13Tab === 'staking' ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <PixelGuildIcon className="w-4 h-4" />
                    <span>Staking</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiv13Tab('hell')}
                    className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      div13Tab === 'hell' ? 'pixel-btn-crimson' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    <PixelToriiIcon className="w-4 h-4" />
                    <span>มิตินรก</span>
                  </button>
                  {onOpenCodex && (
                    <button
                      type="button"
                      onClick={() => onOpenCodex('all')}
                      className="pixel-btn px-3 py-1.5 text-xs font-black text-amber-200 flex items-center gap-1.5 cursor-pointer ml-auto whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>สารานุกรมทั้งหมด</span>
                    </button>
                  )}
                </div>

                {div13Tab === 'staking' && (
                  <div className="space-y-3">
                    <div className="pixel-slot p-3 flex items-center justify-between text-xs font-pixel">
                      <span className="text-amber-300">+{stakingBuffs.soulDropPct}% $SOUL</span>
                      <span className="text-emerald-300">+{stakingBuffs.expPct}% EXP</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-[240px] overflow-y-auto">
                      {enrichedUnits.map((u, idx) => (
                        <div
                          key={u.instanceId || `stake_${u.id}_${idx}`}
                          className={`p-2 text-center flex flex-col items-center justify-between ${
                            u.isStaked ? 'pixel-slot-active' : 'pixel-slot'
                          }`}
                        >
                          <CharacterAvatar char={u} sizeClass="w-9 h-9" />
                          <div className="text-[11px] font-bold text-white truncate w-full mt-1">
                            {u.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setAllUnits((prev) =>
                                prev.map((item) =>
                                  (item.instanceId || item.id) === (u.instanceId || u.id)
                                    ? { ...item, isStaked: !item.isStaked }
                                    : item
                                )
                              );
                            }}
                            className={`mt-1.5 w-full py-1 text-[10px] font-bold cursor-pointer ${
                              u.isStaked ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                            }`}
                          >
                            {u.isStaked ? 'ถอน' : 'ฝาก'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {div13Tab === 'hell' && (
                  <div className="pixel-slot p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-rose-300">
                          {HIGH_RISK_DUNGEON_CONFIG.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          รางวัล 260–440 $SOUL · ใช้บัตร 1 ใบ
                        </div>
                      </div>
                      <div className="pixel-slot px-2.5 py-1 flex items-center gap-1.5 font-pixel text-xs text-rose-300">
                        <PixelTicketIcon className="w-4 h-4" />
                        <span>{resources.hellTicket || 0}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={(resources.hellTicket || 0) < 1}
                      onClick={() => {
                        if (onStartTurnBasedCombat) {
                          onStartTurnBasedCombat(5);
                          onClose();
                        }
                      }}
                      className="pixel-btn-crimson w-full py-3 text-xs font-black disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <PixelToriiIcon className="w-4 h-4" />
                      <span>เข้าสู่มิตินรก</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {senkaimonSession && (
        <SenkaimonModal
          key={senkaimonSession.id}
          session={senkaimonSession}
          onClose={() => setSenkaimonSession(null)}
        />
      )}
    </>
  );
}
