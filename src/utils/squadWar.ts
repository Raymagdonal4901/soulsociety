import { CHARACTER_POOL } from '../data/characters';
import { REAPER_POOL } from '../data/reapers';
import { ARRANCAR_POOL } from '../data/arrancars';

export interface SquadMember {
  id: string;
  name: string;
  role: 'หัวหน้าหน่วย' | 'รองหัวหน้า' | 'ลำดับขั้น';
  rankNumber: number;
  power: number;
  contributedSoul: number;
  online: boolean;
  isPlayer?: boolean;
  unitImage: string;
}

export interface TerritoryStronghold {
  id: string;
  nameTh: string;
  nameEn: string;
  ownerSquadId: string | null;
  ownerSquadName: string;
  ownerDivisionId: number | null;
  buffLabel: string;
  buffStat: 'atk' | 'crit' | 'def' | 'hp' | 'spirit';
  buffPercent: number;
  wallHp: number;
  maxWallHp: number;
  defensePower: number;
  mapPos: { x: number; y: number };
}

export interface SquadBossTemplate {
  id: string;
  name: string;
  title: string;
  summonCostTreasury: number;
  maxHp: number;
  recommendedPower: number;
  rewardJewelChests: number;
  rewardSoulInk: number;
  rewardGuildExp: number;
  image: string;
}

export interface ActiveSquadBoss {
  templateId: string;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  playerDamage: number;
  squadAllyDamage: number;
  rewardJewelChests: number;
  rewardSoulInk: number;
  rewardGuildExp: number;
  isDefeated: boolean;
  rewardsClaimed: boolean;
  image: string;
}

export interface SquadWarState {
  squadId: string;
  squadName: string;
  divisionNumber: number;
  level: number;
  exp: number;
  nextLevelExp: number;
  treasurySoul: number;
  dailyContributionSoul: number;
  dailyContributionGoalSoul: number;
  playerDonatedToday: boolean;
  myContributionPoints: number;
  totalSquadBurnedSoul: number;
  maxMembers: number;
  isCustomFounded: boolean;
  practiceWarBypass: boolean;
  members: SquadMember[];
  territories: TerritoryStronghold[];
  activeBoss: ActiveSquadBoss | null;
  warLogs: string[];
}

export const SQUAD_ECONOMY_CONFIG = {
  FOUND_SQUAD_COST_SOUL: 500, // เผาทิ้ง 100%
  DAILY_CONTRIBUTION_SOUL: 50, // เผาทิ้ง 60% (30) / เข้าคลังหน่วย 40% (20)
  DAILY_CONTRIBUTION_BURN_RATIO: 0.6,
  DAILY_CONTRIBUTION_TREASURY_RATIO: 0.4,
  DAILY_CONTRIBUTION_POINTS: 100,
  WAR_ATTACK_TREASURY_COST: 120, // เผาทิ้ง 100% จากคลังหน่วย
  WAR_REPAIR_TREASURY_COST: 80, // เผาทิ้ง 100% จากคลังหน่วย
  BOSS_SUMMON_TREASURY_COST: 300, // เผาทิ้ง 100% จากคลังหน่วย
  MAX_SQUAD_MEMBERS: 30,
};

export interface SquadShopItem {
  id: string;
  name: string;
  description: string;
  pointCost: number;
  resourceKey?: 'soulInk' | 'soulShard' | 'windSpiritPowder' | 'reishiOre' | 'hellTicket';
  amount: number;
  badge: string;
}

export const SQUAD_SHOP_ITEMS: SquadShopItem[] = [
  {
    id: 'shop_jewel_box',
    name: 'กล่องอัญมณีวิถีมาร',
    description: 'ได้รับเศษวิญญาณ +3 เพื่อหลอมใส่อัญมณีวิถีมาร',
    pointCost: 150,
    resourceKey: 'soulShard',
    amount: 3,
    badge: 'ยอดนิยม',
  },
  {
    id: 'shop_soul_ink',
    name: 'หมึกวิญญาณบริสุทธิ์',
    description: 'หมึกวิญญาณ +5 สำหรับอัปเกรดคัมภีร์วิถีมาร',
    pointCost: 120,
    resourceKey: 'soulInk',
    amount: 5,
    badge: 'วิถีมาร',
  },
  {
    id: 'shop_hell_ticket',
    name: 'ตั๋วอัญเชิญเซ็นไกมง',
    description: 'รับตั๋วอัญเชิญ x1 ใช้สุ่มตัวละครฟรีที่หน่วย 1',
    pointCost: 220,
    resourceKey: 'hellTicket',
    amount: 1,
    badge: 'หายาก',
  },
  {
    id: 'shop_wind_powder',
    name: 'ผงวิญญาณวายุ',
    description: 'ผงวิญญาณวายุ +4 สำหรับตีบวกอาวุธและชุดเกราะ',
    pointCost: 100,
    resourceKey: 'windSpiritPowder',
    amount: 4,
    badge: 'โรงหลอม',
  },
];

export const SQUAD_BOSS_TEMPLATES: SquadBossTemplate[] = [
  {
    id: 'menos_king',
    name: 'เมนอส กรังเด้ ราชันย์',
    title: 'ราชาฮอลโลว์ยักษ์แห่งฮูเอโกมุนโด้',
    summonCostTreasury: 300,
    maxHp: 45000,
    recommendedPower: 14000,
    rewardJewelChests: 2,
    rewardSoulInk: 8,
    rewardGuildExp: 260,
    image: '/monsters/boss_01.png',
  },
  {
    id: 'vasto_alpha',
    name: 'วาสโทรเด้ อัลฟ่า',
    title: 'นักรบฮอลโลว์ระดับจอมทัพ',
    summonCostTreasury: 300,
    maxHp: 68000,
    recommendedPower: 20000,
    rewardJewelChests: 3,
    rewardSoulInk: 12,
    rewardGuildExp: 380,
    image: ARRANCAR_POOL[0]?.image || '/arrancars/arrancar_01.png',
  },
];

const ALL_UNIT_TEMPLATES = [...CHARACTER_POOL, ...REAPER_POOL, ...ARRANCAR_POOL];

export function buildInitialSquadWarState(): SquadWarState {
  const sampleNames = [
    'อาซึกะ จิน',
    'ชิโอริ เร็น',
    'คาเซะ ฮายาโตะ',
    'มิซึโนะ ยูกิ',
    'คุโรซากิ ไค',
    'โฮซึกิ เซ็น',
    'ซากุระ มิโอะ',
    'ทาคิซาวะ เรียว',
    'อายาเสะ โฮโนกะ',
    'ชิราอิชิ โซระ',
    'คามิยะ เคนจิ',
    'ฮิอิรากิ โมโมะ',
    'ฟุจิวาระ อากิ',
    'มิยาโมโตะ ยูโตะ',
    'อาโอบะ นัตสึกิ',
    'สึคุโยมิ โคจิ',
    'คุจิกิ ฮารุ',
  ];

  const members: SquadMember[] = [
    {
      id: 'player_main',
      name: 'คุณ (ตัวแทนหน่วย)',
      role: 'รองหัวหน้า',
      rankNumber: 2,
      power: 18500,
      contributedSoul: 350,
      online: true,
      isPlayer: true,
      unitImage: CHARACTER_POOL[2]?.image || REAPER_POOL[0]?.image || '/captains/captain_03.png',
    },
    ...sampleNames.map((name, idx) => {
      const tpl = ALL_UNIT_TEMPLATES[idx % ALL_UNIT_TEMPLATES.length];
      return {
        id: `npc_squad_m_${idx + 1}`,
        name,
        role: (idx === 0 ? 'หัวหน้าหน่วย' : 'ลำดับขั้น') as SquadMember['role'],
        rankNumber: idx === 0 ? 1 : idx + 3,
        power: 12800 + ((idx * 1170) % 7400),
        contributedSoul: 100 + ((idx * 50) % 300),
        online: idx < 17,
        unitImage: tpl?.image || '/reapers/reaper_01.png',
      };
    }),
  ];

  const territories: TerritoryStronghold[] = [
    {
      id: 'soul_tower',
      nameTh: 'หอคอยวิญญาณ',
      nameEn: 'Soul Tower',
      ownerSquadId: 'npc_div_1',
      ownerSquadName: 'หน่วยที่ 1',
      ownerDivisionId: 1,
      buffLabel: 'โจมตี +10%',
      buffStat: 'atk',
      buffPercent: 10,
      wallHp: 4200,
      maxWallHp: 5000,
      defensePower: 14500,
      mapPos: { x: 25, y: 26 },
    },
    {
      id: 'hell_gate',
      nameTh: 'ประตูนรก',
      nameEn: 'Hell Gate',
      ownerSquadId: 'npc_div_11',
      ownerSquadName: 'หน่วยที่ 11',
      ownerDivisionId: 11,
      buffLabel: 'คริติคอล +8%',
      buffStat: 'crit',
      buffPercent: 8,
      wallHp: 4600,
      maxWallHp: 5000,
      defensePower: 15800,
      mapPos: { x: 76, y: 25 },
    },
    {
      id: 'las_noches',
      nameTh: 'ปราสาทลาสโนเชส',
      nameEn: 'Las Noches',
      ownerSquadId: 'npc_div_3',
      ownerSquadName: 'หน่วยที่ 3',
      ownerDivisionId: 3,
      buffLabel: 'ต้านทาน +12%',
      buffStat: 'def',
      buffPercent: 12,
      wallHp: 3900,
      maxWallHp: 5000,
      defensePower: 14200,
      mapPos: { x: 22, y: 74 },
    },
    {
      id: 'rukongai',
      nameTh: 'ชานเมืองลูคอน',
      nameEn: 'Rukongai',
      ownerSquadId: 'div_6',
      ownerSquadName: 'หน่วยที่ 6',
      ownerDivisionId: 6,
      buffLabel: 'HP +15%',
      buffStat: 'hp',
      buffPercent: 15,
      wallHp: 4100,
      maxWallHp: 5000,
      defensePower: 13500,
      mapPos: { x: 50, y: 74 },
    },
    {
      id: 'kido_cave',
      nameTh: 'ถ้ำวิถีมาร',
      nameEn: 'Kido Cave',
      ownerSquadId: null,
      ownerSquadName: 'ว่าง (Vacant)',
      ownerDivisionId: null,
      buffLabel: 'วิถีมาร +10%',
      buffStat: 'spirit',
      buffPercent: 10,
      wallHp: 3000,
      maxWallHp: 5000,
      defensePower: 11200,
      mapPos: { x: 78, y: 74 },
    },
  ];

  return {
    squadId: 'div_6',
    squadName: 'หน่วยที่ 6: บุปผาเหมันต์',
    divisionNumber: 6,
    level: 8,
    exp: 640,
    nextLevelExp: 1000,
    treasurySoul: 12450,
    dailyContributionSoul: 1500,
    dailyContributionGoalSoul: 2000,
    playerDonatedToday: false,
    myContributionPoints: 320,
    totalSquadBurnedSoul: 8420,
    maxMembers: SQUAD_ECONOMY_CONFIG.MAX_SQUAD_MEMBERS,
    isCustomFounded: false,
    practiceWarBypass: true,
    members,
    territories,
    activeBoss: null,
    warLogs: [
      'หน่วยที่ 6 ป้องกันชานเมืองลูคอนสำเร็จ (กำแพงคงเหลือ 82%)',
      'สมาชิกหน่วยร่วมบริจาคพลังวิญญาณสะสม 1,500 / 2,000 $SOUL',
    ],
  };
}

export function isTerritoryWarOpenNow(date = new Date()): {
  isScheduledWindow: boolean;
  dayLabel: string;
  timeText: string;
} {
  // UTC+7 Thailand Time calculation
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60_000;
  const bkk = new Date(utcMs + 7 * 3600_000);
  const day = bkk.getDay(); // 0=Sun, 6=Sat
  const hour = bkk.getHours();
  const minute = bkk.getMinutes();
  const isWeekend = day === 0 || day === 6;
  const isWithinHour = hour === 20;
  const dayNames = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');

  return {
    isScheduledWindow: isWeekend && isWithinHour,
    dayLabel: dayNames[day] || 'เสาร์',
    timeText: `${hh}:${mm} น.`,
  };
}

export function computeActiveSquadBuffs(state: SquadWarState) {
  const baseHpPct = 8 + Math.max(0, state.level - 1); // Lv.1 = +8% -> Lv.8 = +15%
  const baseSpiritPct = 5 + Math.floor(Math.max(0, state.level - 1) / 2);

  let territoryAtkPct = 0;
  let territoryCritPct = 0;
  let territoryDefPct = 0;
  let territoryHpPct = 0;
  let territorySpiritPct = 0;

  state.territories.forEach((t) => {
    if (t.ownerSquadId === state.squadId) {
      if (t.buffStat === 'atk') territoryAtkPct += t.buffPercent;
      if (t.buffStat === 'crit') territoryCritPct += t.buffPercent;
      if (t.buffStat === 'def') territoryDefPct += t.buffPercent;
      if (t.buffStat === 'hp') territoryHpPct += t.buffPercent;
      if (t.buffStat === 'spirit') territorySpiritPct += t.buffPercent;
    }
  });

  return {
    hpPct: baseHpPct + territoryHpPct,
    spiritPct: baseSpiritPct + territorySpiritPct,
    atkPct: territoryAtkPct,
    defPct: territoryDefPct,
    critPct: territoryCritPct,
    ownedTerritoryCount: state.territories.filter((t) => t.ownerSquadId === state.squadId).length,
  };
}

export function formatShortTokenNumber(num: number) {
  return Math.max(0, Math.floor(num)).toLocaleString();
}
