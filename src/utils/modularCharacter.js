// ระบบสร้างและเรนเดอร์ตัวละคร Modular 2D Pixel-Art (ความละเอียดตรรกะ 64x64 ขยายคมชัด 128x128)
// แยกเลเยอร์อิสระ: ออร่า/จิตวิญญาณ -> ผมด้านหลัง -> ขา/รองเท้า -> ลำตัว/ชุด -> แขนหลัง -> ศีรษะ/ใบหน้า/ทรงผม -> หน้ากากฮอลโลว์ -> ดาบ & แขนหน้า

import { resolveWeaponDisplay, isSignatureWeaponMatch } from '../data/weapons';
import { getMaskFacePlacement } from '../data/masks';
import { getThaiCharacterName } from '../data/thaiCharacterNames';
import { getPixelMaskCanvas } from './pixelMask';

const LOGICAL_SIZE = 64;
const EXPORT_SIZE = 128;
const OUTLINE_RGBA = [22, 22, 34, 255];

export const SKIN_TONES = [
  { id: 'fair', name: 'ผิวขาวอมชมพู', base: '#fbdcc4', shadow: '#dfae90', highlight: '#fff0e4' },
  { id: 'warm', name: 'ผิวขาวเหลือง', base: '#f5cfa8', shadow: '#cfa078', highlight: '#fde5cc' },
  { id: 'tan', name: 'ผิวแทนนักรบ', base: '#dc9f72', shadow: '#b1744b', highlight: '#efb98f' },
  { id: 'bronze', name: 'ผิวสีน้ำผึ้งเข้ม', base: '#b97b50', shadow: '#8c5532', highlight: '#cf9268' },
  { id: 'pale', name: 'ผิวซีดวิญญาณ', base: '#efe7eb', shadow: '#c5b8c2', highlight: '#ffffff' },
];

export const HAIR_STYLES = [
  { id: 'zaraki_spiky', name: 'หนามแหลมเรียวซากิ' },
  { id: 'ichigo_wild', name: 'ผมตั้งชี้ดุดัน' },
  { id: 'byakuya_long', name: 'ผมยาวขุนนาง' },
  { id: 'hitsugaya_spike', name: 'ผมสั้นแหลมเฉียง' },
  { id: 'soifon_braid', name: 'ผมสั้นหางเปียคู่' },
  { id: 'aizen_swept', name: 'ผมเสยเรียบสุขุม' },
  { id: 'bob_cut', name: 'ผมบ๊อบสั้น' },
  { id: 'topknot', name: 'มวยซามูไร' },
];

export const HAIR_COLORS = [
  { id: 'charcoal', name: 'ดำอมม่วง (เรียวซากิ)', base: '#343242', shadow: '#1f1d2b', highlight: '#57546e' },
  { id: 'jet_black', name: 'ดำสนิท', base: '#252736', shadow: '#131520', highlight: '#454961' },
  { id: 'snow_white', name: 'ขาวเงิน', base: '#e2e8f0', shadow: '#94a3b8', highlight: '#ffffff' },
  { id: 'orange_flame', name: 'ส้มเพลิง', base: '#f97316', shadow: '#c2410c', highlight: '#fdba74' },
  { id: 'crimson_red', name: 'แดงชาด', base: '#dc2626', shadow: '#991b1b', highlight: '#f87171' },
  { id: 'royal_blue', name: 'น้ำเงินคราม', base: '#2563eb', shadow: '#1e3a8a', highlight: '#60a5fa' },
  { id: 'emerald', name: 'เขียวมรกต', base: '#10b981', shadow: '#047857', highlight: '#6ee7b7' },
  { id: 'amethyst', name: 'ม่วงอเมทิสต์', base: '#9333ea', shadow: '#581c87', highlight: '#c084fc' },
  { id: 'gold_blonde', name: 'ทองประกาย', base: '#eab308', shadow: '#a16207', highlight: '#fde047' },
  { id: 'sakura_pink', name: 'ชมพูซากุระ', base: '#ec4899', shadow: '#9d174d', highlight: '#f9a8d4' },
];

export const EYE_STYLES = [
  { id: 'fierce', name: 'คมดุ (นักรบคลั่ง)' },
  { id: 'calm', name: 'นิ่งสงบ' },
  { id: 'sharp', name: 'เฉียงเจ้าเล่ห์' },
  { id: 'bright', name: 'กลมโตสดใส' },
  { id: 'eyepatch', name: 'ผ้าปิดตาข้างขวา' },
  { id: 'hollow', name: 'เนตรฮอลโลว์ทมิฬ' },
];

export const EYE_COLORS = [
  { id: 'indigo', name: 'น้ำเงินเข้ม', hex: '#2e3866', light: '#6879bd' },
  { id: 'amber', name: 'อำพันทอง', hex: '#d97706', light: '#fde047' },
  { id: 'crimson', name: 'แดงโลหิต', hex: '#b91c1c', light: '#fb7185' },
  { id: 'cyan', name: 'ฟ้าคราม', hex: '#0284c7', light: '#67e8f9' },
  { id: 'emerald', name: 'เขียวมรกต', hex: '#059669', light: '#6ee7b7' },
  { id: 'violet', name: 'ม่วงวิญญาณ', hex: '#7c3aed', light: '#c4b5fd' },
  { id: 'slate', name: 'เทาเงิน', hex: '#475569', light: '#cbd5e1' },
];

export const FACE_MARKS = [
  { id: 'none', name: 'ไม่มีรอยแผล' },
  { id: 'cheek_scar', name: 'รอยแผลเฉียงแก้ม' },
  { id: 'eye_scar', name: 'แผลพาดคิ้วซ้าย' },
  { id: 'forehead_cross', name: 'รอยผนึกหน้าผาก' },
  { id: 'war_paint', name: 'ลายสักนักรบ' },
];

export const OUTFIT_STYLES = [
  { id: 'captain_haori', name: 'ฮาโอริหัวหน้าหน่วย (แขนยาว)' },
  { id: 'zaraki_torn', name: 'ฮาโอริชายขาด (นักรบคลั่ง)' },
  { id: 'shihakusho', name: 'ชิฮาคุโชยมทูตมาตรฐาน' },
  { id: 'stealth_vest', name: 'ชุดหน่วยลับแขนกุด' },
  { id: 'noble_scarf', name: 'ผ้าพันคอขุนนางกิ๊นเรย์' },
  { id: 'espada_coat', name: 'เสื้อคลุมขาวเอสปาด้า' },
];

export const OUTFIT_COLORS = [
  { id: 'white_captain', name: 'ขาวหัวหน้าหน่วย', main: '#f1f5f9', shadow: '#cbd5e1', trim: '#1e293b' },
  { id: 'obsidian', name: 'ดำทมิฬยมทูต', main: '#262936', shadow: '#161822', trim: '#64748b' },
  { id: 'crimson_guard', name: 'แดงชาดองครักษ์', main: '#991b1b', shadow: '#6b1111', trim: '#fbbf24' },
  { id: 'royal_indigo', name: 'ครามราตรี', main: '#1e3a8a', shadow: '#172554', trim: '#93c5fd' },
  { id: 'violet_soul', name: 'ม่วงวิญญาณ', main: '#581c87', shadow: '#3b0764', trim: '#e879f9' },
  { id: 'emerald_wind', name: 'เขียวมรกต', main: '#065f46', shadow: '#064e3b', trim: '#6ee7b7' },
];

export const SASH_COLORS = [
  { id: 'white', name: 'ผ้าคาดขาว', base: '#f8fafc', shadow: '#cbd5e1' },
  { id: 'crimson', name: 'ผ้าคาดแดง', base: '#dc2626', shadow: '#991b1b' },
  { id: 'gold', name: 'เชือกทองคำ', base: '#f59e0b', shadow: '#b45309' },
  { id: 'purple', name: 'ผ้าคาดม่วง', base: '#9333ea', shadow: '#581c87' },
  { id: 'cyan', name: 'ผ้าคาดฟ้าคราม', base: '#06b6d4', shadow: '#0e7490' },
  { id: 'black', name: 'ผ้าคาดดำ', base: '#334155', shadow: '#0f172a' },
];

export const MODULAR_SWORD_STYLES = [
  { id: 'katana', name: 'คาตานะมาตรฐาน', bonusAtk: 30, effectColor: '#38bdf8' },
  { id: 'nodachi', name: 'ดาบใหญ่เรียวซากิ', bonusAtk: 45, effectColor: '#a855f7' },
  { id: 'crimson_blade', name: 'ดาบเพลิงชาด', bonusAtk: 48, effectColor: '#ef4444' },
  { id: 'ice_katana', name: 'ดาบเหมันต์', bonusAtk: 42, effectColor: '#67e8f9' },
  { id: 'obsidian_edge', name: 'ดาบจันทราทมิฬ', bonusAtk: 52, effectColor: '#f43f5e' },
];

export const DEFAULT_MODULAR_CONFIG = {
  presetId: 'zaraki',
  skinTone: 'fair',
  hairStyle: 'zaraki_spiky',
  hairColor: 'charcoal',
  eyeStyle: 'fierce',
  eyeColor: 'indigo',
  faceMark: 'none',
  outfitStyle: 'zaraki_torn',
  outfitColor: 'white_captain',
  sashColor: 'white',
  auraEnabled: true,
  auraColor: '#a855f7',
  customSwordId: null,
  maskOffsetX: 0,
  maskOffsetY: 0,
  maskScale: 1,
};

const RAW_MODULAR_PRESETS = [
  {
    id: 'zaraki',
    name: 'Ryuuzaki Raiga',
    squad: 'หน่วยที่ 11',
    rarity: 'A',
    recommendedWeaponId: 1,
    recommendedMaskId: null,
    config: {
      ...DEFAULT_MODULAR_CONFIG,
      presetId: 'zaraki',
      skinTone: 'fair',
      hairStyle: 'zaraki_spiky',
      hairColor: 'charcoal',
      eyeStyle: 'fierce',
      eyeColor: 'indigo',
      faceMark: 'none',
      outfitStyle: 'zaraki_torn',
      outfitColor: 'white_captain',
      sashColor: 'white',
      auraEnabled: true,
      auraColor: '#a855f7',
    },
  },
  {
    id: 'vizard',
    name: 'Asuka Vizard',
    squad: 'หน่วยพิเศษไวเซิร์ด',
    rarity: 'S',
    recommendedWeaponId: 15,
    recommendedMaskId: 6,
    config: {
      ...DEFAULT_MODULAR_CONFIG,
      presetId: 'vizard',
      skinTone: 'warm',
      hairStyle: 'ichigo_wild',
      hairColor: 'orange_flame',
      eyeStyle: 'hollow',
      eyeColor: 'amber',
      faceMark: 'none',
      outfitStyle: 'shihakusho',
      outfitColor: 'obsidian',
      sashColor: 'crimson',
      auraEnabled: true,
      auraColor: '#f43f5e',
    },
  },
  {
    id: 'kuchiki',
    name: 'Senkage Sakura',
    squad: 'หน่วยที่ 6',
    rarity: 'S',
    recommendedWeaponId: 13,
    recommendedMaskId: null,
    config: {
      ...DEFAULT_MODULAR_CONFIG,
      presetId: 'kuchiki',
      skinTone: 'pale',
      hairStyle: 'byakuya_long',
      hairColor: 'jet_black',
      eyeStyle: 'calm',
      eyeColor: 'slate',
      faceMark: 'none',
      outfitStyle: 'noble_scarf',
      outfitColor: 'white_captain',
      sashColor: 'purple',
      auraEnabled: true,
      auraColor: '#d946ef',
    },
  },
  {
    id: 'frost',
    name: 'Yukimori Shiro',
    squad: 'หน่วยที่ 10',
    rarity: 'A',
    recommendedWeaponId: 12,
    recommendedMaskId: null,
    config: {
      ...DEFAULT_MODULAR_CONFIG,
      presetId: 'frost',
      skinTone: 'fair',
      hairStyle: 'hitsugaya_spike',
      hairColor: 'snow_white',
      eyeStyle: 'sharp',
      eyeColor: 'cyan',
      faceMark: 'none',
      outfitStyle: 'captain_haori',
      outfitColor: 'white_captain',
      sashColor: 'cyan',
      auraEnabled: true,
      auraColor: '#38bdf8',
    },
  },
  {
    id: 'stealth',
    name: 'Kawasemi Shadow',
    squad: 'หน่วยที่ 2 (หน่วยลับ)',
    rarity: 'A',
    recommendedWeaponId: 10,
    recommendedMaskId: 11,
    config: {
      ...DEFAULT_MODULAR_CONFIG,
      presetId: 'stealth',
      skinTone: 'tan',
      hairStyle: 'soifon_braid',
      hairColor: 'jet_black',
      eyeStyle: 'sharp',
      eyeColor: 'amber',
      faceMark: 'war_paint',
      outfitStyle: 'stealth_vest',
      outfitColor: 'obsidian',
      sashColor: 'gold',
      auraEnabled: true,
      auraColor: '#38bdf8',
    },
  },
];

export const MODULAR_PRESETS = RAW_MODULAR_PRESETS.map((preset) => {
  const nameEn = preset.name;
  return {
    ...preset,
    nameEn,
    name: getThaiCharacterName(nameEn),
  };
});

// เครื่องมือวาดลงผืนผ้าใบ 64x64 พร้อมขอบดำ 1px อัตโนมัติ
function makeLayerCanvas(drawFn, { outline = true } = {}) {
  const c = document.createElement('canvas');
  c.width = LOGICAL_SIZE;
  c.height = LOGICAL_SIZE;
  const ctx = c.getContext('2d', { willReadFrequently: outline });
  ctx.imageSmoothingEnabled = false;

  const px = (x, y, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  const rect = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const hline = (x0, x1, y, col) => {
    const a = Math.round(Math.min(x0, x1));
    const b = Math.round(Math.max(x0, x1));
    ctx.fillStyle = col;
    ctx.fillRect(a, Math.round(y), b - a + 1, 1);
  };

  drawFn({ px, rect, hline, ctx });

  if (outline) {
    const img = ctx.getImageData(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);
    const d = img.data;
    const src = new Uint8ClampedArray(d);
    const solid = (x, y) => {
      if (x < 0 || y < 0 || x >= LOGICAL_SIZE || y >= LOGICAL_SIZE) return false;
      return src[(y * LOGICAL_SIZE + x) * 4 + 3] > 30;
    };
    for (let y = 0; y < LOGICAL_SIZE; y++) {
      for (let x = 0; x < LOGICAL_SIZE; x++) {
        const i = (y * LOGICAL_SIZE + x) * 4;
        if (src[i + 3] <= 30) {
          if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
            d[i] = OUTLINE_RGBA[0];
            d[i + 1] = OUTLINE_RGBA[1];
            d[i + 2] = OUTLINE_RGBA[2];
            d[i + 3] = OUTLINE_RGBA[3];
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  return c;
}

function getColors(config) {
  const skin = SKIN_TONES.find((s) => s.id === config.skinTone) || SKIN_TONES[0];
  const hair = HAIR_COLORS.find((h) => h.id === config.hairColor) || HAIR_COLORS[0];
  const eye = EYE_COLORS.find((e) => e.id === config.eyeColor) || EYE_COLORS[0];
  const outfit = OUTFIT_COLORS.find((o) => o.id === config.outfitColor) || OUTFIT_COLORS[0];
  const sash = SASH_COLORS.find((s) => s.id === config.sashColor) || SASH_COLORS[0];
  return { skin, hair, eye, outfit, sash };
}

function drawBackLayer(config) {
  const { hair, outfit } = getColors(config);
  return makeLayerCanvas(({ rect, hline }) => {
    // ผมด้านหลังยาว (สำหรับทรงเรียวซากิ / เซ็นคาเงะ / บ๊อบ)
    if (config.hairStyle === 'zaraki_spiky') {
      hline(21, 39, 13, hair.shadow);
      hline(19, 41, 15, hair.shadow);
      hline(20, 40, 18, hair.shadow);
      hline(21, 39, 22, hair.shadow);
      rect(22, 23, 16, 6, hair.shadow);
    } else if (config.hairStyle === 'byakuya_long') {
      rect(23, 18, 14, 16, hair.shadow);
      rect(24, 20, 12, 14, hair.base);
    } else if (config.hairStyle === 'bob_cut') {
      rect(22, 18, 16, 11, hair.shadow);
    } else if (config.hairStyle === 'soifon_braid') {
      rect(35, 22, 3, 10, hair.shadow);
      rect(36, 23, 2, 8, hair.base);
      rect(36, 30, 2, 1, '#f8fafc');
    }

    // ผ้าพันคอขุนนาง / ชายฮาโอริหลัง
    if (config.outfitStyle === 'noble_scarf') {
      rect(33, 29, 7, 13, '#cbd5e1');
      rect(34, 30, 5, 11, '#f8fafc');
    } else if (config.outfitStyle === 'zaraki_torn' || config.outfitStyle === 'captain_haori' || config.outfitStyle === 'espada_coat') {
      rect(21, 35, 19, 17, outfit.shadow);
    }
  });
}

function drawLegsLayer(config, { leftStep = 0, rightStep = 0 } = {}) {
  const { skin } = getColors(config);
  const hakamaMain = config.outfitStyle === 'espada_coat' ? '#f1f5f9' : '#1e2230';
  const hakamaShade = config.outfitStyle === 'espada_coat' ? '#cbd5e1' : '#131621';
  const hakamaHi = config.outfitStyle === 'espada_coat' ? '#ffffff' : '#2d3347';
  const isStealth = config.outfitStyle === 'stealth_vest';

  return makeLayerCanvas(({ rect, px }) => {
    // ขาซ้าย (viewer left)
    const lx = 24;
    const ly = 44 + leftStep;
    if (isStealth) {
      rect(lx + 1, ly, 4, 8, hakamaMain);
      rect(lx + 2, ly + 1, 2, 6, hakamaHi);
    } else {
      rect(lx, ly, 6, 9, hakamaMain);
      rect(lx + 1, ly + 1, 2, 7, hakamaHi);
      rect(lx + 4, ly + 1, 2, 7, hakamaShade);
    }
    // ถุงเท้า Tabi + รองเท้า Waraji
    rect(lx + 1, ly + 9, 4, 2, '#f8fafc');
    rect(lx, ly + 11, 5, 2, '#7c4a26');
    px(lx + 2, ly + 11, '#b45309');

    // ขาขวา (viewer right)
    const rx = 31;
    const ry = 44 + rightStep;
    if (isStealth) {
      rect(rx + 1, ry, 4, 8, hakamaMain);
      rect(rx + 2, ry + 1, 2, 6, hakamaHi);
    } else {
      rect(rx, ry, 6, 9, hakamaMain);
      rect(rx + 1, ry + 1, 2, 7, hakamaHi);
      rect(rx + 4, ry + 1, 2, 7, hakamaShade);
    }
    rect(rx + 1, ry + 9, 4, 2, '#f8fafc');
    rect(rx + 1, ry + 11, 5, 2, '#7c4a26');
    px(rx + 3, ry + 11, '#b45309');

    // ก้นกางเกงฮากามะเชื่อมสะโพก
    rect(24, 42, 13, 4, hakamaMain);
    rect(29, 42, 2, 5, hakamaShade);
    // ข้อเท้าเล็กน้อย
    px(lx + 2, ly + 9, skin.shadow);
    px(rx + 2, ry + 9, skin.shadow);
  });
}

function drawTorsoLayer(config) {
  const { skin, outfit, sash } = getColors(config);
  const style = config.outfitStyle;
  const kimonoMain = style === 'espada_coat' ? '#f8fafc' : '#1e2230';
  const kimonoShade = style === 'espada_coat' ? '#cbd5e1' : '#121520';

  return makeLayerCanvas(({ rect, px }) => {
    // ลำคอ
    rect(28, 27, 4, 3, skin.shadow);
    rect(29, 27, 2, 2, skin.base);

    // เสื้อซับในสีขาว (Juban) คอ V
    rect(27, 29, 6, 5, '#f8fafc');
    rect(29, 30, 2, 3, skin.base);
    px(29, 32, skin.shadow);

    // เสื้อคลุมชิฮาคุโชด้านใน
    rect(24, 30, 12, 13, kimonoMain);
    rect(25, 31, 3, 11, kimonoShade);
    rect(32, 31, 3, 11, kimonoShade);
    // คอเสื้อ V
    px(27, 30, '#f8fafc');
    px(28, 31, '#f8fafc');
    px(32, 30, '#f8fafc');
    px(31, 31, '#f8fafc');
    px(29, 33, '#f8fafc');
    px(30, 33, '#f8fafc');

    // ผ้าคาดเอว Obi
    rect(24, 39, 12, 3, sash.base);
    rect(24, 41, 12, 1, sash.shadow);
    // ปมผ้าคาดเอว
    rect(28, 39, 4, 3, sash.shadow);
    rect(29, 40, 2, 2, sash.base);
    rect(28, 42, 1, 3, sash.base);
    rect(31, 42, 1, 3, sash.base);

    // เสื้อฮาโอริ / ผ้าคลุม / หน่วยลับ
    if (style === 'captain_haori' || style === 'zaraki_torn' || style === 'espada_coat') {
      // ชายฮาโอริซ้าย
      rect(21, 31, 5, 19, outfit.main);
      rect(22, 32, 2, 17, outfit.shadow);
      // ชายฮาโอริขวา
      rect(34, 31, 6, 19, outfit.main);
      rect(37, 32, 2, 17, outfit.shadow);
      // ลายข้าวหลามตัดชายฮาโอริ
      if (style === 'captain_haori') {
        px(23, 47, outfit.trim);
        px(36, 47, outfit.trim);
        px(38, 47, outfit.trim);
      } else if (style === 'zaraki_torn') {
        // ชายขาดหยักแบบนักรบคลั่ง
        px(21, 49, outfit.trim);
        px(23, 50, outfit.main);
        px(25, 49, outfit.shadow);
        px(35, 50, outfit.main);
        px(38, 49, outfit.trim);
        // ป้ายกระดิ่ง/ตราหน่วยเล็กๆ ที่ปกซ้าย
        px(33, 33, '#f59e0b');
        px(33, 34, '#fde047');
      } else if (style === 'espada_coat') {
        // ปกตั้งสูงสีขาวเอสปาด้า
        rect(25, 28, 2, 3, outfit.main);
        rect(33, 28, 2, 3, outfit.main);
        rect(22, 30, 16, 1, outfit.trim);
      }
    } else if (style === 'noble_scarf') {
      rect(25, 29, 10, 4, '#f8fafc');
      rect(25, 32, 10, 1, '#cbd5e1');
      rect(26, 33, 4, 6, '#e2e8f0');
    } else if (style === 'stealth_vest') {
      rect(25, 31, 10, 8, '#334155');
      rect(28, 32, 4, 6, '#1e293b');
      px(26, 33, '#facc15');
      px(33, 33, '#facc15');
    }
  });
}

function drawArmLayer(config, side = 'back') {
  const { skin, outfit } = getColors(config);
  const style = config.outfitStyle;
  const sleeveMain =
    style === 'captain_haori' || style === 'zaraki_torn' || style === 'espada_coat'
      ? outfit.main
      : style === 'stealth_vest'
        ? skin.base
        : '#1e2230';
  const sleeveShade =
    style === 'captain_haori' || style === 'zaraki_torn' || style === 'espada_coat'
      ? outfit.shadow
      : style === 'stealth_vest'
        ? skin.shadow
        : '#121520';

  return makeLayerCanvas(({ rect, px }) => {
    if (side === 'back') {
      // แขนขวา (viewer right, x ~ 39..42, fist around 41, 43)
      rect(37, 32, 4, 9, sleeveMain);
      rect(39, 33, 2, 8, sleeveShade);
      if (style !== 'stealth_vest') {
        rect(38, 40, 3, 2, '#0f172a');
      }
      // กำปั้นขวา
      rect(39, 42, 3, 3, skin.base);
      px(41, 43, skin.shadow);
    } else {
      // แขนซ้าย (viewer left — มือถือดาบ! จุดกำปั้นอยู่ที่ (22.5, 43.5) = (45, 87) บน 128px)
      rect(20, 32, 4, 9, sleeveMain);
      rect(20, 33, 2, 8, sleeveShade);
      if (style !== 'stealth_vest') {
        rect(20, 40, 4, 2, '#0f172a');
      }
      // กำปั้นซ้ายถือด้ามดาบ
      rect(21, 42, 3, 3, skin.base);
      px(21, 44, skin.shadow);
    }
  });
}

function drawHeadLayer(config) {
  const { skin, hair, eye } = getColors(config);
  return makeLayerCanvas(({ rect, px, hline }) => {
    // ใบหน้า chibi pixel-art (ศูนย์กลางที่ x=30, y=22 -> 0.47, 0.345 ใน 128px)
    // หูซ้าย-ขวา
    rect(22, 21, 2, 4, skin.shadow);
    rect(36, 21, 2, 4, skin.base);

    // โครงหน้า
    rect(24, 15, 12, 11, skin.base);
    hline(25, 34, 26, skin.base);
    hline(26, 33, 27, skin.shadow);
    // เงาคาง & หน้าผาก
    hline(24, 35, 16, skin.shadow);
    px(24, 25, skin.shadow);
    px(35, 25, skin.shadow);

    // ดวงตา (y = 21..23)
    const drawNormalEyes = (isNarrow, isBright) => {
      // ตาขาว
      rect(26, 21, 3, isNarrow ? 2 : 3, '#ffffff');
      rect(32, 21, 3, isNarrow ? 2 : 3, '#ffffff');
      // ม่านตา
      rect(27, 21, 2, isNarrow ? 2 : 3, eye.hex);
      rect(32, 21, 2, isNarrow ? 2 : 3, eye.hex);
      // ประกายตา
      px(27, 21, isBright ? '#ffffff' : eye.light);
      px(32, 21, isBright ? '#ffffff' : eye.light);
      px(28, 22, '#0f172a');
      px(33, 22, '#0f172a');
      // ขนตาบน
      hline(26, 28, 20, '#181822');
      hline(32, 34, 20, '#181822');
    };

    if (config.eyeStyle === 'fierce') {
      drawNormalEyes(false, false);
      // คิ้วขมวดดุดัน
      px(25, 19, '#181822');
      px(26, 19, '#181822');
      px(27, 20, '#181822');
      px(34, 19, '#181822');
      px(33, 19, '#181822');
      px(32, 20, '#181822');
    } else if (config.eyeStyle === 'calm') {
      drawNormalEyes(true, false);
      hline(25, 28, 19, '#181822');
      hline(32, 35, 19, '#181822');
    } else if (config.eyeStyle === 'sharp') {
      drawNormalEyes(true, true);
      px(25, 19, '#181822');
      px(26, 20, '#181822');
      px(35, 19, '#181822');
      px(34, 20, '#181822');
    } else if (config.eyeStyle === 'bright') {
      drawNormalEyes(false, true);
      hline(26, 28, 19, '#181822');
      hline(32, 34, 19, '#181822');
    } else if (config.eyeStyle === 'eyepatch') {
      // ตาซ้ายปกติ
      rect(26, 21, 3, 3, '#ffffff');
      rect(27, 21, 2, 3, eye.hex);
      px(27, 21, eye.light);
      hline(26, 28, 20, '#181822');
      // ผ้าปิดตาขวา (สไตล์นักรบคลั่ง)
      rect(31, 20, 5, 4, '#1e293b');
      rect(32, 21, 3, 2, '#0f172a');
      px(35, 19, '#334155');
      px(30, 20, '#334155');
    } else if (config.eyeStyle === 'hollow') {
      // เนตรฮอลโลว์ตาขาวดำ ม่านตาสีทอง/แดง
      rect(26, 21, 3, 3, '#0f172a');
      rect(32, 21, 3, 3, '#0f172a');
      rect(27, 22, 1, 2, eye.light);
      rect(33, 22, 1, 2, eye.light);
      hline(25, 28, 19, '#181822');
      hline(32, 35, 19, '#181822');
    }

    // ปากเล็กๆ
    hline(29, 31, 25, skin.shadow);
    px(29, 25, '#c47b6e');

    // รอยแผล / ลายบนใบหน้า
    if (config.faceMark === 'cheek_scar') {
      px(25, 24, '#b91c1c');
      px(26, 25, '#b91c1c');
    } else if (config.faceMark === 'eye_scar') {
      px(27, 18, '#b91c1c');
      px(27, 19, '#b91c1c');
      px(27, 24, '#b91c1c');
    } else if (config.faceMark === 'forehead_cross') {
      px(30, 17, '#dc2626');
      px(29, 18, '#dc2626');
      px(30, 18, '#fbbf24');
      px(31, 18, '#dc2626');
      px(30, 19, '#dc2626');
    } else if (config.faceMark === 'war_paint') {
      hline(25, 27, 24, '#dc2626');
      hline(33, 35, 24, '#dc2626');
    }

    // ทรงผม (วาดครอบหน้าผากและด้านข้าง)
    const hs = config.hairStyle;
    if (hs === 'zaraki_spiky') {
      // หนามแหลมตั้งสูงทรงเรียวซากิ (เหมือนในภาพตัวอย่าง)
      rect(23, 12, 14, 6, hair.base);
      // หนามแหลมบนหัว 5 ยอด
      rect(22, 9, 3, 4, hair.base);
      px(23, 8, hair.highlight);
      rect(26, 6, 3, 6, hair.base);
      px(27, 5, hair.highlight);
      rect(30, 5, 3, 7, hair.base);
      px(31, 4, hair.highlight);
      rect(34, 7, 3, 5, hair.base);
      px(35, 6, hair.highlight);
      rect(37, 10, 3, 5, hair.base);
      // หนามข้างซ้าย-ขวา
      rect(19, 13, 4, 3, hair.base);
      rect(18, 16, 4, 3, hair.shadow);
      rect(37, 14, 4, 3, hair.base);
      rect(38, 17, 4, 3, hair.shadow);
      // ปอยผมตกหน้าผากแบบเรียวซากิ
      px(26, 17, hair.base);
      px(26, 18, hair.shadow);
      px(27, 19, hair.shadow);
      // จอนข้าง
      rect(22, 18, 2, 5, hair.shadow);
      rect(36, 18, 2, 5, hair.base);
      // แสงไฮไลท์
      hline(26, 33, 12, hair.highlight);
    } else if (hs === 'ichigo_wild') {
      rect(23, 12, 14, 6, hair.base);
      rect(25, 9, 4, 4, hair.base);
      rect(31, 8, 4, 5, hair.base);
      rect(20, 14, 4, 4, hair.shadow);
      rect(36, 14, 4, 4, hair.base);
      // หน้าม้าชี้ลงมาตรงกลาง
      rect(26, 17, 2, 4, hair.base);
      rect(29, 17, 2, 5, hair.highlight);
      rect(33, 17, 2, 4, hair.base);
      rect(22, 18, 2, 6, hair.shadow);
      rect(36, 18, 2, 6, hair.base);
    } else if (hs === 'byakuya_long') {
      rect(23, 13, 14, 5, hair.base);
      hline(25, 34, 14, hair.highlight);
      // ปิ่นปักผม Kenseikan สีขาวทอง
      rect(32, 12, 3, 3, '#f8fafc');
      px(33, 13, '#facc15');
      // ปอยผมยาวกรอบหน้า
      rect(22, 17, 2, 12, hair.shadow);
      rect(36, 17, 2, 12, hair.base);
      rect(29, 17, 2, 4, hair.base);
    } else if (hs === 'hitsugaya_spike') {
      rect(23, 12, 14, 5, hair.base);
      rect(24, 10, 3, 3, hair.highlight);
      rect(28, 9, 4, 4, hair.highlight);
      rect(33, 10, 3, 3, hair.base);
      rect(21, 15, 3, 5, hair.shadow);
      rect(36, 15, 3, 5, hair.base);
      rect(26, 16, 2, 4, hair.base);
      rect(31, 16, 2, 4, hair.highlight);
    } else if (hs === 'soifon_braid') {
      rect(23, 13, 14, 5, hair.base);
      hline(26, 33, 14, hair.highlight);
      rect(22, 17, 2, 7, hair.shadow);
      rect(36, 17, 2, 7, hair.base);
      rect(25, 17, 3, 2, hair.base);
      rect(32, 17, 3, 2, hair.base);
    } else if (hs === 'aizen_swept') {
      rect(23, 12, 14, 5, hair.base);
      hline(25, 35, 13, hair.highlight);
      // ปอยตกเส้นเดียว
      px(29, 17, hair.base);
      px(28, 18, hair.shadow);
      px(28, 19, hair.shadow);
      rect(23, 17, 1, 5, hair.shadow);
      rect(36, 17, 1, 5, hair.base);
    } else if (hs === 'bob_cut') {
      rect(22, 12, 16, 6, hair.base);
      hline(25, 34, 14, hair.highlight);
      rect(21, 17, 3, 10, hair.shadow);
      rect(36, 17, 3, 10, hair.base);
      hline(25, 34, 18, hair.base);
    } else if (hs === 'topknot') {
      rect(23, 13, 14, 5, hair.base);
      // มวยผมบนศีรษะ
      rect(28, 8, 5, 5, hair.shadow);
      rect(29, 9, 3, 3, hair.highlight);
      hline(28, 32, 12, '#f59e0b');
      rect(22, 17, 2, 5, hair.shadow);
      rect(36, 17, 2, 5, hair.base);
    }
  });
}

function drawCustomSwordLayer(swordStyle) {
  const bladeColors = {
    katana: { blade: '#e2e8f0', edge: '#ffffff', guard: '#f59e0b', hilt: '#1e293b' },
    nodachi: { blade: '#6d28d9', edge: '#c4b5fd', guard: '#475569', hilt: '#312e81' },
    crimson_blade: { blade: '#dc2626', edge: '#fca5a5', guard: '#f59e0b', hilt: '#450a0a' },
    ice_katana: { blade: '#0ea5e9', edge: '#e0f2fe', guard: '#cbd5e1', hilt: '#0c4a6e' },
    obsidian_edge: { blade: '#1e1b2e', edge: '#f43f5e', guard: '#facc15', hilt: '#09090b' },
  };
  const pal = bladeColors[swordStyle.id] || bladeColors.katana;
  const isHeavy = swordStyle.id === 'nodachi' || swordStyle.id === 'crimson_blade';

  return makeLayerCanvas(({ px, rect }) => {
    // วาดดาบเฉียงขึ้นด้านซ้ายบน โดยให้ด้ามจับอยู่ที่ (22.5, 43.5) ตรงกับมือพอดี!
    const len = isHeavy ? 23 : 20;
    for (let i = 0; i < len; i++) {
      const bx = 21 - Math.round(i * 0.78);
      const by = 41 - Math.round(i * 0.78);
      if (bx < 2 || by < 2) break;
      px(bx, by, pal.blade);
      px(bx + 1, by, pal.edge);
      if (isHeavy) px(bx, by + 1, pal.blade);
    }
    // โกร่งดาบ (Tsuba)
    rect(20, 40, 3, 2, pal.guard);
    // ด้ามจับ
    px(22, 42, pal.hilt);
    px(23, 43, pal.hilt);
    px(24, 44, pal.hilt);
    px(25, 45, pal.guard);
  });
}

// แคชเลเยอร์แยกส่วนเพื่อความเร็ว 60fps
const layerCache = new Map();
function getCachedLayer(key, factory) {
  if (!layerCache.has(key)) {
    if (layerCache.size > 400) layerCache.clear();
    layerCache.set(key, factory());
  }
  return layerCache.get(key);
}

function getModularLayers(config) {
  const c = { ...DEFAULT_MODULAR_CONFIG, ...config };
  const baseKey = `${c.skinTone}|${c.hairStyle}|${c.hairColor}|${c.eyeStyle}|${c.eyeColor}|${c.faceMark}|${c.outfitStyle}|${c.outfitColor}|${c.sashColor}`;
  return {
    back: getCachedLayer(`back:${baseKey}`, () => drawBackLayer(c)),
    legsIdle: getCachedLayer(`legs0:${baseKey}`, () => drawLegsLayer(c, { leftStep: 0, rightStep: 0 })),
    legsWalkA: getCachedLayer(`legsA:${baseKey}`, () => drawLegsLayer(c, { leftStep: -1, rightStep: 1 })),
    legsWalkB: getCachedLayer(`legsB:${baseKey}`, () => drawLegsLayer(c, { leftStep: 1, rightStep: -1 })),
    torso: getCachedLayer(`torso:${baseKey}`, () => drawTorsoLayer(c)),
    backArm: getCachedLayer(`armB:${baseKey}`, () => drawArmLayer(c, 'back')),
    frontArm: getCachedLayer(`armF:${baseKey}`, () => drawArmLayer(c, 'front')),
    head: getCachedLayer(`head:${baseKey}`, () => drawHeadLayer(c)),
  };
}

/**
 * วาดตัวละคร Modular 2D แบบครบทุกเลเยอร์ลงบน Canvas เป้าหมาย (รองรับทั้งโหมดแสดงนิ่งและโหมดแอนิเมชั่น 60fps)
 */
export function drawModularCharacterToCanvas(ctx, config, options = {}) {
  const {
    x = 0,
    y = 0,
    size = 128,
    pose = 'idle',
    timeSec = 0,
    facingLeft = false,
    weapon = null,
    mask = null,
    weaponImg = null,
    spiritImg = null,
    maskImg = null,
    includeEquipment = true,
  } = options;

  const c = { ...DEFAULT_MODULAR_CONFIG, ...config };
  const layers = getModularLayers(c);
  const scale = size / LOGICAL_SIZE;

  // คำนวณออฟเซ็ตแอนิเมชั่นของแต่ละชิ้นส่วน
  let bodyBob = 0;
  let headBob = 0;
  let backArmAngle = 0;
  let frontArmAngle = 0;
  let legsLayer = layers.legsIdle;
  let slashProgress = 0;

  if (pose === 'idle') {
    bodyBob = Math.sin(timeSec * 3.2) * 0.55;
    headBob = Math.sin(timeSec * 3.2 - 0.5) * 0.45;
    frontArmAngle = Math.sin(timeSec * 2.4) * 0.04;
  } else if (pose === 'walk') {
    const stepCycle = Math.sin(timeSec * 9.5);
    bodyBob = -Math.abs(stepCycle) * 1.4;
    headBob = bodyBob * 0.9;
    legsLayer = stepCycle > 0.25 ? layers.legsWalkA : stepCycle < -0.25 ? layers.legsWalkB : layers.legsIdle;
    backArmAngle = stepCycle * 0.18;
    frontArmAngle = -stepCycle * 0.14;
  } else if (pose === 'slash') {
    const cycle = (timeSec * 1.65) % 1;
    slashProgress = cycle;
    const swing = Math.sin(cycle * Math.PI * 2);
    bodyBob = -Math.abs(swing) * 1.1;
    headBob = bodyBob;
    frontArmAngle = -0.55 + Math.sin(cycle * Math.PI) * 1.45;
    backArmAngle = 0.25;
    legsLayer = layers.legsWalkA;
  } else if (pose === 'release') {
    bodyBob = -1.2 + Math.sin(timeSec * 6.5) * 0.7;
    headBob = bodyBob - 0.3;
    frontArmAngle = -0.22 + Math.sin(timeSec * 5) * 0.06;
    backArmAngle = 0.22;
  }

  ctx.save();
  ctx.translate(x + size / 2, y);
  if (facingLeft) {
    ctx.scale(-1, 1);
  }
  ctx.translate(-size / 2, 0);

  // ออร่าพลังวิญญาณ
  const resolvedW = includeEquipment && weapon ? resolveWeaponDisplay(weapon, undefined, { isModular: true }) : null;
  const isStage2 = (resolvedW?.stage || 1) >= 2;
  const isStage3 = (resolvedW?.stage || 1) >= 3;
  const auraColor = weapon?.effectColor || c.auraColor || '#a855f7';

  if (includeEquipment && (c.auraEnabled || pose === 'release' || isStage2)) {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 4.5);
    ctx.save();
    const grad = ctx.createRadialGradient(
      size * 0.48,
      size * 0.56,
      size * 0.05,
      size * 0.48,
      size * 0.56,
      size * (pose === 'release' || isStage3 ? 0.56 : 0.42)
    );
    grad.addColorStop(0, `${auraColor}55`);
    grad.addColorStop(0.6, `${auraColor}20`);
    grad.addColorStop(1, 'transparent');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = grad;
    ctx.fillRect(-size * 0.2, -size * 0.15, size * 1.4, size * 1.3);
    ctx.restore();
  }

  // จิตวิญญาณดาบระดับ 3 ด้านหลัง
  if (includeEquipment && isStage3 && spiritImg) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.46 + 0.08 * Math.sin(timeSec * 3.0);
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 12;
    const floatY = Math.sin(timeSec * 2.5) * size * 0.03;
    ctx.drawImage(spiritImg, -size * 0.4, -size * 0.52 + floatY, size * 1.8, size * 1.8);
    ctx.restore();
  }

  // 1. Back layer (ผมหลัง / ผ้าพันคอ / ชายผ้าคลุมหลัง)
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layers.back, 0, bodyBob * scale, size, size);

  // 2. Legs layer
  ctx.drawImage(legsLayer, 0, 0, size, size);

  // 3. Torso layer
  ctx.drawImage(layers.torso, 0, bodyBob * scale, size, size);

  // 4. Back Arm (หมุนรอบหัวไหล่ขวา)
  ctx.save();
  const bShX = 38 * scale;
  const bShY = (32 + bodyBob) * scale;
  ctx.translate(bShX, bShY);
  ctx.rotate(backArmAngle);
  ctx.translate(-bShX, -bShY);
  ctx.drawImage(layers.backArm, 0, bodyBob * scale, size, size);
  ctx.restore();

  // 5. Head layer
  ctx.drawImage(layers.head, 0, headBob * scale, size, size);
  ctx.restore();

  // 6. Hollow Mask layer (เนียนสมูท สวมเต็มหน้าหันตามมุมใบหน้าและขยับตามหัว!)
  if (includeEquipment && mask) {
    const mPos = getMaskFacePlacement({
      isModular: true,
      faction: 'captain',
      modularConfig: c,
    }, mask);
    const pxMask = getPixelMaskCanvas(mask.image, mask, mPos.faceYaw);
    if (pxMask || maskImg) {
      const mw = size * mPos.widthRatio;
      const mh = size * mPos.heightRatio;
      const mx = size * mPos.leftRatio;
      const my = size * mPos.topRatio + headBob * scale;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.shadowColor = 'rgba(10, 6, 18, 0.55)';
      ctx.shadowBlur = 1.5;
      ctx.shadowOffsetY = 1;
      ctx.drawImage(pxMask || maskImg, mx, my, mw, mh);
      ctx.restore();
    }
  }

  // 7. Front Arm + Weapon layer (หมุนรอบหัวไหล่และด้ามจับพร้อมเอฟเฟคฟันดาบ)
  ctx.save();
  const fShX = 22.5 * scale;
  const fShY = (33 + bodyBob) * scale;
  ctx.translate(fShX, fShY);
  ctx.rotate(frontArmAngle);
  ctx.translate(-fShX, -fShY);

  // อาวุธประจำตัวจากคลังเกม หรือดาบโมดูลาร์
  if (includeEquipment && resolvedW && weaponImg) {
    const hold = resolvedW.holdPose;
    const wScale = hold?.scale ?? (isStage3 ? 0.86 : isStage2 ? 0.68 : 0.62);
    const fistX = hold?.fistX ?? 0.355;
    const fistY = hold?.fistY ?? 0.678;
    const gx = hold?.gripX ?? 0.76;
    const gy = hold?.gripY ?? 0.64;
    const ww = size * wScale;
    const wh = size * wScale;
    const pivotX = size * fistX;
    const pivotY = size * fistY + bodyBob * scale;
    const rotRad = ((hold?.rotateDeg ?? 0) * Math.PI) / 180;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (isStage2 || isSignatureWeaponMatch({ isModular: true }, weapon)) {
      ctx.shadowColor = isStage3 ? '#fde047' : auraColor;
      ctx.shadowBlur = isStage3 ? 12 : 7;
    }
    ctx.translate(pivotX, pivotY);
    if (rotRad) ctx.rotate(rotRad);
    ctx.drawImage(weaponImg, -ww * gx, -wh * gy, ww, wh);
    ctx.restore();
  } else if (includeEquipment && c.customSwordId) {
    const customTpl = MODULAR_SWORD_STYLES.find((s) => s.id === c.customSwordId) || MODULAR_SWORD_STYLES[0];
    const customSwordCanvas = getCachedLayer(`csword:${customTpl.id}`, () => drawCustomSwordLayer(customTpl));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.shadowColor = customTpl.effectColor;
    ctx.shadowBlur = 5;
    ctx.drawImage(customSwordCanvas, 0, bodyBob * scale, size, size);
    ctx.restore();
  }

  // วาดแขนและกำปั้นหน้าทับด้ามจับให้ดูเหมือนถือดาบจริง
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layers.frontArm, 0, bodyBob * scale, size, size);
  ctx.restore();

  // เอฟเฟคคลื่นฟันดาบตอน Slash
  if (includeEquipment && pose === 'slash' && (resolvedW || c.customSwordId) && slashProgress > 0.2 && slashProgress < 0.78) {
    ctx.save();
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = Math.max(2, size * 0.035);
    ctx.lineCap = 'round';
    ctx.globalAlpha = Math.sin(((slashProgress - 0.2) / 0.58) * Math.PI) * 0.85;
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(size * 0.36, size * 0.60, size * 0.36, Math.PI * 0.88, Math.PI * 1.62);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// แคช DataURL สำหรับให้ CharacterAvatar และการ์ดแสดงผลทันทีโดยไม่ต้องสร้างซ้ำ
const portraitDataUrlCache = new Map();

export function renderModularBodyDataURL(config) {
  const c = { ...DEFAULT_MODULAR_CONFIG, ...config };
  const key = JSON.stringify({
    s: c.skinTone,
    hs: c.hairStyle,
    hc: c.hairColor,
    es: c.eyeStyle,
    ec: c.eyeColor,
    fm: c.faceMark,
    os: c.outfitStyle,
    oc: c.outfitColor,
    sc: c.sashColor,
    cs: c.customSwordId,
  });
  if (portraitDataUrlCache.has(key)) {
    return portraitDataUrlCache.get(key);
  }
  const canvas = document.createElement('canvas');
  canvas.width = EXPORT_SIZE;
  canvas.height = EXPORT_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  // วาดเฉพาะโครงร่างตัวละคร (อาวุธและหน้ากากจะซ้อนทับแบบไดนามิกใน CharacterAvatar และ IsometricWorld)
  drawModularCharacterToCanvas(ctx, c, {
    x: 0,
    y: 0,
    size: EXPORT_SIZE,
    pose: 'idle',
    timeSec: 0,
    includeEquipment: false,
  });
  const url = canvas.toDataURL('image/png');
  if (portraitDataUrlCache.size > 150) portraitDataUrlCache.clear();
  portraitDataUrlCache.set(key, url);
  return url;
}

export function buildCustomWeaponFromModularSword(swordStyleId) {
  const tpl = MODULAR_SWORD_STYLES.find((s) => s.id === swordStyleId);
  if (!tpl) return null;
  const c = getCachedLayer(`csword_icon:${tpl.id}`, () => drawCustomSwordLayer(tpl));
  const iconDataUrl = c.toDataURL('image/png');
  return {
    id: `mod_sword_${tpl.id}_${Date.now()}`,
    templateId: null,
    isModularBlade: true,
    modularBladeId: tpl.id,
    signatureOwnerFaction: 'captain',
    signatureOwnerId: null,
    signatureOwnerName: 'Modular Custom',
    name: tpl.name,
    evolvedName: `บังไค • ${tpl.name}`,
    stage3Name: `ปลดปล่อยวิญญาณ • ${tpl.name}`,
    spiritName: 'จิตวิญญาณนักรบโมดูลาร์',
    bonusAtk: tpl.bonusAtk,
    rarity: 'Rare',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.35,
    gripY: 0.68,
    gripX3: 0.35,
    gripY3: 0.68,
    effectColor: tpl.effectColor,
    effectName: 'ออร่าพลังวิญญาณโมดูลาร์',
    skillName: 'คลื่นดาบโมดูลาร์',
    skillMultiplier: 2.2,
    stage3SkillMultiplier: 3.4,
    skillDesc: 'ท่าไม้ตายของดาบที่สร้างจากระบบ Modular 2D',
    image: iconDataUrl,
    evolvedImage: iconDataUrl,
    stage3Image: iconDataUrl,
    handV3Image: iconDataUrl,
    spiritImage: null,
    stage: 1,
    evolvedBonusAtk: 0,
    upgradeLv: 1,
  };
}
