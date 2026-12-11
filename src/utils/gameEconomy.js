// Core Game Logic สำหรับคำนวณ Synergy, Idle Patrol Rewards, Blacksmith ตีบวก/สกัดวิญญาณดาบ, ซ่อมหน้ากาก และภาษีตลาด P2P

import { ZANPAKUTO_ELEMENTS, enrichUnitStats, enrichWeaponStats, enrichMaskStats } from '../data/economySchema';

/**
 * ตรวจสอบ Team Synergy (ยมทูต/หัวหน้าหน่วย + อารันคาร์/เอสปาด้า ร่วมทีมเดียวกัน)
 */
export function calculateTeamSynergy(teamUnits = []) {
  const hasSoulReaper = teamUnits.some((u) => u.faction === 'reaper' || u.faction === 'captain');
  const hasArrancar = teamUnits.some((u) => u.faction === 'arrancar');
  const highRankArrancar = teamUnits.some((u) => u.faction === 'arrancar' && (u.rarity === 'S' || u.rarity === 'SS' || u.rarity === 'UR'));

  if (hasSoulReaper && hasArrancar) {
    return {
      active: true,
      title: highRankArrancar ? 'พันธมิตรเอสปาด้า & ยมทูต (Transcendent)' : 'พันธมิตรข้ามภพ (Soul x Hollow)',
      expMultiplier: highRankArrancar ? 1.35 : 1.25,
      dropMultiplier: highRankArrancar ? 1.4 : 1.3,
      bossDamageMultiplier: highRankArrancar ? 1.22 : 1.15,
    };
  }
  return {
    active: false,
    title: 'จัดทีมร่วม ยมทูต + อารันคาร์ เพื่อเปิดบัฟ Synergy',
    expMultiplier: 1.0,
    dropMultiplier: 1.0,
    bossDamageMultiplier: 1.0,
  };
}

/**
 * คำนวณ Passive Buff จากหอคอยชาวเซเรเทย์ (Collection & Staking)
 */
export function calculateStakingBuffs(units = [], weapons = []) {
  const stakedUnits = units.filter((u) => u.isStaked);
  const stakedWeapons = weapons.filter((w) => w.isStaked);

  const unitScore = stakedUnits.reduce((sum, u) => {
    const rankBonus = u.rarity === 'UR' ? 8 : u.rarity === 'SS' ? 6 : u.rarity === 'S' ? 4 : u.rarity === 'A' ? 2.5 : 1.5;
    return sum + rankBonus;
  }, 0);

  const weaponScore = stakedWeapons.reduce((sum, w) => {
    const tierBonus = w.rarity === 'UR' || w.rarity === 'SSR' ? 4 : w.rarity === 'SS' || w.rarity === 'Epic' ? 2.5 : 1.5;
    return sum + tierBonus;
  }, 0);

  const soulDropPct = Math.min(80, Math.round(unitScore * 1.1 + weaponScore * 0.9));
  const expPct = Math.min(90, Math.round(unitScore * 1.4 + weaponScore * 1.1));

  return {
    stakedUnitCount: stakedUnits.length,
    stakedWeaponCount: stakedWeapons.length,
    soulDropPct,
    expPct,
    soulDropMultiplier: 1 + soulDropPct / 100,
    expMultiplier: 1 + expPct / 100,
  };
}

/**
 * คำนวณพลังต่อสู้รวมของหน่วยรบ 1 ตัว (รวมอาวุธ, ธาตุ, หน้ากากที่ยังไม่พัง/ไม่คูลดาวน์, และสถานะบาดเจ็บ)
 */
export function computeEffectiveCombatPower(unit, getTotalPower, now = Date.now()) {
  const u = enrichUnitStats(unit);
  const meridian = getUnitMeridianStats(u);
  const rawBasePower = getTotalPower ? getTotalPower(u) : u.baseAtk || 20;
  const basePower = meridian.rankEqualizedToS ? Math.max(rawBasePower, 92) : rawBasePower;
  let multiplier = 1 + (meridian.atkPct + meridian.kidoAtkPct * 0.65) / 100;

  if (u.injured || u.stamina <= 25) {
    multiplier *= 0.6; // บาดเจ็บ/อ่อนล้า ประสิทธิภาพลดลง 40%
  }

  if (u.equippedMask) {
    const m = enrichMaskStats(u.equippedMask);
    const activeMaskOk = m.durability > 0 && (!m.cooldownUntil || m.cooldownUntil <= now);
    if (activeMaskOk && m.trait?.atkPct) {
      multiplier *= 1 + m.trait.atkPct;
    }
  }

  return Math.max(10, Math.round(basePower * multiplier));
}

/**
 * คำนวณรางวัล Auto-Patrol ต่อ 1 รอบ tick (3 วินาที) สำหรับโซน 1–10
 */
export function calculatePatrolTickReward(teamUnits = [], zone, stakingBuffs, synergy, getTotalPower) {
  if (!teamUnits.length || !zone) {
    return { exp: 0, soulShard: 0, reishiOre: 0, hollowCore: 0, injuredCount: 0, efficiencyPct: 0 };
  }

  const now = Date.now();
  const teamPower = teamUnits.reduce((sum, u) => sum + computeEffectiveCombatPower(u, getTotalPower, now), 0);
  const injuredCount = teamUnits.filter((u) => enrichUnitStats(u).injured).length;
  const injuryFactor = injuredCount > 0 ? Math.max(0.45, 1 - injuredCount * 0.14) : 1;

  // รวมโบนัสจากออปชันรองของอาวุธในทีม
  let weaponSoulPct = 0;
  let weaponExpPct = 0;
  for (const u of teamUnits) {
    if (u.equippedWeapon) {
      const ew = enrichWeaponStats(u.equippedWeapon);
      for (const sub of ew.substats || []) {
        if (sub.type === 'soulDrop') weaponSoulPct += sub.value;
        if (sub.type === 'expBoost') weaponExpPct += sub.value;
      }
    }
  }

  const stageScale = 1 + (zone.stage - 1) * 0.32;
  const powerScale = Math.max(0.7, Math.min(3.2, teamPower / (zone.stage * 85)));

  const exp = Math.max(
    4,
    Math.round(8 * stageScale * powerScale * synergy.expMultiplier * stakingBuffs.expMultiplier * (1 + weaponExpPct / 100) * injuryFactor)
  );
  const soulShard = Math.max(
    1,
    Math.round(2.4 * stageScale * powerScale * synergy.dropMultiplier * stakingBuffs.soulDropMultiplier * (1 + weaponSoulPct / 100) * injuryFactor)
  );
  const reishiOre = Math.random() < 0.48 * injuryFactor ? Math.max(1, Math.round(1 + zone.stage * 0.22)) : 0;
  const hollowCore = zone.stage >= 4 && Math.random() < 0.12 * synergy.dropMultiplier ? 1 : 0;

  return {
    exp,
    soulShard,
    reishiOre,
    hollowCore,
    injuredCount,
    efficiencyPct: Math.round(injuryFactor * 100),
  };
}

export const UPGRADE_RULES = {
  0: { requiredCopies: 1, requiredOre: 1, soulCost: 30, baseSuccessRate: 100, atkMultiplier: 1.15 },
  1: { requiredCopies: 1, requiredOre: 1, soulCost: 60, baseSuccessRate: 85, atkMultiplier: 1.30 },
  2: {
    requiredCopies: 2,
    requiredOre: 2,
    soulCost: 120,
    baseSuccessRate: 70,
    atkMultiplier: 1.50,
    unlockFeature: 'ออร่าดาบเรืองแสง (+5% Crit)',
  },
  3: { requiredCopies: 2, requiredOre: 3, soulCost: 250, baseSuccessRate: 50, atkMultiplier: 1.75 },
  4: {
    requiredCopies: 3,
    requiredOre: 5,
    soulCost: 500,
    baseSuccessRate: 35,
    atkMultiplier: 2,
    unlockFeature: 'สกิลติดตัวประจำดาบ (Passive)',
  },
};

export const MASK_UPGRADE_RULES = {
  0: { requiredCore: 1, requiredOre: 1, soulCost: 30, baseSuccessRate: 100, atkMultiplier: 1.15 },
  1: { requiredCore: 1, requiredOre: 2, soulCost: 60, baseSuccessRate: 85, atkMultiplier: 1.30 },
  2: {
    requiredCore: 1,
    requiredOre: 3,
    soulCost: 120,
    baseSuccessRate: 70,
    atkMultiplier: 1.50,
    unlockFeature: 'ออร่าหน้ากากเรืองแสง (+5% Crit)',
  },
  3: { requiredCore: 2, requiredOre: 4, soulCost: 250, baseSuccessRate: 50, atkMultiplier: 1.75 },
  4: {
    requiredCore: 2,
    requiredOre: 5,
    soulCost: 500,
    baseSuccessRate: 35,
    atkMultiplier: 2.0,
    unlockFeature: 'พลังปลดปล่อยหน้ากากขั้นสูงสุด (Passive)',
  },
};

export function calculateCurrentAtk(sword) {
  if (!sword) return 0;
  if ((sword.level || 0) === 0) return sword.baseAtk || 0;
  const multiplier = UPGRADE_RULES[sword.level - 1]?.atkMultiplier || 1;
  return Math.round((sword.baseAtk || 0) * multiplier);
}

export function upgradeZanpakuto(targetSword, materialSwords, userSoulBalance, userOreBalance = Infinity) {
  if (targetSword.level >= 5) {
    return { success: false, error: 'ดาบเล่มนี้อัปเกรดถึงระดับสูงสุด (+5) แล้ว' };
  }

  const rule = UPGRADE_RULES[targetSword.level];
  if (!rule) {
    return { success: false, error: 'ไม่พบกติกาการตีบวกสำหรับระดับนี้' };
  }
  if (userSoulBalance < rule.soulCost) {
    return { success: false, error: 'เหรียญ $SOUL ไม่เพียงพอ' };
  }
  if (userOreBalance < (rule.requiredOre || 0)) {
    return { success: false, error: `ต้องการแร่เหล็กวิญญาณ ${rule.requiredOre} ก้อน` };
  }

  const validMaterials = materialSwords.filter(
    (material) =>
      material.templateId === targetSword.templateId &&
      material.id !== targetSword.id &&
      !material.isEquipped
  );
  if (validMaterials.length < rule.requiredCopies) {
    return {
      success: false,
      error: `ต้องใช้ดาบ "${targetSword.name}" ที่ยังไม่สวมใส่อีก ${rule.requiredCopies} เล่ม`,
    };
  }

  const totalSuccessRate = Math.min(100, rule.baseSuccessRate + targetSword.pityBonus);
  const isUpgradeSuccess = Math.random() * 100 < totalSuccessRate;
  const consumedMaterialIds = validMaterials
    .slice(0, rule.requiredCopies)
    .map((material) => material.id);
  const updatedSword = { ...targetSword };

  if (isUpgradeSuccess) {
    updatedSword.level += 1;
    updatedSword.pityBonus = 0;
  } else {
    updatedSword.pityBonus = Math.min(100, updatedSword.pityBonus + 10);
  }

  return {
    success: true,
    isUpgradeSuccess,
    updatedSword,
    newAtk: calculateCurrentAtk(updatedSword),
    consumedMaterialIds,
    consumedOre: rule.requiredOre || 0,
    remainingSoul: userSoulBalance - rule.soulCost,
    unlockedFeature: isUpgradeSuccess ? rule.unlockFeature : undefined,
  };
}

export function getZanpakutoRefinementConfig(upgradeLv = 0) {
  const level = Math.max(0, Math.floor(Number(upgradeLv) || 0));
  const rule = UPGRADE_RULES[level];
  if (!rule) return null;
  return {
    requiredCopies: rule.requiredCopies,
    requiredOre: rule.requiredOre || 0,
    duplicateSwords: rule.requiredCopies,
    costSoul: rule.soulCost,
    baseRate: rule.baseSuccessRate / 100,
    baseSuccessRate: rule.baseSuccessRate,
    atkPct: rule.atkMultiplier - 1,
    atkMultiplier: rule.atkMultiplier,
    unlockFeature: rule.unlockFeature,
    unlockAura: level === 2,
    unlockPassive: level === 4,
  };
}

export function getZanpakutoBaseBonusAtk(weapon) {
  const currentBonus = Math.max(0, Number(weapon?.bonusAtk) || 0);
  if (Number.isFinite(Number(weapon?.baseBonusAtk))) return Number(weapon.baseBonusAtk);
  const currentLevel = Math.max(0, Math.floor(Number(weapon?.upgradeLv) || 0));
  const previousRule = currentLevel > 0 ? UPGRADE_RULES[currentLevel - 1] : null;
  if (!previousRule || currentBonus <= 0) return currentBonus;
  return Math.max(1, Math.round(currentBonus / previousRule.atkMultiplier));
}

export function getMaskRefinementConfig(upgradeLv = 0) {
  const level = Math.max(0, Math.floor(Number(upgradeLv) || 0));
  const rule = MASK_UPGRADE_RULES[level];
  if (!rule) return null;
  return {
    requiredCore: rule.requiredCore,
    requiredOre: rule.requiredOre,
    costSoul: rule.soulCost,
    baseRate: rule.baseSuccessRate / 100,
    baseSuccessRate: rule.baseSuccessRate,
    atkPct: rule.atkMultiplier - 1,
    atkMultiplier: rule.atkMultiplier,
    unlockFeature: rule.unlockFeature,
    unlockAura: level === 2,
    unlockPassive: level === 4,
  };
}

export function getMaskBaseBonusAtk(mask) {
  const currentBonus = Math.max(0, Number(mask?.bonusAtk) || 0);
  if (Number.isFinite(Number(mask?.baseBonusAtk))) return Number(mask.baseBonusAtk);
  const currentLevel = Math.max(0, Math.floor(Number(mask?.upgradeLv) || 0));
  const previousRule = currentLevel > 0 ? MASK_UPGRADE_RULES[currentLevel - 1] : null;
  if (!previousRule || currentBonus <= 0) return currentBonus;
  return Math.max(1, Math.round(currentBonus / previousRule.atkMultiplier));
}

export function calculateMaskAtkAtLevel(baseAtk, level = 0) {
  const safeBase = Math.max(0, Number(baseAtk) || 0);
  const lv = Math.max(0, Math.floor(Number(level) || 0));
  if (lv === 0) return safeBase;
  const multiplier = MASK_UPGRADE_RULES[lv - 1]?.atkMultiplier || 1;
  return Math.round(safeBase * multiplier);
}

export function upgradeMask(targetMask, resources = {}, userSoulBalance = 0) {
  const currentLv = Math.max(0, Math.floor(Number(targetMask?.upgradeLv) || 0));
  if (currentLv >= 5) {
    return { success: false, error: 'หน้ากากชิ้นนี้อัปเกรดถึงระดับสูงสุด (+5) แล้ว' };
  }

  const rule = MASK_UPGRADE_RULES[currentLv];
  if (!rule) {
    return { success: false, error: 'ไม่พบกติกาการตีบวกสำหรับระดับนี้' };
  }
  if (userSoulBalance < rule.soulCost) {
    return { success: false, error: 'เหรียญ $SOUL ไม่เพียงพอ' };
  }
  if ((resources.hollowCore || 0) < rule.requiredCore) {
    return { success: false, error: `ต้องการแกนฮอลโลว์ ${rule.requiredCore} ชิ้น` };
  }
  if ((resources.reishiOre || 0) < rule.requiredOre) {
    return { success: false, error: `ต้องการแร่เหล็กวิญญาณ ${rule.requiredOre} ก้อน` };
  }

  const pityBonus = Math.min(100, Math.max(0, Number(targetMask?.refinementPity) || 0));
  const totalSuccessRate = Math.min(100, rule.baseSuccessRate + pityBonus);
  const isUpgradeSuccess = Math.random() * 100 < totalSuccessRate;
  const baseBonusAtk = getMaskBaseBonusAtk(targetMask);
  const nextLv = isUpgradeSuccess ? currentLv + 1 : currentLv;
  const nextPity = isUpgradeSuccess ? 0 : Math.min(100, pityBonus + 10);
  const newAtk = calculateMaskAtkAtLevel(baseBonusAtk, nextLv);

  const updatedMask = {
    ...targetMask,
    upgradeLv: nextLv,
    bonusAtk: newAtk,
    baseBonusAtk,
    refinementPity: nextPity,
    glowAuraUnlocked: nextLv >= 3 ? true : Boolean(targetMask?.glowAuraUnlocked),
    passiveUnlocked: nextLv >= 5 ? true : Boolean(targetMask?.passiveUnlocked),
  };

  return {
    success: true,
    isUpgradeSuccess,
    updatedMask,
    newAtk,
    consumedCore: rule.requiredCore,
    consumedOre: rule.requiredOre,
    remainingSoul: userSoulBalance - rule.soulCost,
    unlockedFeature: isUpgradeSuccess ? rule.unlockFeature : undefined,
  };
}

export const MASK_MAX_EVOLUTION_LEVEL = 20;
export const MASK_SOCKET_UNLOCK_LEVELS = [5, 10, 15];

export const SOUL_CORE_CONFIG = {
  COMMON_SHARD: { exp: 50, soulCost: 15 },
  RARE_CORE: { exp: 200, soulCost: 30 },
  BOSS_CORE: { exp: 1000, soulCost: 100 },
};

export const MASK_SOUL_CORES = [
  {
    id: 'white',
    coreType: 'COMMON_SHARD',
    resourceKey: 'hollowWhiteShard',
    name: 'เศษวิญญาณฮอลโลว์',
    tierLabel: 'ทั่วไป',
    colorTag: 'สีขาว',
    expPerUnit: SOUL_CORE_CONFIG.COMMON_SHARD.exp,
    soulCostPerUnit: SOUL_CORE_CONFIG.COMMON_SHARD.soulCost,
  },
  {
    id: 'purple',
    coreType: 'RARE_CORE',
    resourceKey: 'hollowCore',
    name: 'แกนวิญญาณฮอลโลว์',
    tierLabel: 'หายาก',
    colorTag: 'สีม่วง',
    expPerUnit: SOUL_CORE_CONFIG.RARE_CORE.exp,
    soulCostPerUnit: SOUL_CORE_CONFIG.RARE_CORE.soulCost,
  },
  {
    id: 'gold',
    coreType: 'BOSS_CORE',
    resourceKey: 'bossSoulCore',
    name: 'แกนวิญญาณบอส',
    tierLabel: 'โบราณ',
    colorTag: 'สีทอง',
    expPerUnit: SOUL_CORE_CONFIG.BOSS_CORE.exp,
    soulCostPerUnit: SOUL_CORE_CONFIG.BOSS_CORE.soulCost,
  },
];

export const MASK_EVOLUTION_MILESTONES = [
  {
    level: 5,
    code: 'Awakening',
    titleTh: 'ขั้นตื่นรู้',
    unlockSocket: 1,
    shortDesc: 'สกิลติดตัว - เกราะวิญญาณป้องกัน',
    fullDesc:
      'ขั้นตื่นรู้ (Awakening): ปลดล็อกสกิลติดตัว + ช่องอัญมณี 1',
  },
  {
    level: 10,
    code: 'Release',
    titleTh: 'ขั้นปลดปล่อย',
    unlockSocket: 2,
    shortDesc: 'เปลี่ยนออร่า + สกิลโต้กลับดูดเลือด',
    fullDesc:
      'ขั้นปลดปล่อย (Release): อัปเกรดรูปลักษณ์ + ช่องอัญมณี 2',
  },
  {
    level: 15,
    code: 'Full Hollowfication',
    titleTh: 'ขั้นกลืนกินสมบูรณ์',
    unlockSocket: 3,
    shortDesc: 'โบนัสเจาะเกราะวิญญาณ +25%',
    fullDesc:
      'กลืนกินสมบูรณ์ (Full Hollowfication): ช่องอัญมณี 3',
  },
  {
    level: 20,
    code: 'Resurrección',
    titleTh: 'ร่างสมบูรณ์',
    unlockSocket: null,
    shortDesc: 'ท่าไม้ตายวิถีมารพิเศษ (Kido / Cero Burst)',
    fullDesc:
      'ร่างสมบูรณ์ (Resurrección): ปลดล็อกท่าไม้ตายวิถีมารพิเศษ',
  },
];

export const MASK_SPIRIT_JEWELS = [
  {
    id: 'crimson',
    color: 'RED',
    name: 'อัญมณีสีแดง',
    effectShort: 'คริติคอล +3%',
    statLabel: 'คริติคอล +3%',
    value: 3,
    critRateBonus: 3,
    hpRegenPct: 0,
    kidoDmgPct: 0,
  },
  {
    id: 'emerald',
    color: 'GREEN',
    name: 'อัญมณีสีเขียว',
    effectShort: 'ฟื้นฟู +4% HP',
    statLabel: 'ฟื้นฟู HP +4%',
    value: 4,
    critRateBonus: 0,
    hpRegenPct: 4,
    kidoDmgPct: 0,
  },
  {
    id: 'violet',
    color: 'PURPLE',
    name: 'อัญมณีสีม่วง',
    effectShort: 'วิถีมาร +10%',
    statLabel: 'ดาเมจวิถีมาร +10%',
    value: 10,
    critRateBonus: 0,
    hpRegenPct: 0,
    kidoDmgPct: 10,
  },
];

// คำนวณ EXP ที่ต้องใช้เพื่อขึ้นเลเวลถัดไป
export function getRequiredExpForNextLevel(level = 1) {
  const lv = Math.max(1, Math.min(MASK_MAX_EVOLUTION_LEVEL, Math.floor(Number(level) || 1)));
  if (lv >= MASK_MAX_EVOLUTION_LEVEL) return 0;
  return lv * 125; // เช่น Lv.4 -> Lv.5 ใช้ 500 EXP
}

export function getMaskExpRequired(level = 1) {
  return getRequiredExpForNextLevel(level);
}

// ตรวจสอบจำนวนช่องอัญมณีที่ปลดล็อกตามเลเวลหน้ากาก
export function getUnlockedSocketCount(level = 1) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  if (lv >= 15) return 3;
  if (lv >= 10) return 2;
  if (lv >= 5) return 1;
  return 0;
}

function resolveJewelEntry(entry) {
  if (!entry) return null;
  if (typeof entry === 'string') {
    return (
      MASK_SPIRIT_JEWELS.find(
        (j) => j.id === entry || j.color === entry
      ) || null
    );
  }
  if (typeof entry === 'object') {
    return (
      MASK_SPIRIT_JEWELS.find(
        (j) => j.id === entry.id || j.color === entry.color
      ) || entry
    );
  }
  return null;
}

export function getMaskEvolutionStats(mask = {}, overrideLevel = null) {
  const rawLv =
    overrideLevel !== null
      ? overrideLevel
      : Number(mask?.maskLevel ?? mask?.evolutionLevel ?? Math.max(1, Number(mask?.level) || 1));
  const level = Math.max(1, Math.min(MASK_MAX_EVOLUTION_LEVEL, Math.floor(rawLv || 1)));
  const nextExp = getRequiredExpForNextLevel(level);
  const rawExp = Number(mask?.currentExp ?? mask?.maskExp ?? 0);
  const exp = level >= MASK_MAX_EVOLUTION_LEVEL ? 0 : Math.max(0, Math.min(nextExp, Math.floor(rawExp || 0)));

  const baseHp = Math.max(0, Math.floor(Number(mask?.baseHp ?? 24)));
  const baseDef = Math.max(0, Math.floor(Number(mask?.baseDef ?? 7)));
  const baseReiatsu = Math.max(0, Math.floor(Number(mask?.baseReiatsu ?? 8)));

  const hpBonus = baseHp + level * 24;
  const defBonus = baseDef + level * 7;
  const reiatsuBonus = baseReiatsu + level * 8;
  const kidoResPct = 1 + level;

  const baseBonusAtk = getMaskBaseBonusAtk(mask);
  const bonusAtk = Math.max(baseBonusAtk, baseBonusAtk + (level - 1) * 6);

  const unlockedSocketCount = getUnlockedSocketCount(level);
  const rawSocketArr = Array.isArray(mask?.sockets)
    ? mask.sockets
    : Array.isArray(mask?.jewels)
      ? mask.jewels
      : [null, null, null];

  const sockets = [0, 1, 2].map((idx) => {
    const unlockLevel = MASK_SOCKET_UNLOCK_LEVELS[idx];
    const unlocked = idx < unlockedSocketCount;
    const jewel = unlocked ? resolveJewelEntry(rawSocketArr[idx]) : null;
    return { index: idx, unlockLevel, unlocked, jewel };
  });

  let critRateBonus = 0;
  let hpRegenPct = 0;
  let kidoDmgPct = 0;
  for (const slot of sockets) {
    if (slot.jewel) {
      critRateBonus += slot.jewel.critRateBonus ?? (slot.jewel.color === 'RED' ? slot.jewel.value || 3 : 0);
      hpRegenPct += slot.jewel.hpRegenPct ?? (slot.jewel.color === 'GREEN' ? slot.jewel.value || 4 : 0);
      kidoDmgPct += slot.jewel.kidoDmgPct ?? (slot.jewel.color === 'PURPLE' ? slot.jewel.value || 10 : 0);
    }
  }

  const nextMilestone = MASK_EVOLUTION_MILESTONES.find((m) => m.level > level) || null;

  return {
    level,
    exp,
    currentExp: exp,
    nextExp,
    baseHp,
    baseDef,
    baseReiatsu,
    hpBonus,
    defBonus,
    reiatsuBonus,
    kidoResPct,
    bonusAtk,
    baseBonusAtk,
    sockets,
    unlockedSocketCount,
    critRateBonus,
    hpRegenPct,
    kidoDmgPct,
    armorPiercePct: level >= 15 ? 25 : 0,
    passiveSkillUnlocked: level >= 5,
    releaseAuraUnlocked: level >= 10,
    fullHollowUnlocked: level >= 15,
    ceroBurstUnlocked: level >= 20,
    nextMilestone,
  };
}

function normalizeUsedCoreCounts(selectedCounts = {}) {
  return {
    COMMON_SHARD: Math.max(
      0,
      Math.floor(Number(selectedCounts.COMMON_SHARD ?? selectedCounts.white) || 0)
    ),
    RARE_CORE: Math.max(
      0,
      Math.floor(Number(selectedCounts.RARE_CORE ?? selectedCounts.purple) || 0)
    ),
    BOSS_CORE: Math.max(
      0,
      Math.floor(Number(selectedCounts.BOSS_CORE ?? selectedCounts.gold) || 0)
    ),
  };
}

// ฟังก์ชันกลืนกินวิญญาณเพื่ออัปเลเวลหน้ากาก (สำเร็จ 100%)
export function devourSoulCores(mask = {}, usedCores = {}, userSoulBalance = 0) {
  const normalizedCounts = normalizeUsedCoreCounts(usedCores);
  const startStats = getMaskEvolutionStats(mask);

  if (startStats.level >= MASK_MAX_EVOLUTION_LEVEL) {
    return { success: false, error: 'หน้ากากวิวัฒนาการถึงร่างสมบูรณ์ (Lv.20) แล้ว' };
  }

  let totalExpGain = 0;
  let totalSoulCost = 0;

  for (const type of Object.keys(SOUL_CORE_CONFIG)) {
    const qty = normalizedCounts[type] || 0;
    totalExpGain += qty * SOUL_CORE_CONFIG[type].exp;
    totalSoulCost += qty * SOUL_CORE_CONFIG[type].soulCost;
  }

  if (totalExpGain <= 0) {
    return { success: false, error: 'กรุณาเลือกแกนวิญญาณอย่างน้อย 1 ชิ้น' };
  }

  if (userSoulBalance < totalSoulCost) {
    return { success: false, error: 'เหรียญ $SOUL ไม่เพียงพอ' };
  }

  let nextLevel = startStats.level;
  let nextExp = startStats.exp + totalExpGain;
  const unlockedMilestoneMessages = [];
  const unlockedMilestoneObjects = [];

  while (nextLevel < MASK_MAX_EVOLUTION_LEVEL) {
    const reqExp = getRequiredExpForNextLevel(nextLevel);
    if (nextExp >= reqExp) {
      nextExp -= reqExp;
      nextLevel += 1;

      const milestone = MASK_EVOLUTION_MILESTONES.find((m) => m.level === nextLevel);
      if (milestone) {
        unlockedMilestoneMessages.push(milestone.fullDesc);
        unlockedMilestoneObjects.push(milestone);
      }
      if (nextLevel === MASK_MAX_EVOLUTION_LEVEL) {
        nextExp = 0;
      }
    } else {
      break;
    }
  }

  const nextStats = getMaskEvolutionStats(
    { ...mask, level: nextLevel, maskLevel: nextLevel, currentExp: nextExp, maskExp: nextExp },
    nextLevel
  );

  const syncedSockets = nextStats.sockets.map((s) => s.jewel || null);
  const syncedJewels = syncedSockets.map((j) => (j ? j.id : null));

  const updatedMask = {
    ...mask,
    level: nextLevel,
    maskLevel: nextLevel,
    currentExp: nextExp,
    maskExp: nextExp,
    baseHp: nextStats.baseHp,
    baseDef: nextStats.baseDef,
    baseReiatsu: nextStats.baseReiatsu,
    upgradeLv: Math.floor((nextLevel - 1) / 4),
    bonusAtk: nextStats.bonusAtk,
    hpBonus: nextStats.hpBonus,
    defBonus: nextStats.defBonus,
    reiatsuBonus: nextStats.reiatsuBonus,
    kidoResPct: nextStats.kidoResPct,
    baseBonusAtk: nextStats.baseBonusAtk,
    sockets: syncedSockets,
    jewels: syncedJewels,
    glowAuraUnlocked: nextStats.releaseAuraUnlocked,
    passiveUnlocked: nextStats.passiveSkillUnlocked,
  };

  return {
    success: true,
    updatedMask,
    totalExpGain,
    totalSoulCost,
    remainingSoul: userSoulBalance - totalSoulCost,
    unlockedSockets: getUnlockedSocketCount(nextLevel),
    unlockedMilestones: unlockedMilestoneMessages,
    unlockedMilestoneObjects,
  };
}

export function previewMaskDevour(mask = {}, selectedCounts = {}) {
  const startStats = getMaskEvolutionStats(mask);
  const normalized = normalizeUsedCoreCounts(selectedCounts);

  let gainExp = 0;
  let totalSoulCost = 0;
  let totalCores = 0;

  for (const core of MASK_SOUL_CORES) {
    const qty = normalized[core.coreType] || 0;
    if (qty > 0) {
      gainExp += qty * core.expPerUnit;
      totalSoulCost += qty * core.soulCostPerUnit;
      totalCores += qty;
    }
  }

  let endLevel = startStats.level;
  let endExp = startStats.exp + gainExp;

  while (endLevel < MASK_MAX_EVOLUTION_LEVEL) {
    const req = getRequiredExpForNextLevel(endLevel);
    if (endExp >= req) {
      endExp -= req;
      endLevel += 1;
    } else {
      break;
    }
  }

  if (endLevel >= MASK_MAX_EVOLUTION_LEVEL) {
    endLevel = MASK_MAX_EVOLUTION_LEVEL;
    endExp = 0;
  }

  const endNextExp = getRequiredExpForNextLevel(endLevel);
  const endStats = getMaskEvolutionStats(mask, endLevel);

  return {
    totalCores,
    gainExp,
    totalSoulCost,
    startLevel: startStats.level,
    startExp: startStats.exp,
    startNextExp: startStats.nextExp,
    endLevel,
    endExp,
    endNextExp,
    leveledUp: endLevel > startStats.level,
    levelsGained: endLevel - startStats.level,
    startStats,
    endStats,
  };
}

export function devourMaskSouls(mask, selectedCounts = {}, resources = {}, userSoulBalance = 0) {
  const preview = previewMaskDevour(mask, selectedCounts);

  for (const core of MASK_SOUL_CORES) {
    const need = Math.max(
      0,
      Math.floor(Number(selectedCounts[core.id] ?? selectedCounts[core.coreType]) || 0)
    );
    const have = Math.max(0, Math.floor(Number(resources[core.resourceKey]) || 0));
    if (need > have) {
      return { success: false, error: `${core.name} ไม่เพียงพอ (ต้องการ ${need} มี ${have})` };
    }
  }

  const coreResult = devourSoulCores(mask, selectedCounts, userSoulBalance);
  if (!coreResult.success) {
    return coreResult;
  }

  const consumedResources = {};
  for (const core of MASK_SOUL_CORES) {
    consumedResources[core.resourceKey] = Math.max(
      0,
      Math.floor(Number(selectedCounts[core.id] ?? selectedCounts[core.coreType]) || 0)
    );
  }

  return {
    success: true,
    updatedMask: coreResult.updatedMask,
    consumedResources,
    remainingSoul: coreResult.remainingSoul,
    unlockedSockets: coreResult.unlockedSockets,
    unlockedMilestones: coreResult.unlockedMilestoneObjects,
    unlockedMilestoneMessages: coreResult.unlockedMilestones,
    preview,
  };
}

export function getBlacksmithUpgradeRates(upgradeLv = 0) {
  const config = getZanpakutoRefinementConfig(upgradeLv);
  if (!config) return null;
  return {
    successRate: config.baseRate,
    costSoul: config.costSoul,
    costOre: 0,
    duplicateSwords: config.duplicateSwords,
    atkPct: config.atkPct,
    unlockAura: config.unlockAura || false,
    unlockPassive: config.unlockPassive || false,
  };
}

export function resolveBlacksmithUpgrade(weapon, _useProtectionScroll = false) {
  const ew = enrichWeaponStats(weapon);
  const config = getZanpakutoRefinementConfig(ew.upgradeLv);
  if (!config) {
    return {
      success: false,
      protected: false,
      weapon: ew,
      gainAtk: 0,
      successRate: 0,
      maxLevel: true,
    };
  }
  const pityPct = Math.min(100, Math.max(0, Number(ew.refinementPity) || 0));
  const successRate = Math.min(1, config.baseRate + pityPct / 100);
  const roll = Math.random();
  const success = roll <= successRate;

  if (success) {
    const nextLv = ew.upgradeLv + 1;
    const baseBonusAtk = getZanpakutoBaseBonusAtk(ew);
    const nextBonusAtk = Math.round(baseBonusAtk * (1 + config.atkPct));
    return {
      success: true,
      protected: false,
      weapon: {
        ...ew,
        upgradeLv: nextLv,
        bonusAtk: nextBonusAtk,
        baseBonusAtk,
        refinementPity: 0,
        glowAuraUnlocked: nextLv >= 3 ? true : ew.glowAuraUnlocked,
        passiveUnlocked: nextLv >= 5 ? true : ew.passiveUnlocked,
      },
      gainAtk: nextBonusAtk - ew.bonusAtk,
      successRate,
    };
  }
  return {
    success: false,
    protected: false,
    weapon: {
      ...ew,
      refinementPity: Math.min(100, pityPct + 10),
    },
    gainAtk: 0,
    successRate,
  };
}

/**
 * สกัดวิญญาณดาบ: ย้ายธาตุและออปชันรองที่เหนือกว่าจากดาบวัตถุดิบสู่ดาบเป้าหมาย
 */
export function extractSwordSoul(donorWeapon, targetWeapon) {
  const donor = enrichWeaponStats(donorWeapon);
  const target = enrichWeaponStats(targetWeapon);
  const mergedMap = new Map();

  for (const sub of target.substats || []) {
    mergedMap.set(sub.type, sub);
  }
  for (const sub of donor.substats || []) {
    const existing = mergedMap.get(sub.type);
    if (!existing || sub.value > existing.value) {
      mergedMap.set(sub.type, { ...sub });
    }
  }

  const nextSubstats = Array.from(mergedMap.values()).slice(0, 3);
  const bonusTransfer = Math.max(6, Math.round((donor.bonusAtk || 20) * 0.18));

  return {
    ...target,
    element: donor.element || target.element,
    substats: nextSubstats,
    bonusAtk: target.bonusAtk + bonusTransfer,
    bonusTransfer,
  };
}

/**
 * ซ่อมแซมความทนทานหน้ากากไวเซิร์ด + ล้างคูลดาวน์
 */
export function getMaskRepairCost(mask) {
  const m = enrichMaskStats(mask);
  const missing = Math.max(0, m.maxDurability - m.durability);
  const costSoul = Math.max(20, Math.round(missing * 0.65));
  const costShard = Math.max(4, Math.round(missing * 0.25));
  return { missing, costSoul, costShard };
}

export function getElementMeta(elementId) {
  return ZANPAKUTO_ELEMENTS.find((e) => e.id === elementId) || ZANPAKUTO_ELEMENTS[0];
}

/**
 * คำนวณภาษีเผาเหรียญ P2P Marketplace (8% Burn Tax)
 */
export function calculateMarketplaceTax(priceSoul, taxRate = 0.08) {
  const gross = Math.max(10, Math.round(priceSoul));
  const taxBurned = Math.max(1, Math.round(gross * taxRate));
  const sellerNet = gross - taxBurned;
  return { gross, taxBurned, sellerNet, taxPct: Math.round(taxRate * 100) };
}

// ============================================================================
// ระบบเปิดจุดชีพจรวิญญาณ 7 จุด (7 Reiatsu Meridian Nodes) — สำเร็จ 100% เสมอ
// ============================================================================

export const MERIDIAN_RESOURCE_META = {
  soulShard: { key: 'soulShard', name: 'หินวิญญาณพื้นฐาน', tier: 'common', color: '#38bdf8' },
  windSpiritPowder: { key: 'windSpiritPowder', name: 'ผงวิญญาณสายลม', tier: 'common', color: '#34d399' },
  hollowWhiteShard: { key: 'hollowWhiteShard', name: 'แกนวิญญาณทั่วไป', tier: 'common', color: '#e2e8f0' },
  tatteredScripture: { key: 'tatteredScripture', name: 'คัมภีร์ขาดวิ่น', tier: 'rare', color: '#c084fc' },
  hollowCore: { key: 'hollowCore', name: 'แกนวิญญาณหายาก', tier: 'rare', color: '#a855f7' },
  soulInk: { key: 'soulInk', name: 'หมึกวิญญาณ (ย่อยตัวซ้ำ)', tier: 'epic', color: '#f472b6', fromDismantle: 'C/B' },
  bossSoulCore: { key: 'bossSoulCore', name: 'แกนวิญญาณบอส', tier: 'legend', color: '#facc15' },
  highReishiOre: { key: 'highReishiOre', name: 'แร่วิญญาณโซน 4-6', tier: 'rare', color: '#fb923c' },
  highWindPowder: { key: 'highWindPowder', name: 'ผงวิญญาณชั้นสูง', tier: 'rare', color: '#22d3ee' },
  swordFragment: { key: 'swordFragment', name: 'ชิ้นส่วนดาบวิญญาณ', tier: 'epic', color: '#f87171' },
  highSoulInk: { key: 'highSoulInk', name: 'หมึกวิญญาณระดับสูง (ย่อยตัวซ้ำ Rank A/S)', tier: 'legend', color: '#fbbf24', fromDismantle: 'A/S+' },
  kingSoulCore: { key: 'kingSoulCore', name: 'แกนวิญญาณราชันย์', tier: 'mythic', color: '#facc15' },
};

export const MERIDIAN_PATH_A_NODES = [
  {
    node: 1,
    name: 'ชีพจรโลหิต',
    effectShort: 'HP +25%, DEF +15%',
    effectDesc: 'HP +25%, DEF +15%',
    resourceKey: 'soulShard',
    resourceQty: 10,
    soulCost: 40,
    bonuses: { hpPct: 25, defPct: 15 },
  },
  {
    node: 2,
    name: 'ชีพจรฝีก้าว',
    effectShort: 'SPD +15, Dodge +8%',
    effectDesc: 'SPD +15, Dodge +8%',
    resourceKey: 'windSpiritPowder',
    resourceQty: 8,
    soulCost: 80,
    bonuses: { spdFlat: 15, dodgePct: 8 },
  },
  {
    node: 3,
    name: 'ชีพจรคลังวิญญาณ',
    effectShort: 'Max SP +40%, SP Regen +10/turn',
    effectDesc: 'Max SP +40%, SP Regen +10/turn',
    resourceKey: 'hollowWhiteShard',
    resourceQty: 6,
    soulCost: 150,
    bonuses: { maxSpPct: 40, spRegenFlat: 10 },
  },
  {
    node: 4,
    name: 'ชีพจรอักขระ',
    effectShort: 'ช่องคัมภีร์วิถีมาร #2 · ลด SP สกิล -20%',
    effectDesc: 'ปลดล็อกช่องคัมภีร์วิถีมารช่องที่ 2, ลดการใช้ SP ของสกิล -20%',
    resourceKey: 'tatteredScripture',
    resourceQty: 5,
    soulCost: 250,
    bonuses: { kidoSlotBonus: 1, spCostReductionPct: 20 },
  },
  {
    node: 5,
    name: 'ชีพจรพันธนาการ',
    effectShort: 'Status Hit +35%, Kido ATK +25%',
    effectDesc: 'Status Hit +35%, ความแรงวิถีมาร (Kido ATK) +25%',
    resourceKey: 'hollowCore',
    resourceQty: 4,
    soulCost: 400,
    bonuses: { statusHitPct: 35, kidoAtkPct: 25 },
  },
  {
    node: 6,
    name: 'ชีพจรตัดคำร่าย',
    effectShort: 'ร่ายวิถีมารกลางทันที + ช่องคัมภีร์ #3 (Rank C)',
    effectDesc: 'ร่ายวิถีมารระดับกลางได้ทันที + ปลดล็อกช่องคัมภีร์ช่องที่ 3 (เฉพาะ Rank C)',
    resourceKey: 'soulInk',
    resourceQty: 2,
    soulCost: 650,
    bonuses: { midKidoInstant: true, kidoSlot3ForRankC: true },
  },
  {
    node: 7,
    name: 'แก่นวิญญาณวิถีมารสมบูรณ์',
    effectShort: 'สเตตัสเทียบ Rank S + มหาคำร่ายต้องห้าม (300% ทะลุเกราะ 100%)',
    effectDesc: 'ดันสเตตัสพื้นฐานเทียบเท่า Rank S (0 จุด) + ปลดล็อกท่าไม้ตาย "มหาคำร่ายต้องห้าม (Forbidden Full Chant)" ชาร์จ 1 เทิร์น ดาเมจเวท 300% ทะลุเกราะ 100%',
    resourceKey: 'bossSoulCore',
    resourceQty: 2,
    soulCost: 1200,
    bonuses: { rankEqualizedToS: true, forbiddenFullChant: true },
  },
];

export const MERIDIAN_PATH_B_NODES = [
  {
    node: 1,
    name: 'ชีพจรคมดาบ',
    effectShort: 'ATK +15%, Crit Rate +8%',
    effectDesc: 'ATK +15%, Crit Rate +8%',
    resourceKey: 'highReishiOre',
    resourceQty: 8,
    soulCost: 150,
    bonuses: { atkPct: 15, critRatePct: 8 },
  },
  {
    node: 2,
    name: 'ชีพจรก้าวพริบตา',
    effectShort: 'SPD +12, เจาะเกราะกายภาพ +12%',
    effectDesc: 'SPD +12, เจาะเกราะกายภาพ +12%',
    resourceKey: 'highWindPowder',
    resourceQty: 8,
    soulCost: 300,
    bonuses: { spdFlat: 12, armorPiercePct: 12 },
  },
  {
    node: 3,
    name: 'ชีพจรแรงดันวิญญาณ',
    effectShort: 'Max SP +30%, ความแรงธาตุดาบ +20%',
    effectDesc: 'Max SP +30%, ความแรงธาตุประจำดาบ +20%',
    resourceKey: 'hollowCore',
    resourceQty: 5,
    soulCost: 600,
    bonuses: { maxSpPct: 30, elementDmgPct: 20 },
  },
  {
    node: 4,
    name: 'ชีพจรชิไค',
    effectShort: 'ลดคูลดาวน์ชิไค 1 เทิร์น + เก็บเกจบังไค +15%',
    effectDesc: 'ลดคูลดาวน์สกิลชิไค 1 เทิร์น + เพิ่มอัตราเก็บเกจบังไค +15%',
    resourceKey: 'swordFragment',
    resourceQty: 5,
    soulCost: 1000,
    bonuses: { shikaiCdReduction: 1, bankaiGainBonusPct: 15 },
  },
  {
    node: 5,
    name: 'ชีพจรหลอมรวม',
    effectShort: 'ATK +25%, Crit Damage +35%',
    effectDesc: 'ATK +25%, Crit Damage +35%',
    resourceKey: 'bossSoulCore',
    resourceQty: 2,
    soulCost: 1800,
    bonuses: { atkPct: 25, critDamagePct: 35 },
  },
  {
    node: 6,
    name: 'ชีพจรปลดปล่อยฉับพลัน',
    effectShort: 'เริ่มต่อสู้พร้อมเกจบังไค 50% ทันที',
    effectDesc: 'เริ่มต่อสู้พร้อมเกจบังไค 50% ทันที',
    resourceKey: 'highSoulInk',
    resourceQty: 2,
    soulCost: 3000,
    bonuses: { startBankaiGauge: 50 },
  },
  {
    node: 7,
    name: 'แก่นวิญญาณบังไคขั้นสมบูรณ์ (True Bankai)',
    effectShort: 'บังไค 4 เทิร์น + ท่าไม้ตายบังไคขั้นที่ 2',
    effectDesc: 'ขยายระยะเวลาคงสภาพบังไค +1 เทิร์น (3 → 4 เทิร์น) + ปลดล็อกท่าไม้ตายขั้นที่ 2 ของบังไค',
    resourceKey: 'kingSoulCore',
    resourceQty: 2,
    soulCost: 5000,
    bonuses: { bankaiDurationBonus: 1, trueBankaiTier2: true },
  },
];

export function getMeridianPathForUnit(unit = {}) {
  const r = String(unit?.rarity || 'C').toUpperCase();
  return r === 'C' || r === 'B' ? 'A' : 'B';
}

export function getMeridianPathTitle(path = 'A') {
  return path === 'A'
    ? 'สาย A: สายปรมาจารย์วิถีมาร (Rank C–B)'
    : 'สาย B: สายปลดปล่อยบังไค (Rank A–UR)';
}

export function getMeridianNodesForUnit(unit = {}) {
  const path = getMeridianPathForUnit(unit);
  const currentLevel = Math.max(0, Math.min(7, Math.floor(Number(unit?.meridianLevel ?? unit?.meridianNodes ?? 0) || 0)));
  const templateList = path === 'A' ? MERIDIAN_PATH_A_NODES : MERIDIAN_PATH_B_NODES;
  return templateList.map((nodeDef) => ({
    ...nodeDef,
    path,
    resourceMeta: MERIDIAN_RESOURCE_META[nodeDef.resourceKey] || {
      key: nodeDef.resourceKey,
      name: nodeDef.resourceKey,
      tier: 'common',
      color: '#cbd5e1',
    },
    unlocked: currentLevel >= nodeDef.node,
    isNext: currentLevel + 1 === nodeDef.node,
  }));
}

export function getUnitMeridianStats(unit = {}) {
  const path = getMeridianPathForUnit(unit);
  const level = Math.max(0, Math.min(7, Math.floor(Number(unit?.meridianLevel ?? unit?.meridianNodes ?? 0) || 0)));
  const nodes = getMeridianNodesForUnit(unit);
  const unlockedNodes = nodes.filter((n) => n.unlocked);

  let hpPct = 0;
  let defPct = 0;
  let atkPct = 0;
  let spdFlat = 0;
  let dodgePct = 0;
  let maxSpPct = 0;
  let spRegenFlat = 0;
  let kidoSlots = 1;
  let spCostReductionPct = 0;
  let statusHitPct = 0;
  let kidoAtkPct = 0;
  let midKidoInstant = false;
  let forbiddenFullChant = false;
  let rankEqualizedToS = false;
  let critRatePct = 0;
  let critDamagePct = 0;
  let armorPiercePct = 0;
  let elementDmgPct = 0;
  let shikaiCdReduction = 0;
  let bankaiGainBonusPct = 0;
  let startBankaiGauge = 0;
  let bankaiDurationBonus = 0;
  let trueBankaiTier2 = false;

  for (const n of unlockedNodes) {
    const b = n.bonuses || {};
    if (b.hpPct) hpPct += b.hpPct;
    if (b.defPct) defPct += b.defPct;
    if (b.atkPct) atkPct += b.atkPct;
    if (b.spdFlat) spdFlat += b.spdFlat;
    if (b.dodgePct) dodgePct += b.dodgePct;
    if (b.maxSpPct) maxSpPct += b.maxSpPct;
    if (b.spRegenFlat) spRegenFlat += b.spRegenFlat;
    if (b.kidoSlotBonus) kidoSlots += b.kidoSlotBonus;
    if (b.kidoSlot3ForRankC && String(unit?.rarity || 'C').toUpperCase() === 'C') {
      kidoSlots = Math.max(kidoSlots, 3);
    }
    if (b.spCostReductionPct) spCostReductionPct += b.spCostReductionPct;
    if (b.statusHitPct) statusHitPct += b.statusHitPct;
    if (b.kidoAtkPct) kidoAtkPct += b.kidoAtkPct;
    if (b.midKidoInstant) midKidoInstant = true;
    if (b.forbiddenFullChant) forbiddenFullChant = true;
    if (b.rankEqualizedToS) rankEqualizedToS = true;
    if (b.critRatePct) critRatePct += b.critRatePct;
    if (b.critDamagePct) critDamagePct += b.critDamagePct;
    if (b.armorPiercePct) armorPiercePct += b.armorPiercePct;
    if (b.elementDmgPct) elementDmgPct += b.elementDmgPct;
    if (b.shikaiCdReduction) shikaiCdReduction += b.shikaiCdReduction;
    if (b.bankaiGainBonusPct) bankaiGainBonusPct += b.bankaiGainBonusPct;
    if (b.startBankaiGauge) startBankaiGauge = Math.max(startBankaiGauge, b.startBankaiGauge);
    if (b.bankaiDurationBonus) bankaiDurationBonus += b.bankaiDurationBonus;
    if (b.trueBankaiTier2) trueBankaiTier2 = true;
  }

  return {
    path,
    pathTitle: getMeridianPathTitle(path),
    level,
    maxLevel: 7,
    nodes,
    nextNode: nodes.find((n) => n.isNext) || null,
    hpPct,
    defPct,
    atkPct,
    spdFlat,
    dodgePct,
    maxSpPct,
    spRegenFlat,
    kidoSlots,
    spCostReductionPct,
    statusHitPct,
    kidoAtkPct,
    midKidoInstant,
    forbiddenFullChant,
    rankEqualizedToS,
    critRatePct,
    critDamagePct,
    armorPiercePct,
    elementDmgPct,
    shikaiCdReduction,
    bankaiGainBonusPct,
    startBankaiGauge,
    bankaiDurationTurns: 3 + bankaiDurationBonus,
    trueBankaiTier2,
  };
}

export function getUnitDisplayStats(unit = {}) {
  const enriched = enrichUnitStats(unit);
  const meridian = getUnitMeridianStats(enriched);
  const rankSBaselineAtk = 78;
  const rawBaseAtk = enriched.atk || enriched.baseAtk || 28;
  const baseAtk = meridian.rankEqualizedToS ? Math.max(rawBaseAtk, rankSBaselineAtk) : rawBaseAtk;
  const baseHp = meridian.rankEqualizedToS ? Math.max(185, Math.round(100 + (enriched.level || 1) * 14)) : Math.round(100 + (enriched.level || 1) * 8);
  const baseDef = meridian.rankEqualizedToS ? Math.max(36, 18 + (enriched.level || 1) * 2) : Math.round(16 + (enriched.level || 1) * 1.4);
  const baseSpd = meridian.rankEqualizedToS ? Math.max(122, enriched.speed || 110) : enriched.speed || 110;
  const baseSp = 100;

  return {
    hp: Math.round(baseHp * (1 + meridian.hpPct / 100)),
    atk: Math.round(baseAtk * (1 + meridian.atkPct / 100)),
    def: Math.round(baseDef * (1 + meridian.defPct / 100)),
    spd: Math.round(baseSpd + meridian.spdFlat),
    maxSp: Math.round(baseSp * (1 + meridian.maxSpPct / 100)),
    spRegen: 10 + meridian.spRegenFlat,
    critRate: 12 + meridian.critRatePct,
    critDamage: 155 + meridian.critDamagePct,
    dodge: meridian.dodgePct,
    kidoSlots: meridian.kidoSlots,
    meridian,
  };
}

export function unlockNextMeridianNode(unit, resources = {}, userSoulBalance = 0) {
  const enriched = enrichUnitStats(unit);
  const stats = getUnitMeridianStats(enriched);
  const nextNode = stats.nextNode;

  if (!nextNode) {
    return { success: false, error: 'เปิดจุดชีพจรวิญญาณครบทั้ง 7 จุดแล้ว' };
  }

  const haveQty = Math.max(0, Math.floor(Number(resources?.[nextNode.resourceKey]) || 0));
  if (haveQty < nextNode.resourceQty) {
    return {
      success: false,
      error: `วัตถุดิบ "${nextNode.resourceMeta.name}" ไม่พอ (ต้องการ ${nextNode.resourceQty} มี ${haveQty})`,
    };
  }

  if (userSoulBalance < nextNode.soulCost) {
    return {
      success: false,
      error: `เหรียญ $SOUL ไม่เพียงพอ (ต้องการ ${nextNode.soulCost.toLocaleString()} $SOUL)`,
    };
  }

  const nextLevel = nextNode.node;
  const updatedUnit = {
    ...enriched,
    meridianLevel: nextLevel,
    meridianNodes: nextLevel,
  };

  return {
    success: true,
    updatedUnit,
    unlockedNode: nextNode,
    consumedResourceKey: nextNode.resourceKey,
    consumedResourceQty: nextNode.resourceQty,
    soulCost: nextNode.soulCost,
    remainingSoul: userSoulBalance - nextNode.soulCost,
    nextMeridianStats: getUnitMeridianStats(updatedUnit),
  };
}

export function getDuplicateInkYield(unit = {}) {
  const r = String(unit?.rarity || 'C').toUpperCase();
  if (r === 'C' || r === 'B') {
    return {
      resourceKey: 'soulInk',
      label: 'หมึกวิญญาณ',
      amount: r === 'B' ? 2 : 1,
    };
  }
  return {
    resourceKey: 'highSoulInk',
    label: 'หมึกวิญญาณระดับสูง',
    amount: r === 'SS' || r === 'UR' ? 2 : 1,
  };
}
