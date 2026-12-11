import { MASK_GEOMETRY } from '../utils/pixelMask';
import { CHARACTER_POOL } from './characters';
import { getThaiCharacterName } from './thaiCharacterNames';

// หน้ากากประจำตัว 50 แบบของยมทูต และ 15 แบบของหัวหน้าหน่วย
export const MASK_RARITY_WEIGHTS = [
  { rarity: 'C', label: 'ระดับ C', tierName: 'Common', weight: 40, color: 'text-emerald-300 border-emerald-500' },
  { rarity: 'B', label: 'ระดับ B', tierName: 'Rare', weight: 28, color: 'text-sky-300 border-sky-500' },
  { rarity: 'A', label: 'ระดับ A', tierName: 'Advanced', weight: 16, color: 'text-purple-400 border-purple-500' },
  { rarity: 'S', label: 'ระดับ S', tierName: 'Superior', weight: 9, color: 'text-amber-400 border-amber-400' },
  { rarity: 'SS', label: 'ระดับ SS', tierName: 'Legendary', weight: 5, color: 'text-rose-400 border-rose-500' },
  { rarity: 'UR', label: 'ระดับ UR', tierName: 'Ultimate', weight: 2, color: 'text-fuchsia-300 border-fuchsia-400' },
];

const REAPER_MASK_POOL = [
  // Row 1: #1 - #10
  { id: 1, ownerId: 1, ownerName: 'Asuka Jin', ownerSquad: 'หน่วยที่ 1', name: 'หน้ากากฮอลโลว์เพลิงโลหิต', style: 'ไวเซิร์ดแถบแดง', rarity: 'C', bonusAtk: 18, image: '/masks/mask_01.png' },
  { id: 2, ownerId: 2, ownerName: 'Kazeno Sora', ownerSquad: 'หน่วยที่ 4', name: 'หน้ากากปีศาจเขาทองคำ', style: 'อสูรเขาคู่เนตรทอง', rarity: 'S', bonusAtk: 92, image: '/masks/mask_02.png' },
  { id: 3, ownerId: 3, ownerName: 'Touya Kori', ownerSquad: 'หน่วยที่ 10', name: 'หน้ากากกะโหลกแถบดำเขี้ยวคม', style: 'กะโหลกเขี้ยวล่าง', rarity: 'C', bonusAtk: 20, image: '/masks/mask_03.png' },
  { id: 4, ownerId: 4, ownerName: 'Ayame Satsuki', ownerSquad: 'หน่วยที่ 13', name: 'หน้ากากเกราะเหล็กหกซี่', style: 'ไวเซอร์ซี่เหล็ก', rarity: 'C', bonusAtk: 21, image: '/masks/mask_04.png' },
  { id: 5, ownerId: 5, ownerName: 'Gouda Murasaki', ownerSquad: 'หน่วยที่ 7', name: 'หน้ากากภูตเหมียวเขาน้ำเงิน', style: 'ภูตวิญญาณฟ้า', rarity: 'B', bonusAtk: 34, image: '/masks/mask_05.png' },
  { id: 6, ownerId: 6, ownerName: 'Kasumi Natsuki', ownerSquad: 'หน่วยที่ 2', name: 'หน้ากากกระทิงคลั่งเขาใหญ่', style: 'อสูรกระทิงดำ', rarity: 'S', bonusAtk: 96, image: '/masks/mask_06.png' },
  { id: 7, ownerId: 7, ownerName: 'Gouen Kaen', ownerSquad: 'หน่วยที่ 13', name: 'หน้ากากอีกาจงอยแหลม', style: 'จงอยวิหคทมิฬ', rarity: 'B', bonusAtk: 36, image: '/masks/mask_07.png' },
  { id: 8, ownerId: 8, ownerName: 'Suzukaze Rin', ownerSquad: 'หน่วยที่ 6', name: 'หน้ากากรอยสายฟ้าโลหิต', style: 'กะโหลกสายฟ้าแดง', rarity: 'A', bonusAtk: 56, image: '/masks/mask_08.png' },
  { id: 9, ownerId: 9, ownerName: 'Hanamori Sakura', ownerSquad: 'หน่วยที่ 11', name: 'หน้ากากมงกุฎสี่หนามกระดูก', style: 'หนามมงกุฎขาว', rarity: 'A', bonusAtk: 59, image: '/masks/mask_09.png' },
  { id: 10, ownerId: 10, ownerName: 'Mizunose Ren', ownerSquad: 'หน่วยที่ 13', name: 'หน้ากากเขี้ยวคู่ริ้วดำ', style: 'เขี้ยวยาวริ้วทมิฬ', rarity: 'B', bonusAtk: 38, image: '/masks/mask_10.png' },

  // Row 2: #11 - #20
  { id: 11, ownerId: 11, ownerName: 'HyoriHakugin', ownerSquad: 'หน่วยที่ 10', name: 'หน้ากากหกเนตรวิญญาณ', style: 'เปลือกตาหกช่อง', rarity: 'C', bonusAtk: 22, image: '/masks/mask_11.png' },
  { id: 12, ownerId: 12, ownerName: 'Kurose Riku', ownerSquad: 'หน่วยที่ 3', name: 'หน้ากากยักษ์โอนิเขี้ยวบน', style: 'โอนิเขี้ยวโค้ง', rarity: 'S', bonusAtk: 98, image: '/masks/mask_12.png' },
  { id: 13, ownerId: 13, ownerName: 'Renbatsu Guren', ownerSquad: 'หน่วยที่ 6', name: 'หน้ากากเนตรม่วงเงารัตติกาล', style: 'ครึ่งเงาอเวจี', rarity: 'A', bonusAtk: 62, image: '/masks/mask_13.png' },
  { id: 14, ownerId: 14, ownerName: 'Hoshino Makoto', ownerSquad: 'หน่วยที่ 8', name: 'หน้ากากไวเซิร์ดริ้วแดงคลาสสิก', style: 'ยิ้มแสยะแดง', rarity: 'B', bonusAtk: 40, image: '/masks/mask_14.png' },
  { id: 15, ownerId: 15, ownerName: 'Koharu Yae', ownerSquad: 'หน่วยที่ 12', name: 'หน้ากากแมวปีศาจเนตรทอง', style: 'พยัคฆ์แมวทอง', rarity: 'B', bonusAtk: 41, image: '/masks/mask_15.png' },
  { id: 16, ownerId: 16, ownerName: 'Tatsunami Kai', ownerSquad: 'หน่วยที่ 11', name: 'หน้ากากไวเซอร์เฉียงสี่แถว', style: 'เกราะซี่เฉียง', rarity: 'C', bonusAtk: 23, image: '/masks/mask_16.png' },
  { id: 17, ownerId: 17, ownerName: 'Shirayuki Setsuna', ownerSquad: 'หน่วยที่ 13', name: 'หน้ากากหมาป่าเขี้ยวแดง', style: 'หมาป่านักล่า', rarity: 'A', bonusAtk: 64, image: '/masks/mask_17.png' },
  { id: 18, ownerId: 18, ownerName: 'Iwata Ganto', ownerSquad: 'หน่วยที่ 5', name: 'หน้ากากกะโหลกเขาเดี่ยวแรดขาว', style: 'เขาเดี่ยวทะลวง', rarity: 'B', bonusAtk: 42, image: '/masks/mask_18.png' },
  { id: 19, ownerId: 19, ownerName: 'Kawasemi Midori', ownerSquad: 'หน่วยที่ 12', name: 'หน้ากากรอยน้ำตาวิญญาณ', style: 'ไร้อารมณ์สงบ', rarity: 'C', bonusAtk: 24, image: '/masks/mask_19.png' },
  { id: 20, ownerId: 20, ownerName: 'Senbon Hana', ownerSquad: 'หน่วยที่ 6', name: 'หน้ากากราชันย์แกะเขาขด', style: 'เขาแกะอสูรคู่', rarity: 'SS', bonusAtk: 138, image: '/masks/mask_20.png' },

  // Row 3: #21 - #30
  { id: 21, ownerId: 21, ownerName: 'Nekomiya Shiori', ownerSquad: 'หน่วยที่ 2', name: 'หน้ากากจิ้งจอกเพลิงแดง', style: 'คิทสึเนะศักดิ์สิทธิ์', rarity: 'A', bonusAtk: 66, image: '/masks/mask_21.png' },
  { id: 22, ownerId: 22, ownerName: 'Tsunokage Shiro', ownerSquad: 'หน่วยที่ 11', name: 'หน้ากากอสูรกายเขี้ยวสามแฉก', style: 'อสูรเนตรเพลิง', rarity: 'S', bonusAtk: 102, image: '/masks/mask_22.png' },
  { id: 23, ownerId: 23, ownerName: 'Kurogane Tetsu', ownerSquad: 'หน่วยที่ 7', name: 'หน้ากากสุริยจักรสีคราม', style: 'ตราเรขาน้ำเงิน', rarity: 'C', bonusAtk: 25, image: '/masks/mask_23.png' },
  { id: 24, ownerId: 24, ownerName: 'Chigusa Sumire', ownerSquad: 'หน่วยที่ 5', name: 'หน้ากากอัศวินกรงเหล็กเขาโง้ง', style: 'อัศวินเขากว้าง', rarity: 'SS', bonusAtk: 145, image: '/masks/mask_24.png' },
  { id: 25, ownerId: 25, ownerName: 'Amamiya Haruto', ownerSquad: 'หน่วยที่ 3', name: 'หน้ากากเสี้ยวแตกเงาหนาม', style: 'เสี้ยวหน้าผ่าซีก', rarity: 'SS', bonusAtk: 152, image: '/masks/mask_25.png' },
  { id: 26, ownerId: 26, ownerName: 'Aoi Hyouga', ownerSquad: 'หน่วยที่ 10', name: 'หน้ากากเกราะจักรกลขาว', style: 'หมวกไซเบอร์ขาว', rarity: 'C', bonusAtk: 26, image: '/masks/mask_26.png' },
  { id: 27, ownerId: 27, ownerName: 'Hayabusa Akari', ownerSquad: 'หน่วยที่ 2', name: 'หน้ากากแมวป่าคมเขี้ยว', style: 'ลิงซ์ขาวเขี้ยวคม', rarity: 'B', bonusAtk: 43, image: '/masks/mask_27.png' },
  { id: 28, ownerId: 28, ownerName: 'Kogarashi Midori', ownerSquad: 'หน่วยที่ 9', name: 'หน้ากากเทพยักษ์ลายชาด', style: 'อสูรเขายาวกรามคู่', rarity: 'SS', bonusAtk: 158, image: '/masks/mask_28.png' },
  { id: 29, ownerId: 29, ownerName: 'Dokugan Hakumei', ownerSquad: 'หน่วยที่ 11', name: 'หน้ากากเนตรฟ้ากะโหลกร้าว', style: 'เนตรวิญญาณน้ำแข็ง', rarity: 'A', bonusAtk: 68, image: '/masks/mask_29.png' },
  { id: 30, ownerId: 30, ownerName: 'Karakuri Neo', ownerSquad: 'หน่วยที่ 12', name: 'หน้ากากการ์กอยล์เขี้ยวคู่', style: 'ศิลากระดูกคู่', rarity: 'A', bonusAtk: 70, image: '/masks/mask_30.png' },

  // Row 4: #31 - #40
  { id: 31, ownerId: 31, ownerName: 'Ougon Oni', ownerSquad: 'หน่วยที่ 11', name: 'หน้ากากพญาอินทรีขนกระดูก', style: 'มงกุฎวิหคขาว', rarity: 'SS', bonusAtk: 164, image: '/masks/mask_31.png' },
  { id: 32, ownerId: 32, ownerName: 'Inugami Taro', ownerSquad: 'หน่วยที่ 7', name: 'หน้ากากไวเซิร์ดเปลวทมิฬ', style: 'เขี้ยวหยักครึ่งดำ', rarity: 'A', bonusAtk: 72, image: '/masks/mask_32.png' },
  { id: 33, ownerId: 33, ownerName: 'Akagami Homura', ownerSquad: 'หน่วยที่ 6', name: 'หน้ากากภูตลวดลายแดงขด', style: 'เขาเกลียวลายก้นหอย', rarity: 'S', bonusAtk: 105, image: '/masks/mask_33.png' },
  { id: 34, ownerId: 34, ownerName: 'Fubuki Yuuto', ownerSquad: 'หน่วยที่ 10', name: 'หน้ากากขุนพลกรงเหล็กสองเขา', style: 'อัศวินกรงเหล็ก', rarity: 'S', bonusAtk: 108, image: '/masks/mask_34.png' },
  { id: 35, ownerId: 35, ownerName: 'Kogane Ayame', ownerSquad: 'หน่วยที่ 2', name: 'หน้ากากวิฬาร์จันทราทมิฬ', style: 'แมวจันทร์เสี้ยว', rarity: 'B', bonusAtk: 44, image: '/masks/mask_35.png' },
  { id: 36, ownerId: 36, ownerName: 'Kaminari Kou', ownerSquad: 'หน่วยที่ 1', name: 'หน้ากากแม่ทัพโอนิเนตรทอง', style: 'โอนิราชันย์ทอง', rarity: 'UR', bonusAtk: 215, image: '/masks/mask_36.png' },
  { id: 37, ownerId: 37, ownerName: 'Kitsune Yukime', ownerSquad: 'หน่วยที่ 4', name: 'หน้ากากจิ้งจอกสงครามลายแดง', style: 'จิ้งจอกนักรบ', rarity: 'A', bonusAtk: 74, image: '/masks/mask_37.png' },
  { id: 38, ownerId: 38, ownerName: 'Kurogane Shura', ownerSquad: 'หน่วยที่ 11', name: 'หน้ากากหน้ากากกรองอากาศโบราณ', style: 'หน้ากากท่อกรอง', rarity: 'C', bonusAtk: 27, image: '/masks/mask_38.png' },
  { id: 39, ownerId: 39, ownerName: 'Momozono Momo', ownerSquad: 'หน่วยที่ 4', name: 'หน้ากากไวเซิร์ดโลหิตเข้ม', style: 'ไร้ปากริ้วแดงเข้ม', rarity: 'B', bonusAtk: 45, image: '/masks/mask_39.png' },
  { id: 40, ownerId: 40, ownerName: 'Kurayami Yui', ownerSquad: 'หน่วยที่ 9', name: 'หน้ากากหัวกะโหลกปฐพี', style: 'กะโหลกสมจริง', rarity: 'C', bonusAtk: 28, image: '/masks/mask_40.png' },

  // Row 5: #41 - #50
  { id: 41, ownerId: 41, ownerName: 'Kekkai Daigo', ownerSquad: 'หน่วยที่ 1', name: 'หน้ากากจอมมารเปลวชาดเขาสูง', style: 'เขาคู่เปลวชาด', rarity: 'S', bonusAtk: 112, image: '/masks/mask_41.png' },
  { id: 42, ownerId: 42, ownerName: 'Seiryuu Aina', ownerSquad: 'หน่วยที่ 8', name: 'หน้ากากไซบอร์กเนตรอัคคี', style: 'หมวกเนตรส้มเขี้ยวคม', rarity: 'A', bonusAtk: 76, image: '/masks/mask_42.png' },
  { id: 43, ownerId: 43, ownerName: 'Narukami Kanon', ownerSquad: 'หน่วยที่ 10', name: 'หน้ากากเสือเขี้ยวดาบเพลิงฟ้า', style: 'เขี้ยวดาบวารีคราม', rarity: 'S', bonusAtk: 116, image: '/masks/mask_43.png' },
  { id: 44, ownerId: 44, ownerName: 'Shimizu Shizuku', ownerSquad: 'หน่วยที่ 8', name: 'หน้ากากผลึกร้าวหกเหลี่ยม', style: 'รอยร้าวเรขาคณิต', rarity: 'B', bonusAtk: 46, image: '/masks/mask_44.png' },
  { id: 45, ownerId: 45, ownerName: 'Hakurei Kaito', ownerSquad: 'หน่วยที่ 12', name: 'หน้ากากไทรเซอราทอปส์โบราณ', style: 'สามเขาบรรพกาล', rarity: 'SS', bonusAtk: 170, image: '/masks/mask_45.png' },
  { id: 46, ownerId: 46, ownerName: 'Wakaba Shin', ownerSquad: 'หน่วยที่ 4', name: 'หน้ากากไวเซิร์ดริ้วนิลกาล', style: 'ยิ้มแสยะดำ', rarity: 'UR', bonusAtk: 225, image: '/masks/mask_46.png' },
  { id: 47, ownerId: 47, ownerName: 'Fuurin Rena', ownerSquad: 'หน่วยที่ 8', name: 'หน้ากากปีกสวรรค์แถบชาด', style: 'ปีกขมับวิหคเทพ', rarity: 'UR', bonusAtk: 235, image: '/masks/mask_47.png' },
  { id: 48, ownerId: 48, ownerName: 'Mikazuki Nagi', ownerSquad: 'หน่วยที่ 3', name: 'หน้ากากเทมพลาร์กางเขนทมิฬ', style: 'นักรบศักดิ์สิทธิ์', rarity: 'UR', bonusAtk: 242, image: '/masks/mask_48.png' },
  { id: 49, ownerId: 49, ownerName: 'Ryudou Kei', ownerSquad: 'หน่วยที่ 5', name: 'หน้ากากพญานาคกรามหนาม', style: 'เขี้ยวหนามสะบั้น', rarity: 'UR', bonusAtk: 250, image: '/masks/mask_49.png' },
  { id: 50, ownerId: 50, ownerName: 'Enma Ashura', ownerSquad: 'หน่วยที่ 1', name: 'หน้ากากราชันย์อสูรวาสโตเนตรโลหิต', style: 'Ultimate Overlord', rarity: 'UR', bonusAtk: 265, image: '/masks/mask_50.png' },
];

const LOCALIZED_REAPER_MASK_POOL = REAPER_MASK_POOL.map((mask) => ({
  ...mask,
  ownerNameEn: mask.ownerName,
  ownerName: getThaiCharacterName(mask.ownerName),
}));

const CAPTAIN_MASK_POOL = CHARACTER_POOL.map((captain, index) => {
  const baseMask = LOCALIZED_REAPER_MASK_POOL[index];
  return {
    ...baseMask,
    id: REAPER_MASK_POOL.length + index + 1,
    ownerId: captain.id,
    ownerFaction: 'captain',
    ownerName: captain.name,
    ownerNameEn: captain.nameEn,
    ownerSquad: captain.squad,
    name: `หน้ากากประจำตัว ${captain.name}`,
    rarity: captain.rarity,
  };
});

export const MASK_POOL = [...LOCALIZED_REAPER_MASK_POOL, ...CAPTAIN_MASK_POOL];

export function canUnitEquipMask(unit, mask = null) {
  if (!unit) return false;
  const isEligible = unit.isModular || unit.faction === 'reaper' || unit.faction === 'captain';
  if (!isEligible) return false;
  if (!mask) return true;
  if (unit.isModular) return true;
  const ownerFaction = mask.ownerFaction || 'reaper';
  const ownerId = Number(mask.ownerId ?? mask.id);
  const unitId = Number(unit.templateId ?? unit.id);
  const unitNameEn = unit.nameEn || unit.name;
  const ownerNameEn = mask.ownerNameEn || mask.ownerName;
  return ownerFaction === unit.faction && (
    unitId === ownerId || unitNameEn === ownerNameEn || unit.name === mask.ownerName
  );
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

// คำนวณตำแหน่ง สัดส่วน และมุมหันหน้ากาก (faceYaw) ให้สวมเต็มใบหน้าจากหน้าผากถึงปลายคางและหันตามมุมใบหน้า
export function getMaskFacePlacement(unit, maskArg = null) {
  const activeMask = maskArg || unit?.equippedMask;
  const maskId = Number(activeMask?.templateId ?? activeMask?.id ?? 1);
  const geom = MASK_GEOMETRY[maskId] || { eyeY: 0.46, wScale: 1.38, hScale: 1.12 };

  if (unit?.isModular) {
    const offsetX = unit?.modularConfig?.maskOffsetX ?? 0;
    const offsetY = unit?.modularConfig?.maskOffsetY ?? 0;
    const scale = unit?.modularConfig?.maskScale ?? 1;
    const centerX = 0.469 + offsetX;
    const eyeCenterY = 0.348 + offsetY;
    const targetFaceW = 0.246 * scale;
    const targetFaceH = 0.232 * scale;
    const widthRatio = Math.min(0.45, targetFaceW * geom.wScale);
    const heightRatio = Math.min(0.43, Math.max(targetFaceH * geom.hScale, widthRatio * 0.8));
    return {
      cx: centerX,
      cy: eyeCenterY,
      leftRatio: centerX - widthRatio / 2,
      topRatio: eyeCenterY - heightRatio * geom.eyeY,
      widthRatio,
      heightRatio,
      sizeRatio: widthRatio,
      faceYaw: -0.21,
      rotateDeg: 0,
    };
  }

  const isReaper = unit?.faction === 'reaper';
  const match = unit?.image?.match(/\/((?:captain|reaper)_\d+)\.png$/i);
  const spriteKey = match ? match[1].toLowerCase() : null;
  const anchor =
    (spriteKey && CHAR_FACE_ANCHORS[spriteKey]) ||
    (isReaper ? [0.445, 0.385] : [0.466, 0.338]);

  const rawShift = anchor[0] - 0.5;
  const faceYaw = Math.max(-0.36, Math.min(-0.14, -0.21 + rawShift * 1.8));
  const targetFaceW = isReaper ? 0.266 : 0.256;
  const targetFaceH = isReaper ? 0.244 : 0.236;
  const widthRatio = Math.min(0.46, targetFaceW * geom.wScale);
  const heightRatio = Math.min(0.44, Math.max(targetFaceH * geom.hScale, widthRatio * 0.8));
  const centerX = anchor[0] + 0.002;
  const eyeCenterY = anchor[1] + (isReaper ? 0.015 : 0.014);

  return {
    cx: centerX,
    cy: eyeCenterY,
    leftRatio: centerX - widthRatio / 2,
    topRatio: eyeCenterY - heightRatio * geom.eyeY,
    widthRatio,
    heightRatio,
    sizeRatio: widthRatio,
    faceYaw,
    rotateDeg: 0,
  };
}

// คืนพิกัดกึ่งกลางใบหน้า [cx, cy] สำหรับระบบกระพริบตาและขยับทรงผมบนสไปรท์
export function getCharacterFaceAnchor(unit) {
  if (unit?.isModular) {
    return [0.469, 0.344];
  }
  const match = unit?.image?.match(/\/((?:captain|reaper|arrancar|char)_\d+)(?:_r2)?\.png$/i);
  const spriteKey = match ? match[1].toLowerCase() : null;
  if (spriteKey && CHAR_FACE_ANCHORS[spriteKey]) {
    return CHAR_FACE_ANCHORS[spriteKey];
  }
  if (unit?.faction === 'arrancar') {
    return [0.47, 0.37];
  }
  if (unit?.faction === 'reaper') {
    return [0.445, 0.385];
  }
  return [0.462, 0.345];
}

