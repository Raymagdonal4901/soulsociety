// Turn-Based Tactical Combat Engine (5-Slot Side-Scrolling, Target Selection, Action Bar & Shunpo Timeline, Reiatsu Clash/Overdrive, Shikai/Bankai, Hollowfication/Berserk, Destructible Terrain)

import { ARRANCAR_POOL } from '../data/arrancars';
import { CHARACTER_POOL } from '../data/characters';
import {
  CB_SUPPORT_ROLES,
  RARITY_STARS,
  SCORCHED_TERRAIN,
  ZONE1_BOSS,
  ZONE1_ENEMY_POOL,
  ZONE2_BOSS,
  ZONE2_ENEMY_POOL,
  ZONE3_BOSS,
  ZONE3_ENEMY_POOL,
  ZONE_TERRAINS,
} from '../data/combatSchema';
import {
  enrichMaskStats,
  enrichUnitStats,
  enrichWeaponStats,
  MASK_PASSIVE_TRAITS,
  rollMaskTrait,
  rollWeaponElement,
  rollWeaponSubstats,
  ZANPAKUTO_ELEMENTS,
} from '../data/economySchema';
import { MASK_POOL } from '../data/masks';
import { REAPER_POOL } from '../data/reapers';
import { ARRANCAR_WEAPON_POOL, resolveWeaponDisplay, WEAPON_POOL } from '../data/weapons';
import { getZoneSelectionConfig } from '../data/zoneSelectionConfig';
import { getElementMeta, getUnitMeridianStats } from './gameEconomy';

const ELEMENT_CYCLE = ['fire', 'ice', 'lightning', 'shadow'];

function inferUnitElement(unit, weapon) {
  if (weapon?.element) return weapon.element;
  const color = (weapon?.effectColor || unit?.auraColor || '').toLowerCase();
  if (color.includes('ef4444') || color.includes('f97316') || color.includes('fb923c')) return 'fire';
  if (color.includes('38bdf8') || color.includes('0ea5e9') || color.includes('22d3ee')) return 'ice';
  if (color.includes('facc15') || color.includes('eab308') || color.includes('f59e0b')) return 'lightning';
  if (color.includes('a855f7') || color.includes('8b5cf6') || color.includes('ec4899')) return 'shadow';
  const idx = Math.abs(Number(unit?.templateId || unit?.id || 0)) % ELEMENT_CYCLE.length;
  return ELEMENT_CYCLE[idx];
}

function inferRoleLabel(unit) {
  if (unit.rarity === 'C') return 'สายซัพพอร์ต/ลบบัฟ';
  if (unit.rarity === 'B') return 'สายความเร็วชุนโป';
  if (unit.faction === 'arrancar') return 'สายโจมตีเซโร่';
  if (unit.rarity === 'S' || unit.rarity === 'SS' || unit.rarity === 'UR') return 'สายจอมทัพ';
  return 'สายดาบวิญญาณ';
}

/**
 * สร้างทีมจำลอง 5 ตัวละคร (ผสมยมทูต + หัวหน้าหน่วย + อารันคาร์) พร้อมใช้งานทันที
 */
export function createDemoFiveUnitSquad() {
  const cap1 = CHARACTER_POOL.find((c) => c.id === 11) || CHARACTER_POOL[0]; // Enkaku Genji (S)
  const cap2 = CHARACTER_POOL.find((c) => c.id === 1) || CHARACTER_POOL[1]; // Ryuuzaki Raiga (A)
  const reap1 = REAPER_POOL.find((r) => r.id === 7) || REAPER_POOL[0]; // Gouen Kaen (B)
  const arr1 = ARRANCAR_POOL.find((a) => a.id === 1) || ARRANCAR_POOL[0]; // Vesper Caelum (UR)
  const arr2 = ARRANCAR_POOL.find((a) => a.id === 7) || ARRANCAR_POOL[6]; // Pantera Azul (UR)

  const wpn1 = WEAPON_POOL.find((w) => w.signatureOwnerId === 11) || WEAPON_POOL[10];
  const wpn2 = WEAPON_POOL.find((w) => w.signatureOwnerId === 1) || WEAPON_POOL[0];
  const wpn3 = WEAPON_POOL.find((w) => w.id === 3) || WEAPON_POOL[2];
  const wpnArr1 = ARRANCAR_WEAPON_POOL.find((w) => w.signatureOwnerId === 1) || ARRANCAR_WEAPON_POOL[0];
  const wpnArr2 = ARRANCAR_WEAPON_POOL.find((w) => w.signatureOwnerId === 7) || ARRANCAR_WEAPON_POOL[6];
  const vizardMask = MASK_POOL.find((m) => m.id === 19) || MASK_POOL[10];

  return [
    {
      ...cap1,
      id: 'demo_unit_1',
      templateId: cap1.id,
      faction: 'captain',
      level: 32,
      exp: 0,
      baseAtk: 85,
      hp: 100,
      stamina: 100,
      speed: 118,
      bankaiLv: 3,
      equippedWeapon: {
        ...wpn1,
        id: 'demo_wpn_1',
        templateId: wpn1.id,
        stage: 2,
        upgradeLv: 4,
        durability: 100,
        element: 'fire',
        substats: [{ type: 'bossDmg', label: 'ดาเมจบอส +%', value: 18 }],
      },
      equippedMask: null,
    },
    {
      ...arr1,
      id: 'demo_unit_2',
      templateId: arr1.id,
      faction: 'arrancar',
      level: 35,
      exp: 0,
      baseAtk: 130,
      releaseStage: 1,
      hp: 100,
      stamina: 100,
      speed: 132,
      bankaiLv: 4,
      equippedWeapon: {
        ...wpnArr1,
        id: 'demo_wpn_2',
        templateId: wpnArr1.id,
        stage: 2,
        upgradeLv: 5,
        durability: 100,
        element: 'shadow',
        substats: [{ type: 'critRate', label: 'คริติคอล +%', value: 14 }],
      },
      equippedMask: null,
    },
    {
      ...cap2,
      id: 'demo_unit_3',
      templateId: cap2.id,
      faction: 'captain',
      level: 28,
      exp: 0,
      baseAtk: 56,
      hp: 100,
      stamina: 100,
      speed: 114,
      bankaiLv: 2,
      equippedWeapon: {
        ...wpn2,
        id: 'demo_wpn_3',
        templateId: wpn2.id,
        stage: 2,
        upgradeLv: 3,
        durability: 100,
        element: 'lightning',
        substats: [{ type: 'critRate', label: 'คริติคอล +%', value: 10 }],
      },
      equippedMask: {
        ...vizardMask,
        id: 'demo_mask_1',
        durability: 100,
        trait: MASK_PASSIVE_TRAITS[0],
      },
    },
    {
      ...arr2,
      id: 'demo_unit_4',
      templateId: arr2.id,
      faction: 'arrancar',
      level: 34,
      exp: 0,
      baseAtk: 130,
      releaseStage: 1,
      hp: 100,
      stamina: 100,
      speed: 126,
      bankaiLv: 3,
      equippedWeapon: {
        ...wpnArr2,
        id: 'demo_wpn_4',
        templateId: wpnArr2.id,
        stage: 2,
        upgradeLv: 4,
        durability: 100,
        element: 'ice',
        substats: [{ type: 'bossDmg', label: 'ดาเมจบอส +%', value: 16 }],
      },
      equippedMask: null,
    },
    {
      ...reap1,
      id: 'demo_unit_5',
      templateId: reap1.id,
      faction: 'reaper',
      level: 24,
      exp: 0,
      baseAtk: 28,
      hp: 100,
      stamina: 100,
      speed: 128,
      bankaiLv: 1,
      equippedWeapon: {
        ...wpn3,
        id: 'demo_wpn_5',
        templateId: wpn3.id,
        stage: 1,
        upgradeLv: 2,
        durability: 100,
        element: 'fire',
        substats: [{ type: 'expBoost', label: 'โบนัส EXP +%', value: 12 }],
      },
      equippedMask: null,
    },
  ];
}

/**
 * คำนวณความเร็วสุทธิ (Speed) สำหรับจัดลำดับ Action Bar & Shunpo Timeline
 */
export function getEffectiveActorSpeed(actor, terrain) {
  if (!actor) return 100;
  let spd = actor.speed || 100;
  if (actor.isEnemy) {
    if (actor.hasteTurns > 0) spd += 15;
    if (actor.slowTurns > 0) spd = Math.max(50, spd - 22);
    return Math.max(40, Math.round(spd));
  }
  if (actor.bankaiTurnsLeft > 0) spd = Math.round(spd * 1.4);
  if (actor.isMasked) spd += 14;
  if (actor.hasteTurns > 0) spd += 18;
  if (actor.isBerserk) spd += 16;
  if (terrain?.id === 'spirit_forest' && !terrain.destroyed) spd = Math.round(spd * 1.06);
  return Math.max(50, Math.round(spd));
}

export function isBankaiEligibleRank(rank) {
  return ['A', 'S', 'SS', 'UR'].includes(rank);
}

// 1. เริ่มฉากต่อสู้: เช็คโบนัสจุดชีพจรที่ 6 ของสายบังไค
export function initializeBattleUnit(unit) {
  const rank = unit?.rank || unit?.rarity || 'C';
  const unlockedNodes = unit?.unlockedNodes ?? unit?.meridianLevel ?? 0;
  const isHighRank = isBankaiEligibleRank(rank);
  const initialGauge = isHighRank && unlockedNodes >= 6 ? 50 : 0;

  return {
    ...unit,
    rank,
    unlockedNodes,
    bankaiGauge: initialGauge,
    rage: initialGauge,
    isBankaiActive: false,
    bankaiTurnsLeft: 0,
    isChantingFullKido: false,
    chantTurnsRemaining: 0,
    chantingTurns: 0,
  };
}

// 2. สะสมเกจบังไคระหว่างต่อสู้ (เฉพาะ Rank A, S, SS, UR และต้องไม่อยู่ระหว่างปลดปล่อยบังไค)
export function gainBankaiGauge(unit, action) {
  const rank = unit?.rank || unit?.rarity || 'C';
  if (!isBankaiEligibleRank(rank) || unit?.isBankaiActive || (unit?.bankaiTurnsLeft || 0) > 0) {
    return unit;
  }

  const baseGainMap = {
    BASIC_ATTACK: 25,
    SHIKAI_SKILL: 35,
    TAKE_DAMAGE: 15,
  };
  const baseGain = typeof action === 'number' ? action : (baseGainMap[action] ?? 0);
  if (baseGain <= 0) return unit;

  const unlockedNodes = unit?.unlockedNodes ?? unit?.meridianLevel ?? 0;
  const multiplier = unlockedNodes >= 4 || (unit?.bankaiGainBonusPct || 0) > 0 ? 1.15 : 1.0;
  const gained = Math.round(baseGain * multiplier);
  const nextVal = Math.min(100, (unit?.bankaiGauge ?? unit?.rage ?? 0) + gained);

  return {
    ...unit,
    bankaiGauge: nextVal,
    rage: nextVal,
  };
}

// 3. กดปลดปล่อยสวัสดิกะ (Activate Bankai)
export function activateBankai(unit) {
  const rank = unit?.rank || unit?.rarity || 'C';
  if (!isBankaiEligibleRank(rank)) {
    return { success: false, error: 'ตัวละครระดับนี้ไม่สามารถใช้บังไคได้' };
  }
  if (unit?.isBankaiActive || (unit?.bankaiTurnsLeft || 0) > 0) {
    return { success: false, error: 'กำลังปลดปล่อยสวัสดิกะอยู่แล้ว' };
  }
  const currentGauge = unit?.bankaiGauge ?? unit?.rage ?? 0;
  if (currentGauge < 100) {
    return { success: false, error: 'เกจบังไคยังไม่เต็ม 100%' };
  }

  const unlockedNodes = unit?.unlockedNodes ?? unit?.meridianLevel ?? 0;
  const duration = unlockedNodes >= 7 || (unit?.bankaiDurationTurns || 3) >= 4 ? 4 : 3;

  return {
    success: true,
    updatedUnit: {
      ...unit,
      bankaiGauge: 0,
      rage: 0,
      isBankaiActive: true,
      bankaiTurnsLeft: duration,
    },
    message: `${unit.name} ปลดปล่อยสวัสดิกะ! พลังวิญญาณเพิ่มขึ้น 40% เป็นเวลา ${duration} เทิร์น`,
  };
}

// 4. กดเริ่มร่าย "มหาคำร่ายต้องห้าม" (สำหรับ Rank C / B ที่เปิดจุดที่ 7 แล้ว)
export function startForbiddenFullChant(unit) {
  const rank = unit?.rank || unit?.rarity || 'C';
  const unlockedNodes = unit?.unlockedNodes ?? unit?.meridianLevel ?? 0;
  if (!['C', 'B'].includes(rank) || unlockedNodes < 7) {
    return { success: false, error: 'ต้องเปิดจุดชีพจรที่ 7 (แก่นวิญญาณวิถีมารสมบูรณ์) ก่อน' };
  }

  return {
    success: true,
    updatedUnit: {
      ...unit,
      isChantingFullKido: true,
      chantTurnsRemaining: 1,
      chantingTurns: 1,
      chantSkillName: 'มหาคำร่ายต้องห้าม',
    },
    message: `${unit.name} เริ่มร่ายมหาคำร่ายต้องห้าม! (เทิร์นถัดไปจะยิงเวท 300% ทะลุเกราะ 100%)`,
  };
}

function gainActorBankaiGauge(actor, baseGain) {
  if (baseGain === 25) return gainBankaiGauge(actor, 'BASIC_ATTACK');
  if (baseGain === 35) return gainBankaiGauge(actor, 'SHIKAI_SKILL');
  if (baseGain === 15) return gainBankaiGauge(actor, 'TAKE_DAMAGE');
  return gainBankaiGauge(actor, baseGain);
}

export function getEffectiveSkillSpCost(actor, baseSpCost = 30) {
  const red = Math.min(0.6, (actor?.spCostReductionPct || 0) / 100);
  return Math.max(8, Math.round(baseSpCost * (1 - red)));
}

/**
 * ชุดสกิลประจำตัวละครตาม Shikai / Bankai / วิถีมาร และท่าไม้ตายขั้นที่ 2 / มหาคำร่ายต้องห้าม
 */
export function getUnitSkillKit(unit) {
  const inBankai = (unit?.bankaiTurnsLeft || 0) > 0;
  const wpn = unit?.equippedWeapon ? resolveWeaponDisplay(unit.equippedWeapon) : null;
  const wpnSkill = unit?.equippedWeapon?.skillName || 'ก้าวพริบตาฟันวิญญาณ';
  const isPathA = unit?.meridianPath === 'A';

  let specialName = wpn ? wpnSkill : isPathA ? 'วิถีทำลาย: เปลวเพลิงสีชาด' : 'ดาบวิญญาณทะลวง';
  let specialDesc = 'โจมตีเป้าหมาย 185% ATK • เกจบังไค +35%';
  let specialTag = isPathA ? 'KIDO' : 'BURST';

  if (unit.rarity === 'C' && !inBankai) {
    specialName = unit.midKidoInstant
      ? `${CB_SUPPORT_ROLES.C.name} (ร่ายทันที)`
      : CB_SUPPORT_ROLES.C.name;
    specialDesc = CB_SUPPORT_ROLES.C.desc;
    specialTag = 'DISPEL';
  } else if (unit.rarity === 'B' && !inBankai) {
    specialName = unit.midKidoInstant
      ? `${CB_SUPPORT_ROLES.B.name} (ร่ายทันที)`
      : CB_SUPPORT_ROLES.B.name;
    specialDesc = CB_SUPPORT_ROLES.B.desc;
    specialTag = 'HASTE';
  } else if (inBankai) {
    specialName =
      unit.faction === 'arrancar'
        ? `เซกุนด้า: ${unit.resurreccionName || wpnSkill}`
        : `บังไค: ${wpnSkill} (ขั้นปลดปล่อย)`;
    specialDesc = 'โจมตีหมู่ทะลุเกราะ 280% ATK + ฟื้นฟูทีม 10% HP';
    specialTag = 'BANKAI_SKILL';
  }

  const isTrueBankaiUlt = inBankai && Boolean(unit?.trueBankaiTier2);
  const isForbiddenChant = Boolean(unit?.forbiddenFullChant);

  const ultName = isTrueBankaiUlt
    ? `บังไคขั้นที่ 2: สังหารนิรันดร์ • ${wpnSkill}`
    : isForbiddenChant
      ? 'มหาคำร่ายต้องห้าม (Forbidden Full Chant)'
      : unit.faction === 'arrancar'
        ? `กรัน เรย์ เซโร่ • ${unit.name}`
        : `ปลดปล่อยพิฆาต • ${wpnSkill}`;

  const ultDesc = isTrueBankaiUlt
    ? 'ท่าไม้ตายบังไคขั้นที่ 2: ฟาดฟันหมู่ 450% ATK ทะลุเกราะ 55% + กดเทิร์นศัตรู'
    : isForbiddenChant
      ? 'ชาร์จคำร่ายเต็มบท 1 เทิร์น หากไม่ถูกขัดจังหวะจะปลดปล่อยดาเมจเวท 300% ทะลุเกราะ 100%!'
      : unit.rarity === 'SS' || unit.rarity === 'UR'
        ? 'ปะทะพลังหมู่ 380% ATK ชิงเทิร์น + ทำลายสนามรบเป็นทะเลเพลิง!'
        : 'ปะทะพลังหมู่ 340% ATK ชิงเทิร์นศัตรู (-48% Action Bar)';

  return {
    basic: {
      id: 'basic',
      name: inBankai ? 'ฟันคลื่นบังไค' : 'โจมตีธรรมดา',
      desc: 'สร้างความเสียหาย 105% ATK • เกจบังไค +25% · SP +15',
    },
    skill: {
      id: 'skill',
      name: specialName,
      desc: specialDesc,
      tag: specialTag,
      spCost: getEffectiveSkillSpCost(unit, inBankai ? 32 : 24),
    },
    parry: {
      id: 'parry',
      name: 'ตั้งท่า Counter / Parry',
      desc: 'ลดดาเมจ 80% + สวนกลับ 175% และขัดจังหวะท่าชาร์จบอส · SP +10',
    },
    ultimate: {
      id: 'ultimate',
      name: ultName,
      desc: ultDesc,
      isForbiddenChant,
      isTrueBankaiUlt,
      spCost: getEffectiveSkillSpCost(unit, isForbiddenChant ? 35 : 40),
    },
  };
}

function getLivingEnemies(state) {
  return (state.enemies || []).filter((e) => e.hp > 0);
}

function getPrimaryBoss(enemies = []) {
  return enemies.find((e) => e.isBoss) || enemies[0];
}

function resolveTargetEnemy(enemies, targetUid) {
  const living = enemies.filter((e) => e.hp > 0);
  if (living.length === 0) return null;
  if (targetUid) {
    const exact = living.find((e) => e.uid === targetUid);
    if (exact) return exact;
  }
  return living[0];
}

function buildHollowWave(
  encounterType,
  zoneStage,
  raidBoss,
  dungeonConfig,
  subStage = 1,
  usedZone1Ids = [],
  forceZoneBoss = false
) {
  if (encounterType === 'raid' && raidBoss) {
    const boss = {
      uid: `enemy_${raidBoss.id}`,
      name: raidBoss.name,
      level: raidBoss.level,
      image: raidBoss.image || '/monsters/boss_06.png',
      isEnemy: true,
      isBoss: true,
      element: 'shadow',
      weakElement: 'fire',
      hp: Math.max(1200, raidBoss.currentHp ?? raidBoss.maxHp),
      maxHp: raidBoss.maxHp,
      atk: Math.round(52 + raidBoss.level * 2.5),
      def: Math.round(18 + raidBoss.level * 0.75),
      speed: raidBoss.speed || 105,
      atb: 380,
      chargeTurnsLeft: 0,
      chargingSkill: null,
      buffs: [{ id: 'reiatsu_armor', name: 'เกราะวิญญาณบอส (+25% ATK)', atkPct: 0.25 }],
      defDownTurns: 0,
      stunTurns: 0,
    };
    const makeGuard = (idx, name, img, el, weak, hpRatio, spd) => ({
      uid: `enemy_raid_guard_${idx}`,
      name,
      level: Math.max(10, raidBoss.level - 3 - idx),
      image: img,
      isEnemy: true,
      isBoss: false,
      element: el,
      weakElement: weak,
      hp: Math.round(boss.maxHp * hpRatio),
      maxHp: Math.round(boss.maxHp * hpRatio),
      atk: Math.round(boss.atk * 0.56),
      def: Math.round(boss.def * 0.6),
      speed: spd,
      atb: 200 + idx * 35,
      chargeTurnsLeft: 0,
      chargingSkill: null,
      buffs: [],
      defDownTurns: 0,
      stunTurns: 0,
    });
    return [
      makeGuard(1, 'กิลเลียนแนวหน้า', '/monsters/monster_24.png', 'ice', 'lightning', 0.14, 98),
      makeGuard(2, 'ฮอลโลว์เขี้ยวโลหิต', '/monsters/monster_31.png', 'fire', 'ice', 0.13, 102),
      makeGuard(3, 'อสูรเงาทมิฬ', '/monsters/monster_36.png', 'shadow', 'fire', 0.12, 95),
      makeGuard(4, 'ฮอลโลว์หุ้มเกราะ', '/monsters/monster_41.png', 'lightning', 'shadow', 0.13, 90),
      boss,
    ];
  }

  if (encounterType === 'dungeon') {
    const cfg = dungeonConfig || {};
    const boss = {
      uid: 'enemy_hell_warden',
      name: cfg.bossName || 'ราชาอเวจีฮูเอโกมุนโด้',
      level: 65,
      image: '/monsters/boss_10.png',
      isEnemy: true,
      isBoss: true,
      element: 'fire',
      weakElement: 'ice',
      hp: 6200,
      maxHp: 6200,
      atk: 144,
      def: 34,
      speed: 118,
      atb: 400,
      chargeTurnsLeft: 0,
      chargingSkill: null,
      buffs: [{ id: 'hollow_frenzy', name: 'โทสะประตูนรก (+30% ATK)', atkPct: 0.3 }],
      defDownTurns: 0,
      stunTurns: 0,
    };
    const makeHellGuard = (idx, name, img, el, weak, hpVal, spd) => ({
      uid: `enemy_hell_guard_${idx}`,
      name,
      level: 58 - idx,
      image: img,
      isEnemy: true,
      isBoss: false,
      element: el,
      weakElement: weak,
      hp: hpVal,
      maxHp: hpVal,
      atk: 90,
      def: 22,
      speed: spd,
      atb: 220 + idx * 35,
      chargeTurnsLeft: 0,
      chargingSkill: null,
      buffs: [],
      defDownTurns: 0,
      stunTurns: 0,
    });
    return [
      makeHellGuard(1, 'ผู้พิทักษ์กูชานาดะ', '/monsters/monster_46.png', 'shadow', 'fire', 1850, 108),
      makeHellGuard(2, 'ฮอลโลว์เงามรณะ', '/monsters/monster_48.png', 'lightning', 'shadow', 1750, 112),
      makeHellGuard(3, 'ยมทูตอเวจีทมิฬ', '/monsters/monster_44.png', 'ice', 'lightning', 1680, 104),
      makeHellGuard(4, 'เพชฌฆาตนรก', '/monsters/monster_49.png', 'fire', 'ice', 1720, 100),
      boss,
    ];
  }

  const normalizedZone = ((Math.max(1, zoneStage) - 1) % 10) + 1;

  // โซน 1 (1-1..1-10), โซน 2 (2-1..2-10) และ โซน 3 (3-1..3-10): สุ่มตัวละครไม่ซ้ำกันจากชุด 31 ตัว + บอสประจำโซนในด่าน X-10
  if (encounterType === 'zone' && zoneStage >= 1 && zoneStage <= 3) {
    const isZone3 = zoneStage === 3;
    const isZone2 = zoneStage === 2;
    const pool = isZone3 ? ZONE3_ENEMY_POOL : isZone2 ? ZONE2_ENEMY_POOL : ZONE1_ENEMY_POOL;
    const zoneBoss = isZone3 ? ZONE3_BOSS : isZone2 ? ZONE2_BOSS : ZONE1_BOSS;
    const s = forceZoneBoss ? 10 : Math.min(10, Math.max(1, Number(subStage) || 1));
    const nonBossCount = s <= 3 ? 2 : s <= 6 ? 3 : 4; // X-1..X-3=2, X-4..X-6=3, X-7..X-9=4, X-10=4+Boss(5)

    const shuffle = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const usedSet = new Set(usedZone1Ids || []);
    const unusedPool = shuffle(pool.filter((u) => !usedSet.has(u.id)));
    const fallbackPool = shuffle(pool.filter((u) => usedSet.has(u.id)));
    const combinedPool = [...unusedPool, ...fallbackPool];
    const pickedUnits = combinedPool.slice(0, nonBossCount);

    const subHpBase = isZone3
      ? Math.round(790 + s * 135)
      : isZone2
        ? Math.round(520 + s * 95)
        : Math.round(310 + s * 62);
    const subAtkBase = isZone3
      ? Math.round(48 + s * 5.8)
      : isZone2
        ? Math.round(34 + s * 4.2)
        : Math.round(22 + s * 2.8);
    const rarityMult = (rarity) => (rarity === 'SS' ? 1.24 : rarity === 'S' ? 1.14 : rarity === 'A' ? 1.05 : 0.96);
    const unitLv = isZone3 ? 40 + s * 2 : isZone2 ? 20 + s * 2 : s * 2 + 1;

    const guardList = pickedUnits.map((u, idx) => {
      const mult = rarityMult(u.rarity);
      const hpVal = Math.round(subHpBase * mult);
      return {
        uid: `enemy_z${zoneStage}_${s}_${u.id}_${idx}`,
        sourceId: u.id,
        name: `${u.name} (${u.rarity}) Lv.${unitLv}`,
        level: unitLv,
        image: u.image,
        isEnemy: true,
        isBoss: false,
        element: u.element,
        weakElement: u.weakElement,
        hp: hpVal,
        maxHp: hpVal,
        atk: Math.round(subAtkBase * mult),
        def: Math.round((isZone3 ? 15 : isZone2 ? 10 : 6) + s * (isZone3 ? 1.8 : isZone2 ? 1.5 : 1.1)),
        speed: (isZone3 ? 116 : isZone2 ? 110 : 104) + s * 2 + ((3 - idx) * 3),
        atb: 0,
        chargeTurnsLeft: 0,
        chargingSkill: null,
        buffs: [],
        defDownTurns: 0,
        stunTurns: 0,
      };
    });

    if (s === 10) {
      const bossHp = Math.round(subHpBase * 2.1);
      const zBoss = {
        uid: `enemy_z${zoneStage}_10_${zoneBoss.id}`,
        sourceId: zoneBoss.id,
        name: `${zoneBoss.name} (BOSS)`,
        level: isZone3 ? 65 : isZone2 ? 45 : 25,
        image: zoneBoss.image,
        isEnemy: true,
        isBoss: true,
        element: zoneBoss.element,
        weakElement: zoneBoss.weakElement,
        hp: bossHp,
        maxHp: bossHp,
        atk: Math.round(subAtkBase * 1.45),
        def: isZone3 ? 35 : isZone2 ? 26 : 18,
        speed: isZone3 ? 140 : isZone2 ? 134 : 128,
        atb: 0,
        chargeTurnsLeft: 0,
        chargingSkill: null,
        buffs: [{ id: 'zone_barrier', name: 'ม่านเรย์ชิคุ้มกัน (+18% ATK)', atkPct: 0.18 }],
        defDownTurns: 0,
        stunTurns: 0,
      };
      return [...guardList, zBoss];
    }

    return guardList;
  }

  const stageHp = Math.round(940 * Math.pow(1.36, zoneStage - 1));
  const stageAtk = Math.round(35 * Math.pow(1.24, zoneStage - 1));
  const weakForZone = ELEMENT_CYCLE[(zoneStage - 1) % ELEMENT_CYCLE.length];
  const mIdx = (offset) => String(Math.min(50, Math.max(1, zoneStage * 3 + offset))).padStart(2, '0');
  const hasZoneBoss = forceZoneBoss || Number(subStage) >= 10 || normalizedZone >= 4;
  const zoneCfg = getZoneSelectionConfig(normalizedZone);

  const makeZoneGuard = (idx, name, imgNum, el, weak, hpRatio, spdBonus, atkMult = 0.58) => ({
    uid: `enemy_zone_${zoneStage}_m${idx}`,
    name: `${name} Lv.${Math.max(1, zoneStage * 6 + idx - 1)}`,
    level: Math.max(1, zoneStage * 6 + idx - 1),
    image: `/monsters/monster_${imgNum}.png`,
    isEnemy: true,
    isBoss: false,
    element: el,
    weakElement: weak,
    hp: Math.round(stageHp * hpRatio),
    maxHp: Math.round(stageHp * hpRatio),
    atk: Math.round(stageAtk * atkMult),
    def: Math.round(7 + zoneStage * 1.4),
    speed: 105 + zoneStage * 2 + spdBonus,
    atb: 0,
    chargeTurnsLeft: 0,
    chargingSkill: null,
    buffs: [],
    defDownTurns: 0,
    stunTurns: 0,
  });

  if (hasZoneBoss) {
    const boss = {
      uid: `enemy_zone_${zoneStage}_boss`,
      name: `${zoneCfg.bossName} (BOSS)`,
      level: zoneStage * 8,
      image: `/monsters/boss_${String(Math.min(10, Math.max(1, normalizedZone))).padStart(2, '0')}.png`,
      isEnemy: true,
      isBoss: true,
      element: ELEMENT_CYCLE[zoneStage % ELEMENT_CYCLE.length],
      weakElement: weakForZone,
      hp: stageHp,
      maxHp: stageHp,
      atk: stageAtk,
      def: Math.round(10 + zoneStage * 2.8),
      speed: 118 + zoneStage * 3,
      atb: 0,
      chargeTurnsLeft: 0,
      chargingSkill: null,
      buffs: [{ id: 'zone_barrier', name: 'ม่านเรย์ชิคุ้มกัน (+18% ATK)', atkPct: 0.18 }],
      defDownTurns: 0,
      stunTurns: 0,
    };

    return [
      makeZoneGuard(1, 'ฮอลโลว์นักล่า', mIdx(0), 'fire', 'ice', 0.34, 8),
      makeZoneGuard(2, 'อสูรหน้ากากขาว', mIdx(1), 'shadow', 'lightning', 0.32, 11),
      makeZoneGuard(3, 'ฮอลโลว์เขี้ยวเงา', mIdx(2), 'ice', 'fire', 0.3, 5),
      makeZoneGuard(4, 'ปีศาจเรย์ชิคลั่ง', mIdx(3), 'lightning', 'shadow', 0.31, 2),
      boss,
    ];
  }

  return [
    makeZoneGuard(1, 'ฮอลโลว์นักล่า', mIdx(0), 'fire', 'ice', 0.36, 8),
    makeZoneGuard(2, 'อสูรหน้ากากขาว', mIdx(1), 'shadow', 'lightning', 0.34, 11),
    makeZoneGuard(3, 'ฮอลโลว์เขี้ยวเงา', mIdx(2), 'ice', 'fire', 0.32, 5),
    makeZoneGuard(4, 'ปีศาจเรย์ชิคลั่ง', mIdx(3), 'lightning', 'shadow', 0.33, 2),
    makeZoneGuard(5, 'ฮอลโลว์จ่าฝูง', mIdx(4), ELEMENT_CYCLE[zoneStage % ELEMENT_CYCLE.length], weakForZone, 0.45, 9, 0.65),
  ];
}

export function createEmptyLoot() {
  return {
    soul: 0,
    exp: 0,
    soulShard: 0,
    windSpiritPowder: 0,
    tatteredScripture: 0,
    reishiOre: 0,
    highReishiOre: 0,
    highWindPowder: 0,
    hollowCore: 0,
    swordFragment: 0,
    bossSoulCore: 0,
    kingSoulCore: 0,
    hellTicket: 0,
    protectionScroll: 0,
    weapons: [],
    masks: [],
    stagesCleared: 0,
    enemiesDefeated: 0,
    bossesDefeated: 0,
  };
}

export function mergeCombatLoot(baseLoot = null, addedLoot = null) {
  const a = baseLoot || createEmptyLoot();
  const b = addedLoot || createEmptyLoot();
  return {
    soul: (a.soul || 0) + (b.soul || 0),
    exp: (a.exp || 0) + (b.exp || 0),
    soulShard: (a.soulShard || 0) + (b.soulShard || 0),
    windSpiritPowder: (a.windSpiritPowder || 0) + (b.windSpiritPowder || 0),
    tatteredScripture: (a.tatteredScripture || 0) + (b.tatteredScripture || 0),
    reishiOre: (a.reishiOre || 0) + (b.reishiOre || 0),
    highReishiOre: (a.highReishiOre || 0) + (b.highReishiOre || 0),
    highWindPowder: (a.highWindPowder || 0) + (b.highWindPowder || 0),
    hollowCore: (a.hollowCore || 0) + (b.hollowCore || 0),
    swordFragment: (a.swordFragment || 0) + (b.swordFragment || 0),
    bossSoulCore: (a.bossSoulCore || 0) + (b.bossSoulCore || 0),
    kingSoulCore: (a.kingSoulCore || 0) + (b.kingSoulCore || 0),
    hellTicket: (a.hellTicket || 0) + (b.hellTicket || 0),
    protectionScroll: (a.protectionScroll || 0) + (b.protectionScroll || 0),
    weapons: [...(a.weapons || []), ...(b.weapons || [])],
    masks: [...(a.masks || []), ...(b.masks || [])],
    stagesCleared: (a.stagesCleared || 0) + (b.stagesCleared || 0),
    enemiesDefeated: (a.enemiesDefeated || 0) + (b.enemiesDefeated || 0),
    bossesDefeated: (a.bossesDefeated || 0) + (b.bossesDefeated || 0),
  };
}

function rollDroppedWeapon(zoneStage = 1, isBossDrop = false) {
  const minRarityPool = WEAPON_POOL.filter((w) => {
    if (zoneStage >= 10) return w.rarity === 'SSR';
    if (zoneStage >= 7 || (zoneStage >= 4 && isBossDrop)) return w.rarity === 'Epic' || w.rarity === 'SSR';
    if (zoneStage >= 4) return w.rarity === 'Epic' || w.rarity === 'Rare';
    return isBossDrop ? w.rarity === 'Rare' || w.rarity === 'Common' : w.rarity === 'Common';
  });
  const pool = minRarityPool.length > 0 ? minRarityPool : WEAPON_POOL;
  const tpl = pool[Math.floor(Math.random() * pool.length)] || WEAPON_POOL[0];
  const el = rollWeaponElement();
  const upgradeLv = isBossDrop ? (zoneStage >= 7 ? 2 : 1) : 1;
  const bonusAtk = Math.round((tpl.bonusAtk || 28) * (1 + (zoneStage - 1) * 0.08 + (upgradeLv - 1) * 0.15));

  return {
    ...tpl,
    instanceId: `drop_w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: tpl.id,
    level: 1,
    upgradeLv,
    bonusAtk,
    element: el.id,
    substats: rollWeaponSubstats(tpl.rarity),
    durability: 100,
    maxDurability: 100,
    equippedTo: null,
  };
}

function rollDroppedMask(zoneStage = 1, isBossDrop = false) {
  const allowedRarities =
    zoneStage >= 8
      ? new Set(['A', 'S', 'SS', 'UR'])
      : isBossDrop || zoneStage >= 4
        ? new Set(['B', 'A', 'S', 'SS'])
        : new Set(['C', 'B', 'A']);
  const filtered = MASK_POOL.filter((m) => allowedRarities.has(m.rarity));
  const pool = filtered.length > 0 ? filtered : MASK_POOL;
  const tpl = pool[Math.floor(Math.random() * pool.length)] || MASK_POOL[0];

  return {
    ...tpl,
    instanceId: `drop_m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: tpl.id,
    level: 1,
    durability: 100,
    maxDurability: 100,
    trait: rollMaskTrait(tpl.rarity),
    equippedTo: null,
  };
}

export function rollCombatStageLoot(state, outcomePhase = 'VICTORY') {
  const zone = Math.max(1, state?.zoneStage || 1);
  const sub = Math.max(1, state?.subStage || 1);
  const enemies = state?.enemies || [];
  const killedEnemies = enemies.filter((e) => e.hp <= 0);
  const killedBosses = killedEnemies.filter((e) => e.isBoss);
  const hasKilledBoss = killedBosses.length > 0;
  const dropMult = state?.synergy?.dropMultiplier || 1;
  const expMult = state?.synergy?.expMultiplier || 1;

  const zoneCfg = getZoneSelectionConfig(zone);
  const rollInRange = (minVal, maxVal) =>
    minVal + Math.floor(Math.random() * Math.max(1, maxVal - minVal + 1));

  if (outcomePhase === 'VICTORY') {
    const baseSoul =
      state?.encounterType === 'dungeon'
        ? 340
        : state?.encounterType === 'raid'
          ? 280
          : rollInRange(zoneCfg.soulRewardMin, zoneCfg.soulRewardMax);

    const soul = state?.encounterType === 'zone' ? baseSoul : Math.round(baseSoul * dropMult);
    const exp = Math.round((28 + zone * 22 + sub * 8 + killedEnemies.length * 10 + killedBosses.length * 48) * expMult);
    const soulShard = Math.round((2 + zone * 2 + (hasKilledBoss ? 4 : 0)) * dropMult);
    const reishiOre = zone <= 6 ? Math.round((1 + Math.ceil(zone / 2) + (hasKilledBoss ? 2 : 0)) * dropMult) : 0;
    const hollowWhiteShard = zone <= 3
      ? (hasKilledBoss ? 2 : 1)
      : state?.isDailyBossBounty && hasKilledBoss
        ? 2
        : 0;
    const hollowCore = zone >= 6 || hasKilledBoss
      ? 1 + (zone >= 7 && hasKilledBoss ? 1 : 0)
      : Math.random() < 0.35
        ? 1
        : 0;
    const hellTicket =
      (zone >= 7 || hasKilledBoss) && Math.random() < (hasKilledBoss ? 0.5 : 0.2) ? 1 : 0;
    const protectionScroll =
      (zone >= 3 || hasKilledBoss) && Math.random() < (hasKilledBoss ? 0.45 : 0.2) ? 1 : 0;

    const weapons = [];
    const masks = [];
    if (zone >= 10 && hasKilledBoss) {
      weapons.push(rollDroppedWeapon(10, true));
    } else if (zone >= 4 && zone <= 6 && (hasKilledBoss || Math.random() < 0.55)) {
      weapons.push(rollDroppedWeapon(zone, hasKilledBoss));
    } else if (hasKilledBoss) {
      weapons.push(rollDroppedWeapon(zone, true));
    }

    if (state?.isDailyBossBounty && hasKilledBoss) {
      // ปราบบอสประจำวัน: การันตีกล่องสุ่มหน้ากากฮอลโลว์
      masks.push(rollDroppedMask(zone, true));
    } else if (zone >= 9 && (hasKilledBoss || Math.random() < 0.4)) {
      masks.push(rollDroppedMask(zone, hasKilledBoss));
    } else if (hasKilledBoss && Math.random() < 0.35) {
      masks.push(rollDroppedMask(zone, true));
    }

    const windSpiritPowder = Math.round((1 + zone * 0.5 + (hasKilledBoss ? 1 : 0)) * dropMult);
    const tatteredScripture = zone >= 4 && zone <= 6 ? (hasKilledBoss ? 2 : 1) : hasKilledBoss ? 1 : 0;
    const soulInk = zone >= 4 && zone <= 6 ? (hasKilledBoss ? 2 : 1) : 0;
    const highSoulInk = zone >= 7 ? (hasKilledBoss ? 2 : 1) : 0;
    const highReishiOre = zone >= 7 ? Math.round((1 + (zone - 6) + (hasKilledBoss ? 2 : 0)) * dropMult) : 0;
    const highWindPowder = zone >= 7 ? 1 : 0;
    const swordFragment = zone >= 4 ? (hasKilledBoss ? 2 : 1) : 0;
    const bossSoulCore = zone >= 7 && zone <= 9 ? (hasKilledBoss ? 2 : 1) : 0;
    const kingSoulCore = zone >= 10 && hasKilledBoss ? 1 : 0;

    return {
      soul,
      exp,
      soulShard,
      windSpiritPowder,
      hollowWhiteShard,
      tatteredScripture,
      reishiOre,
      highReishiOre,
      highWindPowder,
      hollowCore,
      swordFragment,
      soulInk,
      highSoulInk,
      bossSoulCore,
      kingSoulCore,
      hellTicket,
      protectionScroll,
      weapons,
      masks,
      stagesCleared: 1,
      enemiesDefeated: killedEnemies.length,
      bossesDefeated: killedBosses.length,
    };
  }

  // DEFEAT (ตายทั้งทีม): แพ้ไม่แจกเหรียญ $SOUL และคืนพลังงานเหลือหักสุทธิ 1 Energy
  const killCount = killedEnemies.length;
  const exp = Math.max(6, Math.round((8 + zone * 5 + killCount * 6) * expMult));

  return {
    soul: 0,
    exp,
    soulShard: killCount > 0 ? 1 : 0,
    windSpiritPowder: 0,
    hollowWhiteShard: 0,
    tatteredScripture: 0,
    reishiOre: 0,
    highReishiOre: 0,
    highWindPowder: 0,
    hollowCore: 0,
    swordFragment: 0,
    soulInk: 0,
    highSoulInk: 0,
    bossSoulCore: 0,
    kingSoulCore: 0,
    hellTicket: 0,
    protectionScroll: 0,
    weapons: [],
    masks: [],
    stagesCleared: 0,
    enemiesDefeated: killCount,
    bossesDefeated: killedBosses.length,
  };
}

function finalizeCombatOutcome(state, outcomePhase) {
  const primaryBoss = getPrimaryBoss(state.enemies);
  const nextSelectedTarget = outcomePhase === 'VICTORY'
    ? null
    : resolveTargetEnemy(state.enemies, state.selectedTargetUid)?.uid || null;
  const stageLoot = state.stageLoot || rollCombatStageLoot(state, outcomePhase);
  const totalLoot = mergeCombatLoot(state.carriedLoot, stageLoot);

  return {
    ...state,
    enemy: primaryBoss,
    selectedTargetUid: nextSelectedTarget,
    phase: outcomePhase,
    activeUid: null,
    stageLoot,
    totalLoot,
  };
}

/**
 * สร้างสถานะเริ่มต้นของฉากต่อสู้ 2D Side-Scrolling Turn-Based RPG (สูงสุด 5 ตัวละคร vs เหล่าฮอลโลว์)
 */
export function initCombatSession({
  teamUnits = [],
  encounterType = 'zone', // 'zone' | 'raid' | 'dungeon'
  zoneStage = 1,
  subStage = 1,
  usedZone1Ids = [],
  carriedHpRatios = null,
  carriedLoot = null,
  raidBoss = null,
  dungeonConfig = null,
  speedMult = 1,
  getTotalPower,
  synergy = { bossDamageMultiplier: 1, expMultiplier: 1, dropMultiplier: 1 },
  isDemo = false,
  isDailyBossBounty = false,
}) {
  const terrainKey = ((Math.max(1, zoneStage) - 1) % 10) + 1;
  const baseTerrain = ZONE_TERRAINS[terrainKey] || ZONE_TERRAINS[1];
  const terrain = { ...baseTerrain };
  const normalizedSubStage = encounterType === 'zone' && zoneStage >= 1 && zoneStage <= 3
    ? Math.min(10, Math.max(1, Number(subStage) || 1))
    : 1;

  const actors = teamUnits.slice(0, 5).map((raw, idx) => {
    const u = enrichUnitStats(raw);
    const w = u.equippedWeapon ? enrichWeaponStats(u.equippedWeapon) : null;
    const m = u.equippedMask ? enrichMaskStats(u.equippedMask) : null;
    const meridian = getUnitMeridianStats(u);
    const rawPower = getTotalPower ? getTotalPower(u) : u.baseAtk || 35;
    const baseMaxHp = Math.max(380, Math.round(rawPower * 8.2 + u.level * 18));
    const maxHp = Math.round(baseMaxHp * (1 + meridian.hpPct / 100));
    const baseAtk = meridian.rankEqualizedToS ? Math.max(Math.round(rawPower * 1.18), 96) : Math.max(28, Math.round(rawPower * 1.18));
    const atk = Math.round(baseAtk * (1 + meridian.atkPct / 100));
    const baseDef = meridian.rankEqualizedToS ? Math.max(36, Math.round(14 + u.level * 1.2)) : Math.round(14 + u.level * 1.2);
    const def = Math.round(baseDef * (1 + meridian.defPct / 100));
    const baseSpd = meridian.rankEqualizedToS ? Math.max(122, u.speed) : u.speed;
    const speed = Math.round(baseSpd + meridian.spdFlat);
    const maxSp = Math.round(100 * (1 + meridian.maxSpPct / 100));
    const spRegen = 10 + meridian.spRegenFlat;
    const initialBankai = isBankaiEligibleRank(u.rarity) && meridian.level >= 6 ? 50 : 0;

    const carriedHpRatio = Number.isFinite(carriedHpRatios?.[u.id])
      ? Math.min(1, Math.max(0, carriedHpRatios[u.id]))
      : null;
    const currentHpRatio = carriedHpRatio ?? Math.max(0.28, (u.hp ?? 100) / 100);
    const element = inferUnitElement(u, w);

    return initializeBattleUnit({
      id: u.sourceId ?? u.id,
      uid: `ally_${u.id}_${idx}`,
      sourceId: u.sourceId ?? u.id,
      templateId: u.templateId || u.id,
      name: u.name,
      title: u.title,
      image: u.faction === 'arrancar' && (u.releaseStage ?? 1) >= 2 && u.release2Image ? u.release2Image : u.image,
      faction: u.faction,
      isArrancar: Boolean(u.isArrancar || u.faction === 'arrancar'),
      rarity: u.rarity,
      rank: u.rarity,
      stars: RARITY_STARS[u.rarity] || 1,
      level: u.level || 1,
      squad: u.squad,
      roleLabel: inferRoleLabel(u),
      affinity: u.affinity,
      kidoType: u.kidoType,
      skillName: u.skillName,
      skillDesc: u.skillDesc,
      specialSkill: u.specialSkill,
      isVisored: Boolean(u.isVisored),
      awakeningType: u.awakeningType,
      awakening: u.awakening,
      relayBonusGauge: u.relayBonusGauge,
      crt: u.crt,
      element,
      resurreccionName: u.resurreccionName || null,
      isEnemy: false,
      atk,
      def,
      speed,
      hp: carriedHpRatio === null
        ? Math.max(80, Math.round(maxHp * currentHpRatio))
        : carriedHpRatio === 0
          ? 0
          : Math.max(1, Math.round(maxHp * currentHpRatio)),
      maxHp,
      sp: maxSp,
      maxSp,
      spRegen,
      atb: 0,
      rage: initialBankai,
      bankaiGauge: initialBankai,
      bankaiLv: u.bankaiLv || 1,
      isBankaiActive: false,
      bankaiTurnsLeft: 0,
      bankaiDurationTurns: meridian.bankaiDurationTurns || 3,
      meridianPath: meridian.path,
      meridianLevel: meridian.level,
      unlockedNodes: meridian.level,
      dodgePct: meridian.dodgePct,
      spCostReductionPct: meridian.spCostReductionPct,
      statusHitPct: meridian.statusHitPct,
      kidoAtkPct: meridian.kidoAtkPct,
      kidoSlots: meridian.kidoSlots,
      midKidoInstant: meridian.midKidoInstant,
      forbiddenFullChant: meridian.forbiddenFullChant,
      critRatePct: meridian.critRatePct,
      critDamagePct: meridian.critDamagePct,
      armorPiercePct: meridian.armorPiercePct,
      elementDmgPct: meridian.elementDmgPct,
      shikaiCdReduction: meridian.shikaiCdReduction,
      bankaiGainBonusPct: meridian.bankaiGainBonusPct,
      trueBankaiTier2: meridian.trueBankaiTier2,
      isChantingFullKido: false,
      chantTurnsRemaining: 0,
      chantingTurns: 0,
      chantMaxTurns: 1,
      chantSkillName: null,
      silenceTurns: 0,
      skillCdLeft: 0,
      isMasked: false,
      maskTurnsWorn: 0,
      maskDurability: m ? m.durability : 0,
      hasMask: Boolean(m && m.durability > 0 && u.faction !== 'arrancar'),
      equippedMask: m,
      equippedWeapon: w,
      weaponDurability: w ? w.durability : 100,
      isBerserk: false,
      berserkTurns: 0,
      stunTurns: 0,
      parryReady: false,
      hasteTurns: 0,
      shield: 0,
      maskToggledThisTurn: false,
    });
  });

  const enemies = buildHollowWave(
    encounterType,
    zoneStage,
    raidBoss,
    dungeonConfig,
    normalizedSubStage,
    usedZone1Ids,
    isDailyBossBounty
  );
  const primaryBoss = getPrimaryBoss(enemies);
  const nextUsedZone1Ids = encounterType === 'zone' && zoneStage >= 1 && zoneStage <= 3
    ? Array.from(new Set([...(usedZone1Ids || []), ...enemies.filter((e) => !e.isBoss && e.sourceId).map((e) => e.sourceId)]))
    : [];

  let initialState = {
    sessionId: `${Date.now()}_${zoneStage}_${normalizedSubStage}_${Math.random().toString(36).slice(2, 6)}`,
    encounterType,
    zoneStage,
    subStage: normalizedSubStage,
    usedZone1Ids: nextUsedZone1Ids,
    carriedLoot: mergeCombatLoot(carriedLoot),
    stageLoot: null,
    totalLoot: mergeCombatLoot(carriedLoot),
    isDemo,
    isDailyBossBounty,
    raidBossId: raidBoss?.id || null,
    mode: 'auto', // Auto-battle only
    speedMult, // 1 | 2 | 3
    turnNumber: 1,
    playerStepCount: 0,
    phase: 'PLAYER_INPUT', // 'PLAYER_INPUT' | 'ENEMY_TURN' | 'VICTORY' | 'DEFEAT'
    allies: actors,
    enemies,
    enemy: primaryBoss,
    selectedTargetUid: enemies[0]?.uid || null,
    activeUid: null,
    actedAllyUidsThisRound: [],
    actedEnemyUidsThisRound: [],
    lastTurnSide: null,
    reiatsuGauge: 55,
    lastPlayerUltStep: -99,
    terrain,
    synergy,
    totalDamageDealt: 0,
    lastEvent: {
      id: Date.now(),
      text: `เปิดฉากประลองยุทธ์ ณ ${terrain.name}!`,
      type: 'info',
      damage: 0,
      target: 'none',
    },
    logs: [
      `⚔️ เปิดฉากต่อสู้ ณ ${terrain.name} (${terrain.buffSummary})`,
    ],
  };

  initialState = advanceToNextReadyActor(initialState);
  return initialState;
}

function selectNextAlternatingActor(livingAllies, livingEnemies, actedAllies, actedEnemies, lastSide, terrain) {
  const sortBySpd = (list) =>
    [...list].sort(
      (a, b) =>
        getEffectiveActorSpeed(b, terrain) - getEffectiveActorSpeed(a, terrain) ||
        (b.atb || 0) - (a.atb || 0)
    );

  const sortedAllies = sortBySpd(livingAllies);
  const sortedEnemies = sortBySpd(livingEnemies);

  let nextActedAllies = [...actedAllies];
  let nextActedEnemies = [...actedEnemies];

  let remAllies = sortedAllies.filter((a) => !nextActedAllies.includes(a.uid));
  let remEnemies = sortedEnemies.filter((e) => !nextActedEnemies.includes(e.uid));

  if (remAllies.length === 0 && remEnemies.length === 0) {
    nextActedAllies = [];
    nextActedEnemies = [];
    remAllies = sortedAllies;
    remEnemies = sortedEnemies;
  }

  let pickSide = null;
  if (lastSide === null) {
    const topAllySpd = remAllies[0] ? getEffectiveActorSpeed(remAllies[0], terrain) : -1;
    const topEnemySpd = remEnemies[0] ? getEffectiveActorSpeed(remEnemies[0], terrain) : -1;
    pickSide = topEnemySpd > topAllySpd ? 'enemy' : 'ally';
  } else if (lastSide === 'ally') {
    pickSide = remEnemies.length > 0 ? 'enemy' : 'ally';
  } else {
    pickSide = remAllies.length > 0 ? 'ally' : 'enemy';
  }

  const chosen = pickSide === 'enemy' ? remEnemies[0] || remAllies[0] : remAllies[0] || remEnemies[0];
  return {
    actor: chosen,
    side: chosen?.isEnemy ? 'enemy' : 'ally',
    actedAllyUidsThisRound: nextActedAllies,
    actedEnemyUidsThisRound: nextActedEnemies,
  };
}

/**
 * หา Actor ถัดไปโดยสลับฝั่งโจมตี (ฝั่งเรา <-> ฝั่งตรงข้าม) และเรียงลำดับตามค่า SPD ของแต่ละตัวละคร
 */
export function advanceToNextReadyActor(state) {
  const livingEnemies = getLivingEnemies(state);
  const nextSelectedTarget = resolveTargetEnemy(state.enemies, state.selectedTargetUid);

  if (livingEnemies.length === 0) {
    return finalizeCombatOutcome(state, 'VICTORY');
  }
  const aliveAllies = state.allies.filter((a) => a.hp > 0);
  if (aliveAllies.length === 0) {
    return finalizeCombatOutcome(state, 'DEFEAT');
  }

  const allies = state.allies.map((a) => ({ ...a }));
  const enemies = state.enemies.map((e) => ({ ...e }));

  let actedAllies = [...(state.actedAllyUidsThisRound || [])];
  let actedEnemies = [...(state.actedEnemyUidsThisRound || [])];
  let lastSide = state.lastTurnSide || null;

  // บันทึกว่าผู้ที่เพิ่งจบเทิร์นได้ออกแอ็กชันในรอบนี้แล้ว เพื่อสลับฝั่งในคิวถัดไป
  if (state.activeUid) {
    if (state.phase === 'ENEMY_TURN') {
      if (!actedEnemies.includes(state.activeUid)) actedEnemies.push(state.activeUid);
      lastSide = 'enemy';
    } else if (state.phase === 'PLAYER_INPUT') {
      if (!actedAllies.includes(state.activeUid)) actedAllies.push(state.activeUid);
      lastSide = 'ally';
    }
  }

  const pick = selectNextAlternatingActor(
    allies.filter((a) => a.hp > 0),
    enemies.filter((e) => e.hp > 0),
    actedAllies,
    actedEnemies,
    lastSide,
    state.terrain
  );

  const ready = pick.actor;
  if (!ready.isEnemy) {
    ready.maskToggledThisTurn = false;
  }

  return {
    ...state,
    allies,
    enemies,
    enemy: getPrimaryBoss(enemies),
    selectedTargetUid: nextSelectedTarget?.uid || null,
    activeUid: ready.uid,
    actedAllyUidsThisRound: pick.actedAllyUidsThisRound,
    actedEnemyUidsThisRound: pick.actedEnemyUidsThisRound,
    lastTurnSide: pick.side,
    phase: ready.isEnemy ? 'ENEMY_TURN' : 'PLAYER_INPUT',
  };
}

/**
 * จำลองลำดับเทิร์นล่วงหน้า 8 อันดับ (สลับฝั่งตาม SPD จริง ตรงกับคิวเทิร์น 100%)
 */
export function computeShunpoTimeline(state, previewCount = 8) {
  if (!state || state.phase === 'VICTORY' || state.phase === 'DEFEAT') return [];

  const livingAllies = state.allies.filter((a) => a.hp > 0);
  const livingEnemies = (state.enemies || []).filter((e) => e.hp > 0);
  const allLiving = [...livingAllies, ...livingEnemies];

  const toSlot = (unit, order, isCurrent) => ({
    uid: unit.uid,
    name: unit.name,
    image: unit.image,
    isEnemy: Boolean(unit.isEnemy),
    rarity: unit.isEnemy ? (unit.isBoss ? 'BOSS' : 'HOLLOW') : unit.rarity,
    speed: getEffectiveActorSpeed(unit, state.terrain),
    order,
    isCurrent,
  });

  const timeline = [];
  let actedAllies = [...(state.actedAllyUidsThisRound || [])];
  let actedEnemies = [...(state.actedEnemyUidsThisRound || [])];
  let lastSide = state.lastTurnSide || null;

  if (state.activeUid) {
    const current = allLiving.find((u) => u.uid === state.activeUid);
    if (current) {
      timeline.push(toSlot(current, 1, true));
      if (current.isEnemy) {
        if (!actedEnemies.includes(current.uid)) actedEnemies.push(current.uid);
        lastSide = 'enemy';
      } else {
        if (!actedAllies.includes(current.uid)) actedAllies.push(current.uid);
        lastSide = 'ally';
      }
    }
  }

  let guard = 0;
  while (timeline.length < previewCount && guard < 24 && allLiving.length > 0) {
    guard += 1;
    const pick = selectNextAlternatingActor(
      livingAllies,
      livingEnemies,
      actedAllies,
      actedEnemies,
      lastSide,
      state.terrain
    );
    if (!pick.actor) break;

    actedAllies = [...pick.actedAllyUidsThisRound];
    actedEnemies = [...pick.actedEnemyUidsThisRound];
    if (pick.actor.isEnemy) {
      actedEnemies.push(pick.actor.uid);
      lastSide = 'enemy';
    } else {
      actedAllies.push(pick.actor.uid);
      lastSide = 'ally';
    }
    timeline.push(toSlot(pick.actor, timeline.length + 1, false));
  }

  return timeline;
}

/**
 * ตรวจสอบว่าปัจจุบันสามารถกด Overdrive (ใช้ท่าไม้ตายติดกัน 2 เทิร์นรวด) ได้หรือไม่
 */
export function isOverdriveWindow(state) {
  return state.playerStepCount - (state.lastPlayerUltStep ?? -99) === 1 && state.reiatsuGauge < 100;
}

function getElementEffectiveness(attackerElement, defenderWeakElement) {
  if (!attackerElement || !defenderWeakElement) return false;
  return attackerElement === defenderWeakElement;
}

function getVfxForUnit(actor, actionType) {
  if (actionType === 'bankai') return { vfxType: 'bankai', vfxColor: '#facc15' };
  if (actionType === 'forbiddenChant' || actionType === 'releaseChant') {
    return { vfxType: 'cero', vfxColor: '#c084fc' };
  }
  if (actionType === 'toggleMask') return { vfxType: 'mask', vfxColor: '#a855f7' };
  if (actionType === 'parry') return { vfxType: 'parry', vfxColor: '#10b981' };
  if (actionType === 'ultimate') {
    return {
      vfxType: actor.faction === 'arrancar' ? 'cero' : 'slash',
      vfxColor: actor.trueBankaiTier2 && actor.bankaiTurnsLeft > 0 ? '#facc15' : actor.faction === 'arrancar' ? '#ec4899' : '#ef4444',
    };
  }
  const el = actor.element || 'fire';
  if (actor.faction === 'arrancar' && actionType === 'skill') {
    return { vfxType: 'cero', vfxColor: ZANPAKUTO_ELEMENTS.find((z) => z.id === el)?.color || '#ec4899' };
  }
  const vfxMap = {
    fire: { vfxType: 'fire', vfxColor: '#ef4444' },
    ice: { vfxType: 'ice', vfxColor: '#38bdf8' },
    lightning: { vfxType: 'lightning', vfxColor: '#facc15' },
    shadow: { vfxType: 'slash', vfxColor: '#a855f7' },
  };
  return vfxMap[el] || { vfxType: 'slash', vfxColor: '#ef4444' };
}

/**
 * คำนวณดาเมจพื้นฐาน + คริติคอล + ชนะธาตุ WEAK! + บังไค (+40%) + จุดชีพจร
 */
function rollDamage(
  attacker,
  defender,
  mult,
  terrain,
  synergy,
  extraCritPct = 0,
  ignoreDefPct = 0,
  options = {}
) {
  const inBankai = !attacker.isEnemy && attacker.bankaiTurnsLeft > 0;
  const bankaiMult = inBankai ? 1.4 : 1;
  const maskAtkMult = !attacker.isEnemy && attacker.isMasked ? 1.24 : 1;
  const berserkMult = !attacker.isEnemy && attacker.isBerserk ? 1.38 : 1;
  const enemyBuffPct = attacker.isEnemy
    ? (attacker.buffs || []).reduce((sum, b) => sum + (b.atkPct || 0), 0)
    : 0;
  const terrainAtkMult = 1 + (terrain?.atkBonusPct || 0) / 100;
  const isWeak = !attacker.isEnemy && getElementEffectiveness(attacker.element, defender.weakElement);
  const weakMult = isWeak ? 1.32 : 1;
  const kidoMult = !attacker.isEnemy && options.isKido ? 1 + (attacker.kidoAtkPct || 0) / 100 : 1;
  const elementMult = !attacker.isEnemy ? 1 + (attacker.elementDmgPct || 0) / 100 : 1;

  let raw =
    attacker.atk *
    mult *
    bankaiMult *
    maskAtkMult *
    berserkMult *
    weakMult *
    kidoMult *
    elementMult *
    (1 + enemyBuffPct) *
    terrainAtkMult;

  if (!attacker.isEnemy && synergy?.bossDamageMultiplier) {
    raw *= synergy.bossDamageMultiplier;
  }

  if (!attacker.isEnemy && attacker.equippedWeapon) {
    const el = getElementMeta(attacker.equippedWeapon.element);
    raw *= 1 + (el?.bossBonus || 0);
    const bossSub = (attacker.equippedWeapon.substats || []).find((s) => s.type === 'bossDmg');
    if (bossSub) raw *= 1 + bossSub.value / 100;
  }

  const defBreak = defender.defDownTurns > 0 ? 0.72 : 1;
  const terrainDefMult = 1 + (terrain?.defBonusPct || 0) / 100;
  const defenderBankaiDefMult = !defender.isEnemy && defender.bankaiTurnsLeft > 0 ? 1.4 : 1;
  const totalIgnoreDef = Math.min(1, ignoreDefPct + (!attacker.isEnemy ? (attacker.armorPiercePct || 0) / 100 : 0));
  const effectiveDef = Math.max(
    0,
    defender.def * defenderBankaiDefMult * defBreak * terrainDefMult * (1 - totalIgnoreDef)
  );
  const defenseReduction = 100 / (100 + effectiveDef * 1.35);

  let critRate =
    0.16 +
    (terrain?.critBonusPct || 0) / 100 +
    (!attacker.isEnemy ? (attacker.critRatePct || 0) / 100 : 0) +
    extraCritPct;
  if (!attacker.isEnemy && attacker.isMasked) critRate += 0.24;
  if (!attacker.isEnemy && attacker.equippedWeapon) {
    const critSub = (attacker.equippedWeapon.substats || []).find((s) => s.type === 'critRate');
    if (critSub) critRate += critSub.value / 100;
  }

  const isCrit = Math.random() < Math.min(0.9, critRate);
  const critDmgMult = 1.55 + (!attacker.isEnemy ? (attacker.critDamagePct || 0) / 100 : 0);
  const variance = 0.94 + Math.random() * 0.14;
  const finalDamage = Math.max(14, Math.round(raw * defenseReduction * (isCrit ? critDmgMult : 1) * variance));

  return { damage: finalDamage, isCrit, isWeak };
}

/**
 * อัปเดตผลกระทบจบเทิร์นของ Ally 1 คน (ลดคูลดาวน์ บังไค รีเจน SP)
 */
function finalizeAllyTurnTick(unit, terrain, logs, allies) {
  const u = { ...unit };
  if (u.bankaiTurnsLeft > 0) {
    u.bankaiTurnsLeft -= 1;
    if (u.bankaiTurnsLeft === 0) {
      u.isBankaiActive = false;
      logs.push(`✨ โหมดบังไค/รีซูเรกซิออนของ ${u.name} สิ้นสุดลง`);
    }
  }
  if (u.hasteTurns > 0) u.hasteTurns -= 1;
  if (u.silenceTurns > 0) u.silenceTurns -= 1;
  if (u.skillCdLeft > 0) u.skillCdLeft -= 1;

  u.sp = Math.min(u.maxSp || 100, (u.sp ?? u.maxSp ?? 100) + (u.spRegen || 10));

  if (u.isMasked) {
    u.maskTurnsWorn = (u.maskTurnsWorn || 0) + 1;
    u.maskDurability = Math.max(0, (u.maskDurability ?? 100) - 5);
    if (u.maskDurability <= 0) {
      u.isMasked = false;
      u.maskTurnsWorn = 0;
      u.isBerserk = false;
      logs.push(`🎭 หน้ากากของ ${u.name} แตกสลายจากการใช้งานหนัก!`);
    } else if (u.maskTurnsWorn > 3 && !u.isBerserk) {
      u.isBerserk = true;
      u.berserkTurns = 2;
      logs.push(`👹 ${u.name} สวมหน้ากากเกิน 3 เทิร์น — ติดสถานะคลุ้มคลั่ง (BERSERK)!`);
    }
  } else {
    u.maskTurnsWorn = 0;
  }

  if (terrain?.dotHpPct > 0 && u.hp > 0) {
    const dotDmg = Math.max(8, Math.round(u.maxHp * (terrain.dotHpPct / 100)));
    u.hp = Math.max(1, u.hp - dotDmg);
    logs.push(`🔥 เปลวไฟจาก ${terrain.name} เผา ${u.name} -${dotDmg} HP`);
  }

  return allies.map((a) => (a.uid === u.uid ? u : a));
}

/**
 * ดำเนินการแอ็กชันของผู้เล่น (รองรับ Bankai Gauge, Full Chant, True Bankai Tier-2, และ Manual/Auto)
 */
export function executePlayerAction(state, actionType, targetUid = null) {
  if (state.phase !== 'PLAYER_INPUT') return { nextState: state, sfx: null, animEvent: null };

  let allies = state.allies.map((a) => ({ ...a }));
  let enemies = state.enemies.map((e) => ({ ...e, buffs: [...(e.buffs || [])] }));
  let terrain = { ...state.terrain };
  let reiatsuGauge = state.reiatsuGauge;
  let lastPlayerUltStep = state.lastPlayerUltStep;
  const nextPlayerStepCount = (state.playerStepCount || 0) + 1;
  let totalDamageDealt = state.totalDamageDealt;
  const logs = [...state.logs];

  const actorIndex = allies.findIndex((a) => a.uid === state.activeUid);
  if (actorIndex < 0) return { nextState: advanceToNextReadyActor(state), sfx: null, animEvent: null };
  let actor = allies[actorIndex];

  const primaryTarget = resolveTargetEnemy(enemies, targetUid || state.selectedTargetUid);
  if (!primaryTarget) {
    return { nextState: advanceToNextReadyActor(state), sfx: null, animEvent: null };
  }

  // 1. ตรวจสอบ Stun / Silence ขัดจังหวะคำร่ายเต็มบท
  if ((actor.chantingTurns > 0 || actor.isChantingFullKido) && (actor.stunTurns > 0 || actor.silenceTurns > 0)) {
    const reason = actor.stunTurns > 0 ? 'Stun' : 'Silence';
    actor.chantingTurns = 0;
    actor.chantTurnsRemaining = 0;
    actor.isChantingFullKido = false;
    actor.chantSkillName = null;
    if (actor.stunTurns > 0) actor.stunTurns -= 1;
    if (actor.silenceTurns > 0) actor.silenceTurns -= 1;
    allies[actorIndex] = actor;
    allies = finalizeAllyTurnTick(actor, terrain, logs, allies);
    logs.unshift(`💥 [ถูกขัดจังหวะ!] ${actor.name} โดน ${reason} ทำให้มหาคำร่ายต้องห้ามล้มเหลว!`);
    const next = advanceToNextReadyActor({
      ...state,
      allies,
      enemies,
      terrain,
      turnNumber: state.turnNumber + 1,
      lastEvent: { id: Date.now(), text: `คำร่ายของ ${actor.name} ถูกขัดจังหวะ!`, type: 'stun', damage: 0, target: actor.uid },
      logs: logs.slice(0, 18),
    });
    return {
      nextState: next,
      sfx: 'stun',
      animEvent: {
        id: Date.now(),
        attackerUid: actor.uid,
        isEnemy: false,
        actionType: 'stun',
        vfxType: 'stun',
        vfxColor: '#f43f5e',
        targetUids: [actor.uid],
        hits: [{ targetUid: actor.uid, damage: 0, tags: ['CHANT INTERRUPTED!'] }],
      },
    };
  }

  if (actor.stunTurns > 0) {
    actor.stunTurns -= 1;
    allies[actorIndex] = actor;
    logs.unshift(`💫 ${actor.name} ติดสถานะ Stun ข้ามเทิร์นนี้!`);
    const next = advanceToNextReadyActor({
      ...state,
      allies,
      enemies,
      terrain,
      turnNumber: state.turnNumber + 1,
      lastEvent: { id: Date.now(), text: `${actor.name} ติด Stun!`, type: 'stun', damage: 0, target: actor.uid },
      logs: logs.slice(0, 18),
    });
    return {
      nextState: next,
      sfx: 'stun',
      animEvent: {
        id: Date.now(),
        attackerUid: actor.uid,
        isEnemy: false,
        actionType: 'stun',
        vfxType: 'stun',
        vfxColor: '#94a3b8',
        targetUids: [actor.uid],
        hits: [{ targetUid: actor.uid, damage: 0, tags: ['STUNNED!'] }],
      },
    };
  }

  // 1.5 หากตัวละครชาร์จ "มหาคำร่ายต้องห้าม" ครบ 1/1 เทิร์นแล้ว -> ปลดปล่อยอัตโนมัติ (300% ทะลุเกราะ 100%)
  if (actor.chantingTurns > 0 || actor.isChantingFullKido || actionType === 'releaseChant') {
    if (!['C', 'B'].includes(actor.rarity) || (actor.unlockedNodes ?? actor.meridianLevel ?? 0) < 7) {
      return { nextState: state, sfx: null, animEvent: null };
    }
    actor.chantingTurns = 0;
    actor.chantTurnsRemaining = 0;
    actor.isChantingFullKido = false;
    actor.chantSkillName = null;
    const { damage, isCrit, isWeak } = rollDamage(
      actor,
      primaryTarget,
      3.0,
      terrain,
      state.synergy,
      0.2,
      1.0,
      { isKido: true }
    );
    enemies = enemies.map((e) =>
      e.uid === primaryTarget.uid ? { ...e, hp: Math.max(0, e.hp - damage) } : e
    );
    totalDamageDealt += damage;
    actor = gainActorBankaiGauge(actor, 35);
    allies[actorIndex] = actor;
    allies = finalizeAllyTurnTick(actor, terrain, logs, allies);
    logs.unshift(
      `🔮 [มหาคำร่ายต้องห้าม!!] ${actor.name} ปลดปล่อยคำร่ายเต็มบทใส่ ${primaryTarget.name} ${damage.toLocaleString()} DMG (ทะลุเกราะ 100%!)`
    );
    const nextState = advanceToNextReadyActor({
      ...state,
      allies,
      enemies,
      terrain,
      totalDamageDealt,
      playerStepCount: nextPlayerStepCount,
      turnNumber: state.turnNumber + 1,
      lastEvent: { id: Date.now(), text: `มหาคำร่ายต้องห้าม -${damage}`, type: 'ultimate', damage, target: primaryTarget.uid },
      logs: logs.slice(0, 18),
    });
    return {
      nextState,
      sfx: 'ultimate',
      animEvent: {
        id: Date.now(),
        attackerUid: actor.uid,
        isEnemy: false,
        actionType: 'releaseChant',
        vfxType: 'cero',
        vfxColor: '#c084fc',
        targetUids: [primaryTarget.uid],
        hits: [
          {
            targetUid: primaryTarget.uid,
            damage,
            isCrit,
            isWeak,
            tags: ['FULL CHANT 300%!', 'TRUE DMG', ...(isCrit ? ['CRITICAL!'] : [])],
          },
        ],
      },
    };
  }

  // 2. กดปลดปล่อยสวัสดิกะ (BANKAI) เมื่อเกจครบ 100% (เฉพาะ Rank A, S, SS, UR และไม่เสียเทิร์นหลัก)
  if (actionType === 'bankai') {
    const activation = activateBankai(actor);
    if (!activation.success) {
      logs.unshift(`⚠️ ${activation.error}`);
      return {
        nextState: {
          ...state,
          lastEvent: { id: Date.now(), text: activation.error, type: 'warning', damage: 0, target: actor.uid },
          logs: logs.slice(0, 18),
        },
        sfx: 'warning',
        animEvent: null,
      };
    }
    actor = activation.updatedUnit;
    const duration = actor.bankaiTurnsLeft;
    const healAmt = Math.round(actor.maxHp * 0.15);
    actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
    allies[actorIndex] = actor;
    const formTitle = actor.faction === 'arrancar' ? 'เรซูเรกซิออน เซกุนด้า เอตาป้า' : 'ปลดปล่อยสวัสดิกะ (BANKAI)';
    logs.unshift(
      `⚡ ${actor.name} ${formTitle}! (ATK/DEF/SPD +40% นาน ${duration} เทิร์น${actor.trueBankaiTier2 ? ' · True Bankai' : ''})`
    );
    return {
      nextState: {
        ...state,
        allies,
        lastEvent: { id: Date.now(), text: activation.message, type: 'bankai', damage: healAmt, target: actor.uid },
        logs: logs.slice(0, 18),
      },
      sfx: 'bankai',
      animEvent: {
        id: Date.now(),
        attackerUid: actor.uid,
        isEnemy: false,
        actionType: 'bankai',
        vfxType: 'bankai',
        vfxColor: '#facc15',
        targetUids: [actor.uid],
        hits: [{ targetUid: actor.uid, damage: healAmt, isHeal: true, tags: [`BANKAI ${duration}T!`, '+40% ALL STATS'] }],
      },
    };
  }

  // 3. สวม / ถอดหน้ากากไวเซิร์ด (ไม่เสียเทิร์นหลัก)
  if (actionType === 'toggleMask') {
    if (!actor.hasMask || actor.maskToggledThisTurn || actor.isBerserk) {
      return { nextState: state, sfx: null, animEvent: null };
    }
    actor.isMasked = !actor.isMasked;
    actor.maskToggledThisTurn = true;
    if (!actor.isMasked) {
      actor.maskTurnsWorn = 0;
      logs.unshift(`🎭 ${actor.name} ถอดหน้ากากฮอลโลว์ออกอย่างปลอดภัย`);
    } else {
      logs.unshift(`🎭 ${actor.name} สวมหน้ากากไวเซิร์ด! (+24% Crit, +16% ดูดเลือด)`);
    }
    allies[actorIndex] = actor;
    return {
      nextState: {
        ...state,
        allies,
        lastEvent: {
          id: Date.now(),
          text: actor.isMasked ? `${actor.name} สวมหน้ากากไวเซิร์ด!` : `${actor.name} ถอดหน้ากาก`,
          type: 'mask',
          damage: 0,
          target: actor.uid,
        },
        logs: logs.slice(0, 18),
      },
      sfx: 'mask',
      animEvent: {
        id: Date.now(),
        attackerUid: actor.uid,
        isEnemy: false,
        actionType: 'toggleMask',
        vfxType: 'mask',
        vfxColor: '#a855f7',
        targetUids: [actor.uid],
        hits: [{ targetUid: actor.uid, damage: 0, tags: [actor.isMasked ? 'HOLLOW MASK!' : 'UNMASKED'] }],
      },
    };
  }

  // 4. กรณีติด Berserk
  if (actor.isBerserk) {
    actor.berserkTurns = Math.max(0, (actor.berserkTurns || 1) - 1);
    const livingOthers = allies.filter((a) => a.hp > 0 && a.uid !== actor.uid);
    const hitAlly = livingOthers.length > 0 && Math.random() < 0.35;

    if (hitAlly) {
      const victim = livingOthers[Math.floor(Math.random() * livingOthers.length)];
      const friendlyDmg = Math.max(25, Math.round(actor.atk * 1.15));
      allies = allies.map((a) => (a.uid === victim.uid ? { ...a, hp: Math.max(1, a.hp - friendlyDmg) } : a));
      logs.unshift(`💢 [BERSERK!] ${actor.name} คลุ้มคลั่งฟัน ${victim.name} เสียหาย -${friendlyDmg} HP!`);
      if (actor.berserkTurns === 0) {
        actor.isBerserk = false;
        actor.isMasked = false;
        actor.maskTurnsWorn = 0;
      }
      allies[actorIndex] = actor;
      allies = finalizeAllyTurnTick(actor, terrain, logs, allies);
      return {
        nextState: advanceToNextReadyActor({
          ...state,
          allies,
          enemies,
          terrain,
          turnNumber: state.turnNumber + 1,
          lastEvent: { id: Date.now(), text: `BERSERK! ${actor.name} ตีเพื่อน -${friendlyDmg}`, type: 'berserk', damage: friendlyDmg, target: victim.uid },
          logs: logs.slice(0, 18),
        }),
        sfx: 'berserk',
        animEvent: {
          id: Date.now(),
          attackerUid: actor.uid,
          isEnemy: false,
          actionType: 'berserk',
          vfxType: 'slash',
          vfxColor: '#f43f5e',
          targetUids: [victim.uid],
          hits: [{ targetUid: victim.uid, damage: friendlyDmg, tags: ['BERSERK!'] }],
        },
      };
    } else {
      const { damage, isCrit, isWeak } = rollDamage(actor, primaryTarget, 2.25, terrain, state.synergy, 0.25);
      enemies = enemies.map((e) => (e.uid === primaryTarget.uid ? { ...e, hp: Math.max(0, e.hp - damage) } : e));
      totalDamageDealt += damage;
      logs.unshift(`💢 [BERSERK!] ${actor.name} คลั่งฟัน ${primaryTarget.name} ${damage.toLocaleString()} DMG!`);
      if (actor.berserkTurns === 0) {
        actor.isBerserk = false;
        actor.isMasked = false;
        actor.maskTurnsWorn = 0;
      }
      allies[actorIndex] = actor;
      allies = finalizeAllyTurnTick(actor, terrain, logs, allies);
      return {
        nextState: advanceToNextReadyActor({
          ...state,
          allies,
          enemies,
          terrain,
          totalDamageDealt,
          turnNumber: state.turnNumber + 1,
          lastEvent: { id: Date.now(), text: `BERSERK -${damage}`, type: 'crit', damage, target: primaryTarget.uid },
          logs: logs.slice(0, 18),
        }),
        sfx: 'crit',
        animEvent: {
          id: Date.now(),
          attackerUid: actor.uid,
          isEnemy: false,
          actionType: 'berserk',
          vfxType: 'slash',
          vfxColor: '#f43f5e',
          targetUids: [primaryTarget.uid],
          hits: [{ targetUid: primaryTarget.uid, damage, isCrit, isWeak, tags: ['BERSERK!', ...(isCrit ? ['CRITICAL!'] : []), ...(isWeak ? ['WEAK!'] : [])] }],
        },
      };
    }
  }

  actor.parryReady = false;
  let sfx = 'hit';
  let eventObj = { id: Date.now(), text: '', type: 'hit', damage: 0, target: primaryTarget.uid };
  const reiatsuBonusMult = 1 + (terrain?.reiatsuGainBonusPct || 0) / 100;
  const { vfxType, vfxColor } = getVfxForUnit(actor, actionType);
  let animHits = [];
  let animTargetUids = [primaryTarget.uid];

  if (actionType === 'forbiddenChant') {
    const spCost = getEffectiveSkillSpCost(actor, 35);
    if ((actor.sp ?? 0) < spCost) {
      return { nextState: state, sfx: null, animEvent: null };
    }
    const chantRes = startForbiddenFullChant(actor);
    if (!chantRes.success) {
      logs.unshift(`⚠️ ${chantRes.error}`);
      return {
        nextState: {
          ...state,
          lastEvent: { id: Date.now(), text: chantRes.error, type: 'warning', damage: 0, target: actor.uid },
          logs: logs.slice(0, 18),
        },
        sfx: 'warning',
        animEvent: null,
      };
    }
    actor = {
      ...chantRes.updatedUnit,
      sp: Math.max(0, (actor.sp ?? 0) - spCost),
    };
    logs.unshift(`📖 ${chantRes.message}`);
    eventObj = { id: Date.now(), text: chantRes.message, type: 'skill', damage: 0, target: actor.uid };
    animTargetUids = [actor.uid];
    animHits = [{ targetUid: actor.uid, damage: 0, tags: ['CHANTING 1/1'] }];
    sfx = 'skill';
  } else if (actionType === 'skip') {
    reiatsuGauge = Math.min(100, reiatsuGauge + 12);
    actor = gainActorBankaiGauge(actor, 10);
    actor.sp = Math.min(actor.maxSp || 100, (actor.sp ?? 100) + 15);
    logs.unshift(`⏭️ ${actor.name} พักสะสมแรงดันวิญญาณ (+12% Reiatsu · +15 SP)`);
    eventObj = { id: Date.now(), text: `${actor.name} NEXT · +12% Reiatsu`, type: 'info', damage: 0, target: actor.uid };
    animTargetUids = [actor.uid];
    animHits = [{ targetUid: actor.uid, damage: 0, tags: ['+12% REIATSU'] }];
    sfx = 'parry';
  } else if (actionType === 'parry') {
    actor.parryReady = true;
    actor = gainActorBankaiGauge(actor, 15);
    actor.sp = Math.min(actor.maxSp || 100, (actor.sp ?? 100) + 10);
    reiatsuGauge = Math.min(100, reiatsuGauge + Math.round(12 * reiatsuBonusMult));
    logs.unshift(`🛡️ ${actor.name} ตั้งท่า Counter / Parry พร้อมขัดจังหวะท่าชาร์จของศัตรู!`);
    eventObj = { id: Date.now(), text: `${actor.name} ตั้งท่า Counter/Parry!`, type: 'parry', damage: 0, target: actor.uid };
    animTargetUids = [actor.uid];
    animHits = [{ targetUid: actor.uid, damage: 0, tags: ['PARRY READY'] }];
    sfx = 'parry';
  } else if (actionType === 'basic') {
    const { damage, isCrit, isWeak } = rollDamage(actor, primaryTarget, 1.05, terrain, state.synergy);
    enemies = enemies.map((e) => (e.uid === primaryTarget.uid ? { ...e, hp: Math.max(0, e.hp - damage) } : e));
    totalDamageDealt += damage;
    actor = gainActorBankaiGauge(actor, 25); // +25% Bankai Gauge per basic attack
    actor.sp = Math.min(actor.maxSp || 100, (actor.sp ?? 100) + 15);
    reiatsuGauge = Math.min(100, reiatsuGauge + Math.round(18 * reiatsuBonusMult));
    if (actor.isMasked) {
      const heal = Math.round(damage * 0.16);
      actor.hp = Math.min(actor.maxHp, actor.hp + heal);
    }
    const tags = [
      ...(isCrit ? ['CRITICAL!'] : []),
      ...(isWeak ? ['WEAK!'] : []),
      ...(actor.bankaiTurnsLeft > 0 ? ['BANKAI!'] : []),
    ];
    animHits = [{ targetUid: primaryTarget.uid, damage, isCrit, isWeak, tags }];
    logs.unshift(
      `⚔️ ${actor.name} โจมตี ${primaryTarget.name} ${damage.toLocaleString()} DMG${isCrit ? ' 💥CRITICAL!' : ''}${isWeak ? ' ⚡WEAK!' : ''} (เกจบังไค ${actor.bankaiGauge}%)`
    );
    eventObj = { id: Date.now(), text: `${actor.name} -${damage}`, type: isCrit ? 'crit' : 'hit', damage, target: primaryTarget.uid };
    sfx = isCrit ? 'crit' : 'hit';
  } else if (actionType === 'skill') {
    const kit = getUnitSkillKit(actor);
    const spCost = kit.skill.spCost || 24;
    if ((actor.sp ?? 0) < spCost) {
      // Fallback safely to basic attack if SP exhausted
      return executePlayerAction(state, 'basic', targetUid);
    }
    actor.sp = Math.max(0, (actor.sp ?? 0) - spCost);

    if (actor.rarity === 'C' && actor.bankaiTurnsLeft === 0) {
      const removedCount = primaryTarget.buffs.length;
      const { damage, isCrit, isWeak } = rollDamage(
        actor,
        primaryTarget,
        1.45,
        terrain,
        state.synergy,
        0,
        0,
        { isKido: true }
      );
      enemies = enemies.map((e) =>
        e.uid === primaryTarget.uid
          ? { ...e, hp: Math.max(0, e.hp - damage), buffs: [], defDownTurns: 2 }
          : e
      );
      totalDamageDealt += damage;
      actor = gainActorBankaiGauge(actor, 35); // +35% Bankai Gauge per skill
      reiatsuGauge = Math.min(100, reiatsuGauge + Math.round(22 * reiatsuBonusMult));
      animHits = [{
        targetUid: primaryTarget.uid,
        damage,
        isCrit,
        isWeak,
        tags: ['DISMANTLE!', ...(isCrit ? ['CRITICAL!'] : []), ...(isWeak ? ['WEAK!'] : [])],
      }];
      logs.unshift(
        `🔮 ${actor.name} ใช้ "${kit.skill.name}" [DISMANTLE!] ล้างบัฟ (${removedCount}) + เจาะเกราะ ทำ ${damage.toLocaleString()} DMG`
      );
      eventObj = { id: Date.now(), text: `DISMANTLE! -${damage}`, type: 'skill', damage, target: primaryTarget.uid };
      sfx = 'skill';
    } else if (actor.rarity === 'B' && actor.bankaiTurnsLeft === 0) {
      const { damage, isCrit, isWeak } = rollDamage(
        actor,
        primaryTarget,
        1.32,
        terrain,
        state.synergy,
        0,
        0,
        { isKido: true }
      );
      enemies = enemies.map((e) => (e.uid === primaryTarget.uid ? { ...e, hp: Math.max(0, e.hp - damage) } : e));
      totalDamageDealt += damage;
      allies = allies.map((a) =>
        a.hp > 0 ? { ...a, atb: Math.min(990, a.atb + 320), hasteTurns: Math.max(a.hasteTurns, 2) } : a
      );
      actor = allies[actorIndex];
      actor = gainActorBankaiGauge(actor, 35);
      reiatsuGauge = Math.min(100, reiatsuGauge + Math.round(22 * reiatsuBonusMult));
      animHits = [{
        targetUid: primaryTarget.uid,
        damage,
        isCrit,
        isWeak,
        tags: ['SHUNPO +32%', ...(isCrit ? ['CRITICAL!'] : []), ...(isWeak ? ['WEAK!'] : [])],
      }];
      logs.unshift(`💨 ${actor.name} ใช้ "${kit.skill.name}" เร่งเกจ Action Bar ทั้งทีม +32% + ทำ ${damage.toLocaleString()} DMG!`);
      eventObj = { id: Date.now(), text: `SHUNPO +32%! -${damage}`, type: 'skill', damage, target: primaryTarget.uid };
      sfx = 'skill';
    } else {
      const inBankai = actor.bankaiTurnsLeft > 0;
      const mult = inBankai ? 2.65 : 1.85;
      const ignoreDef = inBankai ? 0.4 : 0.15;
      const hitList = inBankai ? enemies.filter((e) => e.hp > 0) : [primaryTarget];
      animTargetUids = hitList.map((e) => e.uid);

      let sumSkillDmg = 0;
      animHits = hitList.map((t) => {
        const { damage, isCrit, isWeak } = rollDamage(
          actor,
          t,
          mult,
          terrain,
          state.synergy,
          0.12,
          ignoreDef,
          { isKido: actor.meridianPath === 'A' }
        );
        sumSkillDmg += damage;
        enemies = enemies.map((e) => (e.uid === t.uid ? { ...e, hp: Math.max(0, e.hp - damage) } : e));
        return {
          targetUid: t.uid,
          damage,
          isCrit,
          isWeak,
          tags: [
            ...(inBankai ? ['BANKAI!'] : []),
            ...(isCrit ? ['CRITICAL!'] : []),
            ...(isWeak ? ['WEAK!'] : []),
          ],
        };
      });

      totalDamageDealt += sumSkillDmg;
      actor = gainActorBankaiGauge(actor, 35); // +35% Bankai Gauge per skill
      actor.skillCdLeft = Math.max(0, 2 - (actor.shikaiCdReduction || 0));
      reiatsuGauge = Math.min(100, reiatsuGauge + Math.round(24 * reiatsuBonusMult));
      if (inBankai) {
        allies = allies.map((a) => (a.hp > 0 ? { ...a, hp: Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.1)) } : a));
        actor = allies[actorIndex];
      }
      if (actor.isMasked) {
        actor.hp = Math.min(actor.maxHp, actor.hp + Math.round(sumSkillDmg * 0.14));
      }
      logs.unshift(`⚡ ${actor.name} ใช้ "${kit.skill.name}" ทำดาเมจรวม ${sumSkillDmg.toLocaleString()} DMG!`);
      eventObj = { id: Date.now(), text: `${kit.skill.name} -${sumSkillDmg}`, type: 'skill', damage: sumSkillDmg, target: primaryTarget.uid };
      sfx = 'skill';
    }
  } else if (actionType === 'ultimate') {
    const isTrueBankaiTier2 = actor.bankaiTurnsLeft > 0 && Boolean(actor.trueBankaiTier2);
    const overdrive = isOverdriveWindow(state);
    if (reiatsuGauge < 100 && !overdrive && !isTrueBankaiTier2) {
      return { nextState: state, sfx: null, animEvent: null };
    }

    const kit = getUnitSkillKit(actor);
    const baseMult = isTrueBankaiTier2
      ? 4.5
      : actor.rarity === 'UR'
        ? 3.85
        : actor.rarity === 'SS'
          ? 3.45
          : 3.05;
    const finalMult = overdrive ? baseMult * 1.45 : baseMult;
    const ignorePct = isTrueBankaiTier2 ? 0.55 : 0.35;
    const livingTargets = enemies.filter((e) => e.hp > 0);
    animTargetUids = livingTargets.map((e) => e.uid);

    let sumUltDmg = 0;
    animHits = livingTargets.map((t) => {
      const { damage, isCrit, isWeak } = rollDamage(actor, t, finalMult, terrain, state.synergy, 0.22, ignorePct);
      sumUltDmg += damage;
      enemies = enemies.map((e) =>
        e.uid === t.uid
          ? { ...e, hp: Math.max(0, e.hp - damage), atb: Math.max(0, e.atb - 480) }
          : e
      );
      return {
        targetUid: t.uid,
        damage,
        isCrit,
        isWeak,
        tags: [
          isTrueBankaiTier2 ? 'TRUE BANKAI II!' : actor.bankaiTurnsLeft > 0 ? 'BANKAI!' : overdrive ? 'OVERDRIVE!' : 'REIATSU CLASH!',
          ...(isCrit ? ['CRITICAL!'] : []),
          ...(isWeak ? ['WEAK!'] : []),
        ],
      };
    });

    totalDamageDealt += sumUltDmg;
    actor = gainActorBankaiGauge(actor, 30);

    if (isTrueBankaiTier2) {
      actor.sp = Math.max(0, (actor.sp ?? 0) - 35);
      reiatsuGauge = Math.max(0, reiatsuGauge - 50);
      logs.unshift(
        `👑 [TRUE BANKAI TIER-2!!] ${actor.name} ปลดปล่อย "${kit.ultimate.name}" กวาดสนาม ${sumUltDmg.toLocaleString()} DMG!`
      );
      eventObj = { id: Date.now(), text: `TRUE BANKAI II! -${sumUltDmg}`, type: 'ultimate', damage: sumUltDmg, target: primaryTarget.uid };
      sfx = 'overdrive';
    } else if (overdrive) {
      reiatsuGauge = Math.max(0, reiatsuGauge - 40);
      actor.stunTurns = 1;
      actor.weaponDurability = Math.max(10, (actor.weaponDurability ?? 100) - 18);
      logs.unshift(
        `💥 [OVERDRIVE!!] ${actor.name} ฝืนใช้ "${kit.ultimate.name}" ซ้อนเทิร์น! รวม ${sumUltDmg.toLocaleString()} DMG (ติด Stun 1T)`
      );
      eventObj = { id: Date.now(), text: `OVERDRIVE!! -${sumUltDmg}`, type: 'overdrive', damage: sumUltDmg, target: primaryTarget.uid };
      sfx = 'overdrive';
    } else {
      reiatsuGauge = 0;
      logs.unshift(
        `🌊 [REIATSU CLASH!] ${actor.name} ปลดปล่อย "${kit.ultimate.name}" กวาดทั้งสนาม ${sumUltDmg.toLocaleString()} DMG!`
      );
      eventObj = { id: Date.now(), text: `REIATSU CLASH! -${sumUltDmg}`, type: 'ultimate', damage: sumUltDmg, target: primaryTarget.uid };
      sfx = 'ultimate';
    }

    lastPlayerUltStep = nextPlayerStepCount;

    if ((actor.rarity === 'SS' || actor.rarity === 'UR') && !terrain.destroyed) {
      terrain = {
        ...SCORCHED_TERRAIN,
        bgTheme: terrain.bgTheme?.startsWith('zone_') ? terrain.bgTheme : SCORCHED_TERRAIN.bgTheme,
      };
      logs.unshift(`🔥 [สนามรบถูกทำลาย!] พลังระดับ ${actor.rarity} ของ ${actor.name} เผาพื้นที่เป็น "ทะเลเพลิงวิญญาณ"!`);
    }
  }

  allies[actorIndex] = actor;
  allies = finalizeAllyTurnTick(actor, terrain, logs, allies);

  const nextState = advanceToNextReadyActor({
    ...state,
    allies,
    enemies,
    terrain,
    reiatsuGauge,
    lastPlayerUltStep,
    playerStepCount: nextPlayerStepCount,
    totalDamageDealt,
    turnNumber: state.turnNumber + 1,
    lastEvent: eventObj,
    logs: logs.slice(0, 18),
  });

  return {
    nextState,
    sfx,
    animEvent: {
      id: Date.now(),
      attackerUid: actor.uid,
      isEnemy: false,
      actionType,
      vfxType,
      vfxColor,
      targetUids: animTargetUids,
      hits: animHits,
    },
  };
}

/**
 * ดำเนินการเทิร์นของศัตรู / ฮอลโลว์ที่ถึงคิว (+15% Bankai Gauge เมื่อถูกโจมตี & โอกาสขัดจังหวะคำร่าย)
 */
export function executeEnemyTurn(state) {
  if (state.phase !== 'ENEMY_TURN') return { nextState: state, sfx: null, animEvent: null };

  let allies = state.allies.map((a) => ({ ...a }));
  let enemies = state.enemies.map((e) => ({ ...e, buffs: [...(e.buffs || [])] }));
  const terrain = state.terrain;
  const logs = [...state.logs];
  let reiatsuGauge = state.reiatsuGauge;
  let totalDamageDealt = state.totalDamageDealt;
  let sfx = 'enemyHit';
  let eventObj = { id: Date.now(), text: '', type: 'enemyHit', damage: 0, target: 'allies' };

  const actorIdx = enemies.findIndex((e) => e.uid === state.activeUid && e.hp > 0);
  const attacker = actorIdx >= 0 ? enemies[actorIdx] : getLivingEnemies({ enemies })[0];
  if (!attacker) {
    return { nextState: advanceToNextReadyActor(state), sfx: null, animEvent: null };
  }

  if (attacker.defDownTurns > 0) attacker.defDownTurns -= 1;

  // 1. ทะเลเพลิง DoT
  if (terrain?.dotHpPct > 0 && attacker.hp > 0) {
    const enemyBurn = Math.max(20, Math.round(attacker.maxHp * (terrain.dotHpPct / 100) * 0.45));
    attacker.hp = Math.max(0, attacker.hp - enemyBurn);
    totalDamageDealt += enemyBurn;
    enemies[actorIdx >= 0 ? actorIdx : 0] = attacker;
    logs.unshift(`🔥 ทะเลเพลิงเผา ${attacker.name} -${enemyBurn.toLocaleString()} HP!`);
    if (attacker.hp <= 0) {
      return {
        nextState: advanceToNextReadyActor({
          ...state,
          allies,
          enemies,
          totalDamageDealt,
          lastEvent: { id: Date.now(), text: `ไฟเผา ${attacker.name} สิ้นชีพ`, type: 'ultimate', damage: enemyBurn, target: attacker.uid },
          logs: logs.slice(0, 18),
        }),
        sfx: 'ultimate',
        animEvent: {
          id: Date.now(),
          attackerUid: attacker.uid,
          isEnemy: true,
          actionType: 'burn',
          vfxType: 'fire',
          vfxColor: '#f97316',
          targetUids: [attacker.uid],
          hits: [{ targetUid: attacker.uid, damage: enemyBurn, tags: ['BURN!'] }],
        },
      };
    }
  }

  const aliveAllies = allies.filter((a) => a.hp > 0);
  if (aliveAllies.length === 0) {
    return {
      nextState: finalizeCombatOutcome({ ...state, allies, enemies }, 'DEFEAT'),
      sfx: null,
      animEvent: null,
    };
  }

  let animTargetUids = [];
  let animHits = [];
  let vfxType = 'cero';
  let vfxColor = '#f43f5e';

  // 2. Boss Charge & Counter / Parry
  if (attacker.isBoss && attacker.chargeTurnsLeft > 0) {
    attacker.chargeTurnsLeft = 0;
    const parryDefender = aliveAllies.find((a) => a.parryReady);

    if (parryDefender) {
      const { damage: counterDmg, isCrit } = rollDamage(parryDefender, attacker, 1.75, terrain, state.synergy, 0.25);
      attacker.hp = Math.max(0, attacker.hp - counterDmg);
      attacker.atb = Math.max(0, attacker.atb - 350);
      totalDamageDealt += counterDmg;
      const chipDmg = Math.max(8, Math.round(attacker.atk * 0.25));
      allies = allies.map((a) =>
        a.uid === parryDefender.uid
          ? gainActorBankaiGauge({ ...a, parryReady: false, hp: Math.max(1, a.hp - chipDmg) }, 15)
          : a
      );
      reiatsuGauge = Math.min(100, reiatsuGauge + 22);
      logs.unshift(
        `🛡️ [COUNTER / PARRY!!] ${parryDefender.name} ปัดป้อง "${attacker.chargingSkill}" สำเร็จ! สวนกลับ ${counterDmg.toLocaleString()} DMG!`
      );
      attacker.chargingSkill = null;
      eventObj = { id: Date.now(), text: `PARRY! สวนกลับ -${counterDmg}`, type: 'parry', damage: counterDmg, target: attacker.uid };
      animTargetUids = [attacker.uid];
      animHits = [{ targetUid: attacker.uid, damage: counterDmg, isCrit, tags: ['PARRY!', ...(isCrit ? ['CRITICAL!'] : [])] }];
      vfxType = 'parry';
      vfxColor = '#10b981';
      sfx = 'parry';
    } else {
      let totalHit = 0;
      const hitRecords = [];
      allies = allies.map((a) => {
        if (a.hp <= 0) return a;
        const dodgeRate = ((terrain?.dodgeBonusPct || 0) + (a.dodgePct || 0)) / 100;
        const dodged = Math.random() < dodgeRate;
        if (dodged) {
          hitRecords.push({ targetUid: a.uid, damage: 0, tags: ['DODGE!'] });
          return a;
        }
        const { damage, isCrit } = rollDamage(attacker, a, 1.38, terrain, null);
        totalHit += damage;
        const inflictedSilence = a.chantingTurns > 0 && Math.random() < 0.22 ? 1 : a.silenceTurns || 0;
        hitRecords.push({
          targetUid: a.uid,
          damage,
          isCrit,
          tags: [
            ...(isCrit ? ['CRITICAL!'] : []),
            ...(inflictedSilence > (a.silenceTurns || 0) ? ['SILENCED!'] : []),
          ],
        });
        return gainActorBankaiGauge(
          { ...a, hp: Math.max(0, a.hp - damage), silenceTurns: inflictedSilence },
          15
        );
      });
      logs.unshift(`💥 ${attacker.name} ปล่อย "${attacker.chargingSkill || 'กรัน เรย์ เซโร่'}" ใส่ทั้งทีมรวม ${totalHit.toLocaleString()} DMG!`);
      attacker.chargingSkill = null;
      eventObj = { id: Date.now(), text: `บอสโจมตีหมู่ -${totalHit}`, type: 'enemyUlt', damage: totalHit, target: 'allies' };
      animTargetUids = aliveAllies.map((a) => a.uid);
      animHits = hitRecords;
      vfxType = 'cero';
      vfxColor = '#f43f5e';
      sfx = 'enemyUlt';
    }
  } else if (attacker.isBoss && state.turnNumber % 4 === 0) {
    attacker.chargeTurnsLeft = 1;
    attacker.chargingSkill = 'กรัน เรย์ เซโร่ ทำลายล้าง';
    if ((attacker.buffs || []).length < 2) {
      attacker.buffs = [...(attacker.buffs || []), { id: 'boss_surge', name: 'คลั่งเรย์ชิ (+20% ATK)', atkPct: 0.2 }];
    }
    logs.unshift(`⚠️ [คำเตือน] ${attacker.name} กำลังชาร์จ "${attacker.chargingSkill}" — กด Counter / Parry หรือ Dispel ด่วน!`);
    eventObj = { id: Date.now(), text: 'บอสกำลังชาร์จท่าไม้ตาย! กด Parry!', type: 'warning', damage: 0, target: attacker.uid };
    animTargetUids = [attacker.uid];
    animHits = [{ targetUid: attacker.uid, damage: 0, tags: ['CHARGING!'] }];
    vfxType = 'warning';
    vfxColor = '#f59e0b';
    sfx = 'warning';
  } else {
    const chantingAlly = aliveAllies.find((a) => a.chantingTurns > 0);
    const target = chantingAlly && Math.random() < 0.55
      ? chantingAlly
      : aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    const dodgeRate = ((terrain?.dodgeBonusPct || 0) + (target.dodgePct || 0)) / 100;
    const dodged = Math.random() < dodgeRate;

    if (dodged) {
      logs.unshift(`💨 ${target.name} หลบการโจมตีของ ${attacker.name} ได้!`);
      eventObj = { id: Date.now(), text: `${target.name} หลบหลีก!`, type: 'parry', damage: 0, target: target.uid };
      animTargetUids = [target.uid];
      animHits = [{ targetUid: target.uid, damage: 0, tags: ['DODGE!'] }];
      vfxType = 'parry';
      vfxColor = '#38bdf8';
      sfx = 'parry';
    } else if (target.parryReady) {
      const { damage: counterDmg, isCrit } = rollDamage(target, attacker, 1.5, terrain, state.synergy, 0.15);
      attacker.hp = Math.max(0, attacker.hp - counterDmg);
      totalDamageDealt += counterDmg;
      allies = allies.map((a) =>
        a.uid === target.uid
          ? gainActorBankaiGauge({ ...a, parryReady: false, hp: Math.max(1, a.hp - 12) }, 15)
          : a
      );
      logs.unshift(`🛡️ ${target.name} Parry การโจมตีของ ${attacker.name} สวนกลับ ${counterDmg.toLocaleString()} DMG!`);
      eventObj = { id: Date.now(), text: `PARRY สวนกลับ -${counterDmg}`, type: 'parry', damage: counterDmg, target: attacker.uid };
      animTargetUids = [attacker.uid];
      animHits = [{ targetUid: attacker.uid, damage: counterDmg, isCrit, tags: ['PARRY!'] }];
      vfxType = 'parry';
      vfxColor = '#10b981';
      sfx = 'parry';
    } else {
      const { damage, isCrit } = rollDamage(attacker, target, 1.02, terrain, null);
      const hitSilence = target.chantingTurns > 0 && Math.random() < 0.25 ? 1 : target.silenceTurns || 0;
      allies = allies.map((a) =>
        a.uid === target.uid
          ? gainActorBankaiGauge({ ...a, hp: Math.max(0, a.hp - damage), silenceTurns: hitSilence }, 15)
          : a
      );
      logs.unshift(
        `🩸 ${attacker.name} โจมตี ${target.name} -${damage.toLocaleString()} HP${hitSilence > (target.silenceTurns || 0) ? ' (SILENCE!)' : ''}`
      );
      eventObj = { id: Date.now(), text: `${target.name} ถูกตี -${damage}`, type: 'enemyHit', damage, target: target.uid };
      animTargetUids = [target.uid];
      animHits = [
        {
          targetUid: target.uid,
          damage,
          isCrit,
          tags: [
            ...(isCrit ? ['CRITICAL!'] : []),
            ...(hitSilence > (target.silenceTurns || 0) ? ['SILENCED!'] : []),
          ],
        },
      ];
      vfxType = attacker.isBoss ? 'cero' : 'slash';
      vfxColor = '#fb7185';
    }
  }

  if (actorIdx >= 0) enemies[actorIdx] = attacker;

  const nextState = advanceToNextReadyActor({
    ...state,
    allies,
    enemies,
    reiatsuGauge,
    totalDamageDealt,
    turnNumber: state.turnNumber + 1,
    lastEvent: eventObj,
    logs: logs.slice(0, 18),
  });

  return {
    nextState,
    sfx,
    animEvent: {
      id: Date.now(),
      attackerUid: attacker.uid,
      isEnemy: true,
      actionType: 'enemyAttack',
      vfxType,
      vfxColor,
      targetUids: animTargetUids,
      hits: animHits,
    },
  };
}

/**
 * สมองกล Auto-Battle AI เลือกแอ็กชันและเป้าหมายที่แพ้ธาตุ (WEAK!)
 */
export function pickBestAutoAction(state) {
  const actor = state.allies.find((a) => a.uid === state.activeUid);
  const livingEnemies = getLivingEnemies(state);
  if (!actor) return { actionType: 'basic', targetUid: livingEnemies[0]?.uid || null };

  const weakTarget = livingEnemies.find((e) => e.weakElement === actor.element) || livingEnemies[0];
  const targetUid = weakTarget?.uid || null;

  if ((actor.chantingTurns > 0 || actor.isChantingFullKido) && actor.stunTurns === 0 && actor.silenceTurns === 0) {
    return { actionType: 'releaseChant', targetUid };
  }

  const currentBankai = actor.bankaiGauge ?? actor.rage ?? 0;
  if (
    isBankaiEligibleRank(actor.rarity) &&
    !actor.isBankaiActive &&
    actor.bankaiTurnsLeft === 0 &&
    currentBankai >= 100
  ) {
    return { actionType: 'bankai', targetUid };
  }

  if (actor.hasMask && !actor.maskToggledThisTurn && !actor.isBerserk) {
    if (actor.isMasked && actor.maskTurnsWorn >= 2) return { actionType: 'toggleMask', targetUid };
    if (!actor.isMasked && actor.maskDurability > 25 && actor.maskTurnsWorn === 0) return { actionType: 'toggleMask', targetUid };
  }

  const bossCharging = livingEnemies.some((e) => e.chargeTurnsLeft > 0);
  if (bossCharging && !state.allies.some((a) => a.parryReady)) {
    return { actionType: 'parry', targetUid };
  }

  if (isBankaiEligibleRank(actor.rarity) && actor.bankaiTurnsLeft > 0 && actor.trueBankaiTier2 && (actor.sp ?? 0) >= 35) {
    return { actionType: 'ultimate', targetUid };
  }

  if (state.reiatsuGauge >= 100) {
    return { actionType: 'ultimate', targetUid };
  }

  const spCostChant = getEffectiveSkillSpCost(actor, 35);
  if (
    ['C', 'B'].includes(actor.rarity) &&
    (actor.unlockedNodes ?? actor.meridianLevel ?? 0) >= 7 &&
    !actor.isChantingFullKido &&
    actor.chantingTurns === 0 &&
    (actor.sp ?? 0) >= spCostChant &&
    Math.random() < 0.45
  ) {
    return { actionType: 'forbiddenChant', targetUid };
  }

  const kit = getUnitSkillKit(actor);
  const buffedEnemy = livingEnemies.find((e) => (e.buffs || []).length > 0);
  if (actor.rarity === 'C' && buffedEnemy && (actor.sp ?? 0) >= kit.skill.spCost) {
    return { actionType: 'skill', targetUid: buffedEnemy.uid };
  }
  if ((actor.sp ?? 0) >= kit.skill.spCost && (actor.rarity === 'B' || actor.bankaiTurnsLeft > 0 || Math.random() < 0.65)) {
    return { actionType: 'skill', targetUid };
  }
  return { actionType: 'basic', targetUid };
}
