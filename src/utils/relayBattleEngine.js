// ============================================================================
// Phase-Based 1v1 Relay Battle Engine (Squad Relay, Tactical Switch & Bench Assist)
// Supported Interface & Math Formulas:
// interface Fighter {
//   id: string;
//   name: string;
//   race: 'REAPER' | 'ARRANCAR';
//   affinity: 'ZANJUTSU' | 'HOHO' | 'KIDO';
//   maxHp: number;
//   hp: number;
//   atk: number;
//   def: number;
//   spd: number;
//   bankaiGauge: number; // 0 - 100
//   isBankaiAwakened: boolean;
// }
// ============================================================================

import {
  initCombatSession as initLegacyCombatSession,
  getEffectiveActorSpeed,
  getUnitSkillKit,
  isBankaiEligibleRank,
  mergeCombatLoot,
} from './turnBasedEngine';
import { CHARACTER_POOL } from '../data/characters';
import { ARRANCAR_POOL } from '../data/arrancars';
import { REAPER_POOL } from '../data/reapers';
import { UPDATED_ROSTER, getCharacterTemplateById } from '../data/characterTemplates';
import { MASK_POOL } from '../data/masks';

export {
  getEffectiveActorSpeed,
  getUnitSkillKit,
  isBankaiEligibleRank,
  mergeCombatLoot,
  UPDATED_ROSTER,
  getCharacterTemplateById,
};

export const MAX_TEAM_COST = 15;

export const RANK_COST_MAP = {
  C: 1,
  B: 2,
  A: 3,
  S: 5,
  SS: 5,
  UR: 5,
};

export function getUnitRank(unit) {
  const raw = String(unit?.rank || unit?.rarity || 'C').toUpperCase();
  if (RANK_COST_MAP[raw] !== undefined) return raw;
  return 'C';
}

export function getUnitTeamCost(unit) {
  const rank = getUnitRank(unit);
  return RANK_COST_MAP[rank] ?? 1;
}

export function calculateTeamCost(units = []) {
  return (units || []).reduce((sum, u) => sum + (u ? getUnitTeamCost(u) : 0), 0);
}

/**
 * Resolves Awakening Type: 'BANKAI' | 'HOLLOW_MASK' | 'NONE'
 * - All 50 Soul Reapers (reaper_01..reaper_50) -> 'HOLLOW_MASK' (signature Hollow Mask enabled for combat testing)
 * - Captains / Rank A / S / SS / UR non-Reapers -> 'BANKAI'
 * - Rank C / B Visored (or wearing a Hollow Mask) -> 'HOLLOW_MASK'
 * - Standard Rank C / B non-Reapers -> 'NONE'
 */
export function getUnitAwakeningType(unit) {
  if (!unit) return 'NONE';
  const isCaptain =
    unit?.faction === 'captain' ||
    String(unit?.id || '').includes('captain') ||
    /captain_\d+/i.test(String(unit?.image || ''));
  const isSoulReaper =
    !isCaptain &&
    !unit?.isArrancar &&
    unit?.faction !== 'arrancar' &&
    (unit?.faction === 'reaper' || /reaper_\d+/i.test(String(unit?.image || '')));

  if (isSoulReaper) {
    return 'HOLLOW_MASK';
  }
  const rank = getUnitRank(unit);
  if (['A', 'S', 'SS', 'UR'].includes(rank)) {
    return 'BANKAI';
  }
  const explicit = String(unit?.awakeningType || '').toUpperCase();
  if (explicit === 'BANKAI' || explicit === 'HOLLOW_MASK') {
    return explicit;
  }
  if (unit?.isVisored || unit?.hasHollowMask || Boolean(unit?.equippedMask)) {
    return 'HOLLOW_MASK';
  }
  return 'NONE';
}

export const AFFINITY_TYPES = {
  ZANJUTSU: 'ZANJUTSU', // สายฟัน
  HOHO: 'HOHO',         // สายความเร็ว
  KIDO: 'KIDO',         // สายวิถีมาร
};

export const RACE_TYPES = {
  REAPER: 'REAPER',     // ยมทูต
  ARRANCAR: 'ARRANCAR', // อารันคาร์
};

export const AFFINITY_CONFIG = {
  ZANJUTSU: {
    key: 'ZANJUTSU',
    nameTh: 'สายฟัน (Zanjutsu)',
    shortTh: 'สายฟัน',
    beats: 'HOHO',
    losesTo: 'KIDO',
    icon: '🗡️',
    colorHex: '#f59e0b',
    borderClass: 'border-amber-500/50',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    textClass: 'text-amber-400',
  },
  HOHO: {
    key: 'HOHO',
    nameTh: 'สายความเร็ว (Hohō)',
    shortTh: 'สายความเร็ว',
    beats: 'KIDO',
    losesTo: 'ZANJUTSU',
    icon: '⚡',
    colorHex: '#38bdf8',
    borderClass: 'border-sky-500/50',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    textClass: 'text-sky-400',
  },
  KIDO: {
    key: 'KIDO',
    nameTh: 'สายวิถีมาร (Kidō)',
    shortTh: 'สายวิถีมาร',
    beats: 'ZANJUTSU',
    losesTo: 'HOHO',
    icon: '🔮',
    colorHex: '#c084fc',
    borderClass: 'border-purple-500/50',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    textClass: 'text-purple-400',
  },
  // Lowercase aliases for backward compatibility
  zanjutsu: {
    key: 'ZANJUTSU',
    nameTh: 'สายฟัน (Zanjutsu)',
    shortTh: 'สายฟัน',
    beats: 'HOHO',
    losesTo: 'KIDO',
    icon: '🗡️',
    colorHex: '#f59e0b',
    borderClass: 'border-amber-500/50',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    textClass: 'text-amber-400',
  },
  hoho: {
    key: 'HOHO',
    nameTh: 'สายความเร็ว (Hohō)',
    shortTh: 'สายความเร็ว',
    beats: 'KIDO',
    losesTo: 'ZANJUTSU',
    icon: '⚡',
    colorHex: '#38bdf8',
    borderClass: 'border-sky-500/50',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    textClass: 'text-sky-400',
  },
  kido: {
    key: 'KIDO',
    nameTh: 'สายวิถีมาร (Kidō)',
    shortTh: 'สายวิถีมาร',
    beats: 'ZANJUTSU',
    losesTo: 'HOHO',
    icon: '🔮',
    colorHex: '#c084fc',
    borderClass: 'border-purple-500/50',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    textClass: 'text-purple-400',
  },
};

export const RACE_CONFIG = {
  REAPER: {
    key: 'REAPER',
    nameTh: 'ยมทูต (Soul Reaper)',
    shortTh: 'ยมทูต',
    icon: '⚔️',
    textClass: 'text-indigo-300',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
  },
  ARRANCAR: {
    key: 'ARRANCAR',
    nameTh: 'อารันคาร์ (Arrancar)',
    shortTh: 'อารันคาร์',
    icon: '💀',
    textClass: 'text-rose-300',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
  reaper: {
    key: 'REAPER',
    nameTh: 'ยมทูต (Soul Reaper)',
    shortTh: 'ยมทูต',
    icon: '⚔️',
    textClass: 'text-indigo-300',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
  },
  arrancar: {
    key: 'ARRANCAR',
    nameTh: 'อารันคาร์ (Arrancar)',
    shortTh: 'อารันคาร์',
    icon: '💀',
    textClass: 'text-rose-300',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
};

/**
 * Resolves discipline affinity ('ZANJUTSU' | 'HOHO' | 'KIDO') for a character.
 */
export function getUnitAffinity(unit) {
  const explicit = String(unit?.affinity || '').toUpperCase();
  if (explicit === 'ZANJUTSU' || explicit === 'HOHO' || explicit === 'KIDO') {
    return explicit;
  }

  const kidoType = unit?.kidoType ? String(unit.kidoType).toUpperCase() : '';
  const squad = unit?.squad ? String(unit.squad) : '';
  const role = String(unit?.role || unit?.roleLabel || '').toLowerCase();
  const speed = Number(unit?.speed || unit?.spd || 100);

  // Specific Captain IDs (extract numeric ID safely from sourceId/id/uid)
  const rawIdCandidate = unit?.sourceId ?? unit?.templateId ?? unit?.id ?? unit?.uid ?? 0;
  const parsedId = Number(rawIdCandidate);
  const idNum = Number.isFinite(parsedId)
    ? parsedId
    : Number(String(rawIdCandidate).match(/\d+/)?.[0] || 0);
  if (idNum === 1 || idNum === 8 || idNum === 9 || idNum === 11 || idNum === 13 || idNum === 14) {
    return 'ZANJUTSU';
  }
  if (idNum === 6 || idNum === 7 || idNum === 10 || idNum === 15) {
    return 'HOHO';
  }
  if (idNum === 2 || idNum === 3 || idNum === 4 || idNum === 5 || idNum === 12) {
    return 'KIDO';
  }

  // Speed / Hohō checks
  if (speed >= 135 || role.includes('ความเร็ว') || role.includes('speed') || kidoType === 'BUFF' || squad.includes('หน่วยที่ 2') || squad.includes('หน่วยที่ 3')) {
    return 'HOHO';
  }

  // Kidō / Support checks
  if (kidoType === 'HADO' || kidoType === 'BAKUDO' || kidoType === 'KAIDO' || role.includes('วิถีมาร') || role.includes('kido') || role.includes('ซัพพอร์ต')) {
    return 'KIDO';
  }

  // Zanjutsu (Slash / Sword / Tank)
  if (squad.includes('หน่วยที่ 11') || squad.includes('หน่วยที่ 8') || role.includes('ฟัน') || role.includes('dps') || role.includes('tank')) {
    return 'ZANJUTSU';
  }

  const list = ['ZANJUTSU', 'HOHO', 'KIDO'];
  return list[Math.abs(idNum) % 3];
}

/**
 * Resolves race ('REAPER' | 'ARRANCAR') for a character.
 */
export function getUnitRace(unit) {
  const explicit = String(unit?.race || '').toUpperCase();
  if (explicit === 'REAPER' || explicit === 'ARRANCAR') {
    return explicit;
  }
  if (
    unit?.faction === 'arrancar' ||
    unit?.isArrancar ||
    unit?.title?.includes('เอสปาด้า') ||
    unit?.title?.includes('นูเมรอส') ||
    unit?.name?.includes('Espada') ||
    unit?.name?.includes('Arrancar') ||
    unit?.isEnemy
  ) {
    return 'ARRANCAR';
  }
  return 'REAPER';
}

/**
 * Exact function requested:
 * Returns the affinity multiplier between attacker and defender.
 * วงจรแพ้ทาง 3 สาย + โบนัสข้ามเผ่าพันธุ์
 */
export function getAffinityMultiplier(attacker, defender) {
  let mod = 1.0;
  const atkAff = String(attacker?.affinity || getUnitAffinity(attacker)).toUpperCase();
  const defAff = String(defender?.affinity || getUnitAffinity(defender)).toUpperCase();
  const atkRace = String(attacker?.race || getUnitRace(attacker)).toUpperCase();
  const defRace = String(defender?.race || getUnitRace(defender)).toUpperCase();

  // วงจรแพ้ทาง 3 สาย
  if (
    (atkAff === 'ZANJUTSU' && defAff === 'HOHO') ||
    (atkAff === 'HOHO' && defAff === 'KIDO') ||
    (atkAff === 'KIDO' && defAff === 'ZANJUTSU')
  ) {
    mod *= 1.25;
  } else if (atkAff !== defAff) {
    mod *= 0.85;
  }
  // โบนัสข้ามเผ่าพันธุ์
  if (atkRace !== defRace) {
    mod *= 1.10;
  }
  return Number(mod.toFixed(4));
}

/**
 * Exact function requested:
 * Calculates damage with diminishing defense, skill multipliers, affinity mod,
 * inheritance buff (+8% per fallen ally), critical hit, and random variance.
 */
export function calculateDamage(
  attacker,
  defender,
  actionType = 'BASIC',
  fallenAlliesCount = 0 // 0 ถึง 4
) {
  const normAction = String(actionType).toUpperCase();
  const skillMultiplier = Number(attacker?.specialSkill?.multiplier || 1.6);
  const bankaiBurstMultiplier = Number(attacker?.awakening?.initialBurstMultiplier || 1.90);
  const skillMultipliers = {
    BASIC: 1.0,
    SKILL: skillMultiplier,
    BANKAI: bankaiBurstMultiplier,
  };
  const skillMod = skillMultipliers[normAction] || 1.0;

  const isAttackerMasked = Boolean(attacker?.isMasked && (attacker?.maskTurnsLeft || 0) > 0);
  const isAttackerBankaiForm = Boolean(
    (attacker?.bankaiTurnsLeft || 0) > 0 ||
      (normAction === 'BANKAI' && (attacker?.awakening?.type === 'BANKAI' || attacker?.awakeningType === 'BANKAI'))
  );

  let atkBonusRatio = 0;
  if (isAttackerMasked) {
    atkBonusRatio += Number(attacker?.awakening?.atkBonusPercent ?? 0.45);
  } else if (isAttackerBankaiForm) {
    atkBonusRatio += Number(attacker?.awakening?.atkBonusPercent ?? 0.35);
  }
  const effectiveAtk = attacker.atk * (1 + atkBonusRatio);

  // Armor Penetration: Bankai 20% + Hollow Mask 35% + Hollow Resonance +10%
  let armorPenRatio = 0;
  if (isAttackerMasked) {
    armorPenRatio += Number(attacker?.awakening?.armorPenetration ?? 0.35);
  } else if (isAttackerBankaiForm || normAction === 'BANKAI') {
    armorPenRatio += Number(attacker?.awakening?.armorPenetration ?? 0.20);
  }
  if ((attacker?.hollowResonanceArmorPenPct || 0) > 0) {
    armorPenRatio += attacker.hollowResonanceArmorPenPct / 100;
  }
  armorPenRatio = Math.min(0.9, armorPenRatio);

  let effectiveDef = defender.def * (1 - armorPenRatio);
  if (defender.defDownTurns > 0) {
    effectiveDef *= (1 - (defender.defDownPct || 15) / 100);
  }
  // 1-turn Fatigue debuff (-20% DEF) after Hollow Mask expires
  if ((defender.fatigueTurns || 0) > 0) {
    effectiveDef *= 0.80;
  }
  effectiveDef = Math.max(0, effectiveDef);

  const baseDamage = (effectiveAtk * skillMod) * (100 / (100 + effectiveDef));

  const affinityMod = getAffinityMultiplier(attacker, defender);
  const inheritanceBuff = 1 + (0.08 * Math.min(4, Math.max(0, fallenAlliesCount))); // +8% ต่อเพื่อนที่ล้ม
  const baseCritChance = Number(attacker?.crit || 0.10);
  const critChance = Math.min(0.95, baseCritChance + (attacker?.hollowResonanceCritPct || 0) / 100);
  const isCrit = Math.random() < critChance;
  const critMod = isCrit ? 1.5 : 1.0;
  const variance = 0.95 + Math.random() * 0.10;

  const finalDamage = Math.max(
    1,
    Math.round(baseDamage * affinityMod * inheritanceBuff * critMod * variance)
  );

  return {
    damage: finalDamage,
    isCrit,
    baseDamage,
    affinityMod,
    inheritanceBuff,
    skillMod,
    usedHollowMask: isAttackerMasked,
    usedBankaiForm: isAttackerBankaiForm,
  };
}

/**
 * Exact function requested:
 * Inherits Reiatsu power when previous fighter faints (+30 or custom relayBonusGauge immediately).
 */
export function onRelayNextFighter(nextFighter, fallenAlliesCount = 0, relayGaugeBonus = 30) {
  const N = Math.min(4, Math.max(0, fallenAlliesCount));
  const bonusGauge = Math.max(0, Number(relayGaugeBonus ?? 30));
  const newGauge = Math.min(100, (nextFighter.bankaiGauge || 0) + bonusGauge);
  return {
    ...nextFighter,
    bankaiGauge: newGauge,
    isBankaiAwakened:
      (nextFighter.awakeningType === 'BANKAI' || nextFighter.awakening?.type === 'BANKAI') &&
      newGauge >= 100,
    inheritanceStacks: N,
    inheritanceBuff: Number((1 + 0.08 * N).toFixed(2)),
    attackBuffPct: Math.round(0.08 * N * 100),
    reiatsuShield: Math.round((nextFighter.maxHp || 2400) * 0.15),
    buffTurns: 2,
  };
}

/**
 * Detailed Matchup Info for UI Display
 */
export function calculateAffinityMatchup(attacker, defender) {
  const atkAff = String(attacker?.affinity || getUnitAffinity(attacker)).toUpperCase();
  const defAff = String(defender?.affinity || getUnitAffinity(defender)).toUpperCase();
  const atkRace = String(attacker?.race || getUnitRace(attacker)).toUpperCase();
  const defRace = String(defender?.race || getUnitRace(defender)).toUpperCase();

  let isAdvantage = false;
  let isDisadvantage = false;
  let disciplineLabel = 'ปกติ (x1.00)';

  if (
    (atkAff === 'ZANJUTSU' && defAff === 'HOHO') ||
    (atkAff === 'HOHO' && defAff === 'KIDO') ||
    (atkAff === 'KIDO' && defAff === 'ZANJUTSU')
  ) {
    isAdvantage = true;
    disciplineLabel = 'ชนะทาง x1.25';
  } else if (atkAff !== defAff) {
    isDisadvantage = true;
    disciplineLabel = 'แพ้ทาง x0.85';
  }

  const hasCrossRaceBonus = atkRace !== defRace;
  const affinityMod = getAffinityMultiplier(attacker, defender);

  return {
    atkAffinity: atkAff,
    defAffinity: defAff,
    atkRace,
    defRace,
    disciplineLabel,
    isAdvantage,
    isDisadvantage,
    hasCrossRaceBonus,
    affinityMod,
  };
}

function resolveAwakeningSpec(unit, awakeningType, isEnemy = false) {
  if (isEnemy) {
    return {
      type: 'NONE',
      name: unit?.resurreccionName || 'ปลดปล่อยพลังอารันคาร์ (Resurrección)',
      requiredGauge: 100,
      durationTurns: 0,
      initialBurstMultiplier: 1.75,
      atkBonusPercent: 0,
      spdBonusPercent: 0,
      armorPenetration: 0,
      gaugeBurnOnHit: 0,
    };
  }
  if (unit?.awakening && unit.awakening.type) {
    return unit.awakening;
  }
  if (awakeningType === 'HOLLOW_MASK') {
    return {
      type: 'HOLLOW_MASK',
      name: 'สวมหน้ากากฮอลโลว์ (2 เทิร์น)',
      requiredGauge: 0,
      durationTurns: 2,
      atkBonusPercent: 0.45,
      spdBonusPercent: 0.25,
      armorPenetration: 0.35,
      gaugeBurnOnHit: 15,
    };
  }
  if (awakeningType === 'BANKAI') {
    return {
      type: 'BANKAI',
      name: unit?.bankaiName || 'สวัสดิกะ: ปลดปล่อยพลัง (3 เทิร์น)',
      requiredGauge: 100,
      durationTurns: 3,
      initialBurstMultiplier: 1.90,
      atkBonusPercent: 0.35,
      spdBonusPercent: 0.20,
      armorPenetration: 0.20,
      gaugeBurnOnHit: 0,
    };
  }
  return {
    type: 'NONE',
    name: 'ไม่มีพลังปลดปล่อย (วิถีมารล้วน)',
    requiredGauge: 0,
    durationTurns: 0,
    atkBonusPercent: 0,
    spdBonusPercent: 0,
    armorPenetration: 0,
    gaugeBurnOnHit: 0,
  };
}

function resolveSpecialSkillSpec(unit, rank, isEnemy = false) {
  if (unit?.specialSkill && unit.specialSkill.name) {
    return unit.specialSkill;
  }
  if (isEnemy) {
    return {
      name: unit?.skillName || 'ซีโร่คำราม (Cero)',
      cooldown: 2,
      multiplier: 1.55,
    };
  }
  const kidoType = String(unit?.kidoType || '').toUpperCase();
  if (kidoType === 'BAKUDO' || (rank === 'C' && getUnitAffinity(unit) === 'KIDO')) {
    return {
      name: unit?.skillName || 'วิถีพันธนาการที่ 61: ริคุโจโคโร',
      cooldown: 2,
      multiplier: 1.35,
      kidoEffect: 'BIND_SLOW',
      effectValue: 0.30,
    };
  }
  if (kidoType === 'KAIDO') {
    return {
      name: unit?.skillName || 'วิถีรักษา: ม่านพลังวิญญาณ',
      cooldown: 2,
      multiplier: 1.45,
      kidoEffect: 'BARRIER_SHIELD',
      effectValue: 0.20,
    };
  }
  return {
    name: unit?.skillName || 'ท่าไม้ตาย/วิถีมารขั้นสูง',
    cooldown: 2,
    multiplier: 1.6,
  };
}

function resolveSignatureReaperMask(unit) {
  if (!unit) return null;
  const isCaptain =
    unit.faction === 'captain' ||
    String(unit.id || '').includes('captain') ||
    /captain_\d+/i.test(String(unit.image || ''));
  if (isCaptain) {
    const capMatch = typeof unit.image === 'string' ? unit.image.match(/captain_(\d+)\.png/i) : null;
    const captainId = capMatch ? Number(capMatch[1]) : Number(unit.templateId ?? unit.id ?? 0);
    if (!Number.isFinite(captainId) || captainId < 1 || captainId > 15) return null;
    const rawCapMask = MASK_POOL.find(
      (m) => m.ownerFaction === 'captain' && Number(m.ownerId) === Math.round(captainId)
    );
    return rawCapMask
      ? {
          ...rawCapMask,
          instanceId: `m_init_${rawCapMask.id}`,
          level: 1,
          maskLevel: 1,
          maskExp: 0,
          durability: 100,
        }
      : null;
  }

  const isSoulReaper =
    !unit.isArrancar &&
    unit.faction !== 'arrancar' &&
    (unit.faction === 'reaper' || /reaper_\d+/i.test(String(unit.image || '')));
  if (!isSoulReaper) return null;

  const imgMatch = typeof unit.image === 'string' ? unit.image.match(/reaper_(\d+)\.png/i) : null;
  const reaperId = imgMatch ? Number(imgMatch[1]) : Number(unit.templateId ?? unit.id ?? 0);
  if (!Number.isFinite(reaperId) || reaperId < 1 || reaperId > 50) return null;

  const rawMask = MASK_POOL.find(
    (m) => m.ownerFaction !== 'captain' && Number(m.ownerId) === Math.round(reaperId)
  );
  return rawMask
    ? {
        ...rawMask,
        instanceId: `m_init_${rawMask.id}`,
        level: 1,
        maskLevel: 1,
        maskExp: 0,
        durability: 100,
      }
    : null;
}

/**
 * Normalizes a unit into a full Fighter object.
 */
function normalizeRelayUnit(unit, slot, isEnemy = false) {
  const tpl = getCharacterTemplateById(unit?.templateId || unit?.id);
  const rawMerged = tpl ? { ...tpl, ...unit } : unit;
  const autoSigMask = !isEnemy && !rawMerged?.equippedMask ? resolveSignatureReaperMask(rawMerged) : null;
  const merged = autoSigMask
    ? {
        ...rawMerged,
        equippedMask: autoSigMask,
        equippedMaskId: autoSigMask.instanceId,
        hasHollowMask: true,
      }
    : rawMerged;
  const stats = merged?.baseStats || {};

  const hp = Math.max(1, Number(merged.hp ?? merged.maxHp ?? stats.hp ?? 2400));
  const maxHp = Math.max(hp, Number(merged.maxHp ?? stats.hp ?? hp));
  const atk = Math.max(20, Number(merged.atk ?? merged.baseAtk ?? stats.atk ?? 100));
  const def = Math.max(5, Number(merged.def ?? stats.def ?? 35));
  const spd = Math.max(50, Number(merged.spd ?? merged.speed ?? stats.spd ?? 110));
  const crit = Number(merged.crit ?? (merged.crt ? merged.crt / 100 : 0.10));
  const affinity = getUnitAffinity(merged);
  const race = isEnemy ? 'ARRANCAR' : getUnitRace(merged);
  const rank = getUnitRank(merged);
  const teamCost = Number(merged.teamCost ?? getUnitTeamCost(merged));
  const awakeningType = isEnemy
    ? 'NONE'
    : merged.awakening?.type || getUnitAwakeningType(merged);
  const awakening = resolveAwakeningSpec(merged, awakeningType, isEnemy);
  const specialSkill = resolveSpecialSkillSpec(merged, rank, isEnemy);
  const relayBonusGauge = Number(
    merged.relayBonusGauge ?? (rank === 'C' && awakeningType === 'NONE' ? 40 : 30)
  );
  const initialGauge = isEnemy
    ? Math.min(100, Number(merged.bankaiGauge || 0))
    : slot === 1 && awakeningType === 'BANKAI'
      ? Number(merged.bankaiGauge || 0)
      : 0;

  return {
    ...merged,
    id: String(merged.id || merged.sourceId || merged.uid || `unit_${slot}`),
    name: merged.name || (isEnemy ? `อารันคาร์ #${slot}` : `ยมทูต #${slot}`),
    slot,
    rank,
    rarity: merged.rarity || rank,
    teamCost,
    awakeningType,
    awakening,
    specialSkill,
    relayBonusGauge,
    hp,
    maxHp,
    atk,
    def,
    spd,
    crit,
    affinity,
    race,
    isAlive: hp > 0,
    bankaiGauge: initialGauge,
    isBankaiAwakened: awakeningType === 'BANKAI' && initialGauge >= 100,
    bankaiTurnsLeft: 0,
    isMasked: false,
    maskTurnsLeft: 0,
    maskUsed: false,
    fatigueTurns: 0,
    hollowResonanceCritPct: 0,
    hollowResonanceArmorPenPct: 0,
    hasHollowResonance: false,
    skillCooldown: 0,
    reiatsuShield: 0,
    inheritanceBuff: 1.0,
    inheritanceStacks: 0,
    attackBuffPct: 0,
    buffTurns: 0,
    defDownTurns: 0,
    defDownPct: 0,
    spdDownTurns: 0,
    spdDownPct: 0,
    statusBurnTurns: 0,
    statusPoisonTurns: 0,
    statusStunTurns: 0,
  };
}

/**
 * Initializes a Phase-Based 1v1 Relay Match with 5-slot squads on both sides.
 */
export function initRelayCombatSession(params = {}) {
  const hasPrebuiltTeams =
    Array.isArray(params?.allies) &&
    params.allies.length > 0 &&
    Array.isArray(params?.enemies) &&
    params.enemies.length > 0;
  const legacy = hasPrebuiltTeams ? params : initLegacyCombatSession(params);

  // Preserve configured allies in exact slot order; only fallback if empty
  const rawAllies = [...(legacy.allies || [])];
  if (rawAllies.length === 0 && CHARACTER_POOL.length > 0) {
    const pick = CHARACTER_POOL[0];
    rawAllies.push({
      ...pick,
      uid: `ally_pad_${pick.id}_0`,
      sourceId: pick.id,
      faction: 'captain',
      hp: 600,
      maxHp: 600,
      atk: 65,
      def: 18,
      speed: pick.speed || 110,
      isEnemy: false,
    });
  }

  const allies = rawAllies.slice(0, 5).map((a, idx) =>
    normalizeRelayUnit(a, idx + 1, false)
  );

  // Preserve stage enemies and guarantee any Boss is ALWAYS the very last enemy
  const rawEnemies = [...(legacy.enemies || [])];
  if (rawEnemies.length === 0 && ARRANCAR_POOL.length > 0) {
    const arr = ARRANCAR_POOL[0];
    rawEnemies.push({
      ...arr,
      uid: `enemy_pad_${arr.id}_0`,
      sourceId: arr.id,
      name: `${arr.name} (${arr.title || 'Arrancar'})`,
      image: arr.release2Image || arr.image,
      faction: 'arrancar',
      isEnemy: true,
      isBoss: false,
      hp: 450,
      maxHp: 450,
      atk: 35,
      def: 12,
      speed: arr.speed || 105,
    });
  }

  const nonBossEnemies = rawEnemies.filter((e) => !e?.isBoss);
  const bossEnemies = rawEnemies.filter((e) => Boolean(e?.isBoss));
  const orderedRawEnemies = [
    ...nonBossEnemies.slice(0, Math.max(0, 5 - bossEnemies.length)),
    ...bossEnemies,
  ].slice(0, 5);

  const enemies = orderedRawEnemies.map((e, idx) =>
    normalizeRelayUnit(e, idx + 1, true)
  );

  const firstNonBossAlive = enemies.findIndex((e) => e.isAlive && !e.isBoss);
  const activeAllyIdx = Math.max(0, allies.findIndex((a) => a.isAlive));
  const activeEnemyIdx = firstNonBossAlive >= 0 ? firstNonBossAlive : Math.max(0, enemies.findIndex((e) => e.isAlive));

  const state = {
    ...legacy,
    battleMode: 'relay_1v1',
    mode: params.relayMode || 'manual',
    phase: 'ACTION_SELECTION',
    turnNumber: 1,
    terrain: {
      ...(legacy.terrain || {}),
      bgTheme: params.bgTheme || 'dojo_night',
    },
    allies,
    enemies,
    activeAllyIndex: activeAllyIdx,
    activeEnemyIndex: activeEnemyIdx,
    playerSwitchTokens: 2,
    enemySwitchTokens: 2,
    playerAssistCooldown: 0,
    enemyAssistCooldown: 0,
    lastInheritanceAlly: null,
    lastInheritanceEnemy: null,
    roundSummary: null,
    logs: [
      `⚔️ 1v1 Relay Battle: Soul Reapers vs Arrancars · ${allies[activeAllyIdx]?.name} faces ${enemies[activeEnemyIdx]?.name}!`,
      `🗡️ Type Advantage: Zanjutsu > Hoho > Kido > Zanjutsu (1.25x DMG) · Cross-Race +10% DMG`,
    ],
  };

  return state;
}

/**
 * Curated playable 5v5 Soul Reapers vs Arrancars Relay Battle on the Night Dojo Courtyard.
 */
export function createShowcaseRelaySession() {
  const pickCaptain = (id, affinity, stats) => {
    const c = CHARACTER_POOL.find((item) => item.id === id) || CHARACTER_POOL[0];
    return {
      ...c,
      uid: `relay_ally_${id}`,
      sourceId: c.id,
      templateId: c.id,
      faction: 'captain',
      race: 'REAPER',
      affinity,
      isEnemy: false,
      ...stats,
    };
  };

  const pickArrancar = (arrId, affinity, imageOverride, stats) => {
    const a = ARRANCAR_POOL.find((item) => item.id === arrId) || ARRANCAR_POOL[0];
    return {
      ...a,
      uid: `relay_enemy_${arrId}`,
      sourceId: a.id,
      templateId: a.id,
      image: imageOverride || a.release2Image || a.image,
      faction: 'arrancar',
      race: 'ARRANCAR',
      affinity,
      isEnemy: true,
      ...stats,
    };
  };

  const pickReaper = (id, affinity, stats) => {
    const r = REAPER_POOL.find((item) => item.id === id) || REAPER_POOL[0];
    return {
      ...r,
      uid: `relay_ally_reaper_${id}`,
      sourceId: r.id,
      templateId: r.id,
      faction: 'reaper',
      race: 'REAPER',
      affinity,
      isEnemy: false,
      ...stats,
    };
  };

  const pickTemplateUnit = (tplId, visualRef, overrides = {}) => {
    const tpl = getCharacterTemplateById(tplId) || UPDATED_ROSTER[0];
    return {
      ...visualRef,
      ...tpl,
      uid: `relay_ally_${tpl.id}`,
      templateId: tpl.id,
      sourceId: visualRef?.id ?? tpl.id,
      faction: tpl.rank === 'S' || tpl.rank === 'A' ? 'captain' : 'reaper',
      rarity: tpl.rank,
      hp: tpl.baseStats.hp,
      maxHp: tpl.baseStats.hp,
      atk: tpl.baseStats.atk,
      def: tpl.baseStats.def,
      spd: tpl.baseStats.spd,
      speed: tpl.baseStats.spd,
      isEnemy: false,
      ...overrides,
    };
  };

  // Curated 15/15 Team Cost lineup featuring all UPDATED_ROSTER archetypes:
  // Slot 1: CHAR_B_VISORED_01 (2) + Slot 2: CHAR_C_KIDO_01 (1) + Slot 3: Rank B Kido (2) + Slot 4: Rank S (5) + Slot 5: CHAR_S_CAPTAIN_01 (5) = 15
  const visoredVisual = REAPER_POOL.find((r) => r.id === 7) || REAPER_POOL[0];
  const kidoCVisual = REAPER_POOL.find((r) => r.id === 8) || REAPER_POOL[0];
  const captain1Visual = CHARACTER_POOL.find((c) => c.id === 1) || CHARACTER_POOL[0];

  const allies = [
    pickTemplateUnit('CHAR_B_VISORED_01', visoredVisual, {
      isVisored: true,
      bankaiGauge: 0,
    }),
    pickTemplateUnit('CHAR_C_KIDO_01', kidoCVisual, {
      isVisored: false,
      kidoType: 'BAKUDO',
      bankaiGauge: 0,
    }),
    pickReaper(3, 'KIDO', {
      name: 'Touya Kori',
      rarity: 'B',
      isVisored: false,
      awakeningType: 'NONE',
      hp: 2560,
      maxHp: 2560,
      atk: 270,
      def: 150,
      spd: 122,
      kidoType: 'KAIDO',
      bankaiGauge: 0,
    }),
    pickCaptain(2, 'KIDO', {
      name: 'Tsukikage Shiori #02',
      rarity: 'S',
      hp: 3250,
      maxHp: 3250,
      atk: 320,
      def: 210,
      spd: 120,
      kidoType: 'KAIDO',
      bankaiGauge: 0,
    }),
    pickTemplateUnit('CHAR_S_CAPTAIN_01', captain1Visual, {
      bankaiGauge: 100,
    }),
  ].map((u, idx) => normalizeRelayUnit(u, idx + 1, false));

  const enemies = [
    pickArrancar(1, 'KIDO', '/arrancars/arrancar_01_r2.png', {
      name: 'Vesper Caelum · #4',
      rarity: 'B',
      isBoss: false,
      hp: 3000,
      maxHp: 3000,
      atk: 285,
      def: 130,
      spd: 124,
      bankaiGauge: 40,
    }),
    pickArrancar(7, 'ZANJUTSU', '/arrancars/arrancar_07_r2.png', {
      name: 'Pantera Azul · #6',
      rarity: 'C',
      isBoss: false,
      hp: 3100,
      maxHp: 3100,
      atk: 295,
      def: 120,
      spd: 132,
    }),
    pickArrancar(5, 'HOHO', '/arrancars/arrancar_05_r2.png', {
      name: 'Malakor Mantis · #5',
      rarity: 'B',
      isBoss: false,
      hp: 3250,
      maxHp: 3250,
      atk: 300,
      def: 140,
      spd: 124,
    }),
    pickArrancar(30, 'KIDO', '/arrancars/arrancar_30_r2.png', {
      name: 'Solitario Lobo · #1',
      rarity: 'A',
      isBoss: false,
      hp: 3400,
      maxHp: 3400,
      atk: 315,
      def: 155,
      spd: 134,
    }),
    {
      ...pickArrancar(3, 'HOHO', '/monsters/boss_01.png', {
        name: 'Menos Grande · Boss',
        rarity: 'S',
        isBoss: true,
        hp: 4200,
        maxHp: 4200,
        atk: 335,
        def: 175,
        spd: 118,
      }),
    },
  ].map((u, idx) => normalizeRelayUnit(u, idx + 1, true));

  return {
    sessionId: `relay_showcase_${Date.now()}`,
    encounterType: 'zone',
    zoneStage: 1,
    subStage: 10,
    isDemo: true,
    battleMode: 'relay_1v1',
    mode: 'manual',
    speedMult: 1,
    phase: 'ACTION_SELECTION',
    turnNumber: 1,
    terrain: {
      id: 'dojo_night',
      name: 'Night Dojo Courtyard',
      bgTheme: 'dojo_night',
      buffSummary: 'Tatami Duel Ground',
    },
    allies,
    enemies,
    activeAllyIndex: 0,
    activeEnemyIndex: 0,
    playerSwitchTokens: 2,
    enemySwitchTokens: 2,
    playerAssistCooldown: 0,
    enemyAssistCooldown: 0,
    lastInheritanceAlly: null,
    lastInheritanceEnemy: null,
    roundSummary: null,
    totalLoot: { soul: 250, exp: 420 },
    logs: [
      `⚔️ 1v1 Relay Duel: ${allies[0].name} [Rank B · Cost 2] vs ${enemies[0].name} — Team Cost: 15/15!`,
      `👹 กด [Equip Hollow Mask] ได้ทันทีตั้งแต่เทิร์น 1 (2 เทิร์น: +45% ATK · +25% SPD · เจาะเกราะ 35% · เผาเกจ -15/ฮิต)!`,
    ],
  };
}

/**
 * Returns current active fighters for both sides.
 */
export function getActiveFighters(state) {
  const activeAlly = state.allies[state.activeAllyIndex] || state.allies[0] || null;
  const activeEnemy = state.enemies[state.activeEnemyIndex] || state.enemies[0] || null;
  return { activeAlly, activeEnemy };
}

/**
 * Checks remaining living bench members for a given team.
 */
export function getLivingBenchIndices(units, activeIndex) {
  const list = [];
  units.forEach((u, idx) => {
    if (idx !== activeIndex && u.isAlive && u.hp > 0) {
      list.push(idx);
    }
  });
  return list;
}

/**
 * Determines speed priority between Active Ally and Active Enemy.
 */
export function compareRelaySpeed(activeAlly, activeEnemy, terrain) {
  const computeRelaySpd = (unit) => {
    if (!unit) return 100;
    const base = getEffectiveActorSpeed({ ...unit, isMasked: false }, terrain);
    let spdMod = 1.0;
    if (unit.isMasked && (unit.maskTurnsLeft || 0) > 0) {
      spdMod *= 1 + Number(unit.awakening?.spdBonusPercent ?? 0.25);
    } else if ((unit.bankaiTurnsLeft || 0) > 0) {
      spdMod *= 1 + Number(unit.awakening?.spdBonusPercent ?? 0.20);
    }
    if ((unit.spdDownTurns || 0) > 0) {
      spdMod *= 1 - (unit.spdDownPct || 30) / 100;
    }
    return Math.max(10, Math.round(base * spdMod));
  };
  const allySpd = computeRelaySpd(activeAlly);
  const enemySpd = computeRelaySpd(activeEnemy);
  return {
    allySpd,
    enemySpd,
    allyFirst: allySpd >= enemySpd,
  };
}

/**
 * Wrapper for combat engine using calculateDamage with shield absorption.
 */
export function calculateRelayDamage(attacker, defender, actionType, _terrain) {
  const normAction = String(actionType).toUpperCase();
  const fallenCount = attacker.inheritanceStacks || 0;
  const res = calculateDamage(attacker, defender, normAction, fallenCount);

  let damage = res.damage;
  let absorbedByShield = 0;

  if (defender.reiatsuShield > 0) {
    absorbedByShield = Math.min(defender.reiatsuShield, damage);
    damage -= absorbedByShield;
    defender.reiatsuShield -= absorbedByShield;
  }

  const affinityMatch = calculateAffinityMatchup(attacker, defender);

  return {
    damage,
    isCrit: res.isCrit,
    absorbedByShield,
    affinityMatch,
    baseDamage: Math.round(res.baseDamage),
    inheritanceBuff: res.inheritanceBuff,
    skillMultiplier: res.skillMod,
    targetDef: Math.round(defender.def),
    usedHollowMask: Boolean(res.usedHollowMask),
    usedBankaiForm: Boolean(res.usedBankaiForm),
  };
}

/**
 * Free Action: Bench Assist (เรียกตัวสำรองช่วยยิง/ฮีล)
 * Cooldown: 3 turns
 * - ZANJUTSU / HOHO: 0.6x ATK damage + 15% DEF Down (1 turn)
 * - KIDO / Support: 20% MaxHP heal + cleanse all negative status ailments
 */
export function executeRelayBenchAssist(state, benchIndex) {
  if (state.playerAssistCooldown > 0) {
    return { state, success: false, reason: 'Bench Assist ติดคูลดาวน์' };
  }

  const benchUnit = state.allies[benchIndex];
  if (!benchUnit || !benchUnit.isAlive || benchIndex === state.activeAllyIndex) {
    return { state, success: false, reason: 'ตัวสำรองไม่พร้อมใช้งาน' };
  }

  const activeAlly = { ...state.allies[state.activeAllyIndex] };
  const activeEnemy = { ...state.enemies[state.activeEnemyIndex] };
  const logs = [...state.logs];

  const benchAffinity = String(benchUnit.affinity || getUnitAffinity(benchUnit)).toUpperCase();
  const isKidoOrSupport =
    benchAffinity === 'KIDO' ||
    benchUnit.roleLabel?.includes('ซัพพอร์ต') ||
    benchUnit.role === 'support' ||
    benchUnit.kidoType === 'KAIDO';

  let animEvent = null;
  const nextAllies = [...state.allies];
  const nextEnemies = [...state.enemies];

  if (isKidoOrSupport) {
    const healAmount = Math.round(activeAlly.maxHp * 0.20);
    activeAlly.hp = Math.min(activeAlly.maxHp, activeAlly.hp + healAmount);
    activeAlly.statusBurnTurns = 0;
    activeAlly.statusPoisonTurns = 0;
    activeAlly.statusStunTurns = 0;
    nextAllies[state.activeAllyIndex] = activeAlly;

    logs.unshift(
      `💚 [Bench Assist · KIDO] ${benchUnit.name} ร่ายวิถีฟื้นฟู ${healAmount.toLocaleString()} HP (20% MaxHP) พร้อมล้างสถานะผิดปกติทั้งหมด!`
    );

    animEvent = {
      id: `assist_heal_${Date.now()}`,
      actionType: 'assist_heal',
      attackerUid: benchUnit.uid,
      targetUids: [activeAlly.uid],
      vfxType: 'heal',
      vfxColor: '#10b981',
      healAmount,
    };
  } else {
    const assistDmg = Math.max(30, Math.round(benchUnit.atk * 0.6));
    activeEnemy.hp = Math.max(0, activeEnemy.hp - assistDmg);
    activeEnemy.defDownTurns = 1;
    activeEnemy.defDownPct = 15;
    if (activeEnemy.hp === 0) activeEnemy.isAlive = false;
    nextEnemies[state.activeEnemyIndex] = activeEnemy;

    logs.unshift(
      `🗡️ [Bench Assist · ${benchAffinity}] ${benchUnit.name} พุ่งสนับสนุน ${assistDmg.toLocaleString()} DMG (0.6x ATK) และลดเกราะศัตรู 15% (1 เทิร์น)!`
    );

    animEvent = {
      id: `assist_attack_${Date.now()}`,
      actionType: 'assist_attack',
      attackerUid: benchUnit.uid,
      targetUids: [activeEnemy.uid],
      vfxType: benchAffinity === 'HOHO' ? 'cero' : 'slash',
      vfxColor: benchAffinity === 'HOHO' ? '#38bdf8' : '#f59e0b',
      damage: assistDmg,
    };
  }

  const rawNextState = {
    ...state,
    allies: nextAllies,
    enemies: nextEnemies,
    playerAssistCooldown: 3,
    logs: logs.slice(0, 20),
  };

  const nextState = checkFaintAndRelay(rawNextState);

  return { state: nextState, success: true, animEvent };
}

/**
 * Free Action: Equip Hollow Mask (สวมหน้ากากฮอลโลว์สำหรับ Rank C/B Visored)
 * - Usable immediately from Turn 1 with NO turn cost.
 * - Grants +40% ATK, +25% SPD, 35% Armor Pen, and -15 Enemy Gauge burn per hit for 3 turns.
 * - Cannot be re-used once exhausted in the same match.
 */
export function executeRelayEquipHollowMask(state) {
  const activeAlly = state.allies?.[state.activeAllyIndex];
  if (!activeAlly || !activeAlly.isAlive) {
    return { state, success: false, reason: 'ตัวละครไม่พร้อมใช้งาน' };
  }
  const canUseHollowMask =
    activeAlly.awakeningType === 'HOLLOW_MASK' ||
    Boolean(activeAlly.hasHollowMask) ||
    Boolean(activeAlly.equippedMask);
  if (!canUseHollowMask) {
    return { state, success: false, reason: 'ตัวละครนี้ไม่มีพลังหน้ากากฮอลโลว์' };
  }
  if (activeAlly.isMasked) {
    return { state, success: false, reason: 'กำลังสวมหน้ากากฮอลโลว์อยู่แล้ว' };
  }
  if (activeAlly.maskUsed) {
    return { state, success: false, reason: 'ใช้พลังหน้ากากฮอลโลว์ครบโควตาของแมตช์นี้แล้ว' };
  }

  const duration = 2; // โหมดใส่หน้ากากฮอลโลว์โจมตีได้ 2 เทิร์นเท่านั้น
  const atkPct = Math.round(Number(activeAlly.awakening?.atkBonusPercent ?? 0.45) * 100);
  const spdPct = Math.round(Number(activeAlly.awakening?.spdBonusPercent ?? 0.25) * 100);
  const penPct = Math.round(Number(activeAlly.awakening?.armorPenetration ?? 0.35) * 100);
  const burnVal = Number(activeAlly.awakening?.gaugeBurnOnHit ?? 15);

  const nextAllies = [...state.allies];
  const updatedAlly = {
    ...activeAlly,
    isMasked: true,
    maskTurnsLeft: duration,
    maskUsed: true,
  };
  nextAllies[state.activeAllyIndex] = updatedAlly;

  const logs = [
    `👹 [Equip Hollow Mask] ${updatedAlly.name} สวมหน้ากากฮอลโลว์ (${duration} เทิร์น)! +${atkPct}% ATK · +${spdPct}% SPD · เจาะเกราะ ${penPct}% · เผาเกจศัตรู -${burnVal}/ฮิต (Free Action)`,
    ...(state.logs || []),
  ].slice(0, 20);

  return {
    state: {
      ...state,
      allies: nextAllies,
      logs,
    },
    success: true,
    animEvent: {
      id: `hollow_mask_${Date.now()}`,
      actionType: 'equip_hollow_mask',
      attackerUid: updatedAlly.uid,
      targetUids: [updatedAlly.uid],
      vfxType: 'buff',
      vfxColor: '#e11d48',
    },
  };
}

/**
 * Main Action: Tactical Switch (สลับตัวสำรอง)
 * Consumes 1 turn and 1 Switch Token.
 * Retains existing Bankai gauge (ไม่รีเซ็ต).
 */
export function executeRelayTacticalSwitch(state, targetBenchIndex) {
  if (state.playerSwitchTokens <= 0) {
    return { state, success: false, reason: 'Switch Token หมดแล้ว' };
  }

  const targetAlly = state.allies[targetBenchIndex];
  if (!targetAlly || !targetAlly.isAlive || targetBenchIndex === state.activeAllyIndex) {
    return { state, success: false, reason: 'ตัวละครสำรองไม่พร้อมสลับ' };
  }

  const logs = [...state.logs];
  const prevAlly = state.allies[state.activeAllyIndex];
  logs.unshift(
    `🔄 [Tactical Switch] สลับ ${prevAlly.name} กลับแถวหลัง และส่ง ${targetAlly.name} ลงสู่สนาม! (เกจคงเดิม · เหลือโทเคน: ${state.playerSwitchTokens - 1})`
  );

  const nextState = {
    ...state,
    activeAllyIndex: targetBenchIndex,
    playerSwitchTokens: Math.max(0, state.playerSwitchTokens - 1),
    logs: logs.slice(0, 20),
  };

  return resolveEnemySoloTurn(nextState);
}

/**
 * Resolves enemy's turn when player performs a tactical switch.
 */
function resolveEnemySoloTurn(state) {
  const { activeAlly, activeEnemy } = getActiveFighters(state);
  if (!activeAlly || !activeEnemy || !activeEnemy.isAlive) {
    return { nextState: state, animEvents: [] };
  }

  const nextAllies = [...state.allies];
  const nextEnemies = [...state.enemies];
  const logs = [...state.logs];

  let enemyAction = 'BASIC';
  if (activeEnemy.bankaiGauge >= 100) enemyAction = 'BANKAI';
  else if (activeEnemy.skillCooldown === 0 && Math.random() < 0.6) enemyAction = 'SKILL';

  const { damage, isCrit, absorbedByShield, affinityMatch } = calculateRelayDamage(
    activeEnemy,
    activeAlly,
    enemyAction,
    state.terrain
  );

  const updatedAlly = { ...activeAlly };
  updatedAlly.hp = Math.max(0, updatedAlly.hp - damage);
  if (updatedAlly.hp === 0) updatedAlly.isAlive = false;

  const updatedEnemy = { ...activeEnemy };
  if (enemyAction === 'BASIC') {
    updatedEnemy.bankaiGauge = Math.min(100, (updatedEnemy.bankaiGauge || 0) + 25);
    updatedAlly.bankaiGauge = Math.min(100, (updatedAlly.bankaiGauge || 0) + 15);
  } else if (enemyAction === 'SKILL') {
    updatedEnemy.bankaiGauge = Math.min(100, (updatedEnemy.bankaiGauge || 0) + 35);
    updatedAlly.bankaiGauge = Math.min(100, (updatedAlly.bankaiGauge || 0) + 20);
    updatedEnemy.skillCooldown = 2;
  } else if (enemyAction === 'BANKAI') {
    updatedEnemy.bankaiGauge = 0;
    updatedAlly.bankaiGauge = Math.min(100, (updatedAlly.bankaiGauge || 0) + 20);
  }
  updatedEnemy.isBankaiAwakened = updatedEnemy.bankaiGauge >= 100;
  updatedAlly.isBankaiAwakened = updatedAlly.bankaiGauge >= 100;

  nextAllies[state.activeAllyIndex] = updatedAlly;
  nextEnemies[state.activeEnemyIndex] = updatedEnemy;

  const affinityTag = affinityMatch.isAdvantage
    ? ' (ชนะทาง x1.25)'
    : affinityMatch.isDisadvantage
      ? ' (แพ้ทาง x0.85)'
      : '';

  logs.unshift(
    `⚔️ ${updatedEnemy.name} ฉวยโอกาสโจมตี ${updatedAlly.name} ระหว่างสลับตัว สร้างความเสียหาย ${damage.toLocaleString()}${affinityTag}${isCrit ? ' 💥CRITICAL!' : ''}${absorbedByShield > 0 ? ` (เกราะรับ ${absorbedByShield})` : ''}!`
  );

  const animEvent = {
    id: `enemy_act_${Date.now()}`,
    attackerUid: updatedEnemy.uid,
    targetUids: [updatedAlly.uid],
    actionType: enemyAction.toLowerCase(),
    skillName:
      enemyAction === 'BANKAI'
        ? updatedEnemy.resurreccionName || 'ปลดปล่อยพลังอารันคาร์ (Resurrección)'
        : enemyAction === 'SKILL'
          ? updatedEnemy.specialSkill?.name || 'ซีโร่คำราม (Cero)'
          : null,
    isEnemy: true,
    damage,
    isCrit,
  };

  const intermediateState = {
    ...state,
    allies: nextAllies,
    enemies: nextEnemies,
    logs: logs.slice(0, 20),
  };

  const finalState = checkFaintAndRelay(intermediateState);
  return { nextState: finalState, animEvents: [animEvent] };
}

/**
 * Core Execution Phase:
 * 1. TURN_START: Status ticks, SPD comparison, Cooldown decrements
 * 2. ACTION_SELECTION: Player action executed in SPD priority order
 * 3. EXECUTION_PHASE: Sequential attacks; if first attacker faints target, second attack is CANCELLED!
 * 4. FAINT_&_RELAY_CHECK: Relay replacement + Reiatsu Inheritance buff, or Match End!
 */
export function executeRelayRound(state, playerActionChoice) {
  const { activeAlly, activeEnemy } = getActiveFighters(state);
  if (!activeAlly || !activeEnemy) return { nextState: state, animEvents: [] };

  const logs = [...state.logs];
  const nextAllies = state.allies.map((a) => ({ ...a }));
  const nextEnemies = state.enemies.map((e) => ({ ...e }));

  // 1. TURN_START Step
  const turnNum = (state.turnNumber || 1) + 1;
  const playerAssistCooldown = Math.max(0, (state.playerAssistCooldown || 0) - 1);
  const enemyAssistCooldown = Math.max(0, (state.enemyAssistCooldown || 0) - 1);

  let currAlly = { ...nextAllies[state.activeAllyIndex] };
  let currEnemy = { ...nextEnemies[state.activeEnemyIndex] };

  currAlly.skillCooldown = Math.max(0, (currAlly.skillCooldown || 0) - 1);
  currEnemy.skillCooldown = Math.max(0, (currEnemy.skillCooldown || 0) - 1);

  if (currAlly.defDownTurns > 0) {
    currAlly.defDownTurns -= 1;
    if (currAlly.defDownTurns === 0) currAlly.defDownPct = 0;
  }
  if (currEnemy.defDownTurns > 0) {
    currEnemy.defDownTurns -= 1;
    if (currEnemy.defDownTurns === 0) currEnemy.defDownPct = 0;
  }
  if (currAlly.spdDownTurns > 0) {
    currAlly.spdDownTurns -= 1;
    if (currAlly.spdDownTurns === 0) currAlly.spdDownPct = 0;
  }
  if (currEnemy.spdDownTurns > 0) {
    currEnemy.spdDownTurns -= 1;
    if (currEnemy.spdDownTurns === 0) currEnemy.spdDownPct = 0;
  }

  // Status effect damage ticks
  if (currAlly.statusBurnTurns > 0) {
    const burnDmg = Math.round(currAlly.maxHp * 0.05);
    currAlly.hp = Math.max(0, currAlly.hp - burnDmg);
    currAlly.statusBurnTurns -= 1;
    logs.unshift(`🔥 ${currAlly.name} ได้รับความเสียหายเผาไหม้ ${burnDmg} DMG!`);
  }
  if (currEnemy.statusBurnTurns > 0) {
    const burnDmg = Math.round(currEnemy.maxHp * 0.05);
    currEnemy.hp = Math.max(0, currEnemy.hp - burnDmg);
    currEnemy.statusBurnTurns -= 1;
    logs.unshift(`🔥 ${currEnemy.name} ได้รับความเสียหายเผาไหม้ ${burnDmg} DMG!`);
  }

  if (currAlly.buffTurns > 0) {
    currAlly.buffTurns -= 1;
    if (currAlly.buffTurns === 0) {
      currAlly.reiatsuShield = 0;
    }
  }
  if (currEnemy.buffTurns > 0) {
    currEnemy.buffTurns -= 1;
    if (currEnemy.buffTurns === 0) {
      currEnemy.reiatsuShield = 0;
    }
  }

  // 2. SPD Priority Comparison
  const { allySpd, enemySpd, allyFirst } = compareRelaySpeed(currAlly, currEnemy, state.terrain);
  logs.unshift(
    allyFirst
      ? `⚡ [SPD ออกท่าก่อน] ${currAlly.name} (${allySpd}) เร็วกว่า ${currEnemy.name} (${enemySpd})!`
      : `⚡ [SPD ศัตรูออกก่อน] ${currEnemy.name} (${enemySpd}) เร็วกว่า ${currAlly.name} (${allySpd})!`
  );

  // 3. Enemy AI Action Decision
  let enemyActionChoice = 'BASIC';
  if (currEnemy.bankaiGauge >= 100) enemyActionChoice = 'BANKAI';
  else if (currEnemy.skillCooldown === 0 && Math.random() < 0.6) enemyActionChoice = 'SKILL';

  const animEvents = [];
  const normPlayerAction = String(playerActionChoice).toUpperCase();

  const performAttack = (attackerSide, action) => {
    const isPlayer = attackerSide === 'player';
    const attacker = isPlayer ? currAlly : currEnemy;
    const defender = isPlayer ? currEnemy : currAlly;
    const normAct = String(action).toUpperCase();

    if ((attacker.statusStunTurns || 0) > 0) {
      attacker.statusStunTurns = Math.max(0, attacker.statusStunTurns - 1);
      const remainingStunTurns = attacker.statusStunTurns;
      logs.unshift(
        `🔒 ${attacker.name} ถูกพันธนาการ ไม่สามารถขยับและโจมตีได้!${remainingStunTurns > 0 ? ` (เหลืออีก ${remainingStunTurns} เทิร์น)` : ' (พันธนาการกำลังแตกสลาย!)'}`
      );
      animEvents.push({
        id: `act_${Date.now()}_${attacker.uid}`,
        attackerUid: attacker.uid,
        targetUids: [attacker.uid],
        actionType: 'stunned',
        skillName: 'ถูกพันธนาการ (ริคุโจโคโร)',
        kidoEffectApplied: 'BIND_LOCKED',
        remainingStunTurns,
        isEnemy: !isPlayer,
        damage: 0,
        isCrit: false,
        usedHollowMask: false,
        usedBankaiForm: false,
        burnedEnemyGauge: 0,
        affinityMatch: { isAdvantage: false, isDisadvantage: false, hasCrossRaceBonus: false },
        vfxType: 'bind_stun',
        vfxColor: '#facc15',
      });
      return;
    }

    const { damage, isCrit, absorbedByShield, affinityMatch, usedHollowMask, usedBankaiForm } =
      calculateRelayDamage(attacker, defender, normAct, state.terrain);

    // Bankai Gauge & Transformation rules
    let kidoTag = '';
    let kidoEffectApplied = null;

    if (normAct === 'BASIC') {
      if ((attacker.bankaiTurnsLeft || 0) === 0) {
        attacker.bankaiGauge = Math.min(100, (attacker.bankaiGauge || 0) + 25);
      }
      defender.bankaiGauge = Math.min(100, (defender.bankaiGauge || 0) + 15);
    } else if (normAct === 'SKILL') {
      if ((attacker.bankaiTurnsLeft || 0) === 0) {
        attacker.bankaiGauge = Math.min(100, (attacker.bankaiGauge || 0) + 35);
      }
      defender.bankaiGauge = Math.min(100, (defender.bankaiGauge || 0) + 20);
      attacker.skillCooldown = Number(attacker.specialSkill?.cooldown ?? 2);

      // Apply Kido special effects
      const kidoEffect = attacker.specialSkill?.kidoEffect;
      const effectVal = Number(attacker.specialSkill?.effectValue ?? 0);
      if (kidoEffect === 'BIND_SLOW') {
        const spdPct = Math.round((effectVal || 0.30) * 100);
        defender.statusStunTurns = 2;
        defender.spdDownTurns = 2;
        defender.spdDownPct = spdPct;
        defender.defDownTurns = 2;
        defender.defDownPct = 15;
        kidoEffectApplied = 'BIND_SLOW';
        kidoTag = ` [พันธนาการ: ขยับ/โจมตีไม่ได้ 2T · -${spdPct}% SPD & -15% DEF 2T]`;
      } else if (kidoEffect === 'ARMOR_SHRED') {
        const defPct = Math.round((effectVal || 0.20) * 100);
        defender.defDownTurns = 2;
        defender.defDownPct = defPct;
        kidoEffectApplied = 'ARMOR_SHRED';
        kidoTag = ` [ทลายเกราะ -${defPct}% DEF 2T]`;
      } else if (
        kidoEffect === 'BARRIER_SHIELD' ||
        /วิถีรักษา|ไคโด|kaido/i.test(String(attacker.specialSkill?.name || ''))
      ) {
        const healAmount = Math.max(25, Math.round(attacker.maxHp * 0.30));
        const prevHp = attacker.hp;
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmount);
        const actualHeal = Math.max(0, attacker.hp - prevHp);
        const shieldGain = Math.round(attacker.maxHp * (effectVal || 0.20));
        attacker.reiatsuShield = (attacker.reiatsuShield || 0) + shieldGain;
        attacker.buffTurns = 2;
        attacker.isBankaiAwakened = attacker.awakeningType === 'BANKAI' && attacker.bankaiGauge >= 100;
        const healSkillName = attacker.specialSkill?.name || 'วิถีรักษา: ฟื้นฟูวิญญาณ';

        logs.unshift(
          `💚 ${attacker.name} ร่าย "${healSkillName}" ฮีลรักษาตัวเอง +${healAmount.toLocaleString()} HP${actualHeal < healAmount ? ` (เต็มหลอด +${actualHeal.toLocaleString()})` : ''} และสร้างเกราะวิญญาณ +${shieldGain.toLocaleString()}!`
        );

        animEvents.push({
          id: `heal_${Date.now()}_${attacker.uid}`,
          attackerUid: attacker.uid,
          targetUids: [attacker.uid],
          actionType: 'skill',
          skillName: healSkillName,
          kidoEffectApplied: 'BARRIER_SHIELD',
          isEnemy: !isPlayer,
          isSelfHeal: true,
          damage: 0,
          healAmount,
          shieldGain,
          isCrit: false,
          usedHollowMask: false,
          usedBankaiForm: false,
          burnedEnemyGauge: 0,
          affinityMatch: { isAdvantage: false, isDisadvantage: false, hasCrossRaceBonus: false },
          vfxType: 'heal',
          vfxColor: '#34d399',
        });
        return;
      }
    } else if (normAct === 'BANKAI') {
      attacker.bankaiGauge = 0;
      const bankaiDuration = Number(attacker.awakening?.durationTurns || 3);
      if (!attacker.isEnemy && bankaiDuration > 0) {
        attacker.bankaiTurnsLeft = bankaiDuration;
      }
      defender.bankaiGauge = Math.min(100, (defender.bankaiGauge || 0) + 20);
    }

    // Hollow Mask hit effect: -15 Enemy Gauge burn per hit (uses template gaugeBurnOnHit)
    let burnedEnemyGauge = 0;
    const burnAmount = Number(attacker.awakening?.gaugeBurnOnHit ?? 15);
    if (usedHollowMask && burnAmount > 0 && (defender.bankaiGauge || 0) > 0) {
      const prevGauge = defender.bankaiGauge || 0;
      defender.bankaiGauge = Math.max(0, prevGauge - burnAmount);
      burnedEnemyGauge = prevGauge - defender.bankaiGauge;
    }

    attacker.isBankaiAwakened = attacker.awakeningType === 'BANKAI' && attacker.bankaiGauge >= 100;
    defender.isBankaiAwakened = defender.bankaiGauge >= 100;

    defender.hp = Math.max(0, defender.hp - damage);
    if (defender.hp === 0) defender.isAlive = false;

    const skillDisplayName = isPlayer
      ? attacker.specialSkill?.name || 'ท่าไม้ตาย/วิถีมาร'
      : attacker.specialSkill?.name || 'ซีโร่คำราม (Cero)';
    const skillMultDisplay = Number(attacker.specialSkill?.multiplier || 1.6).toFixed(2);
    const bankaiNameDisplay = isPlayer
      ? attacker.awakening?.name || 'ปลดปล่อยสวัสดิกะ 7 สเตป'
      : attacker.resurreccionName || 'ปลดปล่อยพลังอารันคาร์ (Resurrección)';
    const bankaiBurstDisplay = Number(attacker.awakening?.initialBurstMultiplier || (isPlayer ? 1.9 : 1.75)).toFixed(2);

    const actionLabel =
      normAct === 'BANKAI'
        ? isPlayer
          ? `${bankaiNameDisplay} (${bankaiBurstDisplay}x Burst · แปลงร่าง ${attacker.awakening?.durationTurns || 3} เทิร์น)`
          : `${bankaiNameDisplay} (${bankaiBurstDisplay}x)`
        : normAct === 'SKILL'
          ? `${skillDisplayName} (${skillMultDisplay}x)`
          : 'ฟันดาบปกติ (BASIC · 1.0x)';

    const affinityTag = affinityMatch.isAdvantage
      ? ' [ชนะทาง x1.25]'
      : affinityMatch.isDisadvantage
        ? ' [แพ้ทาง x0.85]'
        : '';
    const raceTag = affinityMatch.hasCrossRaceBonus ? ' [โบนัสต่างเผ่า +10%]' : '';
    const inheritanceTag = attacker.inheritanceStacks > 0 ? ` [สืบทอด ATK +${Math.round(attacker.inheritanceStacks * 8)}%]` : '';
    const maskAtkPct = Math.round(Number(attacker.awakening?.atkBonusPercent ?? 0.45) * 100);
    const maskTag = usedHollowMask
      ? ` [หน้ากากฮอลโลว์ +${maskAtkPct}% ATK · เผาเกจ -${burnedEnemyGauge || burnAmount}]`
      : usedBankaiForm && normAct !== 'BANKAI'
        ? ` [ร่างสวัสดิกะ +${Math.round(Number(attacker.awakening?.atkBonusPercent ?? 0.35) * 100)}% ATK]`
        : '';

    logs.unshift(
      `💥 ${attacker.name} ปล่อยท่า "${actionLabel}" ใส่ ${defender.name} สร้างความเสียหาย ${damage.toLocaleString()}${affinityTag}${raceTag}${inheritanceTag}${kidoTag}${maskTag}${isCrit ? ' 💥CRITICAL!' : ''}${absorbedByShield > 0 ? ` (เกราะดูดซับ ${absorbedByShield})` : ''}!`
    );

    animEvents.push({
      id: `act_${Date.now()}_${attacker.uid}`,
      attackerUid: attacker.uid,
      targetUids: [defender.uid],
      actionType: normAct.toLowerCase(),
      skillName: normAct === 'SKILL' ? skillDisplayName : normAct === 'BANKAI' ? bankaiNameDisplay : null,
      kidoEffectApplied,
      isEnemy: !isPlayer,
      damage,
      isCrit,
      usedHollowMask,
      usedBankaiForm,
      burnedEnemyGauge,
      affinityMatch,
      vfxType: normAct === 'BANKAI' ? 'bankai' : normAct === 'SKILL' ? 'cero' : 'slash',
      vfxColor: usedHollowMask ? '#e11d48' : normAct === 'BANKAI' ? '#facc15' : isPlayer ? '#38bdf8' : '#ec4899',
    });
  };

  // 4. EXECUTION_PHASE in SPD Order (Bankai activation always resolves uninterrupted before the enemy can act)
  if (normPlayerAction === 'BANKAI') {
    performAttack('player', normPlayerAction);
  } else if (allyFirst) {
    performAttack('player', normPlayerAction);

    if (currEnemy.hp > 0 && currEnemy.isAlive) {
      performAttack('enemy', enemyActionChoice);
    } else {
      logs.unshift(`💀 ${currEnemy.name} น็อกเอาต์! ยกเลิกเทิร์นโจมตีสวนกลับทันที!`);
    }
  } else {
    performAttack('enemy', enemyActionChoice);

    if (currAlly.hp > 0 && currAlly.isAlive) {
      performAttack('player', normPlayerAction);
    } else {
      logs.unshift(`💀 ${currAlly.name} น็อกเอาต์! ยกเลิกเทิร์นโจมตีสวนกลับทันที!`);
    }
  }

  // Tick down Fatigue, Hollow Mask, & Bankai Transformation duration ONLY if active ally survived this round
  if (currAlly.hp > 0 && currAlly.isAlive) {
    if ((currAlly.fatigueTurns || 0) > 0) {
      currAlly.fatigueTurns -= 1;
    }
    if (currAlly.isMasked && (currAlly.maskTurnsLeft || 0) > 0) {
      currAlly.maskTurnsLeft -= 1;
      if (currAlly.maskTurnsLeft <= 0) {
        currAlly.isMasked = false;
        currAlly.maskTurnsLeft = 0;
        currAlly.fatigueTurns = 1; // 1-turn Fatigue debuff (-20% DEF)
        logs.unshift(
          `😮‍💨 [Hollow Mask หมดเวลา] หน้ากากฮอลโลว์ของ ${currAlly.name} แตกสลาย! ติดสถานะอ่อนล้า (Fatigue -20% DEF 1 เทิร์น)`
        );
      }
    }
    if (normPlayerAction !== 'BANKAI' && (currAlly.bankaiTurnsLeft || 0) > 0) {
      currAlly.bankaiTurnsLeft -= 1;
      if (currAlly.bankaiTurnsLeft <= 0) {
        currAlly.bankaiTurnsLeft = 0;
        logs.unshift(
          `⚡ [Bankai หมดเวลา] พลังสวัสดิกะของ ${currAlly.name} กลับสู่สภาพปกติ!`
        );
      }
    }
  }

  nextAllies[state.activeAllyIndex] = currAlly;
  nextEnemies[state.activeEnemyIndex] = currEnemy;

  const intermediateState = {
    ...state,
    turnNumber: turnNum,
    playerAssistCooldown,
    enemyAssistCooldown,
    allies: nextAllies,
    enemies: nextEnemies,
    logs: logs.slice(0, 20),
  };

  // 5. FAINT_&_RELAY_CHECK
  const finalState = checkFaintAndRelay(intermediateState);
  return { nextState: finalState, animEvents };
}

/**
 * Faint & Relay Check:
 * Calls onRelayNextFighter to inherit +30 Bankai Gauge and +8% ATK per dead teammate!
 */
export function checkFaintAndRelay(state) {
  let nextState = { ...state };
  const logs = [...nextState.logs];

  const activeAlly = nextState.allies[nextState.activeAllyIndex];
  const activeEnemy = nextState.enemies[nextState.activeEnemyIndex];

  // 1. Check Player Active Fighter Knockout
  if (activeAlly && activeAlly.hp <= 0) {
    const diedWhileMasked = Boolean(activeAlly.isMasked && (activeAlly.maskTurnsLeft || 0) > 0);
    activeAlly.isAlive = false;
    activeAlly.isMasked = false;
    activeAlly.maskTurnsLeft = 0;

    const livingAllyIndices = nextState.allies
      .map((a, i) => (a.isAlive && a.hp > 0 ? i : -1))
      .filter((i) => i >= 0 && i !== nextState.activeAllyIndex);

    if (livingAllyIndices.length === 0) {
      logs.unshift(`☠️ สมาชิกทุกคนในทีมพ่ายแพ้ทั้งหมด — สิ้นสุดการประลอง (DEFEAT)!`);
      return {
        ...nextState,
        phase: 'DEFEAT',
        logs: logs.slice(0, 20),
      };
    } else {
      const nextAllyIdx = livingAllyIndices[0];
      const fallenCount = nextState.allies.filter((a) => !a.isAlive || a.hp <= 0).length;
      const relayBonusGauge = Number(activeAlly.relayBonusGauge ?? 30);
      const incomingAlly = onRelayNextFighter(
        nextState.allies[nextAllyIdx],
        fallenCount,
        relayBonusGauge
      );

      if (diedWhileMasked) {
        incomingAlly.hollowResonanceCritPct = (incomingAlly.hollowResonanceCritPct || 0) + 15;
        incomingAlly.hollowResonanceArmorPenPct = (incomingAlly.hollowResonanceArmorPenPct || 0) + 10;
        incomingAlly.hasHollowResonance = true;
        logs.unshift(
          `🩸 [Hollow Resonance] ${activeAlly.name} สละชีพขณะสวมหน้ากากฮอลโลว์! ส่งต่อ "Hollow Resonance" (+15% CRIT, +10% Armor Pen) ให้ ${incomingAlly.name}!`
        );
      }

      logs.unshift(
        `👑 [onRelayNextFighter] ${incomingAlly.name} ลงสนามรับช่วงต่อ! ได้รับสืบทอดพลังวิญญาณ (สแต็ก ${incomingAlly.inheritanceStacks}: เกจเริ่ม +${relayBonusGauge}, ATK +${Math.round(incomingAlly.inheritanceStacks * 8)}% ถาวร, เกราะวิญญาณ 2 เทิร์น)!`
      );

      const updatedAllies = [...nextState.allies];
      updatedAllies[nextState.activeAllyIndex] = activeAlly;
      updatedAllies[nextAllyIdx] = incomingAlly;

      nextState = {
        ...nextState,
        allies: updatedAllies,
        activeAllyIndex: nextAllyIdx,
        lastInheritanceAlly: {
          name: incomingAlly.name,
          stacks: incomingAlly.inheritanceStacks,
          bonusPct: Math.round(incomingAlly.inheritanceStacks * 8),
          relayBonusGauge,
          hollowResonance: diedWhileMasked,
        },
      };
    }
  }

  // 2. Check Enemy Active Fighter Knockout
  if (activeEnemy && activeEnemy.hp <= 0) {
    activeEnemy.isAlive = false;
    const livingEnemyIndices = nextState.enemies
      .map((e, i) => (e.isAlive && e.hp > 0 ? i : -1))
      .filter((i) => i >= 0 && i !== nextState.activeEnemyIndex);

    if (livingEnemyIndices.length === 0) {
      logs.unshift(`🎉 ศัตรูพ่ายแพ้หมดทั้งกองทัพ! ชัยชนะเป็นของท่าน (VICTORY)!`);
      return {
        ...nextState,
        phase: 'VICTORY',
        logs: logs.slice(0, 20),
      };
    } else {
      const nextEnemyIdx =
        livingEnemyIndices.find((i) => !nextState.enemies[i]?.isBoss) ?? livingEnemyIndices[0];
      const fallenCount = nextState.enemies.filter((e) => !e.isAlive || e.hp <= 0).length;
      const incomingEnemy = onRelayNextFighter(nextState.enemies[nextEnemyIdx], fallenCount);

      logs.unshift(
        `👹 [ศัตรูสืบทอดพลัง] ${incomingEnemy.name} ลงสนามรับช่วงต่อ! (สแต็ก ${incomingEnemy.inheritanceStacks}: เกจเริ่ม +30, ATK +${Math.round(incomingEnemy.inheritanceStacks * 8)}% ถาวร)!`
      );

      const updatedEnemies = [...nextState.enemies];
      updatedEnemies[nextState.activeEnemyIndex] = activeEnemy;
      updatedEnemies[nextEnemyIdx] = incomingEnemy;

      nextState = {
        ...nextState,
        enemies: updatedEnemies,
        activeEnemyIndex: nextEnemyIdx,
        lastInheritanceEnemy: {
          name: incomingEnemy.name,
          stacks: incomingEnemy.inheritanceStacks,
          bonusPct: Math.round(incomingEnemy.inheritanceStacks * 8),
        },
      };
    }
  }

  nextState.phase = 'ACTION_SELECTION';
  nextState.logs = logs.slice(0, 20);
  return nextState;
}
