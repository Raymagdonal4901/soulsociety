// โครงสร้างข้อมูลหลัก (Data Schema & RPG Config) สำหรับระบบเศรษฐกิจเกม Idle RPG + Play-to-Earn เซเรเทย์

export const ZANPAKUTO_ELEMENTS = [
  { id: 'fire', label: 'เพลิง (ไฟ)', color: '#ef4444', badgeCls: 'bg-rose-500/20 text-rose-300 border-rose-400/50', bossBonus: 0.12 },
  { id: 'ice', label: 'เหมันต์ (น้ำแข็ง)', color: '#38bdf8', badgeCls: 'bg-sky-500/20 text-sky-300 border-sky-400/50', bossBonus: 0.08 },
  { id: 'lightning', label: 'อัสนี (สายฟ้า)', color: '#facc15', badgeCls: 'bg-amber-500/20 text-amber-300 border-amber-400/50', bossBonus: 0.1 },
  { id: 'shadow', label: 'อนธการ (ความมืด)', color: '#a855f7', badgeCls: 'bg-purple-500/20 text-purple-300 border-purple-400/50', bossBonus: 0.14 },
];

export const WEAPON_SUBSTAT_POOL = [
  { type: 'bossDmg', label: 'ดาเมจบอส +%', min: 8, max: 28 },
  { type: 'soulDrop', label: 'ดรอป $SOUL +%', min: 6, max: 22 },
  { type: 'critRate', label: 'คริติคอล +%', min: 5, max: 18 },
  { type: 'expBoost', label: 'โบนัส EXP +%', min: 8, max: 24 },
];

export const MASK_PASSIVE_TRAITS = [
  { id: 'bankai_surge', name: 'โหมดบังไคคลั่ง', desc: 'เพิ่มพลังโจมตีชั่วคราว +20% ระหว่างออกล่า', atkPct: 0.2, critPct: 0.05, drain: 0 },
  { id: 'hollow_crit', name: 'เนตรฮอลโลว์สังหาร', desc: 'เพิ่มอัตราคริติคอล +18% และดาเมจบอส +15%', atkPct: 0.1, critPct: 0.18, drain: 0 },
  { id: 'blood_drain', name: 'ดูดเลือดเซโร่', desc: 'ดูดซับพลังวิญญาณ ลดการเสีย Stamina -40%', atkPct: 0.12, critPct: 0.06, drain: 0.4 },
];

export const RAID_BOSS_TEMPLATES = [
  {
    id: 'raid_27',
    name: 'เมโนส กรันเด้ ทลายกำแพง',
    level: 27,
    recommendedAtk: 180,
    maxHp: 22000,
    rewardPoolSoul: 950,
    durationSec: 180,
    color: '#818cf8',
    image: '/monsters/boss_03.png',
    speed: 96,
  },
  {
    id: 'raid_35',
    name: 'แอดจูคัส เขี้ยวโลหิต',
    level: 35,
    recommendedAtk: 340,
    maxHp: 46000,
    rewardPoolSoul: 1650,
    durationSec: 240,
    color: '#fb923c',
    image: '/monsters/boss_06.png',
    speed: 112,
  },
  {
    id: 'raid_56',
    name: 'วาสโต ลอร์เด้ จักรพรรดิฮูเอโก',
    level: 56,
    recommendedAtk: 620,
    maxHp: 92000,
    rewardPoolSoul: 3200,
    durationSec: 300,
    color: '#f43f5e',
    image: '/monsters/boss_10.png',
    speed: 128,
  },
];

export const HIGH_RISK_DUNGEON_CONFIG = {
  id: 'hueco_hell_rift',
  name: 'ประตูมิตินรก • วังฮูเอโกมุนโด้',
  ticketCost: 1,
  staminaCostPerUnit: 35,
  minSquadSize: 3,
  recommendedPower: 260,
  rewardSoulMin: 260,
  rewardSoulMax: 440,
};

export const CRAFT_RECIPES = [
  {
    id: 'hell_ticket',
    name: 'บัตรผ่านประตูนรก (Hell Ticket)',
    desc: 'ใช้เข้าท้าทายดันเจี้ยนเสี่ยงสูง ฮูเอโกมุนโด้',
    costSoul: 45,
    costShard: 25,
    costOre: 12,
    costCore: 2,
  },
  {
    id: 'protection_scroll',
    name: 'ยันต์กันแตกวิญญาณ',
    desc: 'ใส่ในช่องกันแตกตอนตีบวก เพื่อป้องกันระดับดาบลดลงเมื่อล้มเหลว',
    costSoul: 60,
    costShard: 20,
    costOre: 15,
    costCore: 1,
  },
  {
    id: 'forge_zanpakuto',
    name: 'หลอมดาบฟันวิญญาณธาตุสุ่ม',
    desc: 'สร้างดาบฟันวิญญาณระดับ Rare–SSR พร้อมธาตุและออปชันรอง',
    costSoul: 90,
    costShard: 35,
    costOre: 24,
    costCore: 3,
  },
];

export const FUSION_RULES = {
  C: { nextOptions: ['B', 'A'], costSoul: 45, label: 'หลอม 3 ตัวระดับ C ➔ B/A' },
  B: { nextOptions: ['A', 'S'], costSoul: 90, label: 'หลอม 3 ตัวระดับ B ➔ A/S' },
  A: { nextOptions: ['S', 'SS'], costSoul: 160, label: 'หลอม 3 ตัวระดับ A ➔ S/SS' },
};

export const GUARD_DIVISIONS = [
  { id: 'div_11', name: 'หน่วยที่ 11 • กองรบทะลวงฟัน', bonusLabel: '+12% ดาเมจบอสกิลด์', taxShare: 1.08 },
  { id: 'div_06', name: 'หน่วยที่ 6 • ตระกูลขุนนางเซ็นคาเงะ', bonusLabel: '+10% รางวัล $SOUL ลาดตระเวน', taxShare: 1.05 },
  { id: 'div_12', name: 'หน่วยที่ 12 • กองวิจัยวิญญาณ', bonusLabel: '+12% วัตถุดิบคราฟต์', taxShare: 1.06 },
];

export const INITIAL_RESOURCES = {
  soulShard: 80,
  windSpiritPowder: 18,
  hollowWhiteShard: 16,
  tatteredScripture: 10,
  reishiOre: 45,
  highReishiOre: 16,
  highWindPowder: 12,
  hollowCore: 10,
  swordFragment: 8,
  soulInk: 4,
  highSoulInk: 2,
  bossSoulCore: 4,
  kingSoulCore: 2,
  hellTicket: 3,
  protectionScroll: 3,
};

export const INITIAL_MARKET_LISTINGS = [
  {
    id: 'mkt_seed_1',
    itemType: 'unit',
    sellerName: 'Senkage_Kuro.sol',
    priceSoul: 380,
    rarity: 'SS',
    title: 'Solitario Lobo [SS]',
    subtitle: 'เอสปาด้า #1 • เซกุนด้า เอตาป้า พร้อมรบ',
    image: '/arrancars/arrancar_30.png',
    payload: {
      faction: 'arrancar',
      templateId: 30,
      name: 'Solitario Lobo',
      squad: 'เอสปาด้า #1',
      rarity: 'SS',
      baseAtk: 105,
      releaseStage: 1,
      release2Image: '/arrancars/arrancar_30_r2.png',
      resurreccionName: 'ลอส โลบอส พริมร่า • เซกุนด้า เอตาป้า',
      auraColor: '#f59e0b',
      release2Bonus: 105,
      image: '/arrancars/arrancar_30.png',
    },
  },
  {
    id: 'mkt_seed_2',
    itemType: 'weapon',
    sellerName: 'Kawasemi_Shop.sol',
    priceSoul: 210,
    rarity: 'SSR',
    title: 'เรียวจิน จักกะ +4 (เพลิง)',
    subtitle: 'ดาเมจบอส +24% • ดรอป $SOUL +16%',
    image: '/weapons/weapon_11.png',
    payload: {
      templateId: 11,
      bonusAtk: 135,
      rarity: 'SSR',
      upgradeLv: 4,
      element: 'fire',
      substats: [
        { type: 'bossDmg', label: 'ดาเมจบอส +%', value: 24 },
        { type: 'soulDrop', label: 'ดรอป $SOUL +%', value: 16 },
      ],
    },
  },
  {
    id: 'mkt_seed_3',
    itemType: 'mask',
    sellerName: 'Kurokaze_Shin.sol',
    priceSoul: 240,
    rarity: 'SS',
    title: 'หน้ากากมงกุฎปีกมังกร',
    subtitle: 'โหมดบังไคคลั่ง • ความทนทาน 100/100',
    image: '/masks/mask_22.png',
    payload: {
      templateId: 22,
      name: 'หน้ากากมงกุฎปีกมังกร',
      style: 'หน้ากากปีกมังกร',
      rarity: 'SS',
      bonusAtk: 142,
      upgradeLv: 2,
      durability: 100,
      maxDurability: 100,
      trait: MASK_PASSIVE_TRAITS[0],
      image: '/masks/mask_22.png',
    },
  },
];

export function rollWeaponElement() {
  return ZANPAKUTO_ELEMENTS[Math.floor(Math.random() * ZANPAKUTO_ELEMENTS.length)];
}

export function rollWeaponSubstats(rarity = 'Common') {
  const count = rarity === 'UR' || rarity === 'SSR' || rarity === 'SS' ? 2 : rarity === 'Epic' || rarity === 'S' || rarity === 'A' ? 2 : 1;
  const shuffled = [...WEAPON_SUBSTAT_POOL].sort(() => Math.random() - 0.5).slice(0, count);
  return shuffled.map((s) => ({
    type: s.type,
    label: s.label,
    value: Math.floor(s.min + Math.random() * (s.max - s.min + 1)),
  }));
}

export function rollMaskTrait(rarity = 'C') {
  if (rarity === 'UR' || rarity === 'SS') return MASK_PASSIVE_TRAITS[Math.floor(Math.random() * 2)];
  return MASK_PASSIVE_TRAITS[Math.floor(Math.random() * MASK_PASSIVE_TRAITS.length)];
}

export function enrichWeaponStats(weapon) {
  if (!weapon) return weapon;
  const el = weapon.element || ZANPAKUTO_ELEMENTS[(weapon.templateId || 1) % ZANPAKUTO_ELEMENTS.length].id;
  const substats =
    Array.isArray(weapon.substats) && weapon.substats.length > 0
      ? weapon.substats
      : [
          {
            type: WEAPON_SUBSTAT_POOL[(weapon.templateId || 0) % WEAPON_SUBSTAT_POOL.length].type,
            label: WEAPON_SUBSTAT_POOL[(weapon.templateId || 0) % WEAPON_SUBSTAT_POOL.length].label,
            value: 10 + ((weapon.templateId || 1) % 10),
          },
        ];
  return {
    ...weapon,
    element: el,
    substats,
    durability: weapon.durability ?? 100,
    maxDurability: weapon.maxDurability ?? 100,
    isStaked: Boolean(weapon.isStaked),
  };
}

export function enrichMaskStats(mask) {
  if (!mask) return mask;
  const maskLevel = Math.max(1, Math.min(20, Math.floor(Number(mask.maskLevel ?? mask.level) || 1)));
  const currentExp = Math.max(0, Math.floor(Number(mask.currentExp ?? mask.maskExp) || 0));
  const jewels = Array.isArray(mask.jewels)
    ? mask.jewels
    : Array.isArray(mask.sockets)
      ? mask.sockets.map((s) => (s && typeof s === 'object' ? s.id || null : s || null))
      : [null, null, null];
  const sockets = Array.isArray(mask.sockets) ? mask.sockets : [null, null, null];

  return {
    ...mask,
    level: maskLevel,
    maskLevel,
    currentExp,
    maskExp: currentExp,
    baseHp: mask.baseHp ?? 24,
    baseDef: mask.baseDef ?? 7,
    baseReiatsu: mask.baseReiatsu ?? 8,
    sockets,
    jewels,
    durability: mask.durability ?? 100,
    maxDurability: mask.maxDurability ?? 100,
    trait: mask.trait || MASK_PASSIVE_TRAITS[(mask.templateId || 0) % MASK_PASSIVE_TRAITS.length],
    cooldownUntil: mask.cooldownUntil ?? 0,
  };
}

export function enrichUnitStats(unit) {
  if (!unit) return unit;
  const stamina = unit.stamina ?? 100;
  const hp = unit.hp ?? 100;
  const raritySpeed =
    unit.rarity === 'UR' ? 128 : unit.rarity === 'SS' ? 120 : unit.rarity === 'S' ? 114 : unit.rarity === 'A' ? 108 : unit.rarity === 'B' ? 116 : 110;
  const factionBonus = unit.faction === 'reaper' ? 8 : unit.faction === 'arrancar' ? 5 : 2;
  const meridianLevel = Math.max(0, Math.min(7, Math.floor(Number(unit.meridianLevel ?? unit.meridianNodes ?? 0) || 0)));
  return {
    ...unit,
    stamina,
    maxStamina: 100,
    hp,
    maxHp: 100,
    speed: unit.speed ?? raritySpeed + factionBonus,
    bankaiLv: unit.bankaiLv ?? 1,
    meridianLevel,
    meridianNodes: meridianLevel,
    injured: stamina <= 25 || hp <= 25 || Boolean(unit.injured),
    isStaked: Boolean(unit.isStaked),
  };
}
