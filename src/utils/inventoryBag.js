import { enrichMaskStats, enrichWeaponStats } from '../data/economySchema';
import { resolveWeaponDisplay } from '../data/weapons';
import {
  MASK_SPIRIT_JEWELS,
  MERIDIAN_RESOURCE_META,
  getMaskEvolutionStats,
} from './gameEconomy';
import { KIDO_SCROLL_CATEGORIES, getScrollEffectiveStats } from './kidoScrolls';

export const INVENTORY_MAX_SLOTS = 100;

export const INVENTORY_TABS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'weapons', label: 'ดาบฟันวิญญาณ' },
  { id: 'masks', label: 'หน้ากากฮอลโลว์' },
  { id: 'kido_jewels', label: 'คัมภีร์ & อัญมณี' },
  { id: 'materials', label: 'วัตถุดิบ' },
];

export const MATERIAL_CATALOG = {
  hollowCore: {
    name: 'แกนวิญญาณฮอลโลว์ (ม่วง)',
    rarity: 'A',
    categoryLabel: 'วัตถุดิบวิวัฒนาการหน้ากาก',
    description: 'แกนวิญญาณระดับหายาก ใช้กลืนกินเพิ่ม EXP หน้ากากฮอลโลว์ (+200 EXP) และเปิดจุดชีพจร',
  },
  hollowWhiteShard: {
    name: 'เศษวิญญาณฮอลโลว์ (ขาว)',
    rarity: 'C',
    categoryLabel: 'วัตถุดิบวิวัฒนาการหน้ากาก',
    description: 'เศษวิญญาณพื้นฐาน ใช้เพิ่ม EXP หน้ากากฮอลโลว์ (+50 EXP) และเปิดจุดชีพจร',
  },
  bossSoulCore: {
    name: 'แกนวิญญาณบอส (ทอง)',
    rarity: 'S',
    categoryLabel: 'วัตถุดิบระดับสูง',
    description: 'แกนวิญญาณโบราณจากบอส ใช้เพิ่ม EXP หน้ากาก (+1,000 EXP) และเปิดจุดชีพจรขั้นสูง',
  },
  kingSoulCore: {
    name: 'แกนวิญญาณราชันย์',
    rarity: 'UR',
    categoryLabel: 'วัตถุดิบระดับราชันย์',
    description: 'แก่นพลังระดับสูงสุด ใช้ปลดล็อกจุดชีพจรที่ 7 สายบังไค (True Bankai)',
  },
  tatteredScripture: {
    name: 'เศษยันต์ / คัมภีร์ขาดวิ่น',
    rarity: 'B',
    categoryLabel: 'วัตถุดิบคัมภีร์วิถีมาร',
    description: 'ใช้คราฟต์และอัปเกรดระดับคัมภีร์วิถีมาร Lv.1–10 ในโรงงานคัมภีร์',
  },
  soulInk: {
    name: 'หมึกวิญญาณ',
    rarity: 'A',
    categoryLabel: 'วัตถุดิบอักขระ',
    description: 'หมึกเรย์ชิที่ได้จากการย่อยสลาย ใช้เขียนคัมภีร์วิถีมารและเปิดจุดชีพจรที่ 6',
  },
  highSoulInk: {
    name: 'หมึกวิญญาณระดับสูง',
    rarity: 'S',
    categoryLabel: 'วัตถุดิบอักขระขั้นสูง',
    description: 'หมึกเรย์ชิบริสุทธิ์สำหรับปลดล็อกจุดชีพจรที่ 6 สายบังไค',
  },
  reishiOre: {
    name: 'แท่งเหล็กวิญญาณ (แร่เรชิ)',
    rarity: 'C',
    categoryLabel: 'วัตถุดิบตีบวกดาบ',
    description: 'แร่เรชิบริสุทธิ์ ใช้ตีบวกดาบฟันวิญญาณ +0 ถึง +5 และหลอมอาวุธ',
  },
  highReishiOre: {
    name: 'แร่วิญญาณขั้นสูง',
    rarity: 'B',
    categoryLabel: 'วัตถุดิบตีบวกขั้นสูง',
    description: 'แร่เรชิเข้มข้นจากโซน 4–6 ใช้เปิดจุดชีพจรสายบังไค',
  },
  soulShard: {
    name: 'เศษแร่วิญญาณ',
    rarity: 'C',
    categoryLabel: 'วัตถุดิบพื้นฐาน',
    description: 'เศษพลังงานเรย์ชิอเนกประสงค์ ใช้คราฟต์ไอเทม ซ่อมหน้ากาก และเปิดจุดชีพจร',
  },
  windSpiritPowder: {
    name: 'ผงวิญญาณสายลม',
    rarity: 'C',
    categoryLabel: 'วัตถุดิบเสริมความเร็ว',
    description: 'ผงเรย์ชิธาตุลม ใช้เปิดจุดชีพจรเพิ่มความเร็ว (SPD) และหลบหลีก',
  },
  highWindPowder: {
    name: 'ผงวิญญาณชั้นสูง',
    rarity: 'B',
    categoryLabel: 'วัตถุดิบเสริมความเร็วขั้นสูง',
    description: 'ผงเรย์ชิบริสุทธิ์ ใช้เปิดจุดชีพจรสายก้าวพริบตา',
  },
  swordFragment: {
    name: 'ชิ้นส่วนดาบวิญญาณ',
    rarity: 'A',
    categoryLabel: 'วัตถุดิบศัสตรา',
    description: 'เศษคมดาบฟันวิญญาณ ใช้ปลดล็อกจุดชีพจรชิไค',
  },
  hellTicket: {
    name: 'บัตรผ่านประตูนรก',
    rarity: 'A',
    categoryLabel: 'กุญแจดันเจี้ยน',
    description: 'ใช้เข้าท้าทายดันเจี้ยนเสี่ยงสูง ฮูเอโกมุนโด้',
  },
  protectionScroll: {
    name: 'ยันต์กันแตกวิญญาณ',
    rarity: 'A',
    categoryLabel: 'ไอเทมเสริมตีบวก',
    description: 'ยันต์คุ้มครองวิญญาณสำหรับโรงหลอม',
  },
};

const RARITY_ORDER = {
  UR: 6,
  SS: 5,
  S: 4,
  SSR: 4,
  A: 3,
  EPIC: 3,
  B: 2,
  RARE: 2,
  C: 1,
  COMMON: 1,
};

const CATEGORY_ORDER = {
  weapons: 1,
  masks: 2,
  kido_jewels: 3,
  materials: 4,
};

export function getRaritySortScore(rarity = 'C') {
  return RARITY_ORDER[String(rarity || 'C').toUpperCase()] ?? 1;
}

export function normalizeDisplayRank(rarity = 'C') {
  const r = String(rarity || 'C').toUpperCase();
  if (r === 'SSR') return 'S';
  if (r === 'EPIC') return 'A';
  if (r === 'RARE') return 'B';
  if (r === 'COMMON') return 'C';
  return r;
}

export function getRankStyle(rarity = 'C') {
  const r = normalizeDisplayRank(rarity);
  if (r === 'UR') {
    return {
      rank: 'UR',
      badge: 'bg-gradient-to-r from-rose-500 via-amber-400 to-cyan-400 text-slate-950 border-white',
      border: 'border-amber-300',
    };
  }
  if (r === 'SS') {
    return {
      rank: 'SS',
      badge: 'bg-rose-600 text-white border-rose-300',
      border: 'border-rose-400',
    };
  }
  if (r === 'S') {
    return {
      rank: 'S',
      badge: 'bg-amber-400 text-slate-950 border-amber-200',
      border: 'border-[#FACC15]',
    };
  }
  if (r === 'A') {
    return {
      rank: 'A',
      badge: 'bg-purple-600 text-white border-purple-300',
      border: 'border-purple-400',
    };
  }
  if (r === 'B') {
    return {
      rank: 'B',
      badge: 'bg-sky-600 text-white border-sky-300',
      border: 'border-sky-400',
    };
  }
  return {
    rank: 'C',
    badge: 'bg-slate-600 text-slate-100 border-slate-400',
    border: 'border-slate-500/75',
  };
}

function findUnitByEquipment(allUnits = [], kind, itemKey) {
  if (!itemKey) return null;
  return (
    allUnits.find((u) => {
      if (kind === 'weapon') {
        const wKey = u.equippedWeaponId || u.equippedWeapon?.instanceId || u.equippedWeapon?.id;
        return wKey != null && String(wKey) === String(itemKey);
      }
      if (kind === 'mask') {
        const mKey = u.equippedMaskId || u.equippedMask?.instanceId || u.equippedMask?.id;
        return mKey != null && String(mKey) === String(itemKey);
      }
      if (kind === 'scroll') {
        const list = Array.isArray(u.equippedScrolls) ? u.equippedScrolls : [];
        if (list.some((s) => String(s?.instanceId || s?.templateId) === String(itemKey))) {
          return true;
        }
        return Array.isArray(u.equippedScrollIds) && u.equippedScrollIds.some((sid) => String(sid) === String(itemKey));
      }
      return false;
    }) || null
  );
}

/**
 * แปลงและจัดเรียงไอเทมทั้งหมดในกระเป๋าตามความหายาก (S/UR -> C) และระดับอัปเกรดจากมากไปน้อย
 */
export function normalizeInventoryItems({
  weapons = [],
  masks = [],
  kidoInventory = [],
  resources = {},
  allUnits = [],
}) {
  const items = [];

  for (const rawWeapon of weapons) {
    const ew = enrichWeaponStats(rawWeapon);
    const key = ew.instanceId || String(ew.id);
    const resolved = resolveWeaponDisplay(ew);
    const equippedUnit = findUnitByEquipment(allUnits, 'weapon', key);
    const upgradeLv = Math.max(0, Math.min(5, Number(ew.upgradeLv ?? ew.level ?? 0)));

    items.push({
      uid: `weapon_${key}`,
      rawKey: key,
      category: 'weapons',
      itemType: 'weapon',
      typeLabel: 'ดาบฟันวิญญาณ',
      name: `${resolved.name}${upgradeLv > 0 ? ` +${upgradeLv}` : ''}`,
      baseName: resolved.name,
      rarity: ew.rarity || 'Common',
      upgradeLevel: upgradeLv,
      badgeText: `+${upgradeLv}`,
      equipped: Boolean(equippedUnit || ew.equippedTo),
      equippedUnitName: equippedUnit?.name || null,
      equippedUnitId: equippedUnit ? (equippedUnit.instanceId || equippedUnit.id) : null,
      image: resolved.image || ew.image,
      element: ew.element,
      stats: [
        { label: 'พลังโจมตี (ATK)', value: `+${ew.bonusAtk || 0}` },
        ...(ew.glowAuraUnlocked ? [{ label: 'คริติคอล (Crit)', value: '+5%' }] : []),
        ...(ew.substats || []).map((s) => ({ label: s.label, value: `+${s.value}%` })),
        { label: 'Pity สะสม', value: `${ew.refinementPity || 0}%` },
      ],
      description: `ดาบฟันวิญญาณธาตุ ${ew.element || 'fire'} (ตีบวก +0 ถึง +5 แบบ Safe Failure ไม่แตกไม่ลดขั้น)`,
      raw: ew,
    });
  }

  for (const rawMask of masks) {
    const em = enrichMaskStats(rawMask);
    const key = em.instanceId || String(em.id);
    const evo = getMaskEvolutionStats(em);
    const equippedUnit = findUnitByEquipment(allUnits, 'mask', key);
    const ownerName = em.ownerName || equippedUnit?.name || 'ผูกติดตัวละคร';

    items.push({
      uid: `mask_${key}`,
      rawKey: key,
      category: 'masks',
      itemType: 'mask',
      typeLabel: 'หน้ากากฮอลโลว์',
      name: `${em.name} Lv.${evo.level}`,
      baseName: em.name,
      rarity: em.rarity || 'A',
      upgradeLevel: evo.level,
      badgeText: `Lv.${evo.level}`,
      equipped: Boolean(equippedUnit || em.equippedTo),
      equippedUnitName: equippedUnit?.name || null,
      equippedUnitId: equippedUnit ? (equippedUnit.instanceId || equippedUnit.id) : null,
      ownerName,
      image: em.image,
      stats: [
        { label: 'เลเวลหน้ากาก', value: `Lv.${evo.level}/20` },
        { label: 'พลังโจมตี (ATK)', value: `+${evo.bonusAtk}` },
        { label: 'HP / DEF', value: `+${evo.hpBonus} / +${evo.defBonus}` },
        { label: 'ช่องอัญมณีปลดล็อก', value: `${evo.unlockedSocketCount}/3 ช่อง` },
      ],
      description: `หน้ากาก Character-Bound เฉพาะตัว (${ownerName}) อัปเกรด Lv.1–20 ด้วย Soul Cores สำเร็จ 100%`,
      raw: em,
    });
  }

  for (const scroll of kidoInventory) {
    const key = scroll.instanceId || scroll.templateId;
    const eff = getScrollEffectiveStats(scroll);
    const catMeta = KIDO_SCROLL_CATEGORIES[scroll.category] || KIDO_SCROLL_CATEGORIES.HADO;
    const equippedUnit = findUnitByEquipment(allUnits, 'scroll', key);
    const lv = Math.max(1, Math.min(10, Number(scroll.upgradeLv ?? 1)));

    items.push({
      uid: `scroll_${key}`,
      rawKey: key,
      category: 'kido_jewels',
      itemType: 'kidoScroll',
      typeLabel: `คัมภีร์ (${catMeta.name})`,
      name: `${scroll.name}`,
      baseName: scroll.name,
      rarity: scroll.rarity || 'B',
      upgradeLevel: lv,
      badgeText: `Lv.${lv}`,
      equipped: Boolean(equippedUnit),
      equippedUnitName: equippedUnit?.name || null,
      equippedUnitId: equippedUnit ? (equippedUnit.instanceId || equippedUnit.id) : null,
      image: scroll.iconImage || '/assets/aistudio/image_5ca05690.png',
      kidoCategory: scroll.category,
      stats: [
        { label: 'ระดับคัมภีร์', value: `Lv.${lv}/10` },
        { label: 'ความเสียหายเวท', value: `${eff.damagePct}%` },
        { label: 'ใช้พลังงาน SP', value: `${eff.spCost}` },
      ],
      description: scroll.description,
      raw: scroll,
    });
  }

  // Spirit Jewels (แสดงอัญมณีวิญญาณทั้ง 3 ชนิดในแท็บ คัมภีร์ & อัญมณี)
  for (const jewel of MASK_SPIRIT_JEWELS) {
    const socketedCount = masks.reduce((cnt, m) => {
      const list = Array.isArray(m.jewels) ? m.jewels : [];
      return cnt + list.filter((j) => j === jewel.id || j?.id === jewel.id).length;
    }, 0);

    items.push({
      uid: `jewel_${jewel.id}`,
      rawKey: jewel.id,
      category: 'kido_jewels',
      itemType: 'spiritJewel',
      typeLabel: 'อัญมณีวิญญาณ (Spirit Jewel)',
      name: jewel.name,
      baseName: jewel.name,
      rarity: jewel.color === 'PURPLE' ? 'S' : jewel.color === 'RED' ? 'A' : 'B',
      upgradeLevel: 1,
      badgeText: socketedCount > 0 ? `ฝัง ${socketedCount}` : 'x1',
      equipped: socketedCount > 0,
      equippedUnitName: socketedCount > 0 ? `ฝังในหน้ากาก ${socketedCount} ช่อง` : null,
      equippedUnitId: null,
      jewelId: jewel.id,
      stats: [
        { label: 'โบนัสอัญมณี', value: jewel.statLabel },
        { label: 'สีธาตุ', value: jewel.color },
        { label: 'สถานะใช้งาน', value: `ฝังอยู่ ${socketedCount} ช่อง` },
      ],
      description: `อัญมณีสำหรับฝังลงในช่องหน้ากากฮอลโลว์ที่ปลดล็อกเมื่อ Lv.5 / Lv.10 / Lv.15 (${jewel.statLabel})`,
      raw: jewel,
    });
  }

  // Materials (วัตถุดิบแบบ Stack)
  for (const [key, qtyRaw] of Object.entries(resources || {})) {
    const qty = Math.max(0, Math.floor(Number(qtyRaw) || 0));
    if (qty <= 0) continue;
    const matMeta = MATERIAL_CATALOG[key] || {
      name: MERIDIAN_RESOURCE_META[key]?.name || key,
      rarity: 'C',
      categoryLabel: 'วัตถุดิบ',
      description: 'วัตถุดิบสำหรับคราฟต์และพัฒนาตัวละครในเซเรเทย์',
    };

    items.push({
      uid: `mat_${key}`,
      rawKey: key,
      category: 'materials',
      itemType: 'material',
      typeLabel: matMeta.categoryLabel || 'วัตถุดิบ',
      name: matMeta.name,
      baseName: matMeta.name,
      rarity: matMeta.rarity || 'C',
      upgradeLevel: 0,
      quantity: qty,
      badgeText: `x${qty}`,
      equipped: false,
      equippedUnitName: null,
      equippedUnitId: null,
      resourceKey: key,
      stats: [
        { label: 'จำนวนในกระเป๋า', value: `x${qty.toLocaleString()}` },
        { label: 'หมวดหมู่', value: 'วัตถุดิบสะสม (Stack)' },
      ],
      description: matMeta.description,
      raw: { key, qty },
    });
  }

  // Sort automatically: Rarity (S/UR -> C) descending, then Upgrade/Lv descending, then Category
  items.sort((a, b) => {
    const rDiff = getRaritySortScore(b.rarity) - getRaritySortScore(a.rarity);
    if (rDiff !== 0) return rDiff;

    const lvDiff = (b.upgradeLevel || 0) - (a.upgradeLevel || 0);
    if (lvDiff !== 0) return lvDiff;

    const catDiff = (CATEGORY_ORDER[a.category] || 9) - (CATEGORY_ORDER[b.category] || 9);
    if (catDiff !== 0) return catDiff;

    return a.name.localeCompare(b.name, 'th');
  });

  return items;
}

export function getDismantleYield(item) {
  if (!item || item.equipped || item.category === 'materials' || item.itemType === 'spiritJewel') {
    return null;
  }

  const rarityScore = getRaritySortScore(item.rarity);
  const lv = Math.max(0, Number(item.upgradeLevel) || 0);

  if (item.itemType === 'weapon') {
    return {
      reishiOre: Math.max(2, rarityScore * 2 + lv * 2),
      soulShard: Math.max(3, rarityScore * 3 + lv * 2),
      windSpiritPowder: rarityScore >= 3 ? 2 + lv : 1,
      soulInk: 0,
    };
  }

  if (item.itemType === 'mask') {
    return {
      reishiOre: Math.max(2, rarityScore * 2 + Math.floor(lv / 2)),
      soulShard: Math.max(4, rarityScore * 4 + lv),
      windSpiritPowder: Math.max(2, rarityScore + Math.floor(lv / 3)),
      soulInk: 0,
    };
  }

  if (item.itemType === 'kidoScroll') {
    return {
      reishiOre: 0,
      soulShard: Math.max(3, rarityScore * 2 + lv),
      windSpiritPowder: Math.max(2, rarityScore + Math.floor(lv / 2)),
      soulInk: lv >= 3 || rarityScore >= 3 ? 1 : 0,
    };
  }

  return null;
}

export function getInventoryUsedSlots(items = []) {
  return items.length;
}
