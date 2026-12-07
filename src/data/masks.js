// พูลหน้ากากฮอลโลว์ / ไวเซิร์ด 30 แบบ (ระดับ C, B, A, S, SS, UR — สวมใส่ได้เฉพาะ ยมทูต และ หัวหน้าหน่วย เท่านั้น)
export const MASK_RARITY_WEIGHTS = [
  { rarity: 'C', label: 'ระดับ C', tierName: 'Common', weight: 40, color: 'text-slate-300 border-slate-500' },
  { rarity: 'B', label: 'ระดับ B', tierName: 'Rare', weight: 28, color: 'text-sky-400 border-sky-500' },
  { rarity: 'A', label: 'ระดับ A', tierName: 'Advanced', weight: 16, color: 'text-purple-400 border-purple-500' },
  { rarity: 'S', label: 'ระดับ S', tierName: 'Superior', weight: 9, color: 'text-amber-400 border-amber-400' },
  { rarity: 'SS', label: 'ระดับ SS', tierName: 'Legendary', weight: 5, color: 'text-rose-400 border-rose-500' },
  { rarity: 'UR', label: 'ระดับ UR', tierName: 'Ultimate', weight: 2, color: 'text-fuchsia-300 border-fuchsia-400' },
];

export const MASK_POOL = [
  // Row 1: ระดับ C (Common) - 5 แบบ
  { id: 1, name: 'หน้ากากกะโหลกแตกร้าว', style: 'หน้ากากร้าวพื้นฐาน', rarity: 'C', bonusAtk: 18, image: '/masks/mask_01.png' },
  { id: 2, name: 'หน้ากากเสี้ยวเว้าจันทรา', style: 'หน้ากากเสี้ยวแตก', rarity: 'C', bonusAtk: 20, image: '/masks/mask_02.png' },
  { id: 3, name: 'หน้ากากสันตรงเยือกเย็น', style: 'หน้ากากเรียบสันคม', rarity: 'C', bonusAtk: 21, image: '/masks/mask_03.png' },
  { id: 4, name: 'หน้ากากเขาเดี่ยวเสี้ยวหัก', style: 'หน้ากากเขาข้างเดียว', rarity: 'C', bonusAtk: 23, image: '/masks/mask_04.png' },
  { id: 5, name: 'หน้ากากสามแถบกรงขัง', style: 'หน้ากากแถบตั้ง', rarity: 'C', bonusAtk: 24, image: '/masks/mask_05.png' },

  // Row 2: ระดับ B (Rare) - 5 แบบ
  { id: 6, name: 'หน้ากากเขี้ยวอสูรคำราม', style: 'หน้ากากเขี้ยวล่าง', rarity: 'B', bonusAtk: 34, image: '/masks/mask_06.png' },
  { id: 7, name: 'หน้ากากรอยขีดกรงเล็บ', style: 'หน้ากากครึ่งเฉือน', rarity: 'B', bonusAtk: 36, image: '/masks/mask_07.png' },
  { id: 8, name: 'หน้ากากกะโหลกหลอมละลาย', style: 'หน้ากากเงาอสูร', rarity: 'B', bonusAtk: 38, image: '/masks/mask_08.png' },
  { id: 9, name: 'หน้ากากเสี้ยวซี่สามขีด', style: 'หน้ากากไวเซอร์ซี่ตั้ง', rarity: 'B', bonusAtk: 40, image: '/masks/mask_09.png' },
  { id: 10, name: 'หน้ากากเขาสะบัดสายลม', style: 'หน้ากากเขาแหลมเฉียง', rarity: 'B', bonusAtk: 42, image: '/masks/mask_10.png' },

  // Row 3: ระดับ A (Advanced) - 5 แบบ
  { id: 11, name: 'หน้ากากครึ่งวิญญาณแหลม', style: 'หน้ากากเขี้ยวคม', rarity: 'A', bonusAtk: 56, image: '/masks/mask_11.png' },
  { id: 12, name: 'หน้ากากดวงตาเบิกโพลง', style: 'หน้ากากเนตรอสูร', rarity: 'A', bonusAtk: 59, image: '/masks/mask_12.png' },
  { id: 13, name: 'หน้ากากอสูรเขาโค้ง', style: 'หน้ากากเขาโค้ง', rarity: 'A', bonusAtk: 62, image: '/masks/mask_13.png' },
  { id: 14, name: 'หน้ากากวงแหวนเนตรทมิฬ', style: 'หน้ากากเนตรวงแหวน', rarity: 'A', bonusAtk: 65, image: '/masks/mask_14.png' },
  { id: 15, name: 'หน้ากากผลึกหนามแตกร้าว', style: 'หน้ากากเกราะหนาม', rarity: 'A', bonusAtk: 68, image: '/masks/mask_15.png' },

  // Row 4: ระดับ S (Superior) - 5 แบบ
  { id: 16, name: 'หน้ากากหอกศิลาแฝด', style: 'หน้ากากปลายแหลมคู่', rarity: 'S', bonusAtk: 88, image: '/masks/mask_16.png' },
  { id: 17, name: 'หน้ากากปีกอัคคีผ่าซีก', style: 'หน้ากากปีกครึ่งหน้า', rarity: 'S', bonusAtk: 92, image: '/masks/mask_17.png' },
  { id: 18, name: 'หน้ากากคมดาบแปดแฉก', style: 'หน้ากากหนามสมมาตร', rarity: 'S', bonusAtk: 96, image: '/masks/mask_18.png' },
  { id: 19, name: 'หน้ากากเขากระทิงราชา', style: 'หน้ากากเขาคู่กว้าง', rarity: 'S', bonusAtk: 101, image: '/masks/mask_19.png' },
  { id: 20, name: 'หน้ากากดาบศักดิ์สิทธิ์แตก', style: 'หน้ากากขุนพลร้าว', rarity: 'S', bonusAtk: 106, image: '/masks/mask_20.png' },

  // Row 5: ระดับ SS (Legendary) - 5 แบบ
  { id: 21, name: 'หน้ากากเขาอสูรกรงเหล็ก', style: 'หน้ากากระดับตำนาน', rarity: 'SS', bonusAtk: 135, image: '/masks/mask_21.png' },
  { id: 22, name: 'หน้ากากมงกุฎปีกมังกร', style: 'หน้ากากปีกมังกร', rarity: 'SS', bonusAtk: 142, image: '/masks/mask_22.png' },
  { id: 23, name: 'หน้ากากบุปผาสี่กลีบ', style: 'หน้ากากวิญญาณสมมาตร', rarity: 'SS', bonusAtk: 150, image: '/masks/mask_23.png' },
  { id: 24, name: 'หน้ากากเนตรอัศวินโบราณ', style: 'หน้ากากจอมเวทโบราณ', rarity: 'SS', bonusAtk: 158, image: '/masks/mask_24.png' },
  { id: 25, name: 'หน้ากากเขากวางเรืองแสง', style: 'หน้ากากเขากิ่งก้าน', rarity: 'SS', bonusAtk: 165, image: '/masks/mask_25.png' },

  // Row 6: ระดับ UR (Ultimate) - 5 แบบ
  { id: 26, name: 'หน้ากากราชันย์อสูรวาสโต', style: 'Ultimate Mask', rarity: 'UR', bonusAtk: 210, image: '/masks/mask_26.png' },
  { id: 27, name: 'หน้ากากสุริยเทพวงแหวน', style: 'Ultimate Halo', rarity: 'UR', bonusAtk: 222, image: '/masks/mask_27.png' },
  { id: 28, name: 'หน้ากากจักรพรรดิหนามสวรรค์', style: 'Ultimate Crown', rarity: 'UR', bonusAtk: 234, image: '/masks/mask_28.png' },
  { id: 29, name: 'หน้ากากจันทราสี่เขี้ยว', style: 'Ultimate Crescent', rarity: 'UR', bonusAtk: 246, image: '/masks/mask_29.png' },
  { id: 30, name: 'หน้ากากเทพอสูรเขาแปดทิศ', style: 'Ultimate Overlord', rarity: 'UR', bonusAtk: 260, image: '/masks/mask_30.png' },
];

// ตรวจสอบสิทธิ์การใส่หน้ากาก: ใส่ได้เฉพาะ ยมทูต (reaper) และ หัวหน้าหน่วย (captain) เท่านั้น
export function canUnitEquipMask(unit) {
  if (!unit) return false;
  return unit.faction === 'reaper' || unit.faction === 'captain';
}

// พิกัดกึ่งกลางใบหน้าและแนวสายตาที่วัดจริงจากสไปรท์ 128x128 ของแต่ละตัวละคร [cx, cy]
const CHAR_FACE_ANCHORS = {
  captain_01: [0.474, 0.345],
  captain_02: [0.423, 0.326],
  captain_03: [0.465, 0.321],
  captain_04: [0.476, 0.328],
  captain_05: [0.482, 0.348],
  captain_06: [0.488, 0.292],
  captain_07: [0.5, 0.305],
  captain_08: [0.466, 0.342],
  captain_09: [0.475, 0.335],
  captain_10: [0.447, 0.312],
  captain_11: [0.477, 0.343],
  captain_12: [0.455, 0.328],
  captain_13: [0.405, 0.318],
  captain_14: [0.482, 0.372],
  captain_15: [0.406, 0.366],
  reaper_01: [0.446, 0.396],
  reaper_02: [0.448, 0.394],
  reaper_03: [0.455, 0.375],
  reaper_04: [0.453, 0.359],
  reaper_05: [0.448, 0.406],
  reaper_06: [0.423, 0.397],
  reaper_07: [0.415, 0.384],
  reaper_08: [0.395, 0.374],
  reaper_09: [0.455, 0.374],
  reaper_10: [0.478, 0.41],
  reaper_11: [0.457, 0.435],
  reaper_12: [0.446, 0.432],
  reaper_13: [0.454, 0.415],
  reaper_14: [0.476, 0.366],
  reaper_15: [0.434, 0.371],
  reaper_16: [0.467, 0.382],
  reaper_17: [0.405, 0.389],
  reaper_18: [0.443, 0.355],
  reaper_19: [0.479, 0.373],
  reaper_20: [0.405, 0.378],
  reaper_21: [0.461, 0.391],
  reaper_22: [0.455, 0.398],
  reaper_23: [0.469, 0.388],
  reaper_24: [0.418, 0.379],
  reaper_25: [0.461, 0.401],
  reaper_26: [0.469, 0.398],
  reaper_27: [0.419, 0.415],
  reaper_28: [0.446, 0.364],
  reaper_29: [0.478, 0.362],
  reaper_30: [0.467, 0.385],
  reaper_31: [0.477, 0.379],
  reaper_32: [0.444, 0.365],
  reaper_33: [0.448, 0.394],
  reaper_34: [0.45, 0.398],
  reaper_35: [0.429, 0.389],
  reaper_36: [0.462, 0.361],
  reaper_37: [0.432, 0.404],
  reaper_38: [0.43, 0.356],
  reaper_39: [0.424, 0.364],
  reaper_40: [0.405, 0.352],
  reaper_41: [0.476, 0.383],
  reaper_42: [0.42, 0.414],
  reaper_43: [0.444, 0.403],
  reaper_44: [0.423, 0.406],
  reaper_45: [0.443, 0.406],
  reaper_46: [0.469, 0.368],
  reaper_47: [0.427, 0.398],
  reaper_48: [0.405, 0.363],
  reaper_49: [0.453, 0.348],
  reaper_50: [0.482, 0.408],
};

// คำนวณตำแหน่งและสัดส่วนหน้ากากให้กระชับพอดีกับช่วงตาและดั้งจมูก โดยไม่บดบังทรงผม คาง หรือคอเสื้อ
export function getMaskFacePlacement(unit) {
  const isReaper = unit?.faction === 'reaper';
  const match = unit?.image?.match(/\/((?:captain|reaper)_\d+)\.png$/i);
  const spriteKey = match ? match[1].toLowerCase() : null;
  const anchor = (spriteKey && CHAR_FACE_ANCHORS[spriteKey]) || (isReaper ? [0.445, 0.385] : [0.462, 0.335]);

  const widthRatio = isReaper ? 0.195 : 0.188;
  const heightRatio = isReaper ? 0.168 : 0.162;

  return {
    cx: anchor[0],
    cy: anchor[1],
    leftRatio: anchor[0] - widthRatio / 2,
    topRatio: anchor[1] - heightRatio / 2,
    widthRatio,
    heightRatio,
    sizeRatio: widthRatio,
    rotateDeg: 1.2,
  };
}
