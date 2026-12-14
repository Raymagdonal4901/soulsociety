/**
 * Database Schema & TypeScript Interfaces สำหรับเกม Web3 Tactical Turn-Based RPG
 * ธีมยมทูต (Soul Reaper) · สกุลเงินหลัก $SOUL
 * ออกแบบให้ JSON-serializable พร้อมใช้งานร่วมกันทั้ง Frontend (React) และ Backend (Node/Express)
 */

// ============================================================================
// 1. Core Enums & Shared Primitives
// ============================================================================

export type CurrencySymbol = 'SOUL';

export type NftEnergyTier = 'free' | 'standard' | 'captain';

export type CharacterRank = 'C' | 'B' | 'A' | 'S' | 'SS' | 'UR';

export type FactionType = 'reaper' | 'captain' | 'arrancar';

/** สาย A = สายวิถีมาร (Rank C/B), สาย B = สายบังไค (Rank A/S/SS/UR) */
export type MeridianPath = 'A' | 'B';

export type MeridianNodeNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ElementType = 'fire' | 'ice' | 'lightning' | 'shadow';

export type ZanpakutoRarity = 'Common' | 'Rare' | 'Epic' | 'SSR' | 'UR';

export type ZanpakutoUpgradeLevel = 0 | 1 | 2 | 3 | 4 | 5;

export type ZanpakutoSubstatType = 'bossDmg' | 'soulDrop' | 'critRate' | 'expBoost';

export type SoulCoreType = 'COMMON_SHARD' | 'RARE_CORE' | 'BOSS_CORE';

export type SpiritJewelColor = 'RED' | 'GREEN' | 'PURPLE';

export type SpiritJewelId = 'crimson' | 'emerald' | 'violet';

export type MaskMilestoneLevel = 5 | 10 | 15 | 20;

export type KidoCategory = 'HADO' | 'BAKUDO' | 'SEALING';

export type KidoScrollLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type BattleOutcome = 'victory' | 'defeat' | 'abandon';

export type ResourceKey =
  | 'soulShard'
  | 'windSpiritPowder'
  | 'hollowWhiteShard'
  | 'tatteredScripture'
  | 'reishiOre'
  | 'highReishiOre'
  | 'highWindPowder'
  | 'hollowCore'
  | 'swordFragment'
  | 'soulInk'
  | 'highSoulInk'
  | 'bossSoulCore'
  | 'kingSoulCore'
  | 'hellTicket'
  | 'protectionScroll';

// ============================================================================
// 2. System 1: User & Energy System
// ============================================================================

export interface EnergyTierConfig {
  tier: NftEnergyTier;
  label: string;
  maxEnergy: number;
  fullRegenHours: number;
  regenIntervalMs: number;
  qualifyingRanks: CharacterRank[];
}

export interface UserEnergyState {
  tier: NftEnergyTier;
  currentEnergy: number;
  maxEnergy: number;
  regenIntervalMs: number;
  /** Unix timestamp (ms) ล่าสุดที่มีการคำนวณรีเจนพลังงาน */
  lastRegenAt: number;
  /** Unix timestamp (ms) รอบรีเจนถัดไป หรือ null หากพลังงานเต็มแล้ว */
  nextRegenAt: number | null;
  /** วันที่อ้างอิงตามเวลา UTC+7 (รีเซ็ตทุก 07:00 น. ตามเวลาไทย = 00:00 UTC) เช่น "2026-12-12" */
  dailyKey: string;
  /** จำนวนครั้งที่ซื้อพลังงานด้วย $SOUL ไปแล้วในวันนี้ (สูงสุด 2 ครั้ง/วัน) */
  refillsUsed: number;
  dailyMaxRefills: number;
  /** ราคา $SOUL ของการซื้อครั้งถัดไป (30 -> 60 -> null) */
  nextRefillCostSoul: number | null;
  /** Unix timestamp (ms) ของเวลารีเซ็ตรายวันถัดไป (07:00 น. UTC+7) */
  dailyResetAt: number;
  dailyBossBountyClaimed: boolean;
  highestClearedZone: number;
}

export interface EnergyBattleRecord {
  battleId: string;
  playerId: string;
  zoneStage: number;
  subStage: number;
  /** พลังงานที่หักเมื่อเข้าด่าน (4 หรือ 5 Energy) */
  energyCost: number;
  dailyBossBounty: boolean;
  enteredAt: number;
  resolvedOutcome?: BattleOutcome;
  /** เมื่อ defeat จะคืนพลังงาน (energyCost - 1) ทำให้เสียสุทธิเพียง 1 Energy */
  refundedEnergy?: number;
  bountyRewardFragments?: number;
}

export interface UserInventory {
  soulBalance: number;
  resources: Record<ResourceKey, number>;
  characterIds: string[];
  zanpakutoIds: string[];
  kidoScrollIds: string[];
}

export interface UserAccountSchema {
  playerId: string;
  walletAddress: string | null;
  displayName: string;
  divisionId: string | null;
  energy: UserEnergyState;
  inventory: UserInventory;
  activeSquadIds: string[];
  createdAt: number;
  updatedAt: number;
}

// ============================================================================
// 3. System 2: Character & 7 Meridian Nodes
// ============================================================================

export interface MeridianNodeBonuses {
  // Path A (Kido Master - Rank C / B)
  hpPct?: number;
  defPct?: number;
  spdFlat?: number;
  dodgePct?: number;
  maxSpPct?: number;
  spRegenFlat?: number;
  kidoSlotBonus?: number;
  spCostReductionPct?: number;
  statusHitPct?: number;
  kidoAtkPct?: number;
  midKidoInstant?: boolean;
  kidoSlot3ForRankC?: boolean;
  rankEqualizedToS?: boolean;
  forbiddenFullChant?: boolean;
  // Path B (Bankai - Rank A / S / SS / UR)
  atkPct?: number;
  critRatePct?: number;
  armorPiercePct?: number;
  elementDmgPct?: number;
  shikaiCdReduction?: number;
  bankaiGainBonusPct?: number;
  critDamagePct?: number;
  startBankaiGauge?: number;
  bankaiDurationBonus?: number;
  trueBankaiTier2?: boolean;
}

export interface MeridianNodeConfig {
  node: MeridianNodeNumber;
  path: MeridianPath;
  name: string;
  effectShort: string;
  effectDesc: string;
  resourceKey: ResourceKey;
  resourceQty: number;
  soulCost: number;
  /** การเปิดจุดชีพจรสำเร็จ 100% เสมอ */
  successRatePct: 100;
  bonuses: MeridianNodeBonuses;
}

export interface CharacterMeridianState {
  path: MeridianPath;
  unlockedNodesCount: number;
  unlockedNodeNumbers: MeridianNodeNumber[];
  /** Rank C ใส่ได้ 1 -> 2 (จุด 4) -> 3 (จุด 6), Rank B สูงสุด 2 ช่อง */
  maxKidoSlots: number;
  /** จุด 6 สาย B เริ่มสู้พร้อมเกจบังไค 50% */
  startBankaiGaugePct: number;
  /** ระยะเวลาบังไคพื้นฐาน 3 เทิร์น, จุด 7 ขยายเป็น 4 เทิร์น */
  bankaiDurationTurns: number;
  /** จุด 7 สาย A ปลดล็อกมหาคำร่ายต้องห้าม (Full Incantation) */
  fullIncantationUnlocked: boolean;
  /** จุด 7 สาย A ปรับสเตตัสพื้นฐานเทียบเท่า Rank S */
  rankEqualizedToS: boolean;
  /** จุด 7 สาย B ปลดล็อกท่าไม้ตายบังไคขั้นที่ 2 */
  trueBankaiTier2Unlocked: boolean;
}

export interface CharacterBaseStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  maxSp: number;
  critRatePct: number;
  critDamagePct: number;
}

export interface CharacterEffectiveStats extends CharacterBaseStats {
  kidoAtkPct: number;
  kidoDmgBonusPct: number;
  armorPiercePct: number;
  statusHitPct: number;
  dodgePct: number;
  hpRegenPct: number;
  spRegenFlat: number;
  spCostReductionPct: number;
  kidoResPct: number;
  combatPower: number;
}

export interface CharacterEntity {
  id: string;
  instanceId: string;
  ownerId: string;
  templateId: number;
  name: string;
  squad: string;
  rank: CharacterRank;
  faction: FactionType;
  element: ElementType;
  level: number;
  exp: number;
  baseStats: CharacterBaseStats;
  meridian: CharacterMeridianState;
  equippedWeaponId: string | null;
  /** หน้ากากฮอลโลว์ผูกติดตัวละครถาวร (Character-Bound) */
  boundMask: CharacterBoundMask;
  equippedScrollIds: string[];
  /** เกจบังไคสำหรับสาย B (0 - 100%) */
  bankaiGauge: number;
  isStaked: boolean;
  createdAt: number;
  updatedAt: number;
}

// ============================================================================
// 4. System 3: Zanpakuto Refinement (+0 to +5, Safe Failure & +10% Pity)
// ============================================================================

export interface ZanpakutoSubstat {
  type: ZanpakutoSubstatType;
  label: string;
  value: number;
}

export interface ZanpakutoRefinementTierConfig {
  fromLevel: 0 | 1 | 2 | 3 | 4;
  toLevel: 1 | 2 | 3 | 4 | 5;
  /** ต้องใช้ดาบชื่อ/templateId เดียวกันเป็นวัตถุดิบ */
  requiredDuplicateCount: number;
  requiredSameName: true;
  requiredOre: number;
  soulCost: number;
  baseSuccessRatePct: number;
  /** โอกาสสะสมเพิ่ม +10% ต่อครั้งที่พลาด */
  pityBonusPerFailPct: 10;
  /** Safe Failure: ไม่แตกและไม่ลดระดับขั้น */
  safeFailure: true;
  atkMultiplier: number;
  unlockFeature?: string;
}

export interface ZanpakutoEntity {
  id: string;
  instanceId: string;
  ownerId: string;
  templateId: number;
  name: string;
  evolvedName?: string;
  rarity: ZanpakutoRarity;
  element: ElementType;
  upgradeLevel: ZanpakutoUpgradeLevel;
  baseAtk: number;
  currentAtk: number;
  /** Pity สะสม 0 - 100% (+10% เมื่อตีพลาด, รีเซ็ตเป็น 0 เมื่อสำเร็จ) */
  refinementPityPct: number;
  glowAuraUnlocked: boolean;
  passiveUnlocked: boolean;
  substats: ZanpakutoSubstat[];
  equippedByCharacterId: string | null;
  isStaked: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ZanpakutoRefineResult {
  success: boolean;
  upgraded: boolean;
  safeFailure: true;
  previousLevel: ZanpakutoUpgradeLevel;
  newLevel: ZanpakutoUpgradeLevel;
  effectiveSuccessRatePct: number;
  newPityPct: number;
  newAtk: number;
  consumedMaterialIds: string[];
  consumedSoul: number;
  consumedOre: number;
  unlockedFeature?: string;
  error?: string;
}

// ============================================================================
// 5. System 4: Hollow Mask (Character-Bound, Lv.1-20) & Spirit Jewels
// ============================================================================

export interface SoulCoreConfig {
  id: 'white' | 'purple' | 'gold';
  coreType: SoulCoreType;
  resourceKey: ResourceKey;
  name: string;
  tierLabel: string;
  expPerUnit: number;
  soulCostPerUnit: number;
}

export interface SpiritJewelDefinition {
  id: SpiritJewelId;
  color: SpiritJewelColor;
  name: string;
  statLabel: string;
  critRateBonusPct: number;
  hpRegenPct: number;
  kidoDmgPct: number;
}

export interface MaskJewelSocket {
  slotIndex: 0 | 1 | 2;
  unlockLevel: 5 | 10 | 15;
  unlocked: boolean;
  jewelId: SpiritJewelId | null;
}

export interface MaskMilestoneConfig {
  level: MaskMilestoneLevel;
  code: string;
  titleTh: string;
  unlockSocketIndex: 0 | 1 | 2 | null;
  shortDesc: string;
  fullDesc: string;
  armorPiercePct?: number;
}

export interface CharacterBoundMask {
  id: string;
  ownerCharacterId: string;
  boundToCharacter: true;
  templateId: number;
  name: string;
  level: number;
  exp: number;
  nextLevelExp: number;
  baseHpBonus: number;
  baseDefBonus: number;
  baseReiatsuBonus: number;
  baseBonusAtk: number;
  sockets: [MaskJewelSocket, MaskJewelSocket, MaskJewelSocket];
  durability: number;
  maxDurability: number;
  unlockedMilestones: MaskMilestoneLevel[];
}

export interface MaskComputedStats {
  level: number;
  exp: number;
  nextLevelExp: number;
  hpBonus: number;
  defBonus: number;
  reiatsuBonus: number;
  bonusAtk: number;
  kidoResPct: number;
  unlockedSocketCount: number;
  critRateBonusPct: number;
  hpRegenPct: number;
  kidoDmgPct: number;
  armorPiercePct: number;
  passiveSkillUnlocked: boolean;
  releaseAuraUnlocked: boolean;
  fullHollowUnlocked: boolean;
  ceroBurstUnlocked: boolean;
}

export interface MaskEvolutionResult {
  success: boolean;
  totalExpGained: number;
  totalSoulCost: number;
  previousLevel: number;
  newLevel: number;
  remainingExp: number;
  unlockedSocketCount: number;
  newlyUnlockedMilestones: MaskMilestoneLevel[];
  updatedMask?: CharacterBoundMask;
  error?: string;
}

// ============================================================================
// 6. System 5: Kido Scrolls Workshop (Lv.1-10, Hado / Bakudo / Sealing)
// ============================================================================

export interface KidoCategoryConfig {
  id: KidoCategory;
  name: string;
  color: string;
}

export interface KidoScrollCraftCost {
  soulCost: number;
  tatteredScripture: number;
  soulShard: number;
  soulInk: number;
}

export interface KidoScrollTemplate {
  templateId: string;
  name: string;
  category: KidoCategory;
  element: ElementType;
  rarity: CharacterRank;
  baseDamagePct: number;
  baseSpCost: number;
  description: string;
  iconImage: string;
  craftCost: KidoScrollCraftCost;
}

export interface KidoScrollUpgradeCost {
  currentLevel: KidoScrollLevel;
  nextLevel: KidoScrollLevel;
  soulCost: number;
  tatteredScripture: number;
  soulInk: number;
}

export interface KidoScrollEntity {
  id: string;
  instanceId: string;
  ownerId: string;
  templateId: string;
  name: string;
  category: KidoCategory;
  element: ElementType;
  rarity: CharacterRank;
  level: KidoScrollLevel;
  damagePct: number;
  spCost: number;
  equippedByCharacterId: string | null;
  createdAt: number;
  updatedAt: number;
}

// ============================================================================
// 7. Root Database Schema Snapshot (JSON Persistence / API Sync)
// ============================================================================

export interface GameDatabaseSchema {
  schemaVersion: string;
  updatedAt: number;
  users: Record<string, UserAccountSchema>;
  characters: Record<string, CharacterEntity>;
  zanpakutos: Record<string, ZanpakutoEntity>;
  kidoScrolls: Record<string, KidoScrollEntity>;
  energyBattles: Record<string, EnergyBattleRecord>;
}

// ============================================================================
// 8. 1v1 Phase-Based Relay Fighter Schema & Math Functions
// ============================================================================

export type FighterRace = 'REAPER' | 'ARRANCAR';
export type FighterAffinity = 'ZANJUTSU' | 'HOHO' | 'KIDO';
export type FighterActionType = 'BASIC' | 'SKILL' | 'BANKAI';

export interface Fighter {
  id: string;
  name: string;
  race: 'REAPER' | 'ARRANCAR';
  affinity: 'ZANJUTSU' | 'HOHO' | 'KIDO';
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  bankaiGauge: number; // 0 - 100
  isBankaiAwakened: boolean;
}

