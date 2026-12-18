/**
 * Game Balance Config & Calculation Formulas
 * สำหรับเกม Web3 Tactical Turn-Based RPG ธีมยมทูต ($SOUL)
 * รวมค่าคงที่ ตารางสมดุล และฟังก์ชันคำนวณสำหรับทั้ง Frontend และ Backend
 */

import type {
  CharacterBaseStats,
  CharacterBoundMask,
  CharacterEffectiveStats,
  CharacterEntity,
  CharacterMeridianState,
  CharacterRank,
  EnergyTierConfig,
  KidoCategory,
  KidoCategoryConfig,
  KidoScrollEntity,
  KidoScrollLevel,
  KidoScrollTemplate,
  KidoScrollUpgradeCost,
  MaskComputedStats,
  MaskEvolutionResult,
  MaskMilestoneConfig,
  MaskMilestoneLevel,
  MeridianNodeConfig,
  MeridianNodeNumber,
  MeridianPath,
  NftEnergyTier,
  SoulCoreConfig,
  SoulCoreType,
  SpiritJewelDefinition,
  SpiritJewelId,
  UserEnergyState,
  ZanpakutoEntity,
  ZanpakutoRefineResult,
  ZanpakutoRefinementTierConfig,
  ZanpakutoUpgradeLevel,
} from './types';

// ============================================================================
// 1. User & Energy System Config & Formulas
// ============================================================================

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * MS_PER_MINUTE;
const UTC_PLUS_7_OFFSET_MS = 7 * 60 * MS_PER_MINUTE;

export const ENERGY_CONFIG = {
  fullRegenDurationMs: MS_PER_DAY, // รีเจนเต็มหลอดภายใน 24 ชั่วโมง
  utcOffsetHours: 7, // รีเซ็ตรายวันเวลา 07:00 น. (UTC+7 = 00:00 UTC)
  dailyResetHourLocal: 7,
  stageCostStandard: 4, // โซน 1 - 6
  stageCostHighZone: 5, // โซน 7 - 10 และ Daily Boss Bounty
  highZoneThreshold: 7,
  defeatNetCost: 1, // แพ้ด่านคืนพลังงานจนเหลือหักสุทธิ 1 Energy
  dailyMaxRefills: 999,
  refillCostsSoul: [30, 60] as const,
  refillEnergyAmount: 5,
  tiers: {
    free: {
      tier: 'free',
      label: 'Free-to-Play (No NFT)',
      maxEnergy: 12,
      fullRegenHours: 24,
      regenIntervalMs: 120 * MS_PER_MINUTE, // 120 นาที/หน่วย (12 * 2 ชม. = 24 ชม.)
      qualifyingRanks: [],
    },
    standard: {
      tier: 'standard',
      label: 'Standard NFT (Rank C / B)',
      maxEnergy: 20,
      fullRegenHours: 24,
      regenIntervalMs: 72 * MS_PER_MINUTE, // 72 นาที/หน่วย (20 * 1.2 ชม. = 24 ชม.)
      qualifyingRanks: ['C', 'B'],
    },
    captain: {
      tier: 'captain',
      label: 'Captain NFT (Rank A / S / SS / UR)',
      maxEnergy: 24,
      fullRegenHours: 24,
      regenIntervalMs: 60 * MS_PER_MINUTE, // 60 นาที/หน่วย (24 * 1 ชม. = 24 ชม.)
      qualifyingRanks: ['A', 'S', 'SS', 'UR'],
    },
  } satisfies Record<NftEnergyTier, EnergyTierConfig>,
} as const;

export function resolveNftEnergyTier(ownedRanks: readonly CharacterRank[]): NftEnergyTier {
  const normalized = ownedRanks.map((r) => String(r).toUpperCase() as CharacterRank);
  if (normalized.some((r) => (ENERGY_CONFIG.tiers.captain.qualifyingRanks as readonly string[]).includes(r))) {
    return 'captain';
  }
  if (normalized.length > 0) {
    return 'standard';
  }
  return 'free';
}

export function getEnergyTierConfig(tier: NftEnergyTier): EnergyTierConfig {
  return ENERGY_CONFIG.tiers[tier] || ENERGY_CONFIG.tiers.free;
}

/** วันที่อ้างอิงสำหรับการรีเซ็ตรายวันเวลา 07:00 น. (UTC+7) */
export function getDailyKeyUtcPlus7(nowMs: number = Date.now()): string {
  return new Date(nowMs + UTC_PLUS_7_OFFSET_MS).toISOString().slice(0, 10);
}

/** เวลา Unix (ms) ของการรีเซ็ต 07:00 น. (UTC+7) ถัดไป */
export function getNextDailyResetUtcPlus7(nowMs: number = Date.now()): number {
  const dayStartUtc = Math.floor((nowMs + UTC_PLUS_7_OFFSET_MS) / MS_PER_DAY) * MS_PER_DAY;
  const resetTimestamp = dayStartUtc; // 00:00 UTC == 07:00 UTC+7
  return resetTimestamp <= nowMs ? resetTimestamp + MS_PER_DAY : resetTimestamp;
}

export function getStageEnergyCost(zoneStage: number, isDailyBossBounty = false): number {
  if (isDailyBossBounty || zoneStage >= ENERGY_CONFIG.highZoneThreshold) {
    return ENERGY_CONFIG.stageCostHighZone;
  }
  return ENERGY_CONFIG.stageCostStandard;
}

/** คำนวณพลังงานที่คืนให้เมื่อแพ้ (คืนเหลือหักสุทธิ 1 Energy) */
export function calculateDefeatEnergyRefund(chargedEnergyCost: number): number {
  return Math.max(0, Math.floor(chargedEnergyCost) - ENERGY_CONFIG.defeatNetCost);
}

export function getRefillCostSoul(refillsUsed: number): number {
  if (refillsUsed <= 0) return ENERGY_CONFIG.refillCostsSoul[0];
  return (
    ENERGY_CONFIG.refillCostsSoul[
      Math.min(refillsUsed, ENERGY_CONFIG.refillCostsSoul.length - 1)
    ] ?? 60
  );
}

/** คำนวณพลังงานปัจจุบันพร้อม Passive Regen และ Daily Reset (07:00 น. UTC+7) */
export function syncUserEnergyState(
  state: UserEnergyState,
  ownedRanks: readonly CharacterRank[],
  nowMs: number = Date.now()
): UserEnergyState {
  const tier = resolveNftEnergyTier(ownedRanks);
  const cfg = getEnergyTierConfig(tier);
  const currentDailyKey = getDailyKeyUtcPlus7(nowMs);
  const isNewDay = state.dailyKey !== currentDailyKey;

  let currentEnergy = Math.max(0, state.currentEnergy);
  let lastRegenAt = Math.min(nowMs, state.lastRegenAt || nowMs);

  if (currentEnergy >= cfg.maxEnergy) {
    lastRegenAt = nowMs;
  } else {
    const gained = Math.floor((nowMs - lastRegenAt) / cfg.regenIntervalMs);
    if (gained > 0) {
      currentEnergy = Math.min(cfg.maxEnergy, currentEnergy + gained);
      lastRegenAt = currentEnergy >= cfg.maxEnergy ? nowMs : lastRegenAt + gained * cfg.regenIntervalMs;
    }
  }

  const refillsUsed = isNewDay ? 0 : Math.max(0, state.refillsUsed);

  return {
    ...state,
    tier,
    currentEnergy,
    maxEnergy: cfg.maxEnergy,
    regenIntervalMs: cfg.regenIntervalMs,
    lastRegenAt,
    nextRegenAt: currentEnergy < cfg.maxEnergy ? lastRegenAt + cfg.regenIntervalMs : null,
    dailyKey: currentDailyKey,
    refillsUsed,
    dailyMaxRefills: ENERGY_CONFIG.dailyMaxRefills,
    nextRefillCostSoul: getRefillCostSoul(refillsUsed),
    dailyResetAt: getNextDailyResetUtcPlus7(nowMs),
    dailyBossBountyClaimed: isNewDay ? false : state.dailyBossBountyClaimed,
  };
}

// ============================================================================
// 2. Character & 7 Meridian Nodes Config & Formulas
// ============================================================================

export const MERIDIAN_CONFIG = {
  maxNodes: 7,
  baseKidoSlots: 1,
  baseBankaiDurationTurns: 3,
  pathBNode6StartBankaiGaugePct: 50,
  pathBNode7BankaiDurationTurns: 4,
  pathANode7RankEqualizedAtkFloor: 92,
  fullIncantationDamagePct: 300,
  fullIncantationArmorPiercePct: 100,
  kidoRanks: ['C', 'B'] as readonly CharacterRank[],
  bankaiRanks: ['A', 'S', 'SS', 'UR'] as readonly CharacterRank[],
} as const;

export const MERIDIAN_PATH_A_NODES: readonly MeridianNodeConfig[] = [
  {
    node: 1,
    path: 'A',
    name: 'ชีพจรโลหิต',
    effectShort: 'HP +25%, DEF +15%',
    effectDesc: 'HP +25%, DEF +15%',
    resourceKey: 'soulShard',
    resourceQty: 10,
    soulCost: 40,
    successRatePct: 100,
    bonuses: { hpPct: 25, defPct: 15 },
  },
  {
    node: 2,
    path: 'A',
    name: 'ชีพจรฝีก้าว',
    effectShort: 'SPD +15, Dodge +8%',
    effectDesc: 'SPD +15, Dodge +8%',
    resourceKey: 'windSpiritPowder',
    resourceQty: 8,
    soulCost: 80,
    successRatePct: 100,
    bonuses: { spdFlat: 15, dodgePct: 8 },
  },
  {
    node: 3,
    path: 'A',
    name: 'ชีพจรคลังวิญญาณ',
    effectShort: 'Max SP +40%, SP Regen +10/turn',
    effectDesc: 'Max SP +40%, SP Regen +10/turn',
    resourceKey: 'hollowWhiteShard',
    resourceQty: 6,
    soulCost: 150,
    successRatePct: 100,
    bonuses: { maxSpPct: 40, spRegenFlat: 10 },
  },
  {
    node: 4,
    path: 'A',
    name: 'ชีพจรอักขระ',
    effectShort: 'ช่องคัมภีร์วิถีมาร #2 · ลด SP สกิล -20%',
    effectDesc: 'ปลดล็อกช่องคัมภีร์วิถีมารช่องที่ 2, ลดการใช้ SP ของสกิล -20%',
    resourceKey: 'tatteredScripture',
    resourceQty: 5,
    soulCost: 250,
    successRatePct: 100,
    bonuses: { kidoSlotBonus: 1, spCostReductionPct: 20 },
  },
  {
    node: 5,
    path: 'A',
    name: 'ชีพจรพันธนาการ',
    effectShort: 'Status Hit +35%, Kido ATK +25%',
    effectDesc: 'Status Hit +35%, ความแรงวิถีมาร (Kido ATK) +25%',
    resourceKey: 'hollowCore',
    resourceQty: 4,
    soulCost: 400,
    successRatePct: 100,
    bonuses: { statusHitPct: 35, kidoAtkPct: 25 },
  },
  {
    node: 6,
    path: 'A',
    name: 'ชีพจรตัดคำร่าย',
    effectShort: 'ร่ายวิถีมารกลางทันที + ช่องคัมภีร์ #3 (Rank C)',
    effectDesc: 'ร่ายวิถีมารระดับกลางได้ทันที + ปลดล็อกช่องคัมภีร์ช่องที่ 3 (เฉพาะ Rank C)',
    resourceKey: 'soulInk',
    resourceQty: 2,
    soulCost: 650,
    successRatePct: 100,
    bonuses: { midKidoInstant: true, kidoSlot3ForRankC: true },
  },
  {
    node: 7,
    path: 'A',
    name: 'แก่นวิญญาณวิถีมารสมบูรณ์',
    effectShort: 'สเตตัสเทียบ Rank S + มหาคำร่ายต้องห้าม (300% ทะลุเกราะ 100%)',
    effectDesc:
      'ดันสเตตัสพื้นฐานเทียบเท่า Rank S + ปลดล็อกท่าไม้ตาย Full Incantation ชาร์จ 1 เทิร์น ดาเมจเวท 300% ทะลุเกราะ 100%',
    resourceKey: 'bossSoulCore',
    resourceQty: 2,
    soulCost: 1200,
    successRatePct: 100,
    bonuses: { rankEqualizedToS: true, forbiddenFullChant: true },
  },
];

export const MERIDIAN_PATH_B_NODES: readonly MeridianNodeConfig[] = [
  {
    node: 1,
    path: 'B',
    name: 'ชีพจรคมดาบ',
    effectShort: 'ATK +15%, Crit Rate +8%',
    effectDesc: 'ATK +15%, Crit Rate +8%',
    resourceKey: 'highReishiOre',
    resourceQty: 8,
    soulCost: 150,
    successRatePct: 100,
    bonuses: { atkPct: 15, critRatePct: 8 },
  },
  {
    node: 2,
    path: 'B',
    name: 'ชีพจรก้าวพริบตา',
    effectShort: 'SPD +12, เจาะเกราะกายภาพ +12%',
    effectDesc: 'SPD +12, เจาะเกราะกายภาพ +12%',
    resourceKey: 'highWindPowder',
    resourceQty: 8,
    soulCost: 300,
    successRatePct: 100,
    bonuses: { spdFlat: 12, armorPiercePct: 12 },
  },
  {
    node: 3,
    path: 'B',
    name: 'ชีพจรแรงดันวิญญาณ',
    effectShort: 'Max SP +30%, ความแรงธาตุดาบ +20%',
    effectDesc: 'Max SP +30%, ความแรงธาตุประจำดาบ +20%',
    resourceKey: 'hollowCore',
    resourceQty: 5,
    soulCost: 600,
    successRatePct: 100,
    bonuses: { maxSpPct: 30, elementDmgPct: 20 },
  },
  {
    node: 4,
    path: 'B',
    name: 'ชีพจรชิไค',
    effectShort: 'ลดคูลดาวน์ชิไค 1 เทิร์น + เก็บเกจบังไค +15%',
    effectDesc: 'ลดคูลดาวน์สกิลชิไค 1 เทิร์น + เพิ่มอัตราเก็บเกจบังไค +15%',
    resourceKey: 'swordFragment',
    resourceQty: 5,
    soulCost: 1000,
    successRatePct: 100,
    bonuses: { shikaiCdReduction: 1, bankaiGainBonusPct: 15 },
  },
  {
    node: 5,
    path: 'B',
    name: 'ชีพจรหลอมรวม',
    effectShort: 'ATK +25%, Crit Damage +35%',
    effectDesc: 'ATK +25%, Crit Damage +35%',
    resourceKey: 'bossSoulCore',
    resourceQty: 2,
    soulCost: 1800,
    successRatePct: 100,
    bonuses: { atkPct: 25, critDamagePct: 35 },
  },
  {
    node: 6,
    path: 'B',
    name: 'ชีพจรปลดปล่อยฉับพลัน',
    effectShort: 'เริ่มต่อสู้พร้อมเกจบังไค 50% ทันที',
    effectDesc: 'เริ่มต่อสู้พร้อมเกจบังไค 50% ทันที',
    resourceKey: 'highSoulInk',
    resourceQty: 2,
    soulCost: 3000,
    successRatePct: 100,
    bonuses: { startBankaiGauge: 50 },
  },
  {
    node: 7,
    path: 'B',
    name: 'แก่นวิญญาณบังไคขั้นสมบูรณ์ (True Bankai)',
    effectShort: 'บังไค 4 เทิร์น + ท่าไม้ตายบังไคขั้นที่ 2',
    effectDesc: 'ขยายระยะเวลาคงสภาพบังไคจาก 3 → 4 เทิร์น + ปลดล็อกท่าไม้ตายขั้นที่ 2 ของบังไค',
    resourceKey: 'kingSoulCore',
    resourceQty: 2,
    soulCost: 5000,
    successRatePct: 100,
    bonuses: { bankaiDurationBonus: 1, trueBankaiTier2: true },
  },
];

export function getMeridianPathForRank(rank: CharacterRank): MeridianPath {
  return (MERIDIAN_CONFIG.kidoRanks as readonly string[]).includes(rank) ? 'A' : 'B';
}

export function getMeridianNodesByPath(path: MeridianPath): readonly MeridianNodeConfig[] {
  return path === 'A' ? MERIDIAN_PATH_A_NODES : MERIDIAN_PATH_B_NODES;
}

export function getUnlockedKidoSlotsForRank(rank: CharacterRank, unlockedNodesCount: number): number {
  if (getMeridianPathForRank(rank) !== 'A') return 0;
  let slots = MERIDIAN_CONFIG.baseKidoSlots;
  if (unlockedNodesCount >= 4) slots = 2;
  if (unlockedNodesCount >= 6 && rank === 'C') slots = 3; // Rank C ได้ 3 ช่อง, Rank B สูงสุด 2 ช่อง
  return slots;
}

export function computeCharacterMeridianState(
  rank: CharacterRank,
  unlockedNodesCount: number
): CharacterMeridianState {
  const clampedCount = Math.max(0, Math.min(MERIDIAN_CONFIG.maxNodes, Math.floor(unlockedNodesCount)));
  const path = getMeridianPathForRank(rank);
  const unlockedNodeNumbers = Array.from(
    { length: clampedCount },
    (_, i) => (i + 1) as MeridianNodeNumber
  );

  return {
    path,
    unlockedNodesCount: clampedCount,
    unlockedNodeNumbers,
    maxKidoSlots: getUnlockedKidoSlotsForRank(rank, clampedCount),
    startBankaiGaugePct: path === 'B' && clampedCount >= 6 ? MERIDIAN_CONFIG.pathBNode6StartBankaiGaugePct : 0,
    bankaiDurationTurns:
      path === 'B' && clampedCount >= 7
        ? MERIDIAN_CONFIG.pathBNode7BankaiDurationTurns
        : MERIDIAN_CONFIG.baseBankaiDurationTurns,
    fullIncantationUnlocked: path === 'A' && clampedCount >= 7,
    rankEqualizedToS: path === 'A' && clampedCount >= 7,
    trueBankaiTier2Unlocked: path === 'B' && clampedCount >= 7,
  };
}

// ============================================================================
// 3. Zanpakuto System Config & Formulas (+0 to +5, Safe Failure, +10% Pity)
// ============================================================================

export const ZANPAKUTO_CONFIG = {
  maxUpgradeLevel: 5 as ZanpakutoUpgradeLevel,
  pityIncrementOnFailPct: 10,
  maxPityPct: 100,
  safeFailure: true as const,
  requireSameNameOrTemplate: true as const,
  tiers: [
    {
      fromLevel: 0,
      toLevel: 1,
      requiredDuplicateCount: 1,
      requiredSameName: true,
      requiredOre: 1,
      soulCost: 30,
      baseSuccessRatePct: 100,
      pityBonusPerFailPct: 10,
      safeFailure: true,
      atkMultiplier: 1.15,
    },
    {
      fromLevel: 1,
      toLevel: 2,
      requiredDuplicateCount: 1,
      requiredSameName: true,
      requiredOre: 1,
      soulCost: 60,
      baseSuccessRatePct: 85,
      pityBonusPerFailPct: 10,
      safeFailure: true,
      atkMultiplier: 1.3,
    },
    {
      fromLevel: 2,
      toLevel: 3,
      requiredDuplicateCount: 2,
      requiredSameName: true,
      requiredOre: 2,
      soulCost: 120,
      baseSuccessRatePct: 70,
      pityBonusPerFailPct: 10,
      safeFailure: true,
      atkMultiplier: 1.5,
      unlockFeature: 'ออร่าดาบเรืองแสง (+5% Crit)',
    },
    {
      fromLevel: 3,
      toLevel: 4,
      requiredDuplicateCount: 2,
      requiredSameName: true,
      requiredOre: 3,
      soulCost: 250,
      baseSuccessRatePct: 50,
      pityBonusPerFailPct: 10,
      safeFailure: true,
      atkMultiplier: 1.75,
    },
    {
      fromLevel: 4,
      toLevel: 5,
      requiredDuplicateCount: 3,
      requiredSameName: true,
      requiredOre: 5,
      soulCost: 500,
      baseSuccessRatePct: 35,
      pityBonusPerFailPct: 10,
      safeFailure: true,
      atkMultiplier: 2.0,
      unlockFeature: 'สกิลติดตัวประจำดาบ (Passive)',
    },
  ] satisfies readonly ZanpakutoRefinementTierConfig[],
} as const;

export function getZanpakutoTierConfig(
  currentLevel: ZanpakutoUpgradeLevel
): ZanpakutoRefinementTierConfig | null {
  return ZANPAKUTO_CONFIG.tiers.find((t) => t.fromLevel === currentLevel) ?? null;
}

export function calculateZanpakutoAtk(baseAtk: number, upgradeLevel: ZanpakutoUpgradeLevel): number {
  if (upgradeLevel <= 0) return Math.max(0, Math.round(baseAtk));
  const tier = ZANPAKUTO_CONFIG.tiers.find((t) => t.toLevel === upgradeLevel);
  const multiplier = tier?.atkMultiplier ?? 1;
  return Math.max(0, Math.round(baseAtk * multiplier));
}

export function getZanpakutoEffectiveSuccessRatePct(
  baseSuccessRatePct: number,
  currentPityPct: number
): number {
  return Math.min(100, Math.max(0, baseSuccessRatePct + Math.max(0, currentPityPct)));
}

/** ฟังก์ชันตีบวกดาบฟันวิญญาณ +0 ถึง +5 (Safe Failure ไม่แตกไม่ลดขั้น + สะสม +10% Pity) */
export function resolveZanpakutoRefinement(
  target: ZanpakutoEntity,
  candidateMaterials: readonly ZanpakutoEntity[],
  userSoulBalance: number,
  userOreBalance: number,
  rng: () => number = Math.random
): ZanpakutoRefineResult {
  const tier = getZanpakutoTierConfig(target.upgradeLevel);
  if (!tier) {
    return {
      success: false,
      upgraded: false,
      safeFailure: true,
      previousLevel: target.upgradeLevel,
      newLevel: target.upgradeLevel,
      effectiveSuccessRatePct: 0,
      newPityPct: target.refinementPityPct,
      newAtk: target.currentAtk,
      consumedMaterialIds: [],
      consumedSoul: 0,
      consumedOre: 0,
      error: 'ดาบฟันวิญญาณอัปเกรดถึงขั้นสูงสุด (+5) แล้ว',
    };
  }

  if (userSoulBalance < tier.soulCost) {
    return {
      success: false,
      upgraded: false,
      safeFailure: true,
      previousLevel: target.upgradeLevel,
      newLevel: target.upgradeLevel,
      effectiveSuccessRatePct: 0,
      newPityPct: target.refinementPityPct,
      newAtk: target.currentAtk,
      consumedMaterialIds: [],
      consumedSoul: 0,
      consumedOre: 0,
      error: `เหรียญ $SOUL ไม่เพียงพอ (ต้องการ ${tier.soulCost})`,
    };
  }

  if (userOreBalance < tier.requiredOre) {
    return {
      success: false,
      upgraded: false,
      safeFailure: true,
      previousLevel: target.upgradeLevel,
      newLevel: target.upgradeLevel,
      effectiveSuccessRatePct: 0,
      newPityPct: target.refinementPityPct,
      newAtk: target.currentAtk,
      consumedMaterialIds: [],
      consumedSoul: 0,
      consumedOre: 0,
      error: `แร่เรชิไม่เพียงพอ (ต้องการ ${tier.requiredOre})`,
    };
  }

  const validCopies = candidateMaterials.filter(
    (m) =>
      m.id !== target.id &&
      !m.equippedByCharacterId &&
      !m.isStaked &&
      (m.templateId === target.templateId || m.name === target.name)
  );

  if (validCopies.length < tier.requiredDuplicateCount) {
    return {
      success: false,
      upgraded: false,
      safeFailure: true,
      previousLevel: target.upgradeLevel,
      newLevel: target.upgradeLevel,
      effectiveSuccessRatePct: 0,
      newPityPct: target.refinementPityPct,
      newAtk: target.currentAtk,
      consumedMaterialIds: [],
      consumedSoul: 0,
      consumedOre: 0,
      error: `ต้องใช้ดาบ "${target.name}" ที่ยังไม่สวมใส่อีก ${tier.requiredDuplicateCount} เล่ม`,
    };
  }

  const effectiveSuccessRatePct = getZanpakutoEffectiveSuccessRatePct(
    tier.baseSuccessRatePct,
    target.refinementPityPct
  );
  const upgraded = rng() * 100 < effectiveSuccessRatePct;
  const newLevel: ZanpakutoUpgradeLevel = upgraded ? tier.toLevel : target.upgradeLevel;
  const newPityPct = upgraded
    ? 0
    : Math.min(ZANPAKUTO_CONFIG.maxPityPct, target.refinementPityPct + ZANPAKUTO_CONFIG.pityIncrementOnFailPct);

  return {
    success: true,
    upgraded,
    safeFailure: true,
    previousLevel: target.upgradeLevel,
    newLevel,
    effectiveSuccessRatePct,
    newPityPct,
    newAtk: calculateZanpakutoAtk(target.baseAtk, newLevel),
    consumedMaterialIds: validCopies.slice(0, tier.requiredDuplicateCount).map((m) => m.id),
    consumedSoul: tier.soulCost,
    consumedOre: tier.requiredOre,
    unlockedFeature: upgraded ? tier.unlockFeature : undefined,
  };
}

// ============================================================================
// 4. Hollow Mask (Character-Bound, Lv.1-20) & Spirit Jewels Config & Formulas
// ============================================================================

export const HOLLOW_MASK_CONFIG = {
  minLevel: 1,
  maxLevel: 20,
  boundToCharacter: true as const,
  evolutionSuccessRatePct: 100 as const,
  socketUnlockLevels: [5, 10, 15] as const,
  milestoneLevels: [5, 10, 15, 20] as readonly MaskMilestoneLevel[],
  expMultiplierPerLevel: 125, // Required EXP = currentLevel * 125
  hpPerLevel: 24,
  defPerLevel: 7,
  reiatsuPerLevel: 8,
  atkPerLevelAboveOne: 6,
  kidoResBasePct: 1, // kidoResPct = 1 + level
  level15ArmorPiercePct: 25,
  soulCores: [
    {
      id: 'white',
      coreType: 'COMMON_SHARD',
      resourceKey: 'hollowWhiteShard',
      name: 'เศษวิญญาณฮอลโลว์',
      tierLabel: 'ทั่วไป',
      expPerUnit: 50,
      soulCostPerUnit: 15,
    },
    {
      id: 'purple',
      coreType: 'RARE_CORE',
      resourceKey: 'hollowCore',
      name: 'แกนวิญญาณฮอลโลว์',
      tierLabel: 'หายาก',
      expPerUnit: 200,
      soulCostPerUnit: 30,
    },
    {
      id: 'gold',
      coreType: 'BOSS_CORE',
      resourceKey: 'bossSoulCore',
      name: 'แกนวิญญาณบอส',
      tierLabel: 'โบราณ',
      expPerUnit: 1000,
      soulCostPerUnit: 100,
    },
  ] satisfies readonly SoulCoreConfig[],
  milestones: [
    {
      level: 5,
      code: 'Awakening',
      titleTh: 'ขั้นตื่นรู้',
      unlockSocketIndex: 0,
      shortDesc: 'สกิลติดตัว - เกราะวิญญาณป้องกัน',
      fullDesc: 'ขั้นตื่นรู้ (Awakening): ปลดล็อกสกิลติดตัว + ช่องอัญมณีวิญญาณช่องที่ 1',
    },
    {
      level: 10,
      code: 'Release',
      titleTh: 'ขั้นปลดปล่อย',
      unlockSocketIndex: 1,
      shortDesc: 'เปลี่ยนออร่า + สกิลโต้กลับดูดเลือด',
      fullDesc: 'ขั้นปลดปล่อย (Release): อัปเกรดออร่า + ช่องอัญมณีวิญญาณช่องที่ 2',
    },
    {
      level: 15,
      code: 'Full Hollowfication',
      titleTh: 'ขั้นกลืนกินสมบูรณ์',
      unlockSocketIndex: 2,
      shortDesc: 'โบนัสเจาะเกราะวิญญาณ +25%',
      fullDesc: 'ขั้นกลืนกินสมบูรณ์ (Full Hollowfication): เจาะเกราะ +25% + ช่องอัญมณีวิญญาณช่องที่ 3',
      armorPiercePct: 25,
    },
    {
      level: 20,
      code: 'Resurrección',
      titleTh: 'ร่างสมบูรณ์',
      unlockSocketIndex: null,
      shortDesc: 'ท่าไม้ตายวิถีมารพิเศษ (Kido / Cero Burst)',
      fullDesc: 'ร่างสมบูรณ์ (Resurrección): ปลดล็อกท่าไม้ตายวิถีมารพิเศษ',
    },
  ] satisfies readonly MaskMilestoneConfig[],
  spiritJewels: [
    {
      id: 'crimson',
      color: 'RED',
      name: 'อัญมณีสีแดง',
      statLabel: 'คริติคอล +3%',
      critRateBonusPct: 3,
      hpRegenPct: 0,
      kidoDmgPct: 0,
    },
    {
      id: 'emerald',
      color: 'GREEN',
      name: 'อัญมณีสีเขียว',
      statLabel: 'ฟื้นฟู HP +4%',
      critRateBonusPct: 0,
      hpRegenPct: 4,
      kidoDmgPct: 0,
    },
    {
      id: 'violet',
      color: 'PURPLE',
      name: 'อัญมณีสีม่วง',
      statLabel: 'ดาเมจวิถีมาร +10%',
      critRateBonusPct: 0,
      hpRegenPct: 0,
      kidoDmgPct: 10,
    },
  ] satisfies readonly SpiritJewelDefinition[],
} as const;

export function getMaskNextLevelExp(level: number): number {
  const lv = Math.max(HOLLOW_MASK_CONFIG.minLevel, Math.min(HOLLOW_MASK_CONFIG.maxLevel, Math.floor(level)));
  if (lv >= HOLLOW_MASK_CONFIG.maxLevel) return 0;
  return lv * HOLLOW_MASK_CONFIG.expMultiplierPerLevel;
}

export function getMaskUnlockedSocketCount(level: number): number {
  const lv = Math.floor(level);
  if (lv >= 15) return 3;
  if (lv >= 10) return 2;
  if (lv >= 5) return 1;
  return 0;
}

export function getSpiritJewelDefinition(jewelId: SpiritJewelId | null): SpiritJewelDefinition | null {
  if (!jewelId) return null;
  return HOLLOW_MASK_CONFIG.spiritJewels.find((j) => j.id === jewelId) ?? null;
}

export function computeMaskStats(mask: CharacterBoundMask): MaskComputedStats {
  const level = Math.max(HOLLOW_MASK_CONFIG.minLevel, Math.min(HOLLOW_MASK_CONFIG.maxLevel, Math.floor(mask.level)));
  const nextLevelExp = getMaskNextLevelExp(level);
  const exp = level >= HOLLOW_MASK_CONFIG.maxLevel ? 0 : Math.max(0, Math.min(nextLevelExp, Math.floor(mask.exp)));
  const unlockedSocketCount = getMaskUnlockedSocketCount(level);

  let critRateBonusPct = 0;
  let hpRegenPct = 0;
  let kidoDmgPct = 0;
  for (const socket of mask.sockets) {
    if (socket.slotIndex < unlockedSocketCount && socket.jewelId) {
      const jewel = getSpiritJewelDefinition(socket.jewelId);
      if (jewel) {
        critRateBonusPct += jewel.critRateBonusPct;
        hpRegenPct += jewel.hpRegenPct;
        kidoDmgPct += jewel.kidoDmgPct;
      }
    }
  }

  return {
    level,
    exp,
    nextLevelExp,
    hpBonus: mask.baseHpBonus + level * HOLLOW_MASK_CONFIG.hpPerLevel,
    defBonus: mask.baseDefBonus + level * HOLLOW_MASK_CONFIG.defPerLevel,
    reiatsuBonus: mask.baseReiatsuBonus + level * HOLLOW_MASK_CONFIG.reiatsuPerLevel,
    bonusAtk: mask.baseBonusAtk + (level - 1) * HOLLOW_MASK_CONFIG.atkPerLevelAboveOne,
    kidoResPct: HOLLOW_MASK_CONFIG.kidoResBasePct + level,
    unlockedSocketCount,
    critRateBonusPct,
    hpRegenPct,
    kidoDmgPct,
    armorPiercePct: level >= 15 ? HOLLOW_MASK_CONFIG.level15ArmorPiercePct : 0,
    passiveSkillUnlocked: level >= 5,
    releaseAuraUnlocked: level >= 10,
    fullHollowUnlocked: level >= 15,
    ceroBurstUnlocked: level >= 20,
  };
}

/** อัปเกรดหน้ากากผูกติดตัวละคร Lv.1 - Lv.20 ด้วย Soul Cores (สำเร็จ 100%) */
export function resolveMaskEvolution(
  mask: CharacterBoundMask,
  coreCounts: Partial<Record<SoulCoreType, number>>,
  userSoulBalance: number
): MaskEvolutionResult {
  const previousLevel = Math.max(1, Math.min(HOLLOW_MASK_CONFIG.maxLevel, Math.floor(mask.level)));
  if (previousLevel >= HOLLOW_MASK_CONFIG.maxLevel) {
    return {
      success: false,
      totalExpGained: 0,
      totalSoulCost: 0,
      previousLevel,
      newLevel: previousLevel,
      remainingExp: 0,
      unlockedSocketCount: 3,
      newlyUnlockedMilestones: [],
      error: 'หน้ากากวิวัฒนาการถึงระดับสูงสุด (Lv.20) แล้ว',
    };
  }

  let totalExpGained = 0;
  let totalSoulCost = 0;
  for (const coreCfg of HOLLOW_MASK_CONFIG.soulCores) {
    const qty = Math.max(0, Math.floor(coreCounts[coreCfg.coreType] || 0));
    totalExpGained += qty * coreCfg.expPerUnit;
    totalSoulCost += qty * coreCfg.soulCostPerUnit;
  }

  if (totalExpGained <= 0) {
    return {
      success: false,
      totalExpGained: 0,
      totalSoulCost: 0,
      previousLevel,
      newLevel: previousLevel,
      remainingExp: mask.exp,
      unlockedSocketCount: getMaskUnlockedSocketCount(previousLevel),
      newlyUnlockedMilestones: [],
      error: 'กรุณาเลือก Soul Core อย่างน้อย 1 ชิ้น',
    };
  }

  if (userSoulBalance < totalSoulCost) {
    return {
      success: false,
      totalExpGained,
      totalSoulCost,
      previousLevel,
      newLevel: previousLevel,
      remainingExp: mask.exp,
      unlockedSocketCount: getMaskUnlockedSocketCount(previousLevel),
      newlyUnlockedMilestones: [],
      error: `เหรียญ $SOUL ไม่เพียงพอ (ต้องการ ${totalSoulCost})`,
    };
  }

  let newLevel = previousLevel;
  let remainingExp = Math.max(0, mask.exp) + totalExpGained;
  const newlyUnlockedMilestones: MaskMilestoneLevel[] = [];

  while (newLevel < HOLLOW_MASK_CONFIG.maxLevel) {
    const reqExp = getMaskNextLevelExp(newLevel);
    if (remainingExp >= reqExp) {
      remainingExp -= reqExp;
      newLevel += 1;
      if ((HOLLOW_MASK_CONFIG.milestoneLevels as readonly number[]).includes(newLevel)) {
        newlyUnlockedMilestones.push(newLevel as MaskMilestoneLevel);
      }
      if (newLevel >= HOLLOW_MASK_CONFIG.maxLevel) {
        remainingExp = 0;
      }
    } else {
      break;
    }
  }

  const unlockedSocketCount = getMaskUnlockedSocketCount(newLevel);
  const updatedSockets: CharacterBoundMask['sockets'] = [
    { ...mask.sockets[0], unlocked: unlockedSocketCount >= 1 },
    { ...mask.sockets[1], unlocked: unlockedSocketCount >= 2 },
    { ...mask.sockets[2], unlocked: unlockedSocketCount >= 3 },
  ];

  const unlockedMilestones = HOLLOW_MASK_CONFIG.milestoneLevels.filter((m) => m <= newLevel);

  return {
    success: true,
    totalExpGained,
    totalSoulCost,
    previousLevel,
    newLevel,
    remainingExp,
    unlockedSocketCount,
    newlyUnlockedMilestones,
    updatedMask: {
      ...mask,
      level: newLevel,
      exp: remainingExp,
      nextLevelExp: getMaskNextLevelExp(newLevel),
      sockets: updatedSockets,
      unlockedMilestones,
    },
  };
}

// ============================================================================
// 5. Kido Scrolls Workshop Config & Formulas (Lv.1-10, Hado / Bakudo / Sealing)
// ============================================================================

export const KIDO_WORKSHOP_CONFIG = {
  minLevel: 1 as KidoScrollLevel,
  maxLevel: 10 as KidoScrollLevel,
  damageBonusPerLevelPct: 12, // +12% ต่อเลเวล
  spReductionPerLevel: 1, // -1 SP ต่อเลเวล
  minSpCost: 10,
  upgradeSoulPerLevel: 35, // lv * 35 $SOUL
  upgradeScriptureMultiplier: 1.5, // floor(lv * 1.5)
  soulInkRequiredFromLevel: 6, // ใช้หมึกวิญญาณตั้งแต่ตีขึ้น Lv.6+
  categories: {
    HADO: { id: 'HADO', name: 'วิถีทำลาย (Hado)', color: '#ef4444' },
    BAKUDO: { id: 'BAKUDO', name: 'วิถีพันธนาการ (Bakudo)', color: '#38bdf8' },
    SEALING: { id: 'SEALING', name: 'วิถีผนึก (Sealing)', color: '#a855f7' },
  } satisfies Record<KidoCategory, KidoCategoryConfig>,
  templates: [
    {
      templateId: 'hado_31',
      name: 'วิถีทำลายที่ 31: ชาคัทสึ (Shakkaho)',
      category: 'HADO',
      element: 'fire',
      rarity: 'B',
      baseDamagePct: 165,
      baseSpCost: 22,
      description: 'ยิงลูกบอลเพลิงพลังสูงใส่เป้าหมาย สร้างดาเมจไฟ 165% และเผาไหม้ต่อเนื่อง',
      iconImage: '/assets/aistudio/image_5ca05690.png',
      craftCost: { soulCost: 60, tatteredScripture: 4, soulShard: 12, soulInk: 0 },
    },
    {
      templateId: 'hado_63',
      name: 'วิถีทำลายที่ 63: ไรโกะโฮ (Raikoho)',
      category: 'HADO',
      element: 'lightning',
      rarity: 'A',
      baseDamagePct: 240,
      baseSpCost: 34,
      description: 'สายฟ้าฟาดรุนแรงทะลวงแนวหน้า สร้างดาเมจสายฟ้า 240% ลดเกราะเป้าหมาย 20%',
      iconImage: '/assets/aistudio/image_d1d9b196.png',
      craftCost: { soulCost: 140, tatteredScripture: 8, soulShard: 20, soulInk: 1 },
    },
    {
      templateId: 'hado_90',
      name: 'วิถีทำลายที่ 90: คุโรฮิตสึงิ (Kurohitsugi)',
      category: 'HADO',
      element: 'shadow',
      rarity: 'S',
      baseDamagePct: 320,
      baseSpCost: 45,
      description: 'กล่องมิติความมืดบดขยี้เป้าหมาย สร้างดาเมจอนธการ 320% ทะลุการป้องกันทั้งหมด',
      iconImage: '/assets/aistudio/image_86c14328.png',
      craftCost: { soulCost: 280, tatteredScripture: 14, soulShard: 35, soulInk: 3 },
    },
    {
      templateId: 'bakudo_01',
      name: 'วิถีพันธนาการที่ 1: ไซ (Sai)',
      category: 'BAKUDO',
      element: 'ice',
      rarity: 'C',
      baseDamagePct: 90,
      baseSpCost: 16,
      description: 'ตรึงแขนขาเป้าหมายด้วยพลังเรย์ชิ สร้างดาเมจ 90% และทำให้เป้าหมายเดินช้าลง 2 เทิร์น',
      iconImage: '/assets/aistudio/image_4f2c79b1.png',
      craftCost: { soulCost: 35, tatteredScripture: 3, soulShard: 8, soulInk: 0 },
    },
    {
      templateId: 'bakudo_39',
      name: 'วิถีพันธนาการที่ 39: เอ็นโคเซ็น (Enkosen)',
      category: 'BAKUDO',
      element: 'ice',
      rarity: 'B',
      baseDamagePct: 110,
      baseSpCost: 20,
      description: 'สร้างโล่พัดพลังงานบล็อกการโจมตี +25% DEF และสวนกลับดาเมจ',
      iconImage: '/assets/aistudio/image_664c4e73.png',
      craftCost: { soulCost: 70, tatteredScripture: 5, soulShard: 14, soulInk: 0 },
    },
    {
      templateId: 'bakudo_61',
      name: 'วิถีพันธนาการที่ 61: ริคุโจโคโร (Rikujokoro)',
      category: 'BAKUDO',
      element: 'lightning',
      rarity: 'A',
      baseDamagePct: 150,
      baseSpCost: 26,
      description: 'แทงเป้าหมายด้วยลำแสง 6 แฉก สตันเป้าหมาย 1 เทิร์น พร้อมสร้างดาเมจ 150%',
      iconImage: '/assets/aistudio/image_d1d9b196.png',
      craftCost: { soulCost: 150, tatteredScripture: 8, soulShard: 22, soulInk: 1 },
    },
    {
      templateId: 'sealing_03',
      name: 'วิถีผนึก: ยันต์ดาราชำระล้าง',
      category: 'SEALING',
      element: 'shadow',
      rarity: 'B',
      baseDamagePct: 130,
      baseSpCost: 24,
      description: 'ลบบัฟเชิงบวกทั้งหมดของเป้าหมาย และสร้างดาเมจชำระล้าง 130%',
      iconImage: '/assets/aistudio/image_86c14328.png',
      craftCost: { soulCost: 85, tatteredScripture: 6, soulShard: 16, soulInk: 1 },
    },
    {
      templateId: 'sealing_08',
      name: 'วิถีผนึก: กรงเล็บราชันยมทูต',
      category: 'SEALING',
      element: 'fire',
      rarity: 'A',
      baseDamagePct: 210,
      baseSpCost: 32,
      description: 'ผนึกพลังวิญญาณศัตรู ลด ATK ลง 25% เป็นเวลา 3 เทิร์น พร้อมดาเมจ 210%',
      iconImage: '/assets/aistudio/image_8b82896f.png',
      craftCost: { soulCost: 170, tatteredScripture: 10, soulShard: 25, soulInk: 2 },
    },
  ] satisfies readonly KidoScrollTemplate[],
} as const;

export function getKidoScrollUpgradeCost(currentLevel: KidoScrollLevel): KidoScrollUpgradeCost | null {
  if (currentLevel >= KIDO_WORKSHOP_CONFIG.maxLevel) return null;
  const nextLevel = (currentLevel + 1) as KidoScrollLevel;
  return {
    currentLevel,
    nextLevel,
    soulCost: currentLevel * KIDO_WORKSHOP_CONFIG.upgradeSoulPerLevel,
    tatteredScripture: Math.max(1, Math.floor(currentLevel * KIDO_WORKSHOP_CONFIG.upgradeScriptureMultiplier)),
    soulInk:
      nextLevel >= KIDO_WORKSHOP_CONFIG.soulInkRequiredFromLevel
        ? nextLevel - KIDO_WORKSHOP_CONFIG.soulInkRequiredFromLevel + 1
        : 0,
  };
}

export function computeKidoScrollStats(
  template: KidoScrollTemplate,
  level: KidoScrollLevel
): { damagePct: number; spCost: number } {
  const clampedLv = Math.max(1, Math.min(10, Math.floor(level)));
  const multiplier = 1 + (clampedLv - 1) * (KIDO_WORKSHOP_CONFIG.damageBonusPerLevelPct / 100);
  const spReduction = (clampedLv - 1) * KIDO_WORKSHOP_CONFIG.spReductionPerLevel;
  return {
    damagePct: Math.round(template.baseDamagePct * multiplier),
    spCost: Math.max(KIDO_WORKSHOP_CONFIG.minSpCost, template.baseSpCost - spReduction),
  };
}

// ============================================================================
// 6. Integrated Cross-System Stat Aggregator (Character + Meridian + Weapon + Mask + Scrolls)
// ============================================================================

export function calculateCharacterEffectiveStats(
  character: CharacterEntity,
  equippedWeapon: ZanpakutoEntity | null,
  equippedScrolls: readonly KidoScrollEntity[] = []
): CharacterEffectiveStats {
  const meridian = computeCharacterMeridianState(character.rank, character.meridian.unlockedNodesCount);
  const nodes = getMeridianNodesByPath(meridian.path).slice(0, meridian.unlockedNodesCount);
  const maskStats = computeMaskStats(character.boundMask);

  let hpPct = 0;
  let defPct = 0;
  let atkPct = 0;
  let spdFlat = 0;
  let maxSpPct = 0;
  let spRegenFlat = 0;
  let spCostReductionPct = 0;
  let critRatePct = 0;
  let critDamagePct = 0;
  let kidoAtkPct = 0;
  let armorPiercePct = 0;
  let statusHitPct = 0;
  let dodgePct = 0;

  for (const node of nodes) {
    hpPct += node.bonuses.hpPct ?? 0;
    defPct += node.bonuses.defPct ?? 0;
    atkPct += node.bonuses.atkPct ?? 0;
    spdFlat += node.bonuses.spdFlat ?? 0;
    maxSpPct += node.bonuses.maxSpPct ?? 0;
    spRegenFlat += node.bonuses.spRegenFlat ?? 0;
    spCostReductionPct += node.bonuses.spCostReductionPct ?? 0;
    critRatePct += node.bonuses.critRatePct ?? 0;
    critDamagePct += node.bonuses.critDamagePct ?? 0;
    kidoAtkPct += node.bonuses.kidoAtkPct ?? 0;
    armorPiercePct += node.bonuses.armorPiercePct ?? 0;
    statusHitPct += node.bonuses.statusHitPct ?? 0;
    dodgePct += node.bonuses.dodgePct ?? 0;
  }

  const base: CharacterBaseStats = character.baseStats;
  const effectiveBaseAtk = meridian.rankEqualizedToS
    ? Math.max(base.atk, MERIDIAN_CONFIG.pathANode7RankEqualizedAtkFloor)
    : base.atk;

  const weaponAtk = equippedWeapon ? equippedWeapon.currentAtk : 0;
  const weaponCrit = equippedWeapon
    ? (equippedWeapon.glowAuraUnlocked ? 5 : 0) +
      equippedWeapon.substats.reduce((s, sub) => s + (sub.type === 'critRate' ? sub.value : 0), 0)
    : 0;

  const hp = Math.round(base.hp * (1 + hpPct / 100) + maskStats.hpBonus);
  const def = Math.round(base.def * (1 + defPct / 100) + maskStats.defBonus);
  const atk = Math.round((effectiveBaseAtk + weaponAtk + maskStats.bonusAtk) * (1 + atkPct / 100));
  const spd = base.spd + spdFlat;
  const maxSp = Math.round(base.maxSp * (1 + maxSpPct / 100) + maskStats.reiatsuBonus);

  const totalCritRate = base.critRatePct + critRatePct + weaponCrit + maskStats.critRateBonusPct;
  const totalCritDmg = base.critDamagePct + critDamagePct;
  const totalArmorPierce = armorPiercePct + maskStats.armorPiercePct;
  const kidoScrollBonus = equippedScrolls.reduce((sum, s) => sum + s.level * 2, 0);

  const combatPower = Math.round(
    atk * (1 + kidoAtkPct / 180) + hp * 0.25 + def * 0.9 + spd * 1.1 + kidoScrollBonus
  );

  return {
    hp,
    atk,
    def,
    spd,
    maxSp,
    critRatePct: totalCritRate,
    critDamagePct: totalCritDmg,
    kidoAtkPct,
    kidoDmgBonusPct: maskStats.kidoDmgPct + kidoScrollBonus,
    armorPiercePct: totalArmorPierce,
    statusHitPct,
    dodgePct,
    hpRegenPct: maskStats.hpRegenPct,
    spRegenFlat,
    spCostReductionPct,
    kidoResPct: maskStats.kidoResPct,
    combatPower,
  };
}

// ============================================================================
// 7. Unified Exported Balance Config Object
// ============================================================================

export const GAME_BALANCE_CONFIG = {
  currency: 'SOUL' as const,
  energy: ENERGY_CONFIG,
  meridian: {
    ...MERIDIAN_CONFIG,
    pathA: MERIDIAN_PATH_A_NODES,
    pathB: MERIDIAN_PATH_B_NODES,
  },
  zanpakuto: ZANPAKUTO_CONFIG,
  hollowMask: HOLLOW_MASK_CONFIG,
  kidoWorkshop: KIDO_WORKSHOP_CONFIG,
} as const;
