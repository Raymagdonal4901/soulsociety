import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Crown,
  Flame,
  Hammer,
  Plus,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { SEIREITEI_DIVISIONS } from '../data/seireiteiDivisions';
import { computeEffectiveCombatPower } from '../utils/gameEconomy';
import { SeasonPoolState } from '../utils/seireiteiArena';
import {
  ActiveSquadBoss,
  SQUAD_BOSS_TEMPLATES,
  SQUAD_ECONOMY_CONFIG,
  SQUAD_SHOP_ITEMS,
  SquadShopItem,
  SquadWarState,
  TerritoryStronghold,
  computeActiveSquadBuffs,
  isTerritoryWarOpenNow,
} from '../utils/squadWar';
import { CharacterAvatar } from './CharacterAvatar';
import { DivisionEmblemIcon } from './DivisionEmblemIcon';
import { PixelCoinIcon, PixelFlaskIcon, PixelShardIcon } from './PixelIcons';

type SquadTab = 'hq' | 'war' | 'boss';

interface SquadWarModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokens: number;
  setTokens: React.Dispatch<React.SetStateAction<number>>;
  burnedTotalSoul: number;
  setBurnedTotalSoul: React.Dispatch<React.SetStateAction<number>>;
  setResources: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  allUnits: Record<string, any>[];
  squadIds: string[];
  walletConnected: boolean;
  walletAddress: string;
  squadWarState: SquadWarState;
  setSquadWarState: React.Dispatch<React.SetStateAction<SquadWarState>>;
  seasonPool: SeasonPoolState;
}

const SOLIDITY_CONTRACT_PREVIEW = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ISoulToken is IERC20 {
    function burn(uint256 amount) external;
}

contract SeireiteiArenaPool is Ownable, ReentrancyGuard {
    ISoulToken public immutable soulToken;
    address public gameOperator;

    uint256 public currentSeasonId = 1;
    uint256 public seasonRewardPool;
    uint256 public totalSoulBurned;

    // เผาเหรียญ 35% (3500 bps) / เข้ากองกลาง 65%
    uint256 public constant BURN_BPS = 3500;
    uint256 public constant BPS_DENOMINATOR = 10000;

    mapping(uint256 => mapping(address => uint256)) public claimableSeasonRewards;

    function payArenaEntry(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(soulToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        uint256 burnAmount = (amount * BURN_BPS) / BPS_DENOMINATOR;
        uint256 poolAmount = amount - burnAmount;
        soulToken.burn(burnAmount);
        totalSoulBurned += burnAmount;
        seasonRewardPool += poolAmount;
    }

    function finalizeSeasonRewards(address[] calldata winners, uint256[] calldata amounts)
        external onlyOperator nonReentrant { /* Top 200 weekly payout */ }

    function claimSeasonReward(uint256 seasonId) external nonReentrant { /* Claim reward */ }
}`;

function playWarSfx(kind: 'donate' | 'attack' | 'repair' | 'boss' | 'found') {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    if (kind === 'attack' || kind === 'boss') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.16);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'found' ? 520 : 440, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'found' ? 780 : 620, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // ignore audio restrictions
  }
}

export function SquadWarModal({
  isOpen,
  onClose,
  tokens,
  setTokens,
  burnedTotalSoul,
  setBurnedTotalSoul,
  setResources,
  allUnits,
  squadIds,
  walletConnected,
  walletAddress,
  squadWarState,
  setSquadWarState,
  seasonPool,
}: SquadWarModalProps) {
  const [activeTab, setActiveTab] = useState<SquadTab>('war');
  const [showShopDrawer, setShowShopDrawer] = useState(false);
  const [showFoundModal, setShowFoundModal] = useState(false);
  const [showContractCode, setShowContractCode] = useState(false);
  const [copiedSolidity, setCopiedSolidity] = useState(false);
  const [customSquadName, setCustomSquadName] = useState('');
  const [customDivisionNumber, setCustomDivisionNumber] = useState(6);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [selectedTerritoryId, setSelectedTerritoryId] = useState<string>('rukongai');
  const [bossStrikeFx, setBossStrikeFx] = useState(false);

  const activeTeamUnits = useMemo(() => {
    const selected = allUnits.filter((u) => squadIds.includes(u.instanceId));
    return (selected.length > 0 ? selected : allUnits).slice(0, 4);
  }, [allUnits, squadIds]);

  const playerCombatPower = useMemo(() => {
    const pool = activeTeamUnits.length > 0 ? activeTeamUnits : allUnits.slice(0, 3);
    const total = pool.reduce((sum, u) => sum + computeEffectiveCombatPower(u), 0);
    return Math.max(8500, total);
  }, [activeTeamUnits, allUnits]);

  const activeBuffs = useMemo(() => computeActiveSquadBuffs(squadWarState), [squadWarState]);
  const warWindow = useMemo(() => isTerritoryWarOpenNow(), []);
  const canCommandWar = warWindow.isScheduledWindow || squadWarState.practiceWarBypass;
  const onlineCount = useMemo(
    () => squadWarState.members.filter((m) => m.online).length,
    [squadWarState.members]
  );

  const selectedTerritory = useMemo(
    () =>
      squadWarState.territories.find((t) => t.id === selectedTerritoryId) ||
      squadWarState.territories[0],
    [squadWarState.territories, selectedTerritoryId]
  );

  if (!isOpen) return null;

  const shortWallet = walletConnected
    ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
    : 'ไม่เชื่อมต่อ';

  const notify = (text: string, ok = true) => {
    setNotice({ text, ok });
  };

  // 1. ก่อตั้งหน่วยพิทักษ์ใหม่ (500 $SOUL - เผาทิ้ง 100%)
  const handleFoundSquad = () => {
    const cost = SQUAD_ECONOMY_CONFIG.FOUND_SQUAD_COST_SOUL;
    const trimmed = customSquadName.trim();
    if (!trimmed) {
      notify('กรุณาตั้งชื่อหน่วยพิทักษ์ก่อนก่อตั้ง', false);
      return;
    }
    if (tokens < cost) {
      notify(`เหรียญ $SOUL ไม่พอ (ต้องการ ${cost} $SOUL)`, false);
      return;
    }

    setTokens((prev) => prev - cost);
    setBurnedTotalSoul((prev) => prev + cost);
    setSquadWarState((prev) => {
      const nextSquadId = `custom_div_${customDivisionNumber}_${Date.now()}`;
      return {
        ...prev,
        squadId: nextSquadId,
        squadName: `หน่วยที่ ${customDivisionNumber}: ${trimmed}`,
        divisionNumber: customDivisionNumber,
        level: 1,
        exp: 0,
        nextLevelExp: 500,
        treasurySoul: prev.treasurySoul,
        totalSquadBurnedSoul: prev.totalSquadBurnedSoul + cost,
        isCustomFounded: true,
        members: prev.members.map((m, idx) =>
          m.isPlayer
            ? { ...m, role: 'หัวหน้าหน่วย', rankNumber: 1 }
            : idx === 1
              ? { ...m, role: 'รองหัวหน้า', rankNumber: 2 }
              : m
        ),
        warLogs: [
          `ก่อตั้งหน่วย "${trimmed}" สำเร็จ (จ่าย ${cost} $SOUL · เผาทำลาย 100%)`,
          ...prev.warLogs.slice(0, 5),
        ],
      };
    });
    playWarSfx('found');
    setShowFoundModal(false);
    setCustomSquadName('');
    notify(`ก่อตั้งหน่วยพิทักษ์ใหม่สำเร็จ! เผา ${cost} $SOUL ถาวร 100%`, true);
  };

  // 2. บริจาคประจำวัน (50 $SOUL: เผาทิ้ง 60% = 30 / เข้าคลังหน่วย 40% = 20)
  const handleDailyDonate = () => {
    const cost = SQUAD_ECONOMY_CONFIG.DAILY_CONTRIBUTION_SOUL;
    if (tokens < cost) {
      notify(`ต้องการ ${cost} $SOUL เพื่อบริจาคพลังวิญญาณ`, false);
      return;
    }

    const burnAmt = Math.round(cost * SQUAD_ECONOMY_CONFIG.DAILY_CONTRIBUTION_BURN_RATIO); // 30
    const treasuryAmt = cost - burnAmt; // 20
    const pts = SQUAD_ECONOMY_CONFIG.DAILY_CONTRIBUTION_POINTS; // 100

    setTokens((prev) => prev - cost);
    setBurnedTotalSoul((prev) => prev + burnAmt);
    setSquadWarState((prev) => {
      const rawExp = prev.exp + 120;
      const leveledUp = rawExp >= prev.nextLevelExp;
      const nextLv = leveledUp ? prev.level + 1 : prev.level;
      return {
        ...prev,
        level: nextLv,
        exp: leveledUp ? rawExp - prev.nextLevelExp : rawExp,
        nextLevelExp: leveledUp ? prev.nextLevelExp + 300 : prev.nextLevelExp,
        treasurySoul: prev.treasurySoul + treasuryAmt,
        dailyContributionSoul: prev.dailyContributionSoul + cost,
        playerDonatedToday: true,
        myContributionPoints: prev.myContributionPoints + pts,
        totalSquadBurnedSoul: prev.totalSquadBurnedSoul + burnAmt,
        members: prev.members.map((m) =>
          m.isPlayer ? { ...m, contributedSoul: m.contributedSoul + cost } : m
        ),
        warLogs: [
          `บริจาค ${cost} $SOUL (เผา ${burnAmt} · เข้าคลัง +${treasuryAmt}) รับ +${pts} แต้มหน่วย`,
          ...prev.warLogs.slice(0, 5),
        ],
      };
    });
    playWarSfx('donate');
    notify(
      `บริจาค ${cost} $SOUL สำเร็จ! เผา ${burnAmt} $SOUL (60%) · เข้าคลัง +${treasuryAmt} $SOUL (40%) · รับ +${pts} แต้ม`,
      true
    );
  };

  // 3. ส่งทัพโจมตีป้อมปราการ (ใช้กองทุนคลังหน่วย 120 $SOUL · เผาทิ้ง 100%)
  const handleAttackTerritory = (territory: TerritoryStronghold) => {
    if (!canCommandWar) {
      notify('สงครามชิงอาณาเขตเปิดทุกเสาร์–อาทิตย์ 20:00–21:00 น. (หรือเปิดโหมดซ้อมรบ)', false);
      return;
    }
    if (territory.ownerSquadId === squadWarState.squadId) {
      notify('ป้อมนี้อยู่ในการครอบครองของหน่วยคุณแล้ว', false);
      return;
    }
    const cost = SQUAD_ECONOMY_CONFIG.WAR_ATTACK_TREASURY_COST;
    if (squadWarState.treasurySoul < cost) {
      notify(`กองทุนคลังหน่วยไม่พอ (ต้องการ ${cost} $SOUL)`, false);
      return;
    }

    const siegeDamage = Math.min(
      territory.wallHp,
      Math.max(1800, Math.round(playerCombatPower * 0.16))
    );
    const remainingWall = Math.max(0, territory.wallHp - siegeDamage);
    const captured = remainingWall === 0;

    setBurnedTotalSoul((prev) => prev + cost);
    setSquadWarState((prev) => ({
      ...prev,
      treasurySoul: prev.treasurySoul - cost,
      totalSquadBurnedSoul: prev.totalSquadBurnedSoul + cost,
      myContributionPoints: prev.myContributionPoints + (captured ? 120 : 45),
      territories: prev.territories.map((t) => {
        if (t.id !== territory.id) return t;
        if (captured) {
          return {
            ...t,
            ownerSquadId: prev.squadId,
            ownerSquadName: `หน่วยที่ ${prev.divisionNumber}`,
            ownerDivisionId: prev.divisionNumber,
            wallHp: Math.round(t.maxWallHp * 0.65),
          };
        }
        return { ...t, wallHp: remainingWall };
      }),
      warLogs: [
        captured
          ? `ยึด ${territory.nameTh} สำเร็จ! (ใช้คลังหน่วย ${cost} $SOUL · เผาทิ้ง 100%)`
          : `ส่งทัพตี ${territory.nameTh} ลดกำแพง -${siegeDamage.toLocaleString()} (เผาคลังหน่วย ${cost} $SOUL)`,
        ...prev.warLogs.slice(0, 5),
      ],
    }));

    playWarSfx('attack');
    setSelectedTerritoryId(territory.id);
    notify(
      captured
        ? `ยึดครอง "${territory.nameTh}" สำเร็จ! รับบัฟ ${territory.buffLabel} (เผา ${cost} $SOUL จากคลังหน่วย)`
        : `โจมตี "${territory.nameTh}" ลดกำแพง -${siegeDamage.toLocaleString()} เหลือ ${remainingWall.toLocaleString()} (เผา ${cost} $SOUL)`,
      true
    );
  };

  // 4. ซ่อมกำแพงป้อม (ใช้คลังหน่วย 80 $SOUL · เผาทิ้ง 100%)
  const handleRepairTerritory = (territory: TerritoryStronghold) => {
    if (territory.ownerSquadId !== squadWarState.squadId) return;
    if (territory.wallHp >= territory.maxWallHp) {
      notify('กำแพงป้อมนี้มีความทนทานเต็ม 100% แล้ว', false);
      return;
    }
    const cost = SQUAD_ECONOMY_CONFIG.WAR_REPAIR_TREASURY_COST;
    if (squadWarState.treasurySoul < cost) {
      notify(`กองทุนคลังหน่วยไม่พอซ่อมกำแพง (ต้องการ ${cost} $SOUL)`, false);
      return;
    }

    const restore = Math.round(territory.maxWallHp * 0.35);
    const nextHp = Math.min(territory.maxWallHp, territory.wallHp + restore);

    setBurnedTotalSoul((prev) => prev + cost);
    setSquadWarState((prev) => ({
      ...prev,
      treasurySoul: prev.treasurySoul - cost,
      totalSquadBurnedSoul: prev.totalSquadBurnedSoul + cost,
      myContributionPoints: prev.myContributionPoints + 35,
      territories: prev.territories.map((t) =>
        t.id === territory.id ? { ...t, wallHp: nextHp } : t
      ),
      warLogs: [
        `ซ่อมกำแพง ${territory.nameTh} +${restore.toLocaleString()} (เผาคลังหน่วย ${cost} $SOUL)`,
        ...prev.warLogs.slice(0, 5),
      ],
    }));
    playWarSfx('repair');
    notify(`ซ่อมกำแพง "${territory.nameTh}" สำเร็จ (+35% · เผา ${cost} $SOUL จากคลัง)`, true);
  };

  // 5. อัญเชิญบอสประจำหน่วย (300 $SOUL คลังหน่วย · เผา 100%)
  const handleSummonSquadBoss = (templateId: string) => {
    const tpl = SQUAD_BOSS_TEMPLATES.find((b) => b.id === templateId) || SQUAD_BOSS_TEMPLATES[0];
    if (squadWarState.treasurySoul < tpl.summonCostTreasury) {
      notify(`คลังหน่วยไม่พออัญเชิญบอส (ต้องการ ${tpl.summonCostTreasury} $SOUL)`, false);
      return;
    }
    const nextBoss: ActiveSquadBoss = {
      templateId: tpl.id,
      name: tpl.name,
      title: tpl.title,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      playerDamage: 0,
      squadAllyDamage: 0,
      rewardJewelChests: tpl.rewardJewelChests,
      rewardSoulInk: tpl.rewardSoulInk,
      rewardGuildExp: tpl.rewardGuildExp,
      isDefeated: false,
      rewardsClaimed: false,
      image: tpl.image,
    };
    setBurnedTotalSoul((prev) => prev + tpl.summonCostTreasury);
    setSquadWarState((prev) => ({
      ...prev,
      treasurySoul: prev.treasurySoul - tpl.summonCostTreasury,
      totalSquadBurnedSoul: prev.totalSquadBurnedSoul + tpl.summonCostTreasury,
      activeBoss: nextBoss,
      warLogs: [
        `อัญเชิญบอส "${tpl.name}" (ใช้คลังหน่วย ${tpl.summonCostTreasury} $SOUL · เผา 100%)`,
        ...prev.warLogs.slice(0, 5),
      ],
    }));
    playWarSfx('boss');
    notify(`อัญเชิญ "${tpl.name}" สำเร็จ! สมาชิกทั้งหน่วยพร้อมรุมโจมตี`, true);
  };

  // 6. รุมตีบอสประจำหน่วย (Player + สมาชิกหน่วยช่วยกันตี)
  const handleAttackSquadBoss = () => {
    const boss = squadWarState.activeBoss;
    if (!boss || boss.isDefeated) return;

    const myDmg = Math.max(4200, Math.round(playerCombatPower * 0.42));
    const allyDmg = Math.round(onlineCount * 380);
    const totalStrike = myDmg + allyDmg;
    const nextHp = Math.max(0, boss.hp - totalStrike);
    const defeated = nextHp === 0;

    setBossStrikeFx(true);
    setTimeout(() => setBossStrikeFx(false), 320);

    setSquadWarState((prev) => {
      if (!prev.activeBoss) return prev;
      return {
        ...prev,
        myContributionPoints: prev.myContributionPoints + (defeated ? 150 : 40),
        activeBoss: {
          ...prev.activeBoss,
          hp: nextHp,
          playerDamage: prev.activeBoss.playerDamage + myDmg,
          squadAllyDamage: prev.activeBoss.squadAllyDamage + allyDmg,
          isDefeated: defeated,
        },
        warLogs: defeated
          ? [
              `ปราบบอส "${prev.activeBoss.name}" สำเร็จ! พร้อมรับกล่องสุ่มอัญมณีวิถีมาร & หมึกวิญญาณ`,
              ...prev.warLogs.slice(0, 5),
            ]
          : prev.warLogs,
      };
    });
    playWarSfx('boss');
  };

  // 7. รับรางวัลบอสประจำหน่วย -> กล่องสุ่มอัญมณีวิถีมาร + หมึกวิญญาณ
  const handleClaimBossRewards = () => {
    const boss = squadWarState.activeBoss;
    if (!boss || !boss.isDefeated || boss.rewardsClaimed) return;

    const shardDrop = boss.rewardJewelChests * 3;
    const oreDrop = boss.rewardJewelChests * 6;
    setResources((prev) => ({
      ...prev,
      soulInk: (prev.soulInk || 0) + boss.rewardSoulInk,
      soulShard: (prev.soulShard || 0) + shardDrop,
      reishiOre: (prev.reishiOre || 0) + oreDrop,
    }));

    setSquadWarState((prev) => {
      const rawExp = prev.exp + boss.rewardGuildExp;
      const leveledUp = rawExp >= prev.nextLevelExp;
      return {
        ...prev,
        level: leveledUp ? prev.level + 1 : prev.level,
        exp: leveledUp ? rawExp - prev.nextLevelExp : rawExp,
        nextLevelExp: leveledUp ? prev.nextLevelExp + 300 : prev.nextLevelExp,
        activeBoss: null,
        warLogs: [
          `รับรางวัลบอส: กล่องอัญมณีวิถีมาร x${boss.rewardJewelChests} (+${shardDrop} เศษวิญญาณ) + หมึกวิญญาณ +${boss.rewardSoulInk}`,
          ...prev.warLogs.slice(0, 5),
        ],
      };
    });
    playWarSfx('donate');
    notify(
      `รับรางวัลสำเร็จ! ได้รับกล่องอัญมณีวิถีมาร x${boss.rewardJewelChests} (+${shardDrop} เศษวิญญาณ) และหมึกวิญญาณ +${boss.rewardSoulInk}`,
      true
    );
  };

  // 8. ซื้อของในร้านค้าหน่วยด้วยแต้มหน่วย
  const handleBuySquadShopItem = (item: SquadShopItem) => {
    if (squadWarState.myContributionPoints < item.pointCost) {
      notify(`แต้มหน่วยไม่พอ (ต้องการ ${item.pointCost} แต้ม)`, false);
      return;
    }
    if (item.resourceKey) {
      setResources((prev) => ({
        ...prev,
        [item.resourceKey!]: (prev[item.resourceKey!] || 0) + item.amount,
      }));
    }
    setSquadWarState((prev) => ({
      ...prev,
      myContributionPoints: prev.myContributionPoints - item.pointCost,
    }));
    playWarSfx('donate');
    notify(`แลก "${item.name}" สำเร็จ! (-${item.pointCost} แต้มหน่วย)`, true);
  };

  // 9. ชวนสมาชิกเพิ่มในหน่วย (สูงสุด 30 คน)
  const handleRecruitMember = () => {
    if (squadWarState.members.length >= squadWarState.maxMembers) {
      notify(`หน่วยมีสมาชิกครบ ${squadWarState.maxMembers}/${squadWarState.maxMembers} คนแล้ว`, false);
      return;
    }
    const idx = squadWarState.members.length + 1;
    setSquadWarState((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        {
          id: `npc_recruit_${Date.now()}`,
          name: `ยมทูตอาสา #${idx}`,
          role: 'ลำดับขั้น',
          rankNumber: idx,
          power: 13200 + idx * 180,
          contributedSoul: 50,
          online: true,
          unitImage: `/reapers/reaper_${String((idx % 20) + 1).padStart(2, '0')}.png`,
        },
      ],
    }));
    notify(`รับสมาชิกใหม่เข้าร่วมหน่วยสำเร็จ (${squadWarState.members.length + 1}/30)`, true);
  };

  const dailyPct = Math.min(
    100,
    Math.round(
      (squadWarState.dailyContributionSoul / Math.max(1, squadWarState.dailyContributionGoalSoul)) *
        100
    )
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl max-h-[95vh] flex flex-col rounded-2xl border-2 border-[#FACC15]/85 bg-gradient-to-b from-[#1a1330] via-[#130e24] to-[#0e0a1a] shadow-[0_0_50px_rgba(124,58,237,0.35),0_20px_50px_rgba(0,0,0,0.9)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Ornate Scroll Banner */}
        <div className="relative px-4 py-3 border-b-2 border-[#FACC15]/50 bg-gradient-to-r from-[#161028] via-[#261b47] to-[#161028] flex items-center justify-between gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-purple-300">
            <Flame className="w-4 h-4 text-fuchsia-400" />
            <span>เผาแล้วทั้งระบบ: {burnedTotalSoul.toLocaleString()} $SOUL</span>
          </div>

          <div className="mx-auto text-center px-4 py-1 rounded-xl border border-[#FACC15]/75 bg-gradient-to-b from-[#332459] to-[#1c1433] shadow-[0_0_18px_rgba(250,204,21,0.28)]">
            <h2 className="text-sm sm:text-lg font-black text-[#fef08a] leading-tight">
              หน่วยพิทักษ์ &amp; สงครามชิงอาณาเขต
            </h2>
            <p className="text-[11px] font-bold text-amber-200/80">(Squad &amp; Guild War)</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#141024] border border-purple-400/50 px-2.5 py-1 text-xs font-mono text-slate-200">
              <span>{shortWallet}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="w-8 h-8 rounded-lg bg-[#241b40] border border-[#FACC15]/60 hover:border-[#FACC15] flex items-center justify-center text-slate-200 hover:text-white cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Squad Identity + Treasury Sub-Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-purple-500/30 bg-[#151026]/95 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="rounded-lg bg-[#1d1633] border border-[#FACC15]/75 p-1 shadow-[0_0_10px_rgba(250,204,21,0.25)]">
              <DivisionEmblemIcon divisionId={squadWarState.divisionNumber} className="w-8 h-8" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-black text-white">
                {squadWarState.squadName}
              </span>
              <span className="text-xs font-black text-amber-300 tabular-nums">
                · Lv.{squadWarState.level}
              </span>
              <span className="text-xs font-bold text-slate-300 tabular-nums">
                · สมาชิก {squadWarState.members.length}/{squadWarState.maxMembers} คน
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowFoundModal(true)}
              className="px-2.5 py-1 rounded-lg bg-[#261c42] hover:bg-[#322556] border border-[#FACC15]/60 text-[11px] font-black text-[#FACC15] cursor-pointer transition whitespace-nowrap"
            >
              + ก่อตั้งหน่วยใหม่ (500 $SOUL)
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap tabular-nums">
            <div className="rounded-lg bg-[#1c1633] border border-[#FACC15]/55 px-3 py-1 flex items-center gap-1.5 text-xs font-black">
              <PixelCoinIcon className="w-4 h-4 shrink-0" />
              <span className="text-slate-300">คลังหน่วย:</span>
              <span className="text-[#FACC15]">{squadWarState.treasurySoul.toLocaleString()} $SOUL</span>
            </div>
            <div className="rounded-lg bg-[#1c1633] border border-purple-400/50 px-3 py-1 flex items-center gap-1.5 text-xs font-black">
              <PixelCoinIcon className="w-4 h-4 shrink-0" />
              <span className="text-slate-300">ของคุณ:</span>
              <span className="text-amber-200">{tokens.toLocaleString()} $SOUL</span>
            </div>
          </div>
        </div>

        {/* 3 Main Navigation Tabs */}
        <div className="px-4 sm:px-5 pt-2.5 pb-2 border-b border-purple-500/25 bg-[#120d20] flex flex-wrap items-center justify-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('hq');
              setShowShopDrawer(false);
            }}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black border transition cursor-pointer whitespace-nowrap ${
              activeTab === 'hq'
                ? 'bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border-[#fef08a] text-[#141024] shadow-[0_0_16px_rgba(250,204,21,0.4)]'
                : 'bg-[#1e1736] hover:bg-[#2a214a] border-purple-400/45 text-slate-200'
            }`}
          >
            ภาพรวมหน่วย (Squad HQ)
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('war');
              setShowShopDrawer(false);
            }}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black border transition cursor-pointer whitespace-nowrap ${
              activeTab === 'war'
                ? 'bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border-[#fef08a] text-[#141024] shadow-[0_0_16px_rgba(250,204,21,0.4)]'
                : 'bg-[#1e1736] hover:bg-[#2a214a] border-purple-400/45 text-slate-200'
            }`}
          >
            สงครามชิงอาณาเขต (Territory War)
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('boss');
              setShowShopDrawer(false);
            }}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black border transition cursor-pointer whitespace-nowrap ${
              activeTab === 'boss'
                ? 'bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border-[#fef08a] text-[#141024] shadow-[0_0_16px_rgba(250,204,21,0.4)]'
                : 'bg-[#1e1736] hover:bg-[#2a214a] border-purple-400/45 text-slate-200'
            }`}
          >
            บอสประจำหน่วย (Squad Boss)
          </button>
        </div>

        {/* Inline Notice Banner */}
        {notice && (
          <div
            className={`mx-4 sm:mx-5 mt-2.5 px-3.5 py-2 rounded-lg border text-xs font-bold flex items-center justify-between gap-2 shrink-0 ${
              notice.ok
                ? 'bg-emerald-950/75 border-emerald-400/70 text-emerald-200'
                : 'bg-rose-950/75 border-rose-400/70 text-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-slate-300 hover:text-white cursor-pointer text-xs font-black"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Main Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* ==================== TAB: TERRITORY WAR ==================== */}
          {activeTab === 'war' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* LEFT: Interactive Territory War Map (7 Cols) */}
              <div className="lg:col-span-7 flex flex-col rounded-xl border border-[#FACC15]/55 bg-[#16112b] overflow-hidden shadow-lg">
                <div className="px-3.5 py-2 border-b border-purple-500/35 bg-[#1e1738] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-[#FACC15]" />
                    <span className="text-xs sm:text-sm font-black text-[#fef08a]">
                      สงครามชิงอาณาเขต (Territory War)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="text-slate-300">เปิดเสาร์–อาทิตย์ 20:00–21:00 น.</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSquadWarState((prev) => ({
                          ...prev,
                          practiceWarBypass: !prev.practiceWarBypass,
                        }))
                      }
                      className={`px-2 py-0.5 rounded border cursor-pointer whitespace-nowrap ${
                        squadWarState.practiceWarBypass
                          ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                          : 'bg-slate-800 border-slate-600 text-slate-300'
                      }`}
                    >
                      {squadWarState.practiceWarBypass ? 'ซ้อมรบ: เปิด' : 'โหมดจริง'}
                    </button>
                  </div>
                </div>

                {/* Interactive Pixel Map Stage */}
                <div className="relative min-h-[370px] sm:min-h-[410px] flex-1 overflow-hidden">
                  <img
                    src="/maps/soul_society_map.jpg"
                    alt="แผนที่สงครามชิงอาณาเขตเซเรเทย์"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-[#0b0818]/45" />

                  {/* Glowing Purple Ley-Lines Connecting the 5 Strongholds */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <filter id="warLeyGlow">
                        <feGaussianBlur stdDeviation="1.1" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <g
                      stroke="#d946ef"
                      strokeWidth="0.9"
                      strokeOpacity="0.82"
                      fill="none"
                      filter="url(#warLeyGlow)"
                    >
                      <line x1="25" y1="26" x2="76" y2="25" />
                      <line x1="25" y1="26" x2="22" y2="74" />
                      <line x1="25" y1="26" x2="50" y2="74" />
                      <line x1="76" y1="25" x2="50" y2="74" />
                      <line x1="76" y1="25" x2="78" y2="74" />
                      <line x1="22" y1="74" x2="50" y2="74" />
                      <line x1="50" y1="74" x2="78" y2="74" />
                    </g>
                  </svg>

                  {/* 5 Stronghold Nodes Positioned Cleanly Around Map */}
                  <div className="relative z-10 h-full p-3 flex flex-col justify-between gap-3">
                    {/* Top Row: Soul Tower & Hell Gate */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                      {squadWarState.territories.slice(0, 2).map((t) => {
                        const isMine = t.ownerSquadId === squadWarState.squadId;
                        const wallPct = Math.round((t.wallHp / Math.max(1, t.maxWallHp)) * 100);
                        return (
                          <div
                            key={t.id}
                            onClick={() => setSelectedTerritoryId(t.id)}
                            className={`rounded-xl border-2 p-2.5 backdrop-blur-md transition cursor-pointer ${
                              selectedTerritoryId === t.id
                                ? 'border-[#FACC15] bg-[#16102b]/92 shadow-[0_0_16px_rgba(250,204,21,0.35)]'
                                : isMine
                                  ? 'border-emerald-400/80 bg-[#15122b]/90'
                                  : 'border-purple-400/60 bg-[#15122b]/88 hover:border-[#FACC15]/75'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-8 h-8 rounded bg-[#100b20] border border-[#FACC15]/55 flex items-center justify-center shrink-0">
                                  {t.ownerDivisionId ? (
                                    <DivisionEmblemIcon divisionId={t.ownerDivisionId} className="w-6 h-6" />
                                  ) : (
                                    <Shield className="w-4 h-4 text-slate-400" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-black text-white truncate">
                                    {t.nameTh} ({t.nameEn})
                                  </div>
                                  <div className="text-[11px] font-bold text-slate-300 truncate">
                                    {isMine ? 'ยึดครองแล้ว · ' : ''}
                                    {t.ownerSquadName}
                                  </div>
                                </div>
                              </div>
                              <span className="text-[11px] font-black text-emerald-300 whitespace-nowrap">
                                {t.buffLabel}
                              </span>
                            </div>

                            <div className="mt-2 space-y-1">
                              <div className="flex justify-between text-[10px] font-bold text-slate-300 tabular-nums">
                                <span>กำแพงป้อม</span>
                                <span>
                                  {t.wallHp.toLocaleString()}/{t.maxWallHp.toLocaleString()} ({wallPct}%)
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#09070f] border border-purple-400/40 overflow-hidden">
                                <div
                                  className={`h-full transition-all ${
                                    isMine ? 'bg-emerald-400' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${wallPct}%` }}
                                />
                              </div>
                            </div>

                            <div className="mt-2">
                              {isMine ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRepairTerritory(t);
                                  }}
                                  disabled={t.wallHp >= t.maxWallHp}
                                  className={`w-full py-1.5 rounded-lg text-[11px] font-black border cursor-pointer transition whitespace-nowrap ${
                                    t.wallHp >= t.maxWallHp
                                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 cursor-default'
                                      : 'bg-[#1e293b] hover:bg-[#273549] border-sky-400/70 text-sky-200'
                                  }`}
                                >
                                  {t.wallHp >= t.maxWallHp
                                    ? 'ประจำการ (กำแพงเต็ม 100%)'
                                    : `ซ่อมกำแพง (-${SQUAD_ECONOMY_CONFIG.WAR_REPAIR_TREASURY_COST} คลัง)`}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAttackTerritory(t);
                                  }}
                                  className="w-full py-1.5 rounded-lg bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-[#fef08a] text-[#141024] text-[11px] font-black hover:brightness-105 cursor-pointer transition whitespace-nowrap"
                                >
                                  ส่งทัพโจมตี (Attack · -{SQUAD_ECONOMY_CONFIG.WAR_ATTACK_TREASURY_COST} คลัง)
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Center Map Status Strip */}
                    <div className="mx-auto px-3 py-1 rounded-lg bg-[#120d22]/85 border border-purple-400/45 text-[11px] font-bold text-amber-200 text-center backdrop-blur-sm">
                      กำลังเลือก: <span className="text-white font-black">{selectedTerritory.nameTh}</span> ·
                      บัฟประจำป้อม <span className="text-emerald-300">{selectedTerritory.buffLabel}</span> ·
                      ค่าเสบียงโจมตีเผาทำลายจากคลังหน่วย 100%
                    </div>

                    {/* Bottom Row: Las Noches, Rukongai, Kido Cave */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                      {squadWarState.territories.slice(2, 5).map((t) => {
                        const isMine = t.ownerSquadId === squadWarState.squadId;
                        const wallPct = Math.round((t.wallHp / Math.max(1, t.maxWallHp)) * 100);
                        return (
                          <div
                            key={t.id}
                            onClick={() => setSelectedTerritoryId(t.id)}
                            className={`rounded-xl border-2 p-2.5 backdrop-blur-md transition cursor-pointer ${
                              selectedTerritoryId === t.id
                                ? 'border-[#FACC15] bg-[#16102b]/94 shadow-[0_0_16px_rgba(250,204,21,0.35)]'
                                : isMine
                                  ? 'border-emerald-400/80 bg-[#15122b]/92'
                                  : 'border-purple-400/60 bg-[#15122b]/90 hover:border-[#FACC15]/75'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <div className="w-7 h-7 rounded bg-[#100b20] border border-[#FACC15]/55 flex items-center justify-center shrink-0">
                                {t.ownerDivisionId ? (
                                  <DivisionEmblemIcon divisionId={t.ownerDivisionId} className="w-5 h-5" />
                                ) : (
                                  <Shield className="w-3.5 h-3.5 text-slate-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-black text-white truncate">{t.nameTh}</div>
                                <div className="text-[10px] font-bold text-slate-300 truncate">
                                  {isMine ? 'ยึดครองแล้ว · ' : ''}
                                  {t.ownerSquadName}
                                </div>
                              </div>
                            </div>

                            <div className="mt-1.5 flex items-center justify-between text-[11px] font-black tabular-nums">
                              <span className="text-emerald-300">{t.buffLabel}</span>
                              <span className="text-slate-300">{wallPct}%</span>
                            </div>

                            <div className="h-1.5 mt-1 rounded-full bg-[#09070f] border border-purple-400/40 overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  isMine ? 'bg-emerald-400' : 'bg-rose-500'
                                }`}
                                style={{ width: `${wallPct}%` }}
                              />
                            </div>

                            <div className="mt-2">
                              {isMine ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRepairTerritory(t);
                                  }}
                                  disabled={t.wallHp >= t.maxWallHp}
                                  className={`w-full py-1.5 rounded-lg text-[11px] font-black border cursor-pointer transition whitespace-nowrap ${
                                    t.wallHp >= t.maxWallHp
                                      ? 'bg-emerald-950/65 border-emerald-500/45 text-emerald-300 cursor-default'
                                      : 'bg-[#1e293b] hover:bg-[#273549] border-sky-400/70 text-sky-200'
                                  }`}
                                >
                                  {t.wallHp >= t.maxWallHp ? 'ยึดครองแล้ว' : 'ซ่อมกำแพง (-80)'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAttackTerritory(t);
                                  }}
                                  className="w-full py-1.5 rounded-lg bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-[#fef08a] text-[#141024] text-[11px] font-black hover:brightness-105 cursor-pointer transition whitespace-nowrap"
                                >
                                  ส่งทัพโจมตี (-120)
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Recent War Action Log */}
                <div className="px-3.5 py-2 border-t border-purple-500/30 bg-[#120d21] text-[11px] text-slate-300 flex items-center justify-between gap-2">
                  <span className="truncate">{squadWarState.warLogs[0]}</span>
                  <span className="text-rose-300 font-bold whitespace-nowrap tabular-nums">
                    เผาจากหน่วย: {squadWarState.totalSquadBurnedSoul.toLocaleString()} $SOUL
                  </span>
                </div>
              </div>

              {/* RIGHT: Squad HQ & Donation Command Panel (5 Cols) */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#FACC15]/55 bg-[#16112b] overflow-hidden shadow-lg">
                <div>
                  <div className="px-3.5 py-2 border-b border-purple-500/35 bg-[#1e1738] flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black text-[#fef08a]">
                      ค่ายหน่วยพิทักษ์ &amp; บริจาค (Squad HQ &amp; Donation)
                    </span>
                  </div>

                  <div className="p-4 space-y-4">
                    <div className="text-center space-y-2">
                      <h3 className="text-sm sm:text-base font-black text-white">
                        ศูนย์บัญชาการหน่วยที่ {squadWarState.divisionNumber} (Squad HQ)
                      </h3>

                      {/* 4 Animated Unit Sprites from Player Squad */}
                      <div className="grid grid-cols-4 gap-2 py-2 px-2 rounded-xl bg-[#110c21] border border-purple-500/30">
                        {activeTeamUnits.map((unit, idx) => (
                          <div key={unit.instanceId || `hq_u_${idx}`} className="flex flex-col items-center">
                            <CharacterAvatar char={unit} sizeClass="w-16 h-16" />
                            <span className="text-[10px] font-bold text-slate-200 truncate max-w-full mt-0.5">
                              {unit.name}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="text-xs font-bold text-slate-200 tabular-nums">
                        สมาชิกออนไลน์: <span className="text-emerald-300">{onlineCount}/{squadWarState.maxMembers} คน</span>
                      </div>
                    </div>

                    {/* Daily Contribution Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                        <span className="text-slate-200">บริจาคพลังวิญญาณวันนี้:</span>
                        <span className="text-[#FACC15]">
                          {squadWarState.dailyContributionSoul.toLocaleString()} /{' '}
                          {squadWarState.dailyContributionGoalSoul.toLocaleString()} $SOUL
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-[#09070f] border border-[#FACC15]/45 p-0.5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-purple-500 via-amber-400 to-[#fef08a] transition-all"
                          style={{ width: `${dailyPct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-300">
                        บริจาค 50 $SOUL → เผาทำลาย 60% (30) · เข้าคลังหน่วย 40% (20)
                      </p>
                    </div>

                    {/* Active Buffs Summary */}
                    <div className="rounded-xl bg-[#110c21] border border-purple-400/40 p-3 space-y-1.5">
                      <div className="text-xs font-black text-amber-200">
                        บัฟหน่วยพิทักษ์ที่เปิดใช้งานอยู่ ({activeBuffs.ownedTerritoryCount} อาณาเขต):
                      </div>
                      <div className="text-xs sm:text-sm font-black text-emerald-300 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                        <span>พลังชีวิต +{activeBuffs.hpPct}%</span>
                        <span>·</span>
                        <span>แรงดันวิญญาณ +{activeBuffs.spiritPct}%</span>
                        {activeBuffs.atkPct > 0 && (
                          <>
                            <span>·</span>
                            <span>โจมตี +{activeBuffs.atkPct}%</span>
                          </>
                        )}
                        {activeBuffs.defPct > 0 && (
                          <>
                            <span>·</span>
                            <span>ต้านทาน +{activeBuffs.defPct}%</span>
                          </>
                        )}
                        {activeBuffs.critPct > 0 && (
                          <>
                            <span>·</span>
                            <span>คริติคอล +{activeBuffs.critPct}%</span>
                          </>
                        )}
                      </div>
                      <div className="text-[11px] font-bold text-cyan-300 tabular-nums pt-0.5">
                        แต้มหน่วยของคุณ: {squadWarState.myContributionPoints.toLocaleString()} แต้ม
                      </div>
                    </div>

                    {/* Inline Squad Shop when toggled */}
                    {showShopDrawer && (
                      <div className="rounded-xl bg-[#120d24] border border-[#FACC15]/60 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-[#FACC15] flex items-center gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5" /> ร้านค้าหน่วย (Squad Shop)
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowShopDrawer(false)}
                            className="text-[11px] text-slate-300 hover:text-white cursor-pointer"
                          >
                            ซ่อน
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto">
                          {SQUAD_SHOP_ITEMS.map((item) => (
                            <div
                              key={item.id}
                              className="rounded-lg bg-[#1c1534] border border-purple-400/35 px-2.5 py-2 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-black text-white truncate">{item.name}</div>
                                <div className="text-[10px] text-slate-300 truncate">
                                  {item.description}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleBuySquadShopItem(item)}
                                className="px-2.5 py-1 rounded bg-gradient-to-b from-[#FACC15] to-[#ca8a04] text-[#141024] text-[11px] font-black cursor-pointer shrink-0 tabular-nums whitespace-nowrap"
                              >
                                {item.pointCost} แต้ม
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="px-4 pb-4 pt-1 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDailyDonate}
                    className="rounded-xl bg-gradient-to-b from-[#fde047] via-[#facc15] to-[#ca8a04] border-2 border-[#fef9c3] px-3 py-2.5 flex flex-col items-center justify-center text-[#141024] shadow-[0_6px_18px_rgba(250,204,21,0.3)] hover:brightness-105 cursor-pointer transition"
                  >
                    <span className="flex items-center gap-1.5 text-xs sm:text-sm font-black whitespace-nowrap">
                      <PixelCoinIcon className="w-4 h-4 shrink-0" />
                      <span>บริจาค {SQUAD_ECONOMY_CONFIG.DAILY_CONTRIBUTION_SOUL} $SOUL</span>
                    </span>
                    <span className="text-[11px] font-extrabold text-amber-950 whitespace-nowrap">
                      +{SQUAD_ECONOMY_CONFIG.DAILY_CONTRIBUTION_POINTS} แต้มหน่วย
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowShopDrawer((prev) => !prev)}
                    className="rounded-xl bg-[#241b40] hover:bg-[#312554] border-2 border-purple-400/60 hover:border-[#FACC15]/75 px-3 py-2.5 flex flex-col items-center justify-center text-white cursor-pointer transition"
                  >
                    <span className="text-xs sm:text-sm font-black whitespace-nowrap">ร้านค้าหน่วย</span>
                    <span className="text-[11px] font-bold text-slate-300 whitespace-nowrap">
                      (Squad Shop)
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB: SQUAD HQ & SMART CONTRACT ==================== */}
          {activeTab === 'hq' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Squad Roster (30 Slots) & Founding */}
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-xl border border-[#FACC15]/55 bg-[#16112b] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-[#fef08a] flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#FACC15]" />
                        <span>ทำเนียบสมาชิกหน่วย ({squadWarState.members.length} / 30 คน)</span>
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Lv.{squadWarState.level} · EXP {squadWarState.exp}/{squadWarState.nextLevelExp} ·
                        ปลดล็อกบัฟถาวรให้สมาชิกทุกคนในหน่วย
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleRecruitMember}
                        disabled={squadWarState.members.length >= squadWarState.maxMembers}
                        className="px-3 py-1.5 rounded-lg bg-[#241b40] hover:bg-[#312554] border border-emerald-400/60 text-xs font-black text-emerald-200 flex items-center gap-1 cursor-pointer disabled:opacity-45 whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" /> รับสมาชิกใหม่
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowFoundModal(true)}
                        className="px-3 py-1.5 rounded-lg bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-[#fef08a] text-xs font-black text-[#141024] cursor-pointer whitespace-nowrap"
                      >
                        ก่อตั้งหน่วย (500 $SOUL)
                      </button>
                    </div>
                  </div>

                  {/* Scrollable Member Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                    {squadWarState.members.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 ${
                          m.isPlayer
                            ? 'bg-[#261d45] border-[#FACC15]/80'
                            : 'bg-[#120d22] border-purple-500/30'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={m.unitImage}
                            alt={m.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded object-cover bg-[#1a1330] border border-purple-400/40 shrink-0 [image-rendering:pixelated]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate flex items-center gap-1">
                              {m.role === 'หัวหน้าหน่วย' && (
                                <Crown className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                              )}
                              <span className="truncate">{m.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-300 tabular-nums">
                              {m.role} · พลัง {m.power.toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 text-[11px] font-bold tabular-nums">
                          <div className={m.online ? 'text-emerald-300' : 'text-slate-400'}>
                            {m.online ? 'ออนไลน์' : 'ออฟไลน์'}
                          </div>
                          <div className="text-amber-300">{m.contributedSoul} $SOUL</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Squad Shop Full View */}
                <div className="rounded-xl border border-purple-400/45 bg-[#16112b] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-black text-amber-200 flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-[#FACC15]" /> ร้านค้าหน่วย (Squad Shop)
                    </h4>
                    <span className="text-xs font-black text-cyan-300 tabular-nums">
                      แต้มหน่วยคงเหลือ: {squadWarState.myContributionPoints.toLocaleString()} แต้ม
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SQUAD_SHOP_ITEMS.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg bg-[#120d22] border border-purple-400/35 p-3 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-white">{item.name}</span>
                            <span className="text-[10px] font-bold text-amber-300">{item.badge}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-1">{item.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleBuySquadShopItem(item)}
                          className="w-full py-1.5 rounded-lg bg-gradient-to-b from-[#FACC15] to-[#ca8a04] text-[#141024] text-xs font-black cursor-pointer tabular-nums"
                        >
                          แลก ({item.pointCost} แต้มหน่วย)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Smart Contract On-Chain Burn & Pool Transparency */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-[#FACC15]/60 bg-[#16112b] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-[#fef08a] flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-cyan-300" />
                      <span>Smart Contract: SeireiteiArenaPool</span>
                    </h3>
                    <span className="text-[11px] font-mono text-emerald-300 font-bold">
                      Season #{seasonPool.seasonId}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    จัดการค่าตั๋ว PvP / ค่าสร้างกิลด์ / ค่ายาโด๊ปบนเชนอย่างโปร่งใส: สั่ง{' '}
                    <span className="text-rose-300 font-black">เผาทิ้งถาวร 35% (BURN_BPS = 3500)</span>{' '}
                    และเก็บ <span className="text-amber-300 font-black">65% เข้ากองกลางรางวัล Top 200</span>{' '}
                    ประจำสัปดาห์
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
                    <div className="rounded-lg bg-[#110c20] border border-amber-400/45 p-2.5">
                      <div className="text-[11px] text-slate-300">seasonRewardPool (65%)</div>
                      <div className="text-base font-black text-[#FACC15] mt-0.5">
                        {seasonPool.rewardPoolSoul.toLocaleString()} $SOUL
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#110c20] border border-rose-400/45 p-2.5">
                      <div className="text-[11px] text-slate-300">totalSoulBurned (35%)</div>
                      <div className="text-base font-black text-rose-300 mt-0.5">
                        {seasonPool.totalBurnedSoul.toLocaleString()} $SOUL
                      </div>
                    </div>
                  </div>

                  {/* Economy Burn Summary Table */}
                  <div className="rounded-lg bg-[#110c20] border border-purple-500/35 p-3 space-y-1.5 text-xs tabular-nums">
                    <div className="font-black text-amber-200 mb-1">อัตราเผาเหรียญในระบบหน่วยพิทักษ์</div>
                    <div className="flex justify-between text-slate-200">
                      <span>ก่อตั้งหน่วยใหม่ (500 $SOUL)</span>
                      <span className="text-rose-300 font-black">เผา 100%</span>
                    </div>
                    <div className="flex justify-between text-slate-200">
                      <span>บริจาคประจำวัน (50 $SOUL)</span>
                      <span className="text-amber-300 font-black">เผา 60% / คลัง 40%</span>
                    </div>
                    <div className="flex justify-between text-slate-200">
                      <span>ส่งทัพโจมตี / ซ่อมกำแพง (120 / 80)</span>
                      <span className="text-rose-300 font-black">เผาคลัง 100%</span>
                    </div>
                    <div className="flex justify-between text-slate-200">
                      <span>อัญเชิญบอสประจำหน่วย (300)</span>
                      <span className="text-rose-300 font-black">เผาคลัง 100%</span>
                    </div>
                  </div>

                  {/* Weekly Top 200 Pool Breakdown */}
                  <div className="rounded-lg bg-[#110c20] border border-purple-500/35 p-3 space-y-1 text-xs tabular-nums">
                    <div className="font-black text-cyan-300 mb-1">
                      finalizeSeasonRewards() — สัดส่วน Top 200
                    </div>
                    <div className="flex justify-between text-slate-200">
                      <span>Top 1–3 (หัวหน้าใหญ่)</span>
                      <span className="text-[#FACC15] font-bold">35%</span>
                    </div>
                    <div className="flex justify-between text-slate-200">
                      <span>อันดับ 4–13 (หัวหน้าหน่วย)</span>
                      <span className="text-amber-200 font-bold">30%</span>
                    </div>
                    <div className="flex justify-between text-slate-200">
                      <span>อันดับ 14–50 (รองหัวหน้า)</span>
                      <span className="text-purple-200 font-bold">20%</span>
                    </div>
                    <div className="flex justify-between text-slate-200">
                      <span>อันดับ 51–200 (ลำดับขั้น)</span>
                      <span className="text-emerald-300 font-bold">15%</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowContractCode((prev) => !prev)}
                      className="flex-1 py-2 rounded-lg bg-[#231b40] hover:bg-[#312659] border border-cyan-400/60 text-xs font-black text-cyan-200 cursor-pointer transition whitespace-nowrap"
                    >
                      {showContractCode ? 'ซ่อนโค้ด Solidity' : 'ดูโค้ด SeireiteiArenaPool.sol'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(SOLIDITY_CONTRACT_PREVIEW);
                        setCopiedSolidity(true);
                        setTimeout(() => setCopiedSolidity(false), 1800);
                      }}
                      className="px-3 py-2 rounded-lg bg-[#231b40] hover:bg-[#312659] border border-purple-400/50 text-xs font-black text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      {copiedSolidity ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" /> คัดลอกแล้ว
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> คัดลอก
                        </>
                      )}
                    </button>
                  </div>

                  {showContractCode && (
                    <pre className="p-3 rounded-lg bg-[#080612] border border-cyan-500/40 text-[10px] font-mono text-cyan-100 overflow-x-auto max-h-56 leading-relaxed select-text">
                      {SOLIDITY_CONTRACT_PREVIEW}
                    </pre>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB: SQUAD RAID BOSS ==================== */}
          {activeTab === 'boss' && (
            <div className="space-y-4">
              {!squadWarState.activeBoss ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#FACC15]/55 bg-[#16112b] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-[#fef08a] flex items-center gap-2">
                        <Skull className="w-5 h-5 text-rose-400" />
                        <span>บอสประจำหน่วย (Squad Raid Boss)</span>
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        หัวหน้าหน่วยใช้เหรียญในคลังหน่วย ({SQUAD_ECONOMY_CONFIG.BOSS_SUMMON_TREASURY_COST}{' '}
                        $SOUL) เพื่ออัญเชิญบอสยักษ์ให้สมาชิกช่วยกันรุมตี รับกล่องสุ่มอัญมณีวิถีมารและหมึกวิญญาณ
                      </p>
                    </div>
                    <div className="text-xs font-black text-[#FACC15] tabular-nums">
                      คลังหน่วยคงเหลือ: {squadWarState.treasurySoul.toLocaleString()} $SOUL
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {SQUAD_BOSS_TEMPLATES.map((boss) => (
                      <div
                        key={boss.id}
                        className="rounded-xl border border-rose-400/55 bg-gradient-to-b from-[#231538] to-[#130d22] p-4 flex flex-col justify-between gap-4 shadow-lg"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-24 h-24 rounded-xl bg-[#0d0818] border border-rose-500/50 flex items-center justify-center p-2 shrink-0">
                            <img
                              src={boss.image}
                              alt={boss.name}
                              referrerPolicy="no-referrer"
                              className="w-20 h-20 object-contain [image-rendering:pixelated]"
                            />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <h4 className="text-base font-black text-white">{boss.name}</h4>
                            <p className="text-xs text-rose-200 font-bold">{boss.title}</p>
                            <div className="text-xs text-slate-300 tabular-nums">
                              HP บอส: {boss.maxHp.toLocaleString()} · พลังแนะนำ{' '}
                              {boss.recommendedPower.toLocaleString()}
                            </div>
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-black text-amber-300">
                              <span className="inline-flex items-center gap-1">
                                <PixelShardIcon className="w-4 h-4" /> กล่องอัญมณีวิถีมาร x
                                {boss.rewardJewelChests}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <PixelFlaskIcon className="w-4 h-4" /> หมึกวิญญาณ +{boss.rewardSoulInk}
                              </span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSummonSquadBoss(boss.id)}
                          className="w-full py-2.5 rounded-xl bg-gradient-to-b from-rose-500 to-rose-800 border border-rose-300/70 text-white text-xs sm:text-sm font-black hover:brightness-110 cursor-pointer transition tabular-nums"
                        >
                          อัญเชิญบอส (ใช้คลังหน่วย {boss.summonCostTreasury} $SOUL · เผา 100%)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border-2 border-rose-400/75 bg-gradient-to-b from-[#251238] via-[#170e29] to-[#110b1f] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg sm:text-xl font-black text-white">
                        {squadWarState.activeBoss.name}
                      </h3>
                      <p className="text-xs font-bold text-rose-200">
                        {squadWarState.activeBoss.title} · สมาชิกช่วยกันรุมโจมตี {onlineCount}/
                        {squadWarState.maxMembers} คน
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-black tabular-nums">
                      <span className="text-amber-300">
                        รางวัล: กล่องอัญมณี x{squadWarState.activeBoss.rewardJewelChests} + หมึกวิญญาณ +
                        {squadWarState.activeBoss.rewardSoulInk}
                      </span>
                    </div>
                  </div>

                  {/* Boss Stage */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <div className="md:col-span-5 flex flex-col items-center justify-center rounded-xl bg-[#0c0817] border border-rose-500/45 py-6 relative overflow-hidden">
                      <img
                        src={squadWarState.activeBoss.image}
                        alt={squadWarState.activeBoss.name}
                        referrerPolicy="no-referrer"
                        className={`w-36 h-36 object-contain [image-rendering:pixelated] transition-transform duration-150 ${
                          bossStrikeFx ? 'scale-90 brightness-150 translate-x-1' : 'scale-100'
                        }`}
                      />
                      <div className="mt-3 w-4/5 space-y-1 tabular-nums">
                        <div className="flex justify-between text-xs font-black">
                          <span className="text-rose-300">BOSS HP</span>
                          <span className="text-white">
                            {squadWarState.activeBoss.hp.toLocaleString()} /{' '}
                            {squadWarState.activeBoss.maxHp.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-3.5 rounded-full bg-[#1a132c] border border-rose-400/60 overflow-hidden p-0.5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all duration-200"
                            style={{
                              width: `${Math.round(
                                (squadWarState.activeBoss.hp /
                                  Math.max(1, squadWarState.activeBoss.maxHp)) *
                                  100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-7 space-y-3">
                      <div className="grid grid-cols-2 gap-3 tabular-nums">
                        <div className="rounded-xl bg-[#120d22] border border-amber-400/45 p-3">
                          <div className="text-xs text-slate-300">ดาเมจของคุณสะสม</div>
                          <div className="text-lg font-black text-[#FACC15] mt-0.5">
                            {squadWarState.activeBoss.playerDamage.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded-xl bg-[#120d22] border border-purple-400/45 p-3">
                          <div className="text-xs text-slate-300">ดาเมจร่วมจากเพื่อนร่วมหน่วย</div>
                          <div className="text-lg font-black text-cyan-300 mt-0.5">
                            {squadWarState.activeBoss.squadAllyDamage.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#120d22] border border-purple-500/35 p-3 text-xs text-slate-200 space-y-1">
                        <div className="font-black text-amber-200">ทีมร่วมรุมบอสของคุณ:</div>
                        <div className="flex items-center gap-3 pt-1">
                          {activeTeamUnits.map((u, idx) => (
                            <div key={u.instanceId || idx} className="flex items-center gap-1.5">
                              <CharacterAvatar char={u} sizeClass="w-10 h-10" />
                              <span className="text-[11px] font-bold hidden sm:inline">{u.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {!squadWarState.activeBoss.isDefeated ? (
                        <button
                          type="button"
                          onClick={handleAttackSquadBoss}
                          className="w-full py-3 rounded-xl bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border-2 border-[#fef08a] text-[#141024] text-sm font-black flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(250,204,21,0.35)] hover:brightness-105 cursor-pointer transition"
                        >
                          <Swords className="w-5 h-5" />
                          <span>รุมโจมตีบอสประจำหน่วย! (พลังทีม {playerCombatPower.toLocaleString()})</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleClaimBossRewards}
                          className="w-full py-3 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-700 border-2 border-emerald-200 text-[#052e16] text-sm font-black flex items-center justify-center gap-2 shadow-[0_0_22px_rgba(16,185,129,0.45)] hover:brightness-105 cursor-pointer transition"
                        >
                          <Sparkles className="w-5 h-5" />
                          <span>
                            รับกล่องอัญมณีวิถีมาร x{squadWarState.activeBoss.rewardJewelChests} + หมึกวิญญาณ +
                            {squadWarState.activeBoss.rewardSoulInk}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sub-modal: Found New Squad (500 $SOUL · 100% Burn) */}
      {showFoundModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowFoundModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-[#FACC15] bg-[#16112b] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-purple-500/35 pb-2.5">
              <h3 className="text-base font-black text-[#fef08a] flex items-center gap-2">
                <Hammer className="w-4 h-4 text-[#FACC15]" /> ก่อตั้งหน่วยพิทักษ์ใหม่
              </h3>
              <button
                type="button"
                onClick={() => setShowFoundModal(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1">
                  ชื่อหน่วยพิทักษ์ของคุณ
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={customSquadName}
                  onChange={(e) => setCustomSquadName(e.target.value)}
                  placeholder="เช่น ดาบอัคคีแห่งโซลโซไซตี้"
                  className="w-full rounded-lg bg-[#0d0919] border border-purple-400/55 px-3 py-2 text-sm text-white focus:border-[#FACC15] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  เลือกตราประจำหน่วย (1–13)
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {SEIREITEI_DIVISIONS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setCustomDivisionNumber(d.id)}
                      className={`p-1 rounded-lg border flex items-center justify-center cursor-pointer transition ${
                        customDivisionNumber === d.id
                          ? 'border-[#FACC15] bg-[#2d2152]'
                          : 'border-purple-500/30 bg-[#100b20]'
                      }`}
                    >
                      <DivisionEmblemIcon divisionId={d.id} className="w-7 h-7" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-[#100b20] border border-rose-400/45 p-3 text-xs space-y-1">
                <div className="flex justify-between font-bold text-slate-200">
                  <span>ค่าธรรมเนียมก่อตั้ง:</span>
                  <span className="text-[#FACC15]">500 $SOUL (เผาทิ้ง 100%)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>ความจุสมาชิกสูงสุด:</span>
                  <span>30 คน</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowFoundModal(false)}
                className="px-4 py-2 rounded-lg bg-[#231b40] border border-purple-400/45 text-xs font-bold text-slate-200 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleFoundSquad}
                className="px-4 py-2 rounded-lg bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-[#fef08a] text-xs font-black text-[#141024] cursor-pointer flex items-center gap-1.5"
              >
                <PixelCoinIcon className="w-4 h-4 shrink-0" />
                <span>ยืนยันก่อตั้ง (500 $SOUL)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
