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
  const basePower = getTotalPower ? getTotalPower(u) : u.baseAtk || 20;
  let multiplier = 1;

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

/**
 * คำนวณโอกาสตีบวกดาบฟันวิญญาณและผลลัพธ์ (รองรับยันต์กันแตก)
 */
export function getBlacksmithUpgradeRates(upgradeLv = 1) {
  const successRate = Math.max(0.32, Math.min(0.95, 1.0 - upgradeLv * 0.06));
  const costSoul = 25 + upgradeLv * 12;
  const costOre = 3 + upgradeLv * 2;
  return { successRate, costSoul, costOre };
}

export function resolveBlacksmithUpgrade(weapon, useProtectionScroll = false) {
  const ew = enrichWeaponStats(weapon);
  const { successRate } = getBlacksmithUpgradeRates(ew.upgradeLv);
  const roll = Math.random();
  const success = roll <= successRate;

  if (success) {
    const nextLv = ew.upgradeLv + 1;
    const gainAtk = Math.max(8, Math.round(ew.bonusAtk * 0.22));
    return {
      success: true,
      protected: false,
      weapon: {
        ...ew,
        upgradeLv: nextLv,
        bonusAtk: ew.bonusAtk + gainAtk,
      },
      gainAtk,
      successRate,
    };
  }

  if (useProtectionScroll) {
    return {
      success: false,
      protected: true,
      weapon: ew,
      gainAtk: 0,
      successRate,
    };
  }

  const droppedLv = Math.max(1, ew.upgradeLv - 1);
  const atkLoss = ew.upgradeLv > 1 ? Math.max(5, Math.round(ew.bonusAtk * 0.1)) : 0;
  return {
    success: false,
    protected: false,
    weapon: {
      ...ew,
      upgradeLv: droppedLv,
      bonusAtk: Math.max(10, ew.bonusAtk - atkLoss),
    },
    gainAtk: -atkLoss,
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
