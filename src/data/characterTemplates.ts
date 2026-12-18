export type CharacterRank = 'C' | 'B' | 'A' | 'S';
export type AwakeningType = 'NONE' | 'HOLLOW_MASK' | 'BANKAI';

export interface CharacterTemplate {
  id: string;
  name: string;
  rank: CharacterRank;
  teamCost: number;
  race: 'REAPER' | 'ARRANCAR';
  affinity: 'ZANJUTSU' | 'HOHO' | 'KIDO';
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
  };
  specialSkill: {
    name: string;
    cooldown: number;
    multiplier: number;
    kidoEffect?: 'BIND_SLOW' | 'ARMOR_SHRED' | 'BARRIER_SHIELD';
    effectValue?: number;
  };
  awakening: {
    type: AwakeningType;
    name: string;
    requiredGauge: number;
    durationTurns: number;
    initialBurstMultiplier?: number;
    atkBonusPercent: number;
    spdBonusPercent: number;
    armorPenetration: number;
    gaugeBurnOnHit: number;
  };
  relayBonusGauge: number; // เกจที่ส่งต่อให้เพื่อนเมื่อตาย
}

export const UPDATED_ROSTER: CharacterTemplate[] = [
  // 1. ระดับ C: ไม่มีหน้ากากฮอลโลว์ เน้นวิถีมารป่วนและปั่นเกจให้ทีม
  {
    id: 'CHAR_C_KIDO_01',
    name: 'ยมทูตหน่วยวิถีมาร (ระดับ C)',
    rank: 'C',
    teamCost: 1,
    race: 'REAPER',
    affinity: 'KIDO',
    baseStats: { hp: 1850, atk: 205, def: 130, spd: 120 },
    specialSkill: {
      name: 'วิถีพันธนาการที่ 61: ริคุโจโคโร',
      cooldown: 2,
      multiplier: 1.35,
      kidoEffect: 'BIND_SLOW', // พันธนาการศัตรูไม่ให้ขยับ/โจมตี 2 เทิร์น พร้อมลด SPD 30% และ DEF 15% (2 เทิร์น)
      effectValue: 0.30,
    },
    awakening: {
      type: 'NONE', // ล็อกปุ่มช่องที่ 3 (ไม่สามารถสวมหน้ากากหรือใช้บังไคได้)
      name: 'ไม่มีพลังปลดปล่อย (วิถีมารล้วน)',
      requiredGauge: 0,
      durationTurns: 0,
      atkBonusPercent: 0,
      spdBonusPercent: 0,
      armorPenetration: 0,
      gaugeBurnOnHit: 0,
    },
    relayBonusGauge: 40, // ตายแล้วส่งต่อเกจให้เพื่อน +40 (มากกว่าปกติ)
  },

  // 2. ระดับ B: ไวเซิร์ด สวมหน้ากากฮอลโลว์ได้ 2 เทิร์น
  {
    id: 'CHAR_B_VISORED_01',
    name: 'รองหัวหน้าหน่วย (ไวเซิร์ด)',
    rank: 'B',
    teamCost: 2,
    race: 'REAPER',
    affinity: 'HOHO',
    baseStats: { hp: 2450, atk: 285, def: 165, spd: 138 },
    specialSkill: {
      name: 'ซีโร่ทมิฬ (Hollow Cero)',
      cooldown: 2,
      multiplier: 1.65,
      kidoEffect: 'ARMOR_SHRED',
      effectValue: 0.20,
    },
    awakening: {
      type: 'HOLLOW_MASK',
      name: 'สวมหน้ากากฮอลโลว์ (2 เทิร์น)',
      requiredGauge: 0,
      durationTurns: 2, // อยู่ได้ 2 เทิร์นเต็ม
      atkBonusPercent: 0.45,
      spdBonusPercent: 0.25,
      armorPenetration: 0.35,
      gaugeBurnOnHit: 15,
    },
    relayBonusGauge: 30,
  },

  // 3. ระดับ S: หัวหน้าหน่วย บังไค 7 สเตป อยู่ได้ 3 เทิร์น
  {
    id: 'CHAR_S_CAPTAIN_01',
    name: 'ริวซากิ ไรโก (หัวหน้าหน่วย #01)',
    rank: 'S',
    teamCost: 5,
    race: 'REAPER',
    affinity: 'ZANJUTSU',
    baseStats: { hp: 3800, atk: 420, def: 260, spd: 125 },
    specialSkill: {
      name: 'วิถีทำลายขั้นสูง: อสูรฟันกัมปนาท',
      cooldown: 2,
      multiplier: 1.75,
    },
    awakening: {
      type: 'BANKAI',
      name: 'สวัสดิกะ: มังกรสายฟ้าคำราม (3 เทิร์น)',
      requiredGauge: 100,
      durationTurns: 3, // แปลงร่างต่อเนื่อง 3 เทิร์น
      initialBurstMultiplier: 1.90,
      atkBonusPercent: 0.35,
      spdBonusPercent: 0.20,
      armorPenetration: 0.20,
      gaugeBurnOnHit: 0,
    },
    relayBonusGauge: 30,
  },
];

export const CHARACTER_TEMPLATE_MAP: Record<string, CharacterTemplate> = Object.fromEntries(
  UPDATED_ROSTER.map((tpl) => [tpl.id, tpl])
);

export function getCharacterTemplateById(id?: string | null): CharacterTemplate | null {
  if (!id) return null;
  return CHARACTER_TEMPLATE_MAP[String(id)] || null;
}
