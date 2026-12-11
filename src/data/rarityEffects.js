// ระบบจัดการแสงเอฟเฟคตามระดับตัวละคร (B ขึ้นไปมีออร่า และ UR เป็นสีรุ้งเด่นพิเศษ) + น้ำหนักสุ่มรวมทั้ง 115 ตัว

export const UNIFIED_SUMMON_TIERS = [
  { rarity: 'C', label: 'ระดับ C', weight: 38.0, baseAtk: 16, def: 12, speed: 100, crt: 8, release2Bonus: 24, badgeCls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60', rateCls: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40', count: 42 },
  { rarity: 'B', label: 'ระดับ B', weight: 27.0, baseAtk: 28, def: 27, speed: 122, crt: 22, release2Bonus: 36, badgeCls: 'bg-sky-500/20 text-sky-300 border-sky-400/60', rateCls: 'text-sky-300 bg-sky-500/15 border-sky-500/40', count: 30 },
  { rarity: 'A', label: 'ระดับ A', weight: 18.0, baseAtk: 48, def: 34, speed: 134, crt: 28, release2Bonus: 54, badgeCls: 'bg-purple-500/20 text-purple-300 border-purple-400/60', rateCls: 'text-purple-300 bg-purple-500/15 border-purple-500/40', count: 20 },
  { rarity: 'S', label: 'ระดับ S', weight: 10.0, baseAtk: 78, def: 45, speed: 145, crt: 32, release2Bonus: 76, badgeCls: 'bg-amber-500/25 text-amber-300 border-amber-400/70', rateCls: 'text-amber-300 bg-amber-500/20 border-amber-500/50', count: 13 },
  { rarity: 'SS', label: 'ระดับ SS', weight: 4.5, baseAtk: 105, def: 60, speed: 155, crt: 36, release2Bonus: 105, badgeCls: 'bg-rose-500/25 text-rose-300 border-rose-400/75', rateCls: 'text-rose-300 bg-rose-500/20 border-rose-400/60', count: 6 },
  { rarity: 'UR', label: 'ระดับ UR', weight: 2.5, baseAtk: 140, def: 75, speed: 165, crt: 42, release2Bonus: 145, badgeCls: 'ur-rainbow-badge border border-white/60', rateCls: 'ur-rainbow-badge border border-white/50', count: 4 },
];

const RARITY_STAT_PROFILES = Object.fromEntries(
  UNIFIED_SUMMON_TIERS.map(({ rarity, baseAtk, def, speed, crt }) => [
    rarity,
    { baseAtk, def, speed, crt },
  ])
);

export function getRarityStatProfile(rarity) {
  return RARITY_STAT_PROFILES[rarity] || null;
}

export function applyRarityStatFloors(unit) {
  if (!unit) return unit;
  const profile = getRarityStatProfile(unit.rarity);
  if (!profile) return unit;

  const stats = {};
  for (const [stat, floor] of Object.entries(profile)) {
    const current = Number(unit[stat]);
    stats[stat] = Math.max(Number.isFinite(current) ? current : 0, floor);
  }
  return { ...unit, ...stats };
}

function getRarityStatVariation(unit) {
  const rawId = Number(unit.templateId ?? unit.id);
  let identity = Number.isFinite(rawId) ? Math.abs(Math.trunc(rawId)) : 0;
  if (!Number.isFinite(rawId)) {
    const identityText = String(unit.nameEn || unit.name || unit.image || '');
    identity = Array.from(identityText).reduce(
      (hash, char) => (hash * 31 + char.charCodeAt(0)) % 64,
      0
    );
  }
  identity %= 64;

  const inferredFaction =
    unit.faction ||
    (unit.image?.includes('/arrancars/')
      ? 'arrancar'
      : unit.image?.includes('/captains/')
        ? 'captain'
        : 'reaper');
  const factionOffset = { reaper: 0, captain: 64, arrancar: 128 }[inferredFaction] || 0;
  const variationSeed = identity + factionOffset;

  return Object.fromEntries(
    Object.keys(getRarityStatProfile(unit.rarity)).map((stat, index) => [
      stat,
      Math.floor(variationSeed / (4 ** index)) % 4,
    ])
  );
}

export function applyRarityStatVariation(unit) {
  if (!unit) return unit;
  const profile = getRarityStatProfile(unit.rarity);
  if (!profile) return unit;

  const stats = applyRarityStatFloors(unit);
  const variation = getRarityStatVariation(unit);
  return Object.fromEntries(
    Object.entries(stats).map(([key, value]) => [
      key,
      Object.prototype.hasOwnProperty.call(variation, key) ? value + variation[key] : value,
    ])
  );
}

export function ensureUniqueRarityStatLines(units) {
  const seen = new Set();

  return units.map((unit) => {
    let distinctUnit = unit;
    let key = [unit.rarity, unit.baseAtk, unit.def, unit.speed, unit.crt].join(':');
    const rarityIndex = UNIFIED_SUMMON_TIERS.findIndex((tier) => tier.rarity === unit.rarity);
    const nextTier = UNIFIED_SUMMON_TIERS[rarityIndex + 1];
    const maxAtk = nextTier ? nextTier.baseAtk - 1 : Number.POSITIVE_INFINITY;

    while (seen.has(key)) {
      if (distinctUnit.baseAtk >= maxAtk) {
        throw new Error(`Unable to create distinct stats for rarity ${unit.rarity}.`);
      }
      distinctUnit = { ...distinctUnit, baseAtk: distinctUnit.baseAtk + 1 };
      key = [distinctUnit.rarity, distinctUnit.baseAtk, distinctUnit.def, distinctUnit.speed, distinctUnit.crt].join(':');
    }

    seen.add(key);
    return distinctUnit;
  });
}

export const RARITY_RANK_SCORE = {
  C: 1,
  Common: 1,
  B: 2,
  Rare: 2,
  A: 3,
  Epic: 3,
  S: 4,
  SSR: 4,
  SS: 5,
  UR: 6,
};

export function getHighestRarity(units = []) {
  let best = 'C';
  let bestScore = 0;
  for (const u of units) {
    const score = RARITY_RANK_SCORE[u?.rarity] || 1;
    if (score > bestScore) {
      bestScore = score;
      best = u.rarity;
    }
  }
  return best;
}

// คืนค่าสไตล์เอฟเฟคแสงสำหรับ การ์ด / อวาตาร์ / เซ็นไกมง / แผนที่ 2.5D
export function getRarityVisual(rarity) {
  switch (rarity) {
    case 'UR':
      return {
        hasGlow: true,
        isRainbow: true,
        auraColor: '#f472b6',
        secondaryColor: '#22d3ee',
        cardClass: 'border-2 ur-rainbow-border',
        badgeClass: 'ur-rainbow-badge border border-white/60',
        textClass: 'ur-rainbow-text font-black',
        gateBeamGradient: 'from-rose-500 via-amber-300 via-emerald-300 via-cyan-300 to-fuchsia-500',
        gateTitle: '🌈 แสงรุ้งมายาแห่งเซกุนด้า เอตาป้า (UR)!',
        avatarRing: 'ur-rainbow-aura opacity-80 blur-[2px]',
        avatarShadow: 'drop-shadow(0 0 8px rgba(244,114,182,0.85)) drop-shadow(0 0 12px rgba(34,211,238,0.65))',
      };
    case 'SS':
      return {
        hasGlow: true,
        isRainbow: false,
        auraColor: '#f43f5e',
        secondaryColor: '#e879f9',
        cardClass: 'border border-rose-400/80 shadow-[0_0_22px_rgba(244,63,94,0.34)] bg-gradient-to-b from-rose-950/35 to-slate-950',
        badgeClass: 'bg-rose-500/25 text-rose-200 border-rose-400/80 shadow-[0_0_8px_rgba(244,63,94,0.5)]',
        textClass: 'text-rose-300 font-black',
        gateBeamGradient: 'from-rose-600 via-fuchsia-500 to-amber-400',
        gateTitle: '🔥 ประกายเพลิงเอสปาด้าขั้นสูงสุด (SS)!',
        avatarRing: 'opacity-80',
        avatarShadow: 'drop-shadow(0 0 8px rgba(244,63,94,0.8))',
      };
    case 'S':
    case 'SSR':
      return {
        hasGlow: true,
        isRainbow: false,
        auraColor: '#f59e0b',
        secondaryColor: '#fde047',
        cardClass: 'border border-amber-400/75 shadow-[0_0_18px_rgba(245,158,11,0.30)] bg-gradient-to-b from-amber-950/30 to-slate-950',
        badgeClass: 'bg-amber-500/25 text-amber-300 border-amber-400/75 shadow-[0_0_8px_rgba(251,191,36,0.4)]',
        textClass: 'text-amber-300 font-extrabold',
        gateBeamGradient: 'from-amber-500 via-yellow-300 to-orange-500',
        gateTitle: '⚡ รัศมีทองคำระดับหัวหน้าหน่วย (S)!',
        avatarRing: 'opacity-75',
        avatarShadow: 'drop-shadow(0 0 7px rgba(251,191,36,0.75))',
      };
    case 'A':
    case 'Epic':
      return {
        hasGlow: true,
        isRainbow: false,
        auraColor: '#a855f7',
        secondaryColor: '#c084fc',
        cardClass: 'border border-purple-400/70 shadow-[0_0_15px_rgba(168,85,247,0.26)] bg-gradient-to-b from-purple-950/25 to-slate-950',
        badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/70',
        textClass: 'text-purple-300 font-bold',
        gateBeamGradient: 'from-purple-600 via-violet-400 to-fuchsia-400',
        gateTitle: '✨ คลื่นพลังวิญญาณสีม่วง (A)!',
        avatarRing: 'opacity-65',
        avatarShadow: 'drop-shadow(0 0 5px rgba(168,85,247,0.68))',
      };
    case 'B':
    case 'Rare':
      return {
        hasGlow: true,
        isRainbow: false,
        auraColor: '#38bdf8',
        secondaryColor: '#7dd3fc',
        cardClass: 'border border-sky-400/70 shadow-[0_0_13px_rgba(56,189,248,0.24)] bg-gradient-to-b from-sky-950/25 to-slate-950',
        badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/70',
        textClass: 'text-sky-300 font-bold',
        gateBeamGradient: 'from-sky-500 via-cyan-300 to-blue-400',
        gateTitle: '💠 แสงพลังฟ้าระดับ B!',
        avatarRing: 'opacity-60',
        avatarShadow: 'drop-shadow(0 0 5px rgba(56,189,248,0.65))',
      };
    default:
      return {
        hasGlow: false,
        isRainbow: false,
        auraColor: '#34d399',
        secondaryColor: '#6ee7b7',
        cardClass: 'border border-emerald-500/60 bg-gradient-to-b from-emerald-950/25 to-slate-950/90',
        badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60',
        textClass: 'text-emerald-300 font-semibold',
        gateBeamGradient: 'from-emerald-500 via-teal-300 to-green-400',
        gateTitle: 'ประตูมิติเซ็นไกมงเปิดออกแล้ว!',
        avatarRing: '',
        avatarShadow: '',
      };
  }
}

export const SENKAIMON_PITY_LIMITS = {
  SS: 30,
  UR: 60,
};

export function rollUnifiedSummonBatch(count = 1, pityState = { pitySS: 0, pityUR: 0 }, pool = []) {
  let nextPitySS = pityState?.pitySS || 0;
  let nextPityUR = pityState?.pityUR || 0;
  const totalWeight = UNIFIED_SUMMON_TIERS.reduce((acc, t) => acc + t.weight, 0);
  const units = [];

  for (let i = 0; i < count; i += 1) {
    nextPitySS += 1;
    nextPityUR += 1;

    let rolledRarity = 'C';
    if (nextPityUR >= SENKAIMON_PITY_LIMITS.UR) {
      rolledRarity = 'UR';
    } else if (nextPitySS >= SENKAIMON_PITY_LIMITS.SS) {
      rolledRarity = Math.random() < 0.2 ? 'UR' : 'SS';
    } else {
      let cursor = Math.random() * totalWeight;
      for (const tier of UNIFIED_SUMMON_TIERS) {
        cursor -= tier.weight;
        if (cursor <= 0) {
          rolledRarity = tier.rarity;
          break;
        }
      }
    }

    if (rolledRarity === 'UR') {
      nextPityUR = 0;
      nextPitySS = 0;
    } else if (rolledRarity === 'SS') {
      nextPitySS = 0;
    }

    const candidates = pool.filter((u) => u.rarity === rolledRarity);
    const activePool = candidates.length > 0 ? candidates : pool;
    const pick = activePool[Math.floor(Math.random() * activePool.length)];
    if (!pick) continue;

    const inferredFaction =
      pick.faction ||
      (pick.image?.includes('/arrancars/')
        ? 'arrancar'
        : pick.image?.includes('/captains/')
          ? 'captain'
          : 'reaper');

    units.push({
      ...applyRarityStatFloors(pick),
      templateId: pick.templateId ?? pick.id,
      faction: inferredFaction,
      instanceId: `sum_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 7)}`,
      level: 1,
      exp: 0,
      equippedWeaponId: null,
      equippedMaskId: null,
      isStaked: false,
      injured: false,
      kidoLevel: 1,
    });
  }

  return {
    units,
    nextPityState: {
      pitySS: nextPitySS,
      pityUR: nextPityUR,
    },
  };
}

