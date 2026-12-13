import React, { useEffect, useState } from 'react';
import { X, Play, BookOpen } from 'lucide-react';
import { SEIREITEI_DIVISIONS } from '../data/seireiteiDivisions';
import {
  FUSION_RULES,
  HIGH_RISK_DUNGEON_CONFIG,
  RAID_BOSS_TEMPLATES,
  enrichUnitStats,
  enrichWeaponStats,
} from '../data/economySchema';
import { calculateStakingBuffs } from '../utils/gameEconomy';
import { DivisionEmblemIcon } from './DivisionEmblemIcon';
import { CharacterAvatar } from './CharacterAvatar';
import { SenkaimonModal, HellButterfly } from './SenkaimonModal';
import { MarketplacePanel } from './MarketplacePanel';
import { SoulForgeModal } from './SoulForgeModal';
import { MeridianNodesModal } from './MeridianNodesModal';
import senkaimonGateBackdrop from '../assets/images/senkaimon_gate_backdrop_1797092465195.jpg';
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
  PixelPotionIcon,
  PixelScrollIcon,
  PixelCompassIcon,
  PixelGuildIcon,
} from './PixelIcons';

const RARITY_DOT_COLOR = {
  UR: 'bg-gradient-to-tr from-rose-400 via-amber-300 to-cyan-400',
  SS: 'bg-rose-500',
  S: 'bg-amber-400',
  A: 'bg-purple-400',
  B: 'bg-sky-400',
  C: 'bg-emerald-400',
};

export function SeireiteiBuildingModal({
  initialDivisionId = 1,
  onClose,
  tokens = 650,
  setTokens,
  resources = {
    soulShard: 60,
    reishiOre: 35,
    hollowCore: 6,
    hellTicket: 2,
    protectionScroll: 2,
  },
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
  onOpenKidoModal,
  onOpenArenaModal,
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
  const [meridianOpenUnitId, setMeridianOpenUnitId] = useState(null);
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
    name: 'กัปตันคาเซมารุ',
    rp: 1475,
    team: ['Kurokaze', 'Pantera', 'Vesper', 'Yukimori', 'Enkaku'],
  });
  const [pvpLog, setPvpLog] = useState('');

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
  const stakingBuffs = calculateStakingBuffs(enrichedUnits, enrichedWeapons);

  const currentDiv = SEIREITEI_DIVISIONS.find((d) => d.id === activeDivId) || SEIREITEI_DIVISIONS[0];

  // --- Division 1 Handlers ---
  const handleDiv1Summon = (count) => {
    const ticketBalance = resources.hellTicket || 0;
    const useTickets = ticketBalance >= count;
    const cost = count * 40;

    if (!useTickets && tokens < cost) {
      showNotice(`ต้องการ ${cost} $SOUL หรือ ${count} ตั๋วอัญเชิญ`, false);
      return;
    }

    setNotice(null);
    if (useTickets) {
      setResources?.((prev) => ({
        ...prev,
        hellTicket: Math.max(0, (prev.hellTicket || 0) - count),
      }));
    } else {
      setTokens((t) => t - cost);
    }

    const pool = [...REAPER_POOL, ...CHARACTER_POOL, ...ARRANCAR_POOL];
    const { units: rawSummoned, nextPityState } = rollUnifiedSummonBatch(count, activePityState, pool);
    let summoned = rawSummoned;

    // Guarantee at least S+ on x10 pull
    if (count >= 10 && !summoned.some((u) => ['S', 'SS', 'UR'].includes(u.rarity))) {
      const sCandidates = pool.filter((u) => u.rarity === 'S');
      if (sCandidates.length > 0 && summoned.length > 0) {
        const guaranteedPick = sCandidates[Math.floor(Math.random() * sCandidates.length)];
        const inferredFaction =
          guaranteedPick.faction ||
          (guaranteedPick.image?.includes('/arrancars/')
            ? 'arrancar'
            : guaranteedPick.image?.includes('/captains/')
              ? 'captain'
              : 'reaper');
        summoned = [
          ...summoned.slice(0, summoned.length - 1),
          {
            ...guaranteedPick,
            templateId: guaranteedPick.id,
            faction: inferredFaction,
            instanceId: `u_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            level: 1,
            exp: 0,
            equippedWeaponId: null,
            equippedMaskId: null,
            isStaked: false,
            injured: false,
            kidoLevel: 1,
            meridianLevel: 0,
          },
        ];
      }
    }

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

  if (activeDivId === 12) {
    return (
      <SoulForgeModal
        onClose={onClose}
        tokens={tokens}
        setTokens={setTokens}
        resources={resources}
        setResources={setResources}
        allUnits={allUnits}
        setAllUnits={setAllUnits}
        weapons={weapons}
        setWeapons={setWeapons}
        masks={masks}
        setMasks={setMasks}
      />
    );
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
        onClick={onClose}
      >
        <div
          className={`pixel-frame ${activeDivId === 1 || activeDivId === 8 ? 'max-w-6xl' : 'max-w-4xl'} w-full max-h-[94vh] flex flex-col overflow-hidden relative border-2 border-[#FACC15]/85`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Pixel Top Bar */}
          <div className="px-4 py-2.5 border-b-2 border-[#FACC15]/45 bg-gradient-to-r from-[#141024] via-[#1d1633] to-[#141024] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="rounded-lg bg-[#1d1633] border border-[#FACC15]/75 p-1 shrink-0 shadow-[0_0_12px_rgba(250,204,21,0.25)]">
                <DivisionEmblemIcon divisionId={currentDiv.id} className="w-9 h-9" />
              </div>
              <div className="min-w-0">
                <div className="px-3 py-1 rounded-lg bg-[#231a3d] border border-[#FACC15]/55 inline-flex items-center">
                  <h2 className="text-sm sm:text-base font-black text-amber-100 truncate">
                    {currentDiv.id === 1
                      ? 'หน่วยที่ 1 · ประตูเซ็นไกมง'
                      : `หน่วยที่ ${currentDiv.number} · ${currentDiv.shortName}`}
                  </h2>
                </div>
                {currentDiv.id !== 1 && (
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    หัวหน้าหน่วย: <span className="text-slate-200 font-bold">{currentDiv.captain}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
              <div className="rounded-lg bg-[#1a142d] border border-[#FACC15]/50 px-3 py-1.5 flex items-center gap-1.5 text-xs font-black tabular-nums">
                <PixelCoinIcon className="w-4 h-4 shrink-0" />
                <span className="text-amber-300">{tokens.toLocaleString()} $SOUL</span>
              </div>
              {currentDiv.id === 1 && (
                <div className="rounded-lg bg-[#1a142d] border border-rose-400/50 px-3 py-1.5 flex items-center gap-1.5 text-xs font-black tabular-nums">
                  <PixelTicketIcon className="w-4 h-4 shrink-0" />
                  <span className="text-rose-200">{resources.hellTicket || 0} ตั๋วอัญเชิญ</span>
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="w-8 h-8 rounded-lg bg-[#231D3B] border border-[#FACC15]/50 hover:border-[#FACC15] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Inline Pixel Feedback Bar */}
          {notice && (
            <div
              className={`mx-4 mt-3 px-3 py-2 border-2 text-xs font-bold flex items-center justify-between gap-2 shrink-0 ${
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
          <div className={`${activeDivId === 1 ? 'p-0' : 'p-4 sm:p-5'} overflow-y-auto flex-1 space-y-4`}>
            {/* ==================== DIVISION 1: GACHA & FUSION ==================== */}
            {activeDivId === 1 && (
              <div className="flex flex-col">
                {div1Tab === 'summon' ? (
                  <div className="relative flex flex-col overflow-hidden bg-[#120e20]">
                    {/* Atmospheric Senkaimon Gate Backdrop */}
                    <div className="relative w-full min-h-[440px] sm:min-h-[490px] flex flex-col justify-between p-4 sm:p-6 overflow-hidden">
                      {/* Shared 16:9 coordinate stage so portal vortex stays locked to the Torii archway */}
                      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[54%] w-[max(100%,900px)] aspect-video select-none">
                        <img
                          src={senkaimonGateBackdrop}
                          alt="ประตูเซ็นไกมงแห่งเซเรเทย์"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />

                        {/* Circular Suction Vortex centered directly inside the Torii archway eye */}
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-[23%] aspect-square flex items-center justify-center rounded-full"
                          style={{ left: '49.88%', top: '60.83%' }}
                          aria-hidden="true"
                        >
                          <div
                            className="absolute -inset-2 rounded-full blur-md opacity-80"
                            style={{
                              background:
                                'radial-gradient(circle, rgba(56,189,248,0.45) 0%, rgba(168,85,247,0.38) 52%, transparent 74%)',
                            }}
                          />

                          {/* Outer clockwise spiral arms */}
                          <svg
                            viewBox="0 0 200 200"
                            className="absolute inset-0 w-full h-full senkaimon-portal-spin-outer mix-blend-screen opacity-90"
                          >
                            <defs>
                              <radialGradient id="senkaiSpiralFade" cx="50%" cy="50%" r="50%">
                                <stop offset="12%" stopColor="#090517" stopOpacity="0" />
                                <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.95" />
                                <stop offset="78%" stopColor="#a855f7" stopOpacity="0.7" />
                                <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
                              </radialGradient>
                            </defs>
                            <g fill="none" strokeLinecap="round">
                              <path
                                d="M100 100 C118 82, 146 84, 166 106 C178 120, 174 148, 154 166"
                                stroke="url(#senkaiSpiralFade)"
                                strokeWidth="10"
                              />
                              <path
                                d="M100 100 C82 118, 54 116, 34 94 C22 80, 26 52, 46 34"
                                stroke="url(#senkaiSpiralFade)"
                                strokeWidth="10"
                              />
                              <path
                                d="M100 100 C118 118, 116 146, 94 166 C80 178, 52 174, 34 154"
                                stroke="#67e8f9"
                                strokeWidth="6"
                                strokeOpacity="0.72"
                              />
                              <path
                                d="M100 100 C82 82, 84 54, 106 34 C120 22, 148 26, 166 46"
                                stroke="#c084fc"
                                strokeWidth="7"
                                strokeOpacity="0.78"
                              />
                            </g>
                          </svg>

                          {/* Inner faster swirl ribbons */}
                          <svg
                            viewBox="0 0 200 200"
                            className="absolute inset-[10%] w-[80%] h-[80%] senkaimon-portal-spin-inner mix-blend-screen opacity-95"
                          >
                            <g fill="none" strokeLinecap="round">
                              <path
                                d="M100 100 C114 90, 134 94, 146 112 C154 126, 146 148, 128 156"
                                stroke="#e0f2fe"
                                strokeWidth="5"
                                strokeOpacity="0.85"
                              />
                              <path
                                d="M100 100 C86 110, 66 106, 54 88 C46 74, 54 52, 72 44"
                                stroke="#e0f2fe"
                                strokeWidth="5"
                                strokeOpacity="0.85"
                              />
                              <path
                                d="M100 100 C110 114, 106 134, 88 146 C74 154, 52 146, 44 128"
                                stroke="#38bdf8"
                                strokeWidth="4.5"
                                strokeOpacity="0.9"
                              />
                              <path
                                d="M100 100 C90 86, 94 66, 112 54 C126 46, 148 54, 156 72"
                                stroke="#a855f7"
                                strokeWidth="5.5"
                                strokeOpacity="0.9"
                              />
                            </g>
                          </svg>

                          {/* Staggered suction rings pulling particles inward into the singularity */}
                          {[0, 0.72, 1.44].map((delaySec) => (
                            <svg
                              key={delaySec}
                              viewBox="0 0 200 200"
                              className="absolute inset-0 w-full h-full senkaimon-portal-suck mix-blend-screen"
                              style={{ animationDelay: `${delaySec}s` }}
                            >
                              <circle
                                cx="100"
                                cy="100"
                                r="82"
                                fill="none"
                                stroke="#67e8f9"
                                strokeWidth="3.5"
                                strokeDasharray="24 22 10 26"
                                strokeLinecap="round"
                              />
                              <circle cx="24" cy="76" r="3.5" fill="#e0f2fe" />
                              <circle cx="174" cy="124" r="3.5" fill="#c084fc" />
                              <circle cx="124" cy="24" r="3" fill="#38bdf8" />
                              <circle cx="76" cy="174" r="3" fill="#a855f7" />
                            </svg>
                          ))}

                          {/* Deep gravitational void core */}
                          <div
                            className="relative w-[34%] h-[34%] rounded-full senkaimon-portal-core"
                            style={{
                              background:
                                'radial-gradient(circle, #04020c 0%, #09041c 46%, rgba(56,189,248,0.65) 76%, transparent 100%)',
                              boxShadow:
                                'inset 0 0 14px rgba(15,23,42,0.95), 0 0 18px rgba(139,92,246,0.7)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="absolute inset-0 bg-gradient-to-b from-[#0b0816]/45 via-transparent to-[#120e20] pointer-events-none" />
                      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#120e20] via-[#120e20]/80 to-transparent pointer-events-none" />

                      {/* Subtle Floating Hell Butterflies */}
                      <div className="absolute top-16 left-[42%] animate-butterfly-hover pointer-events-none opacity-85 hidden sm:block">
                        <HellButterfly className="w-7 h-7" glowColor="#a855f7" />
                      </div>
                      <div className="absolute top-24 right-[32%] animate-butterfly-hover pointer-events-none opacity-80 hidden sm:block">
                        <HellButterfly className="w-6 h-6" glowColor="#38bdf8" />
                      </div>

                      {/* Top Tabs Row inside Courtyard */}
                      <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setDiv1Tab('summon');
                              setNotice(null);
                            }}
                            className="px-4 py-2 rounded-lg bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-[#fef08a] text-[#141024] text-xs sm:text-sm font-black flex items-center gap-2 shadow-[0_0_16px_rgba(250,204,21,0.4)] cursor-pointer whitespace-nowrap"
                          >
                            <PixelToriiIcon className="w-5 h-5 shrink-0" />
                            <span>สุ่มตัวละคร</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDiv1Tab('fuse');
                              setNotice(null);
                            }}
                            className="px-4 py-2 rounded-lg bg-[#1d1733]/90 hover:bg-[#2a2148] border border-purple-400/50 text-slate-200 text-xs sm:text-sm font-black flex items-center gap-2 backdrop-blur-sm cursor-pointer transition whitespace-nowrap"
                          >
                            <PixelFlaskIcon className="w-4 h-4 shrink-0" />
                            <span>หลอมตัวซ้ำ</span>
                          </button>
                        </div>

                        {onOpenCodex && (
                          <button
                            type="button"
                            onClick={() => onOpenCodex('captain')}
                            className="px-4 py-2 rounded-lg bg-[#1d1733]/90 hover:bg-[#2a2148] border border-[#FACC15]/55 text-amber-200 text-xs sm:text-sm font-black flex items-center gap-1.5 backdrop-blur-sm cursor-pointer transition whitespace-nowrap"
                          >
                            <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                            <span>สารานุกรม</span>
                          </button>
                        )}
                      </div>

                      {/* Left-Aligned Gate Banner Copy */}
                      <div className="relative z-10 my-6 sm:my-10 max-w-md rounded-xl bg-gradient-to-r from-[#0d0919]/80 via-[#0d0919]/50 to-transparent p-3 backdrop-blur-[2px]">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="text-lg sm:text-2xl font-black text-[#FACC15] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                            ประตูเซ็นไกมง (Senkaimon Gate)
                          </h3>
                          <span className="font-pixel text-[11px] px-2 py-0.5 rounded ur-rainbow-badge shadow-md">
                            UR+
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-slate-100 mt-1 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                          อัญเชิญยมทูต · หัวหน้าหน่วย · อารันคาร์
                        </p>
                      </div>

                      {/* 3 Ornate Summon Cards */}
                      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 pt-6">
                        {/* x1 Card */}
                        <button
                          type="button"
                          onClick={() => handleDiv1Summon(1)}
                          className="group relative rounded-xl bg-gradient-to-b from-[#2f2e64]/95 via-[#22214a]/95 to-[#161533]/95 border-2 border-[#818cf8]/85 hover:border-[#c7d2fe] px-4 pt-7 pb-4 flex flex-col items-center justify-center gap-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)] hover:-translate-y-0.5 cursor-pointer transition"
                        >
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 pointer-events-none group-hover:scale-105 transition-transform">
                            <PixelToriiIcon className="w-11 h-11 drop-shadow-[0_0_10px_rgba(129,140,248,0.65)]" />
                          </div>
                          <span className="text-lg sm:text-xl font-black text-white tracking-wide">
                            อัญเชิญ x1
                          </span>
                          <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-slate-100 tabular-nums flex-wrap">
                            <PixelCoinIcon className="w-4 h-4 shrink-0" />
                            <span className="text-amber-300">40 $SOUL</span>
                            <span className="text-slate-300">หรือ</span>
                            <PixelTicketIcon className="w-4 h-4 shrink-0" />
                            <span className="text-rose-200">1</span>
                          </div>
                        </button>

                        {/* x5 Card */}
                        <button
                          type="button"
                          onClick={() => handleDiv1Summon(5)}
                          className="group relative rounded-xl bg-gradient-to-b from-[#facc15]/95 via-[#d97706]/95 to-[#92400e]/95 border-2 border-[#fef08a] px-4 pt-7 pb-5 flex flex-col items-center justify-center gap-1.5 shadow-[0_8px_28px_rgba(245,158,11,0.45)] hover:-translate-y-0.5 hover:brightness-105 cursor-pointer transition"
                        >
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 pointer-events-none group-hover:scale-105 transition-transform">
                            <PixelToriiIcon className="w-11 h-11 drop-shadow-[0_0_12px_rgba(254,240,138,0.8)]" />
                          </div>
                          <span className="text-lg sm:text-xl font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] tracking-wide">
                            อัญเชิญ x5
                          </span>
                          <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-amber-50 tabular-nums flex-wrap">
                            <PixelCoinIcon className="w-4 h-4 shrink-0" />
                            <span>200 $SOUL</span>
                            <span className="text-amber-200">หรือ</span>
                            <PixelTicketIcon className="w-4 h-4 shrink-0" />
                            <span>5</span>
                          </div>
                          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-4 py-0.5 rounded bg-[#78350f] border border-[#fef08a] text-[11px] font-black text-[#fef08a] shadow-md whitespace-nowrap">
                            คุ้มค่า
                          </span>
                        </button>

                        {/* x10 Card */}
                        <button
                          type="button"
                          onClick={() => handleDiv1Summon(10)}
                          className="group relative rounded-xl bg-gradient-to-b from-[#e11d48]/95 via-[#be123c]/95 to-[#881337]/95 border-2 border-[#fecdd3] px-4 pt-7 pb-5 flex flex-col items-center justify-center gap-1.5 shadow-[0_8px_30px_rgba(225,29,72,0.5)] hover:-translate-y-0.5 hover:brightness-105 cursor-pointer transition"
                        >
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 pointer-events-none group-hover:scale-105 transition-transform">
                            <PixelToriiIcon className="w-11 h-11 drop-shadow-[0_0_12px_rgba(250,204,21,0.75)]" />
                          </div>
                          <span className="text-lg sm:text-xl font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] tracking-wide">
                            อัญเชิญ x10
                          </span>
                          <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-rose-50 tabular-nums flex-wrap">
                            <PixelCoinIcon className="w-4 h-4 shrink-0" />
                            <span className="text-amber-200">400 $SOUL</span>
                            <span className="text-rose-200">หรือ</span>
                            <PixelTicketIcon className="w-4 h-4 shrink-0" />
                            <span>10</span>
                          </div>
                          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-4 py-0.5 rounded bg-[#7f1d1d] border border-[#fef08a] text-[11px] font-black text-[#fef08a] shadow-md whitespace-nowrap">
                            การันตี S+ / โบนัส!
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Bottom Pity Meters & Summon Rates Strip */}
                    <div className="px-4 sm:px-6 pt-4 pb-5 bg-[#120e20] border-t border-purple-500/25 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm font-black tabular-nums">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-purple-200">
                            <span>SS+ PITY:</span>
                            <span className="text-white">
                              {activePityState.pitySS} / {SENKAIMON_PITY_LIMITS.SS}
                            </span>
                          </div>
                          <div className="h-3 rounded-full bg-[#09070f] border border-purple-400/50 overflow-hidden p-0.5">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-rose-500 transition-all"
                              style={{ width: `${pitySSPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-amber-300">
                            <span>UR PITY:</span>
                            <span className="text-white">
                              {activePityState.pityUR} / {SENKAIMON_PITY_LIMITS.UR}
                            </span>
                          </div>
                          <div className="h-3 rounded-full bg-[#09070f] border border-[#FACC15]/60 overflow-hidden p-0.5">
                            <div
                              className="h-full rounded-full ur-rainbow-badge transition-all"
                              style={{ width: `${pityURPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs font-bold text-slate-200 tabular-nums pt-0.5">
                        <span className="text-slate-300">อัตราอัญเชิญ:</span>
                        {[...UNIFIED_SUMMON_TIERS].reverse().map((tier) => (
                          <span key={tier.rarity} className="inline-flex items-center gap-1.5">
                            <span
                              className={`inline-block w-2.5 h-2.5 rounded-[2px] ${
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
                ) : (
                  <div className="p-4 sm:p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b-2 border-[#2a213b] pb-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDiv1Tab('summon');
                            setNotice(null);
                          }}
                          className="px-3.5 py-2 text-xs font-black flex items-center gap-2 cursor-pointer pixel-btn text-slate-300"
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
                          className="px-3.5 py-2 text-xs font-black flex items-center gap-2 cursor-pointer pixel-btn-violet"
                        >
                          <PixelFlaskIcon className="w-4 h-4 shrink-0" />
                          <span>หลอมตัวซ้ำ</span>
                        </button>
                      </div>
                      {onOpenCodex && (
                        <button
                          type="button"
                          onClick={() => onOpenCodex('captain')}
                          className="pixel-btn px-3.5 py-2 text-xs font-black text-amber-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                          <span>สารานุกรม</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {div1Tab === 'summon' && (
                  <div className="px-4 sm:px-6 pb-4">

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
                  <div className="px-4 sm:px-5 pb-5 space-y-3">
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

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpgradeKido(activeUnit.instanceId || activeUnit.id)}
                              className="pixel-btn-gold w-full py-2.5 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <PixelScrollIcon className="w-4 h-4" />
                              <span>ฝึกวิถีมาร (35 🪙 + 15 💎)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setMeridianOpenUnitId(activeUnit.instanceId || activeUnit.id)}
                              className="pixel-btn-violet w-full py-2.5 text-xs font-black text-[#FACC15] flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <PixelBoltIcon className="w-4 h-4" />
                              <span>เปิดจุดชีพจร ({activeUnit.meridianLevel || 0}/7)</span>
                            </button>
                            {(activeUnit.rank === 'C' || activeUnit.rank === 'B') && (
                              <button
                                type="button"
                                onClick={() => onOpenKidoModal?.(activeUnit)}
                                className="pixel-btn-emerald w-full py-2.5 text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer"
                              >
                                <PixelScrollIcon className="w-4 h-4" />
                                <span>คลังคัมภีร์วิถีมาร</span>
                              </button>
                            )}
                          </div>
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
                      <div className="text-sm font-black text-amber-300">สมาพันธ์ขุนนางเซ็นคาเงะ</div>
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
                    onClick={() => (onOpenArenaModal ? onOpenArenaModal() : handlePvpBattle())}
                    className="pixel-btn-gold w-full py-2.5 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PixelSwordIcon className="w-4 h-4" />
                    <span>เปิดลานประลองเซเรเทย์ &amp; ชิงเก้าอี้ 13 หน่วย</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePvpBattle}
                    className="pixel-btn-crimson w-full py-2 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PixelSwordIcon className="w-4 h-4" />
                    <span>ประลองด่วน 5v5</span>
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

            {/* ==================== DIVISION 12: HANDLED BY SoulForgeModal ==================== */}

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

      {meridianOpenUnitId !== null && (
        <MeridianNodesModal
          initialUnitId={meridianOpenUnitId}
          allUnits={allUnits}
          setAllUnits={setAllUnits}
          squadIds={squadIds}
          resources={resources}
          setResources={setResources}
          tokens={tokens}
          setTokens={setTokens}
          setWeapons={setWeapons}
          setMasks={setMasks}
          onClose={() => setMeridianOpenUnitId(null)}
        />
      )}
    </>
  );
}
