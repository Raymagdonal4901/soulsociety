// Kido Scroll Database & Inventory Utilities (คลังคัมภีร์วิถีมาร)
// Categories: HADO (วิถีทำลาย), BAKUDO (วิถีพันธนาการ), SEALING (วิถีผนึก)

export const KIDO_SCROLL_CATEGORIES = {
  HADO: { id: 'HADO', name: 'วิถีทำลาย (Hado)', color: '#ef4444', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  BAKUDO: { id: 'BAKUDO', name: 'วิถีพันธนาการ (Bakudo)', color: '#38bdf8', badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  SEALING: { id: 'SEALING', name: 'วิถีผนึก (Sealing)', color: '#a855f7', badge: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
};

export const INITIAL_KIDO_SCROLLS_POOL = [
  {
    templateId: 'hado_31',
    name: 'วิถีทำลายที่ 31: ชาคัทสึ (Shakkaho)',
    category: 'HADO',
    element: 'fire',
    baseDamagePct: 165,
    baseSpCost: 22,
    rarity: 'B',
    description: 'ยิงลูกบอลเพลิงพลังสูงใส่เป้าหมาย สร้างดาเมจไฟ 165% และเผาไหม้ต่อเนื่อง',
    iconImage: '/assets/aistudio/image_5ca05690.png',
  },
  {
    templateId: 'hado_63',
    name: 'วิถีทำลายที่ 63: ไรโกะโฮ (Raikoho)',
    category: 'HADO',
    element: 'lightning',
    baseDamagePct: 240,
    baseSpCost: 34,
    rarity: 'A',
    description: 'สายฟ้าฟาดรุนแรงทะลวงแนวหน้า สร้างดาเมจสายฟ้า 240% ลดเกราะเป้าหมาย 20%',
    iconImage: '/assets/aistudio/image_d1d9b196.png',
  },
  {
    templateId: 'hado_90',
    name: 'วิถีทำลายที่ 90: คุโรฮิตสugi (Kurohitsugi)',
    category: 'HADO',
    element: 'shadow',
    baseDamagePct: 320,
    baseSpCost: 45,
    rarity: 'S',
    description: 'กล่องมิติความมืดบดขยี้เป้าหมาย สร้างดาเมจอนธการ 320% ทะลุกระจกป้องกันทั้งหมด',
    iconImage: '/assets/aistudio/image_86c14328.png',
  },
  {
    templateId: 'bakudo_01',
    name: 'วิถีพันธนาการที่ 1: ไซ (Sai)',
    category: 'BAKUDO',
    element: 'ice',
    baseDamagePct: 90,
    baseSpCost: 16,
    rarity: 'C',
    description: 'ตรึงแขนขาเป้าหมายด้วยพลังเรย์ชิ สร้างดาเมจ 90% และทำให้เป้าหมายเดินช้าลง 2 เทิร์น',
    iconImage: '/assets/aistudio/image_4f2c79b1.png',
  },
  {
    templateId: 'bakudo_39',
    name: 'วิถีพันธนาการที่ 39: เอ็นคosen (Enkosen)',
    category: 'BAKUDO',
    element: 'ice',
    baseDamagePct: 110,
    baseSpCost: 20,
    rarity: 'B',
    description: 'สร้างโล่พัดพลังงานบล็อกการโจมตี +25% DEF และสวนกลับดาเมจเล็กน้อย',
    iconImage: '/assets/aistudio/image_664c4e73.png',
  },
  {
    templateId: 'bakudo_61',
    name: 'วิถีพันธนาการที่ 61: ริคุโจโซะ (Rikujokodo)',
    category: 'BAKUDO',
    element: 'lightning',
    baseDamagePct: 150,
    baseSpCost: 26,
    rarity: 'A',
    description: 'แทงเป้าหมายด้วยลำแสง 6 แฉก สตันเป้าหมาย 1 เทิร์น พร้อมสร้างดาเมจ 150%',
    iconImage: '/assets/aistudio/image_d1d9b196.png',
  },
  {
    templateId: 'sealing_03',
    name: 'วิถีผนึก: ยันต์ดาราชำระล้าง',
    category: 'SEALING',
    element: 'shadow',
    baseDamagePct: 130,
    baseSpCost: 24,
    rarity: 'B',
    description: 'ลบบัฟเชิงบวกทั้งหมดของเป้าหมาย และสร้างดาเมจชำระล้าง 130%',
    iconImage: '/assets/aistudio/image_86c14328.png',
  },
  {
    templateId: 'sealing_08',
    name: 'วิถีผนึก: กรงเล็บราชันยมทูต',
    category: 'SEALING',
    element: 'fire',
    baseDamagePct: 210,
    baseSpCost: 32,
    rarity: 'A',
    description: 'ผนึกพลังวิญญาณศัตรู ลด ATK ลง 25% เป็นเวลา 3 เทิร์น พร้อมดาเมจ 210%',
    iconImage: '/assets/aistudio/image_8b82896f.png',
  },
];

export function createDefaultKidoScrollInstance(templateId, upgradeLv = 1) {
  const tpl = INITIAL_KIDO_SCROLLS_POOL.find((s) => s.templateId === templateId) || INITIAL_KIDO_SCROLLS_POOL[0];
  return {
    ...tpl,
    instanceId: `scroll_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    upgradeLv: Math.max(1, Math.min(10, Number(upgradeLv) || 1)),
  };
}

export function getScrollUpgradeCost(currentLv = 1) {
  const lv = Math.max(1, Math.min(10, Number(currentLv) || 1));
  return {
    soulCost: lv * 35,
    scriptureCost: Math.max(1, Math.floor(lv * 1.5)),
  };
}

export function getScrollEffectiveStats(scroll) {
  if (!scroll) return { damagePct: 0, spCost: 0 };
  const lv = Math.max(1, Math.min(10, Number(scroll.upgradeLv) || 1));
  const mult = 1 + (lv - 1) * 0.12; // +12% damage per level
  const spRed = Math.min(10, (lv - 1) * 1); // -1 SP cost per level (min 10)
  return {
    damagePct: Math.round(scroll.baseDamagePct * mult),
    spCost: Math.max(10, scroll.baseSpCost - spRed),
  };
}

// ตรวจสอบจำนวนช่องปลดล็อกตาม Rank และ Meridian Nodes
// - Slot 1: เริ่มต้น (ทุก Rank)
// - Slot 2: เปิดจุดชีพจรที่ 4 (ชีพจรอักขระ)
// - Slot 3: เปิดจุดชีพจรที่ 6 (ชีพจรตัดคำร่าย) (Rank C ใส่ได้ 3 ช่อง / Rank B ใส่ได้สูงสุด 2 ช่อง)
export function getUnlockedKidoSlots(unit) {
  const rank = unit?.rank || unit?.rarity || 'C';
  const nodes = unit?.unlockedNodes ?? unit?.meridianLevel ?? 0;

  let maxAllowed = 1;
  if (nodes >= 4) maxAllowed = 2;
  if (nodes >= 6) {
    if (rank === 'C') maxAllowed = 3;
    if (rank === 'B') maxAllowed = 2; // Rank B Max 2 slots
  }
  return maxAllowed;
}
