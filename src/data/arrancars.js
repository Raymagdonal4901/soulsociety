// ข้อมูลอารันคาร์ (Arrancar) ทั้ง 50 ตัว — แบ่งระดับ C, B, A, S, SS, UR พร้อมร่างปลดปล่อยที่ 2 (Segunda Etapa)
import { localizeCharacter } from './thaiCharacterNames';
import { applyRarityStatVariation, ensureUniqueRarityStatLines } from './rarityEffects';

export const ARRANCAR_RARITIES = [
  {
    rarity: 'C',
    label: 'ระดับ C',
    title: 'นูเมรอส',
    color: 'text-emerald-300 border-emerald-400/70',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60',
    baseAtk: 16,
    release2Bonus: 24,
    weight: 38,
  },
  {
    rarity: 'B',
    label: 'ระดับ B',
    title: 'ฟราคซิออน',
    color: 'text-sky-300 border-sky-400/70',
    badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-400/60',
    baseAtk: 28,
    release2Bonus: 36,
    weight: 26,
  },
  {
    rarity: 'A',
    label: 'ระดับ A',
    title: 'พริวารอน เอสปาด้า',
    color: 'text-purple-300 border-purple-400/70',
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-400/60',
    baseAtk: 48,
    release2Bonus: 54,
    weight: 18,
  },
  {
    rarity: 'S',
    label: 'ระดับ S',
    title: 'เอสปาด้าลำดับสูง',
    color: 'text-amber-300 border-amber-400/80',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-400/70',
    baseAtk: 78,
    release2Bonus: 76,
    weight: 10,
  },
  {
    rarity: 'SS',
    label: 'ระดับ SS',
    title: 'จอมทัพเอสปาด้า',
    color: 'text-rose-300 border-rose-400/80',
    badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-400/70',
    baseAtk: 105,
    release2Bonus: 105,
    weight: 5,
  },
  {
    rarity: 'UR',
    label: 'ระดับ UR',
    title: 'ราชาเซกุนด้า เอตาป้า',
    color: 'text-fuchsia-300 border-fuchsia-400/90',
    badgeBg: 'bg-fuchsia-500/25 text-fuchsia-300 border-fuchsia-400/80',
    baseAtk: 140,
    release2Bonus: 145,
    weight: 3,
  },
];

const RAW_ARRANCARS = [
  // Row 1 (#01-#10)
  [1, 'Vesper Caelum', 'UR', 'เอสปาด้า #4', 'มูร์ซิเอลาโก • เซกุนด้า เอตาป้า', '#10b981'],
  [2, 'Shiro Vesper', 'SS', 'เอสปาด้าเหมันต์', 'เอลาโด้ • เซกุนด้า เอตาป้า', '#38bdf8'],
  [3, 'Kensei Hollow', 'S', 'อสูรเขี้ยวชาด', 'โกรเอ็น • เซกุนด้า เอตาป้า', '#ef4444'],
  [4, 'Gorgon Titan', 'A', 'อารันคาร์พิโรธ', 'อิรา อะซูล • เซกุนด้า เอตาป้า', '#f97316'],
  [5, 'Malakor Gilga', 'SS', 'เอสปาด้า #5', 'ซานตา เทเรซา • เซกุนด้า เอตาป้า', '#a855f7'],
  [6, 'Lilith Vesper', 'B', 'ยมทูตจันทรา', 'ลูน่า น็อคเทิร์น • เซกุนด้า เอตาป้า', '#c084fc'],
  [7, 'Pantera Jaeger', 'UR', 'เอสปาด้า #6', 'พันเทรา • เซกุนด้า เอตาป้า', '#0ea5e9'],
  [8, 'Aquila Harribel', 'UR', 'เอสปาด้า #3', 'ติบูรอน • เซกุนด้า เอตาป้า', '#eab308'],
  [9, 'Verda Sylph', 'B', 'นักรบป่ามรณะ', 'เฟรซ่า นีเวส • เซกุนด้า เอตาป้า', '#22d3ee'],
  [10, 'Alchemist Granz', 'SS', 'เอสปาด้า #8', 'ฟอร์นิคารัส • เซกุนด้า เอตาป้า', '#ec4899'],

  // Row 2 (#11-#20)
  [11, 'Kurogane Vesper', 'C', 'นักล่าเงาทมิฬ', 'คาเดนา • เซกุนด้า เอตาป้า', '#8b5cf6'],
  [12, 'Lobo Veil', 'S', 'มือสังหารหน้าไม้', 'ลอส โลบอส • เซกุนด้า เอตาป้า', '#6366f1'],
  [13, 'Centaur Nell', 'UR', 'อดีตเอสปาด้า #3', 'กามูซ่า • เซกุนด้า เอตาป้า', '#22c55e'],
  [14, 'Ignis Apache', 'B', 'ธิดาเพลิงชาด', 'เอ็นคาห์นา • เซกุนด้า เอตาป้า', '#fb923c'],
  [15, 'Calius Fin', 'A', 'นักรบผลึกน้ำแข็ง', 'ปิซาร์ • เซกุนด้า เอตาป้า', '#38bdf8'],
  [16, 'Tesla Shade', 'A', 'เงาดาบวิญญาณ', 'เบร์เซร์กา • เซกุนด้า เอตาป้า', '#a855f7'],
  [17, 'Cirunox Violet', 'C', 'ค้อนอสูรทมิฬ', 'โกโลนดรินา • เซกุนด้า เอตาป้า', '#9333ea'],
  [18, 'Chelute Skell', 'SS', 'หัวหน้าเอ็กเซกิอาส', 'อาร์โบลา • เซกุนด้า เอตาป้า', '#94a3b8'],
  [19, 'Noir Fang', 'B', 'เขี้ยวขนนกทมิฬ', 'ติเกร เอสตอค • เซกุนด้า เอตาป้า', '#cbd5e1'],
  [20, 'Bulla Drill', 'C', 'ผู้ทำลายปราการ', 'บูลลา กาญ่อน • เซกุนด้า เอตาป้า', '#64748b'],

  // Row 3 (#21-#30)
  [21, 'Crimson Espada', 'S', 'ยมทูตสีชาด', 'ซานเกร เรอาล • เซกุนด้า เอตาป้า', '#ef4444'],
  [22, 'Frost Archer', 'A', 'พลธนูเยือกแข็ง', 'อาร์โก ยิเอโล • เซกุนด้า เอตาป้า', '#60a5fa'],
  [23, 'Koufang Drake', 'C', 'กระบองเหล็กทมิฬ', 'ติเคเรตา • เซกุนด้า เอตาป้า', '#64748b'],
  [24, 'Aurelius Rose', 'B', 'อัศวินทองคำ', 'โรซา เบลังกา • เซกุนด้า เอตาป้า', '#facc15'],
  [25, 'Pantera Zero', 'S', 'จักรวายุคราม', 'ทอร์เมนตา • เซกุนด้า เอตาป้า', '#06b6d4'],
  [26, 'Oculus Thorn', 'A', 'แส้หนามอาคม', 'บรูเฮเรีย • เซกุนด้า เอตาป้า', '#9333ea'],
  [27, 'Skull Breaker', 'SS', 'กะโหลกเหล็กไร้พ่าย', 'อาโรกานเต • เซกุนด้า เอตาป้า', '#22c55e'],
  [28, 'Emerald Reaper', 'A', 'เคียวมรกตมรณะ', 'เวเนโน • เซกุนด้า เอตาป้า', '#10b981'],
  [29, 'Vesper Claw', 'B', 'กรงเล็บเงามืด', 'โซมบรา การ์รา • เซกุนด้า เอตาป้า', '#7c3aed'],
  [30, 'Solitario Lobo', 'SS', 'เอสปาด้า #1', 'ลอส โลบอส พริมร่า • เซกุนด้า เอตาป้า', '#f59e0b'],

  // Row 4 (#31-#40)
  [31, 'Amethyst Sickle', 'C', 'ผู้คุมวิญญาณม่วง', 'อะเมทิสต์ • เซกุนด้า เอตาป้า', '#a855f7'],
  [32, 'Vega Horn', 'C', 'หอกกระดูกป่า', 'คัวร์โน ลันซา • เซกุนด้า เอตาป้า', '#9ca3af'],
  [33, 'Taurus Ice', 'B', 'กรงเล็บน้ำแข็ง', 'เอสกูโด ฮีเอโล • เซกุนด้า เอตาป้า', '#38bdf8'],
  [34, 'Leona Fist', 'B', 'ราชสีห์หมัดเหล็ก', 'เลโอน่า • เซกุนด้า เอตาป้า', '#818cf8'],
  [35, 'Octo Claw', 'A', 'เขี้ยวกรงเล็บสามแฉก', 'เทรปาโดรา • เซกุนด้า เอตาป้า', '#c084fc'],
  [36, 'Frost Knight', 'A', 'อัศวินดาบคราม', 'อัลมา อซูล • เซกุนด้า เอตาป้า', '#3b82f6'],
  [37, 'Serpent Crescent', 'B', 'จันทร์เสี้ยวเงามืด', 'อนาคอนดา • เซกุนด้า เอตาป้า', '#a855f7'],
  [38, 'Glotton Cannon', 'S', 'เอสปาด้า #9', 'โกลโตเนเรีย • เซกุนด้า เอตาป้า', '#10b981'],
  [39, 'Volcano Spiked', 'C', 'ลูกตุ้มอัคคี', 'โวลคานิกา • เซกุนด้า เอตาป้า', '#ef4444'],
  [40, 'Cierva Sun', 'S', 'สตรีดาบสุริยัน', 'ซิเออร์วา • เซกุนด้า เอตาป้า', '#facc15'],

  // Row 5 (#41-#50)
  [41, 'Sovereign Skell', 'S', 'จักรพรรดิฮูเอโกมุนโด้', 'โกโรนา ดอร์ดา • เซกุนด้า เอตาป้า', '#f59e0b'],
  [42, 'Obsidian Shade', 'C', 'นักรบทวนชาด', 'นิกรุม • เซกุนด้า เอตาป้า', '#dc2626'],
  [43, 'Graneo Skull', 'C', 'นักดาบหัวกะโหลก', 'กราเนโอ • เซกุนด้า เอตาป้า', '#cbd5e1'],
  [44, 'Glacier Fang', 'B', 'แส้โซ่น้ำแข็ง', 'กลาเซียร์ เชน • เซกุนด้า เอตาป้า', '#0ea5e9'],
  [45, 'Rosette Thorn', 'C', 'กุหลาบหนาม', 'มาร์ตินี • เซกุนด้า เอตาป้า', '#ec4899'],
  [46, 'Extinguir Orb', 'A', 'ผู้ผนึกเปลวเพลิง', 'เอกซ์ติงกีร์ • เซกุนด้า เอตาป้า', '#8b5cf6'],
  [47, 'Ignis Aquila', 'A', 'หน้ากากอัคคี', 'ฟูเอโก้ • เซกุนด้า เอตาป้า', '#f97316'],
  [48, 'Segunda Nova', 'S', 'นักรบวงแหวนดารา', 'เอสเตรยา ริน • เซกุนด้า เอตาป้า', '#a855f7'],
  [49, 'Nocturne Shadow', 'C', 'คทารัตติกาล', 'โนเช เซ็ปเตอร์ • เซกุนด้า เอตาป้า', '#818cf8'],
  [50, 'Vesper Violet', 'C', 'ราชินีผลึกม่วง', 'เอล ลิมิเต • เซกุนด้า เอตาป้า', '#c026d3'],
];

const RARITY_BY_KEY = Object.fromEntries(ARRANCAR_RARITIES.map((r) => [r.rarity, r]));

export const ARRANCAR_POOL = ensureUniqueRarityStatLines(
  RAW_ARRANCARS.map(([id, name, rarity, title, resurreccionName, auraColor]) => {
    const pad = String(id).padStart(2, '0');
    const tier = RARITY_BY_KEY[rarity] || ARRANCAR_RARITIES[0];
    return localizeCharacter(applyRarityStatVariation({
      id,
      name,
      nameEn: name,
      rarity,
      baseAtk: tier.baseAtk,
      squad: title,
      resurreccionName,
      auraColor,
      release2Bonus: tier.release2Bonus,
      image: `/arrancars/arrancar_${pad}.png`,
      release2Image: `/arrancars/arrancar_${pad}_r2.png`,
    }));
  })
);

// คืนข้อมูลสไปรท์และสีออร่าตามร่างของอารันคาร์ (ร่าง 1 ปกติ / ร่าง 2 Segunda Etapa)
export function resolveArrancarDisplay(unit, forceStage) {
  if (!unit) return { releaseStage: 1, image: '', auraColor: '#f43f5e' };
  const tpl =
    unit.faction === 'arrancar'
      ? ARRANCAR_POOL.find((a) => a.id === (unit.templateId ?? unit.id)) || unit
      : unit;
  const stage = forceStage ?? unit.releaseStage ?? 1;
  const isR2 = unit.faction === 'arrancar' && stage >= 2;
  return {
    releaseStage: isR2 ? 2 : 1,
    image: isR2 ? tpl?.release2Image || unit.release2Image || tpl?.image || unit.image : tpl?.image || unit.image,
    auraColor: tpl?.auraColor || unit.auraColor || '#e879f9',
    resurreccionName: tpl?.resurreccionName || unit.resurreccionName || 'เซกุนด้า เอตาป้า',
    release2Bonus: tpl?.release2Bonus || unit.release2Bonus || 40,
  };
}
