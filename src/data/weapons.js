// พูลดาบฟันวิญญาณประจำตัว 15 หัวหน้าหน่วย (ตรงคู่กับ CHARACTER_POOL #01–#15)
// ระดับ 1 (พื้นฐาน) -> ระดับ 2 (ปลดปล่อยเอฟเฟคธาตุ) -> ระดับ 3 (ดาบเปลวเพลิงปลดปล่อยวิญญาณ + จิตวิญญาณด้านหลังตัวละคร)
import { getThaiCharacterName } from './thaiCharacterNames';
import { REAPER_POOL } from './reapers';

export const WEAPON_RARITY_WEIGHTS = [
  { rarity: 'Common', weight: 46, color: 'text-emerald-300 border-emerald-500' },
  { rarity: 'Rare', weight: 32, color: 'text-sky-300 border-sky-500' },
  { rarity: 'Epic', weight: 16, color: 'text-purple-400 border-purple-500' },
  { rarity: 'SSR', weight: 6, color: 'text-amber-400 border-amber-400' },
];

const RAW_WEAPON_POOL = [
  // แถวบน: ดาบประจำตัว 10 หัวหน้าหน่วย ระดับ A (#01–#10)
  {
    id: 1,
    signatureOwnerId: 1,
    signatureOwnerName: 'Ryuuzaki Raiga',
    name: 'ชิเด็น ไรจิน',
    evolvedName: 'บังไค • อัสนีคลั่งไรจิน',
    stage3Name: 'ปลดปล่อยวิญญาณ • มังกรอัสนีไรจิน',
    spiritName: 'มังกรอัสนีสีม่วง',
    bonusAtk: 28,
    rarity: 'Common',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.861,
    gripY: 0.695,
    gripX3: 0.651,
    gripY3: 0.599,
    effectColor: '#a855f7',
    effectName: 'ออร่าสายฟ้าม่วงคลั่ง',
    skillName: 'อัสนีบาตผ่ามิติ',
    skillMultiplier: 2.2,
    stage3SkillMultiplier: 3.3,
    skillDesc: 'ปล่อยสายฟ้าสีม่วงฟาดศัตรูรอบตัว ดาเมจ 220% (ระดับ 3: 330%)',
    image: '/weapons/weapon_01.png',
    evolvedImage: '/weapons/weapon_01_v2.png',
    stage3Image: '/weapons/weapon_01_v3.png',
    handV3Image: '/weapons/weapon_01_hand_v3.png',
    spiritImage: '/spirits/spirit_01.png',
  },
  {
    id: 2,
    signatureOwnerId: 2,
    signatureOwnerName: 'Tsukikage Shiori',
    name: 'มินาซึกิ คาเงะ',
    evolvedName: 'บังไค • คลื่นบุปผาโลหิต',
    stage3Name: 'ปลดปล่อยวิญญาณ • ขุนพลจันทราคินุ',
    spiritName: 'ขุนพลจันทราสีม่วง',
    bonusAtk: 32,
    rarity: 'Common',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.854,
    gripY: 0.71,
    gripX3: 0.680,
    gripY3: 0.633,
    effectColor: '#8b5cf6',
    effectName: 'ออร่าคลื่นอสรพิษม่วง',
    skillName: 'ระบำคลื่นอสรพิษ',
    skillMultiplier: 2.2,
    stage3SkillMultiplier: 3.3,
    skillDesc: 'ฟันคลื่นดาบคดเคี้ยวทะลวงเกราะศัตรู ดาเมจ 220% (ระดับ 3: 330%)',
    image: '/weapons/weapon_02.png',
    evolvedImage: '/weapons/weapon_02_v2.png',
    stage3Image: '/weapons/weapon_02_v3.png',
    handV3Image: '/weapons/weapon_02_hand_v3.png',
    spiritImage: '/spirits/spirit_02.png',
  },
  {
    id: 3,
    signatureOwnerId: 3,
    signatureOwnerName: 'Homura Akane',
    name: 'ซาบิมารุ กุเร็น',
    evolvedName: 'บังไค • ฮิฮิโอเขี้ยวเพลิง',
    stage3Name: 'ปลดปล่อยวิญญาณ • ราชันย์หมาป่าโลหิต',
    spiritName: 'ราชันย์หมาป่าเพลิงชาด',
    bonusAtk: 36,
    rarity: 'Common',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.843,
    gripY: 0.705,
    gripX3: 0.672,
    gripY3: 0.644,
    effectColor: '#ef4444',
    effectName: 'ออร่าเขี้ยวเพลิงโลหิต',
    skillName: 'เขี้ยวอสูรฉีกวิญญาณ',
    skillMultiplier: 2.3,
    stage3SkillMultiplier: 3.4,
    skillDesc: 'คมเขี้ยวสีชาดพุ่งขย้ำศัตรูเป็นวงกว้าง ดาเมจ 230% (ระดับ 3: 340%)',
    image: '/weapons/weapon_03.png',
    evolvedImage: '/weapons/weapon_03_v2.png',
    stage3Image: '/weapons/weapon_03_v3.png',
    handV3Image: '/weapons/weapon_03_hand_v3.png',
    spiritImage: '/spirits/spirit_03.png',
  },
  {
    id: 4,
    signatureOwnerId: 4,
    signatureOwnerName: 'Kageyama Ren',
    name: 'อันโคคุ คาเงะมารุ',
    evolvedName: 'บังไค • รัตติกาลไร้แสง',
    stage3Name: 'ปลดปล่อยวิญญาณ • มังกรครามบูรพา',
    spiritName: 'มังกรครามรัตติกาล',
    bonusAtk: 40,
    rarity: 'Common',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.841,
    gripY: 0.691,
    gripX3: 0.638,
    gripY3: 0.604,
    effectColor: '#3b82f6',
    effectName: 'ออร่าแสงครามรัตติกาล',
    skillName: 'ดาบเงาตัดวิญญาณ',
    skillMultiplier: 2.2,
    stage3SkillMultiplier: 3.4,
    skillDesc: 'พุ่งฟันความเร็วเหนือแสงตัดผ่านเป้าหมาย ดาเมจ 220% (ระดับ 3: 340%)',
    image: '/weapons/weapon_04.png',
    evolvedImage: '/weapons/weapon_04_v2.png',
    stage3Image: '/weapons/weapon_04_v3.png',
    handV3Image: '/weapons/weapon_04_hand_v3.png',
    spiritImage: '/spirits/spirit_04.png',
  },
  {
    id: 5,
    signatureOwnerId: 5,
    signatureOwnerName: 'Yukimori Haku',
    name: 'สุริยันคินคะ',
    evolvedName: 'บังไค • สุริยเทพจุติ',
    stage3Name: 'ปลดปล่อยวิญญาณ • เทพีสุริยันคินคะ',
    spiritName: 'เทพีสุริยันแสงพิสุทธิ์',
    bonusAtk: 54,
    rarity: 'Rare',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.851,
    gripY: 0.706,
    gripX3: 0.640,
    gripY3: 0.626,
    effectColor: '#f59e0b',
    effectName: 'ออร่าเปลวแสงสุริยัน',
    skillName: 'สุริยันทลายภพ',
    skillMultiplier: 2.4,
    stage3SkillMultiplier: 3.6,
    skillDesc: 'ระเบิดแสงสุริยะสีทองเผาผลาญศัตรูรอบทิศ ดาเมจ 240% (ระดับ 3: 360%)',
    image: '/weapons/weapon_05.png',
    evolvedImage: '/weapons/weapon_05_v2.png',
    stage3Image: '/weapons/weapon_05_v3.png',
    handV3Image: '/weapons/weapon_05_hand_v3.png',
    spiritImage: '/spirits/spirit_05.png',
  },
  {
    id: 6,
    signatureOwnerId: 6,
    signatureOwnerName: 'Kurokaze Shin',
    name: 'เคียวกะ ซุยเงสึ',
    evolvedName: 'บังไค • บุปผามายาสมบูรณ์',
    stage3Name: 'ปลดปล่อยวิญญาณ • ธิดาซากุระมายา',
    spiritName: 'ธิดาบุปผาซากุระ',
    bonusAtk: 60,
    rarity: 'Rare',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.851,
    gripY: 0.684,
    gripX3: 0.671,
    gripY3: 0.634,
    effectColor: '#f472b6',
    effectName: 'ออร่ากลีบบุปผามายา',
    skillName: 'สะกดมายาสังหาร',
    skillMultiplier: 2.4,
    stage3SkillMultiplier: 3.6,
    skillDesc: 'สร้างภาพลวงตาซ้อนทับฟันจุดตายศัตรู ดาเมจ 240% (ระดับ 3: 360%)',
    image: '/weapons/weapon_06.png',
    evolvedImage: '/weapons/weapon_06_v2.png',
    stage3Image: '/weapons/weapon_06_v3.png',
    handV3Image: '/weapons/weapon_06_hand_v3.png',
    spiritImage: '/spirits/spirit_06.png',
  },
  {
    id: 7,
    signatureOwnerId: 7,
    signatureOwnerName: 'Hayate Shion',
    name: 'ชินโซ ชิออน',
    evolvedName: 'บังไค • คามิชิโนะ ยาริ',
    stage3Name: 'ปลดปล่อยวิญญาณ • อัศวินผลึกอเมทิสต์',
    spiritName: 'อัศวินผลึกม่วง',
    bonusAtk: 68,
    rarity: 'Rare',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.845,
    gripY: 0.702,
    gripX3: 0.642,
    gripY3: 0.631,
    effectColor: '#c084fc',
    effectName: 'ออร่าผลึกอเมทิสต์',
    skillName: 'หอกอสรพิษทะลวงฟ้า',
    skillMultiplier: 2.4,
    stage3SkillMultiplier: 3.6,
    skillDesc: 'ยืดใบดาบความเร็วเสียงพุ่งแทงต่อเนื่อง ดาเมจ 240% (ระดับ 3: 360%)',
    image: '/weapons/weapon_07.png',
    evolvedImage: '/weapons/weapon_07_v2.png',
    stage3Image: '/weapons/weapon_07_v3.png',
    handV3Image: '/weapons/weapon_07_hand_v3.png',
    spiritImage: '/spirits/spirit_07.png',
  },
  {
    id: 8,
    signatureOwnerId: 8,
    signatureOwnerName: 'Senkage Kuro',
    name: 'โฮเนะ คาเงะมารุ',
    evolvedName: 'บังไค • กะโหลกนิลทมิฬ',
    stage3Name: 'ปลดปล่อยวิญญาณ • หมาป่าเงาอเวจี',
    spiritName: 'สุนัขป่าเงาอเวจี',
    bonusAtk: 88,
    rarity: 'Epic',
    size: 'ใหญ่',
    evolvedSize: 'ใหญ่พิเศษ',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.863,
    gripY: 0.689,
    gripX3: 0.566,
    gripY3: 0.577,
    effectColor: '#94a3b8',
    effectName: 'ออร่าหมอกนิลทมิฬ',
    skillName: 'พันธนาการเงามรณะ',
    skillMultiplier: 2.5,
    stage3SkillMultiplier: 3.8,
    skillDesc: 'คลื่นหมอกวิญญาณบดขยี้อสูรรอบสนามรบ ดาเมจ 250% (ระดับ 3: 380%)',
    image: '/weapons/weapon_08.png',
    evolvedImage: '/weapons/weapon_08_v2.png',
    stage3Image: '/weapons/weapon_08_v3.png',
    handV3Image: '/weapons/weapon_08_hand_v3.png',
    spiritImage: '/spirits/spirit_08.png',
  },
  {
    id: 9,
    signatureOwnerId: 9,
    signatureOwnerName: 'Kazemaru Ryu',
    name: 'คาเท็น เคียวโคสึ',
    evolvedName: 'บังไค • ม่านละครสวรรค์',
    stage3Name: 'ปลดปล่อยวิญญาณ • มหาเทพสุริยจักรพรรดิ',
    spiritName: 'เทพสงครามมงกุฎทอง',
    bonusAtk: 98,
    rarity: 'Epic',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.857,
    gripY: 0.7,
    gripX3: 0.679,
    gripY3: 0.645,
    effectColor: '#facc15',
    effectName: 'ออร่าแสงทองจักรพรรดิ',
    skillName: 'เกมพิฆาตเงาทองคำ',
    skillMultiplier: 2.5,
    stage3SkillMultiplier: 3.8,
    skillDesc: 'พายุคลื่นดาบสีทองหมุนกวาดล้างศัตรู ดาเมจ 250% (ระดับ 3: 380%)',
    image: '/weapons/weapon_09.png',
    evolvedImage: '/weapons/weapon_09_v2.png',
    stage3Image: '/weapons/weapon_09_v3.png',
    handV3Image: '/weapons/weapon_09_hand_v3.png',
    spiritImage: '/spirits/spirit_09.png',
  },
  {
    id: 10,
    signatureOwnerId: 10,
    signatureOwnerName: 'Kawasemi Aoi',
    name: 'ซึสึเมะบาจิ อาโออิ',
    evolvedName: 'บังไค • จาคุโฮ วายุคราม',
    stage3Name: 'ปลดปล่อยวิญญาณ • หมาป่าเหมันต์วายุคราม',
    spiritName: 'หมาป่าเหมันต์สีคราม',
    bonusAtk: 112,
    rarity: 'Epic',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'มหากาพย์',
    dual: false,
    gripX: 0.835,
    gripY: 0.706,
    gripX3: 0.631,
    gripY3: 0.618,
    effectColor: '#38bdf8',
    effectName: 'ออร่าวายุครามเยือกแข็ง',
    skillName: 'เหล็กไนสังหารสองจังหวะ',
    skillMultiplier: 2.5,
    stage3SkillMultiplier: 3.8,
    skillDesc: 'แทงทะลุด้วยแรงดันวิญญาณน้ำแข็งสีคราม ดาเมจ 250% (ระดับ 3: 380%)',
    image: '/weapons/weapon_10.png',
    evolvedImage: '/weapons/weapon_10_v2.png',
    stage3Image: '/weapons/weapon_10_v3.png',
    handV3Image: '/weapons/weapon_10_hand_v3.png',
    spiritImage: '/spirits/spirit_10.png',
  },

  // แถวล่าง: ดาบประจำตัว 5 จอมทัพหัวหน้าหน่วย ระดับ S (#11–#15)
  {
    id: 11,
    signatureOwnerId: 11,
    signatureOwnerName: 'Enkaku Genji',
    name: 'ซันกะ โนะ คุโรเอ็น',
    evolvedName: 'บังไค • จักรพรรดิเพลิงทมิฬ',
    stage3Name: 'ปลดปล่อยวิญญาณ • อสูรหมาป่าโซ่ทมิฬ',
    spiritName: 'อสูรหมาป่าโซ่พันธนาการ',
    bonusAtk: 175,
    rarity: 'SSR',
    size: 'ใหญ่',
    evolvedSize: 'ใหญ่พิเศษ',
    stage3Size: 'เทวะวิญญาณ',
    dual: false,
    gripX: 0.819,
    gripY: 0.863,
    gripX3: 0.687,
    gripY3: 0.745,
    effectColor: '#a855f7',
    effectName: 'ออร่าเพลิงม่วงบรรพกาล',
    skillName: 'ซันกะโนะทาจิ • ทลายโลกา',
    skillMultiplier: 2.8,
    stage3SkillMultiplier: 4.2,
    skillDesc: 'ฟาดเพลิงทมิฬระเบิดพื้นที่อย่างรุนแรง ดาเมจ 280% (ระดับ 3: 420%)',
    image: '/weapons/weapon_11.png',
    evolvedImage: '/weapons/weapon_11_v2.png',
    stage3Image: '/weapons/weapon_11_v3.png',
    handV3Image: '/weapons/weapon_11_hand_v3.png',
    spiritImage: '/spirits/spirit_11.png',
  },
  {
    id: 12,
    signatureOwnerId: 12,
    signatureOwnerName: 'Shirayuki Fubuki',
    name: 'ไดกุเร็น เฮียวริน',
    evolvedName: 'บังไค • ราชันย์ศิลาแสงทอง',
    stage3Name: 'ปลดปล่อยวิญญาณ • จอมทัพเกราะศิลาขาว',
    spiritName: 'จอมทัพเทวะศิลาขาว',
    bonusAtk: 195,
    rarity: 'SSR',
    size: 'ใหญ่',
    evolvedSize: 'ใหญ่พิเศษ',
    stage3Size: 'เทวะวิญญาณ',
    dual: false,
    gripX: 0.845,
    gripY: 0.829,
    gripX3: 0.682,
    gripY3: 0.689,
    effectColor: '#fb923c',
    effectName: 'ออร่าศิลาแสงตะวัน',
    skillName: 'พายุศิลาสะบั้นฟ้า',
    skillMultiplier: 2.8,
    stage3SkillMultiplier: 4.2,
    skillDesc: 'ดาบใหญ่เกราะศิลาฟาดคลื่นกระแทกวงกว้าง ดาเมจ 280% (ระดับ 3: 420%)',
    image: '/weapons/weapon_12.png',
    evolvedImage: '/weapons/weapon_12_v2.png',
    stage3Image: '/weapons/weapon_12_v3.png',
    handV3Image: '/weapons/weapon_12_hand_v3.png',
    spiritImage: '/spirits/spirit_12.png',
  },
  {
    id: 13,
    signatureOwnerId: 13,
    signatureOwnerName: 'Muramasa Murasaki',
    name: 'เซ็มบงซากุระ มุราซากิ',
    evolvedName: 'บังไค • เซ็มบง คาเงโยชิ',
    stage3Name: 'ปลดปล่อยวิญญาณ • จักรพรรดินีม่วงบรรพกาล',
    spiritName: 'จักรพรรดินีเพลิงม่วง',
    bonusAtk: 215,
    rarity: 'SSR',
    size: 'ใหญ่',
    evolvedSize: 'ใหญ่พิเศษ',
    stage3Size: 'เทวะวิญญาณ',
    dual: false,
    gripX: 0.856,
    gripY: 0.835,
    gripX3: 0.705,
    gripY3: 0.670,
    effectColor: '#d946ef',
    effectName: 'ออร่ากลีบซากุระม่วง',
    skillName: 'พายุหมื่นซากุระม่วง',
    skillMultiplier: 2.9,
    stage3SkillMultiplier: 4.3,
    skillDesc: 'แตกตัวเป็นคลื่นกลีบซากุระนับหมื่นฟันศัตรู ดาเมจ 290% (ระดับ 3: 430%)',
    image: '/weapons/weapon_13.png',
    evolvedImage: '/weapons/weapon_13_v2.png',
    stage3Image: '/weapons/weapon_13_v3.png',
    handV3Image: '/weapons/weapon_13_hand_v3.png',
    spiritImage: '/spirits/spirit_13.png',
  },
  {
    id: 14,
    signatureOwnerId: 14,
    signatureOwnerName: 'Ougon Midori',
    name: 'โคคุโจ เทนเก็น',
    evolvedName: 'บังไค • เกราะยักษ์พิฆาตสวรรค์',
    stage3Name: 'ปลดปล่อยวิญญาณ • มังกรโซ่เหล็กคราม',
    spiritName: 'มังกรโซ่เหล็กเทนเก็น',
    bonusAtk: 235,
    rarity: 'SSR',
    size: 'ใหญ่',
    evolvedSize: 'ใหญ่พิเศษ',
    stage3Size: 'เทวะวิญญาณ',
    dual: false,
    gripX: 0.861,
    gripY: 0.775,
    gripX3: 0.775,
    gripY3: 0.728,
    effectColor: '#67e8f9',
    effectName: 'ออร่าคลื่นเหล็กฟ้าคราม',
    skillName: 'ดาบยักษ์เทนเก็นสะเทือนปฐพี',
    skillMultiplier: 2.9,
    stage3SkillMultiplier: 4.3,
    skillDesc: 'ฟาดคมดาบยักษ์สร้างแรงสั่นสะเทือนรอบตัว ดาเมจ 290% (ระดับ 3: 430%)',
    image: '/weapons/weapon_14.png',
    evolvedImage: '/weapons/weapon_14_v2.png',
    stage3Image: '/weapons/weapon_14_v3.png',
    handV3Image: '/weapons/weapon_14_hand_v3.png',
    spiritImage: '/spirits/spirit_14.png',
  },
  {
    id: 15,
    signatureOwnerId: 15,
    signatureOwnerName: 'Shinbatsu Homura',
    name: 'เก็ตสึงะ โฮมูระ',
    evolvedName: 'บังไค • เก็ตสึงะจันทราโลหิต',
    stage3Name: 'ปลดปล่อยวิญญาณ • โชกุนจันทราโลหิต',
    spiritName: 'โชกุนอสูรจันทราโลหิต',
    bonusAtk: 265,
    rarity: 'SSR',
    size: 'ใหญ่',
    evolvedSize: 'ใหญ่พิเศษ',
    stage3Size: 'เทวะวิญญาณ',
    dual: false,
    gripX: 0.854,
    gripY: 0.828,
    gripX3: 0.673,
    gripY3: 0.655,
    effectColor: '#f43f5e',
    effectName: 'ออร่าจันทราโลหิต',
    skillName: 'เก็ตสึงะเท็นโช จันทราสีเลือด',
    skillMultiplier: 3.1,
    stage3SkillMultiplier: 4.5,
    skillDesc: 'ปลดปล่อยคลื่นดาบจันทราสีเลือดทำลายล้างทุกสรรพสิ่ง ดาเมจ 310% (ระดับ 3: 450%)',
    image: '/weapons/weapon_15.png',
    evolvedImage: '/weapons/weapon_15_v2.png',
    stage3Image: '/weapons/weapon_15_v3.png',
    handV3Image: '/weapons/weapon_15_hand_v3.png',
    spiritImage: '/spirits/spirit_15.png',
  },
];

export const WEAPON_POOL = RAW_WEAPON_POOL.map((weapon) => ({
  ...weapon,
  signatureOwnerNameEn: weapon.signatureOwnerName,
  signatureOwnerName: getThaiCharacterName(weapon.signatureOwnerName),
}));

// น้ำหนักการสุ่มอาวุธเฉพาะประจำตัวฝ่ายอารันคาร์ (50 ชิ้น • ระดับ C – UR)
export const ARRANCAR_WEAPON_RARITY_WEIGHTS = [
  { rarity: 'C', weight: 38, baseAtk: 22, mult: 2.0, mult2: 2.9, color: 'text-emerald-300 border-emerald-400/70' },
  { rarity: 'B', weight: 26, baseAtk: 36, mult: 2.2, mult2: 3.2, color: 'text-sky-300 border-sky-400/70' },
  { rarity: 'A', weight: 18, baseAtk: 54, mult: 2.4, mult2: 3.5, color: 'text-purple-300 border-purple-400/70' },
  { rarity: 'S', weight: 10, baseAtk: 78, mult: 2.7, mult2: 3.9, color: 'text-amber-300 border-amber-400/80' },
  { rarity: 'SS', weight: 5, baseAtk: 110, mult: 3.0, mult2: 4.3, color: 'text-rose-300 border-rose-400/80' },
  { rarity: 'UR', weight: 3, baseAtk: 150, mult: 3.4, mult2: 4.8, color: 'text-fuchsia-300 border-fuchsia-400/90' },
];

const RAW_ARRANCAR_WEAPONS = [
  // Row 1 (#01–#10)
  [1, 'Vesper Caelum', 'UR', 'ดาบมูร์ซิเอลาโก', 'เรซูเรคซิออน • ลันซา เดล เรลัมปาโก', 'หอกอัสนีสีเขียวซีโร่', 'ออร่าจันทรามืดมรกต', '#10b981', 0.213, 0.788, 'กลาง', 'มหากาพย์'],
  [2, 'Shiro Vesper', 'SS', 'ดาบเอลาโด้ ซีโร่', 'เรซูเรคซิออน • มังกรเหมันต์เยือกแข็ง', 'ซีโร่น้ำแข็งนิรันดร์', 'ออร่าเกล็ดน้ำแข็งทมิฬ', '#38bdf8', 0.214, 0.775, 'กลาง', 'มหากาพย์'],
  [3, 'Gouka Hollow', 'S', 'ดาบเขี้ยวโกรเอ็น', 'เรซูเรคซิออน • อสูรคลั่งโลหิต', 'คมเขี้ยวผ่าอเวจี', 'ออร่าเพลิงโลหิตชาด', '#ef4444', 0.202, 0.776, 'ใหญ่', 'มหากาพย์'],
  [4, 'Gorgon Titan', 'A', 'ค้อนยักษ์อิรา อะซูล', 'เรซูเรคซิออน • มหายักษ์พิโรธ', 'ทุบปฐพีสะเทือนฮูเอโก', 'ออร่าคลื่นกระแทกส้ม', '#f97316', 0.197, 0.807, 'ใหญ่', 'มหากาพย์'],
  [5, 'Malakor Mantis', 'SS', 'โซ่ลูกตุ้มซานตา เทเรซา', 'เรซูเรคซิออน • หกแขนยมทูต', 'พายุโซ่เคียวฉีกวิญญาณ', 'ออร่าอัสนีอเมทิสต์', '#a855f7', 0.162, 0.794, 'กลาง', 'มหากาพย์'],
  [6, 'Lilith Vesper', 'B', 'เคียวลูน่า น็อคเทิร์น', 'เรซูเรคซิออน • จันทราดับสูญ', 'เกี่ยววิญญาณใต้แสงจันทร์', 'ออร่าจันทราสีม่วง', '#c084fc', 0.191, 0.803, 'กลาง', 'ใหญ่'],
  [7, 'Pantera Azul', 'UR', 'ตรีศูลพันเทรา', 'เรซูเรคซิออน • กรัง เรย์ เซโร่ พันเทรา', 'กรงเล็บเดสกาเรร่า', 'ออร่าสายฟ้าสีคราม', '#0ea5e9', 0.271, 0.795, 'ใหญ่', 'มหากาพย์'],
  [8, 'Aquila Marin', 'UR', 'โล่ผลึกติบูรอน', 'เรซูเรคซิออน • มหาสมุทรคลั่งทมิฬ', 'คาสกาดา คลื่นยักษ์สวรรค์', 'ออร่าวารีทองคำ', '#eab308', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],
  [9, 'Verda Sylph', 'B', 'หอกเฟรซ่า นีเวส', 'เรซูเรคซิออน • หอกน้ำแข็งนิรันดร์', 'แทงทะลวงเยือกแข็ง', 'ออร่าหิมะสีคราม', '#22d3ee', 0.272, 0.818, 'ยาว', 'มหากาพย์'],
  [10, 'Alchemist Rosa', 'SS', 'กรงเล็บฟอร์นิคารัส', 'เรซูเรคซิออน • ราชันย์บุปผาพิษ', 'พันธนาการพฤกษาชาด', 'ออร่าบุปผาพิษชมพู', '#ec4899', 0.42, 0.48, 'กลาง', 'มหากาพย์'],

  // Row 2 (#11–#20)
  [11, 'Kurogane Vesper', 'C', 'ลูกตุ้มโซ่คาเดนา', 'เรซูเรคซิออน • โซ่เหล็กอสูร', 'เหวี่ยงโซ่ทลายศิลา', 'ออร่าควันม่วงดำ', '#8b5cf6', 0.188, 0.781, 'กลาง', 'ใหญ่'],
  [12, 'Lobo Veil', 'S', 'หน้าไม้ลอส โลบอส', 'เรซูเรคซิออน • ห่ากระสุนวิญญาณ', 'ซีโร่ เมทราเยต้า', 'ออร่าหมาป่าสีคราม', '#6366f1', 0.178, 0.739, 'กลาง', 'ใหญ่'],
  [13, 'Centaur Nell', 'UR', 'ขวานมรกตกามูซ่า', 'เรซูเรคซิออน • ลันซาโดร์ เบร์เด', 'หอกอัศวินมรกตทะลวงฟ้า', 'ออร่ามรกตพิสุทธิ์', '#22c55e', 0.226, 0.809, 'ใหญ่', 'มหากาพย์'],
  [14, 'Ignis Cervus', 'B', 'ขวานเพลิงเอ็นคาห์นา', 'เรซูเรคซิออน • กวางเพลิงโลหิต', 'ขวานเพลิงผ่าสมรภูมิ', 'ออร่าอัคคีสีส้ม', '#fb923c', 0.282, 0.804, 'กลาง', 'ใหญ่'],
  [15, 'Glacius Fin', 'A', 'หอกผลึกปิซาร์', 'เรซูเรคซิออน • ก้ามปูผลึกน้ำแข็ง', 'คลื่นหอกพิซาร์ตัดสายน้ำ', 'ออร่าผลึกฟ้า', '#38bdf8', 0.251, 0.788, 'ยาว', 'มหากาพย์'],
  [16, 'Tesla Shade', 'A', 'ดาบมารเบร์เซร์กา', 'เรซูเรคซิออน • หมูป่าคลั่งอเวจี', 'คมดาบสายฟ้าสีม่วง', 'ออร่าแสงม่วงเข้ม', '#a855f7', 0.255, 0.793, 'กลาง', 'ใหญ่'],
  [17, 'Cirunox Violet', 'C', 'ค้อนโกโลนดรินา', 'เรซูเรคซิออน • นกนางแอ่นเหล็ก', 'ทุบกระแทกคลื่นสั่นสะเทือน', 'ออร่าม่วงทมิฬ', '#9333ea', 0.25, 0.815, 'ใหญ่', 'มหากาพย์'],
  [18, 'Arbola Skell', 'SS', 'เคียวโซ่อาร์โบลา', 'เรซูเรคซิออน • กองทัพหัวกะโหลก', 'เรียกสมุนกะโหลกพิฆาต', 'ออร่าขาวมรณะ', '#94a3b8', 0.286, 0.815, 'กลาง', 'มหากาพย์'],
  [19, 'Noir Fang', 'B', 'ดาบขนนกติเกร เอสตอค', 'เรซูเรคซิออน • เสือเขี้ยวดาบ', 'ฟาดขนนกเหล็กนับพัน', 'ออร่าเงินมืดมิด', '#cbd5e1', 0.305, 0.807, 'กลาง', 'ใหญ่'],
  [20, 'Bulla Drill', 'C', 'ปืนสว่านบูลลา กาญ่อน', 'เรซูเรคซิออน • ปืนใหญ่อเวจี', 'กระสุนสว่านทะลุเกราะ', 'ออร่าประกายเหล็ก', '#64748b', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],

  // Row 3 (#21–#30)
  [21, 'Crimson Espada', 'S', 'เคียวซานเกร เรอาล', 'เรซูเรคซิออน • จักรพรรดิเคียวโลหิต', 'สะบั้นวิญญาณสีเลือด', 'ออร่าโลหิตเดือด', '#ef4444', 0.176, 0.785, 'ใหญ่', 'มหากาพย์'],
  [22, 'Frost Archer', 'A', 'ธนูอาร์โก ยิเอโล', 'เรซูเรคซิออน • ฝนศรเหมันต์', 'ศรน้ำแข็งร้อยทิศ', 'ออร่าเหมันต์สีฟ้า', '#60a5fa', 0.276, 0.802, 'กลาง', 'ใหญ่'],
  [23, 'Kouga Drake', 'C', 'กระบองติเคเรตา', 'เรซูเรคซิออน • ปลอกแขนกิ้งก่าหิน', 'ฟาดกระบองหนามบดขยี้', 'ออร่าเกราะเหล็กดำ', '#64748b', 0.232, 0.8, 'ใหญ่', 'มหากาพย์'],
  [24, 'Aurelius Rose', 'B', 'หอกโรซา เบลังกา', 'เรซูเรคซิออน • ราชินีกุหลาบหนาม', 'แทงกุหลาบพิษทองคำ', 'ออร่าประกายทองคำ', '#facc15', 0.253, 0.804, 'ยาว', 'มหากาพย์'],
  [25, 'Pantera Zero', 'S', 'วงล้อทอร์เมนตา ริน', 'เรซูเรคซิออน • พายุวายุคราม', 'จักรหมุนวายุตัดมิติ', 'ออร่าวายุคราม', '#06b6d4', 0.45, 0.56, 'กลาง', 'ใหญ่'],
  [26, 'Oculus Thorn', 'A', 'แส้บรูเฮเรีย วิป', 'เรซูเรคซิออน • ดวงเนตรสะกดวิญญาณ', 'อามอร์ ฟาดสะกดเป้าหมาย', 'ออร่าหนามวิญญาณม่วง', '#9333ea', 0.249, 0.832, 'กลาง', 'มหากาพย์'],
  [27, 'Skull Breaker', 'SS', 'ขวานยักษ์อาโรกานเต', 'เรซูเรคซิออน • จักรพรรดิความเสื่อมสลาย', 'เรสปิรา สลายสรรพสิ่ง', 'ออร่ามรกตมรณะ', '#22c55e', 0.263, 0.801, 'ใหญ่', 'มหากาพย์'],
  [28, 'Emerald Reaper', 'A', 'เคียวเวเนโน แกวต', 'เรซูเรคซิออน • มัจจุราชมรกต', 'คลื่นพิษมรกตสับวิญญาณ', 'ออร่าพิษสีเขียวสด', '#10b981', 0.223, 0.779, 'ใหญ่', 'มหากาพย์'],
  [29, 'Vesper Claw', 'B', 'กรงเล็บโซมบรา การ์รา', 'เรซูเรคซิออน • เงาปีศาจรัตติกาล', 'ขย้ำห้าเล็บอเวจี', 'ออร่าเงาม่วงเข้ม', '#7c3aed', 0.269, 0.767, 'กลาง', 'ใหญ่'],
  [30, 'Solitario Lobo', 'SS', 'โซ่โคลมิโย่ มอร์ตัล', 'เรซูเรคซิออน • ฝูงหมาป่าวิญญาณ', 'ระเบิดหมาป่าซีโร่', 'ออร่าเปลวทองคำ', '#f59e0b', 0.309, 0.772, 'กลาง', 'มหากาพย์'],

  // Row 4 (#31–#40)
  [31, 'Amethyst Sickle', 'C', 'เคียวโซ่อะเมทิสต์', 'เรซูเรคซิออน • ผลึกมนตราม่วง', 'เหวี่ยงเคียวระเบิดผลึก', 'ออร่าอเมทิสต์สว่าง', '#a855f7', 0.219, 0.819, 'กลาง', 'ใหญ่'],
  [32, 'Tigre Horn', 'C', 'หอกคัวร์โน ลันซา', 'เรซูเรคซิออน • สัตว์ป่าเขี้ยวกะโหลก', 'พุ่งหอกกระดูกทะลวงแนว', 'ออร่าเขี้ยวอสูร', '#9ca3af', 0.244, 0.806, 'ยาว', 'มหากาพย์'],
  [33, 'Taurus Ice', 'B', 'กรงเล็บเอสกูโด ฮีเอโล', 'เรซูเรคซิออน • กระทิงน้ำแข็งขาว', 'คมเล็บเยือกแข็งสี่ทิศ', 'ออร่าน้ำแข็งฟ้าใส', '#38bdf8', 0.42, 0.48, 'กลาง', 'ใหญ่'],
  [34, 'Leona Fist', 'B', 'สนับมือเลโอน่า ฟิสต์', 'เรซูเรคซิออน • ราชสีห์ทองคำ', 'หมัดราชสีห์กระแทกฟ้า', 'ออร่าพลังเหล็กกล้า', '#818cf8', 0.42, 0.48, 'กลาง', 'ใหญ่'],
  [35, 'Octo Claw', 'A', 'กรงเล็บเทรปาโดรา', 'เรซูเรคซิออน • แปดหนวดอสูร', 'ขย้ำแปดกรงเล็บทะลวงเกราะ', 'ออร่าม่วงทมิฬ', '#c084fc', 0.42, 0.48, 'กลาง', 'ใหญ่'],
  [36, 'Frost Knight', 'A', 'ดาบใหญ่อัลมา อซูล', 'เรซูเรคซิออน • ดาบราชันย์น้ำแข็ง', 'ฟันคลื่นดาบน้ำแข็งยักษ์', 'ออร่าครามสุกสว่าง', '#3b82f6', 0.252, 0.775, 'ใหญ่', 'มหากาพย์'],
  [37, 'Serpent Crescent', 'B', 'เคียวอนาคอนดา', 'เรซูเรคซิออน • งูขาวพิฆาต', 'จันทร์เสี้ยวเงาอสรพิษ', 'ออร่าจันทราม่วงเข้ม', '#a855f7', 0.45, 0.58, 'กลาง', 'ใหญ่'],
  [38, 'Glotton Cannon', 'S', 'ปืนใหญ่โกลโตเนเรีย', 'เรซูเรคซิออน • กลืนกินวิญญาณหมื่นศพ', 'ยิงซีโร่กลืนกินวิญญาณ', 'ออร่ามรกตอเวจี', '#10b981', 0.268, 0.809, 'ใหญ่', 'มหากาพย์'],
  [39, 'Volcano Spiked', 'C', 'ลูกตุ้มโวลคานิกา', 'เรซูเรคซิออน • ภูเขาไฟระเบิด', 'ระเบิดลูกตุ้มเพลิงโลหิต', 'ออร่าเพลิงชาดเข้ม', '#ef4444', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],
  [40, 'Cierva Sun', 'S', 'ดาบซิเออร์วา ออโรรา', 'เรซูเรคซิออน • แสงสุริยันฮูเอโก', 'ดาบสุริยันแผดเผามิติ', 'ออร่าแสงทองสุกสกาว', '#facc15', 0.295, 0.79, 'กลาง', 'ใหญ่'],

  // Row 5 (#41–#50)
  [41, 'Sovereign Skell', 'S', 'กงจักรโกโรนา ดอร์ดา', 'เรซูเรคซิออน • มงกุฎแห่งความชรา', 'จักรทองคำพิพากษา', 'ออร่าสุริยันทองคำ', '#f59e0b', 0.45, 0.56, 'กลาง', 'ใหญ่'],
  [42, 'Obsidian Shade', 'C', 'ทวนนิกรุม สเปียร์', 'เรซูเรคซิออน • อัคคีอเวจี', 'แทงทวนโลหิตไร้เงา', 'ออร่าชาดเข้มข้น', '#dc2626', 0.207, 0.755, 'ยาว', 'มหากาพย์'],
  [43, 'Graneo Skull', 'C', 'ดาบกราเนโอ ซอร์ด', 'เรซูเรคซิออน • หัวกะโหลกอสูร', 'ฟันเขี้ยวกระดูกยักษ์', 'ออร่ากระดูกขาวทมิฬ', '#cbd5e1', 0.261, 0.769, 'กลาง', 'ใหญ่'],
  [44, 'Glacier Fang', 'B', 'ดาบโซ่กลาเซียร์ เชน', 'เรซูเรคซิออน • โซ่ธารน้ำแข็ง', 'ฟาดโซ่ผลึกเยือกแข็ง', 'ออร่าน้ำแข็งคราม', '#0ea5e9', 0.242, 0.791, 'กลาง', 'ใหญ่'],
  [45, 'Rosette Thorn', 'C', 'แส้มาร์ตินี วิป', 'เรซูเรคซิออน • กุหลาบหนามชาด', 'สะบัดแส้หนามคลั่ง', 'ออร่ากุหลาบชมพูเข้ม', '#ec4899', 0.212, 0.764, 'กลาง', 'ใหญ่'],
  [46, 'Extinguir Orb', 'A', 'ลูกประคำเอกซ์ติงกีร์', 'เรซูเรคซิออน • เจ้าชายผนึกเพลิง', 'ระเบิดลูกแก้ววิญญาณ', 'ออร่าลูกแก้วม่วง', '#8b5cf6', 0.278, 0.792, 'กลาง', 'ใหญ่'],
  [47, 'Ignis Aquila', 'A', 'ดาบใหญ่ฟูเอโก้ คลีฟเวอร์', 'เรซูเรคซิออน • คมดาบโซ่เพลิง', 'สับคลื่นดาบเพลิงอเวจี', 'ออร่าเปลวเพลิงส้ม', '#f97316', 0.212, 0.746, 'ใหญ่', 'มหากาพย์'],
  [48, 'Segunda Nova', 'S', 'วงแหวนเอสเตรยา ริน', 'เรซูเรคซิออน • เนบิวลาดาราจักร', 'วงแหวนดาราระเบิดซีโร่', 'ออร่าเนบิวลาม่วง', '#a855f7', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],
  [49, 'Nocturne Shadow', 'C', 'คทาโนเช เซ็ปเตอร์', 'เรซูเรคซิออน • จันทรามายา', 'ปล่อยคลื่นคทารัตติกาล', 'ออร่ารัตติกาลคราม', '#818cf8', 0.231, 0.782, 'ยาว', 'ใหญ่'],
  [50, 'Vesper Violet', 'C', 'โซ่เอล ลิมิเต ออร์บ', 'เรซูเรคซิออน • ราชินีผลึกอเมทิสต์', 'รัดตรึงด้วยโซ่ผลึกม่วง', 'ออร่าผลึกอเมทิสต์', '#c026d3', 0.45, 0.56, 'กลาง', 'ใหญ่'],
];

const ARRANCAR_WPN_TIER_BY_KEY = Object.fromEntries(ARRANCAR_WEAPON_RARITY_WEIGHTS.map((t) => [t.rarity, t]));

export const ARRANCAR_WEAPON_POOL = RAW_ARRANCAR_WEAPONS.map(
  ([ownerId, ownerName, rarity, name, evolvedName, skillName, effectName, effectColor, gripX, gripY, size, evolvedSize]) => {
    const pad = String(ownerId).padStart(2, '0');
    const tier = ARRANCAR_WPN_TIER_BY_KEY[rarity] || ARRANCAR_WEAPON_RARITY_WEIGHTS[0];
    const imgPath = `/arrancar_weapons/aweapon_${pad}.png`;
    return {
      id: 100 + ownerId,
      signatureOwnerFaction: 'arrancar',
      signatureOwnerId: ownerId,
      signatureOwnerNameEn: ownerName,
      signatureOwnerName: getThaiCharacterName(ownerName),
      handSide: 'right',
      name,
      evolvedName,
      stage3Name: `${evolvedName} • เซโร่ ออสคิวราส`,
      spiritName: `ออร่าฮอลโลว์ • ${getThaiCharacterName(ownerName)}`,
      bonusAtk: tier.baseAtk,
      rarity,
      size,
      evolvedSize,
      stage3Size: 'มหากาพย์',
      dual: false,
      gripX,
      gripY,
      gripX3: gripX,
      gripY3: gripY,
      effectColor,
      effectName,
      skillName,
      skillMultiplier: tier.mult,
      stage3SkillMultiplier: tier.mult2,
      skillDesc: `${skillName} — โจมตีวิญญาณฮูเอโกมุนโด้ ${Math.round(tier.mult * 100)}% (ปลดปล่อย ${Math.round(tier.mult2 * 100)}%)`,
      image: imgPath,
      evolvedImage: imgPath,
      stage3Image: imgPath,
      handV3Image: imgPath,
      spiritImage: null,
    };
  }
);

export const REAPER_WEAPON_POOL = REAPER_POOL.map((reaper) => {
  const pad = String(reaper.id).padStart(2, '0');
  const iconPad = String(((reaper.id - 1) % 15) + 1).padStart(2, '0');
  const isRankB = String(reaper.rarity || 'C').toUpperCase() === 'B';
  return {
    id: 200 + reaper.id,
    signatureOwnerFaction: 'reaper',
    signatureOwnerId: reaper.id,
    signatureOwnerNameEn: reaper.nameEn || reaper.name,
    signatureOwnerName: reaper.name,
    name: `ดาบประจำตัว ${reaper.name}`,
    evolvedName: `ชิไค • ${reaper.name}`,
    stage3Name: `ปลดปล่อยวิญญาณ • ${reaper.name}`,
    spiritName: `จิตวิญญาณดาบ • ${reaper.name}`,
    bonusAtk: isRankB ? 34 : 24,
    rarity: isRankB ? 'Rare' : 'Common',
    size: 'กลาง',
    evolvedSize: 'ใหญ่',
    stage3Size: 'ใหญ่',
    dual: false,
    effectColor: isRankB ? '#38bdf8' : '#a855f7',
    effectName: 'คมดาบวิญญาณประจำตัว',
    skillName: reaper.skillName || 'ฟันดาบวิญญาณ',
    skillMultiplier: isRankB ? 1.85 : 1.6,
    stage3SkillMultiplier: isRankB ? 2.4 : 2.1,
    skillDesc: `อาวุธประจำตัวเฉพาะของ ${reaper.name} (${reaper.squad || 'ยมทูต'})`,
    isReaperSignature: true,
    armedSpriteSrc: `/sprites/reaper_armed/reaper_${pad}.png`,
    image: `/weapons/weapon_${iconPad}.png`,
    evolvedImage: `/weapons/weapon_${iconPad}_v2.png`,
    stage3Image: `/weapons/weapon_${iconPad}_v3.png`,
    handV3Image: `/weapons/weapon_${iconPad}_hand_v3.png`,
    spiritImage: null,
  };
});

export const ALL_WEAPONS_MAP = Object.fromEntries(
  [...WEAPON_POOL, ...ARRANCAR_WEAPON_POOL, ...REAPER_WEAPON_POOL].map((item) => [item.id, item])
);

const ARRANCAR_CLAW_TOP_IDS = new Set([10, 29, 33, 35]);
const ARRANCAR_FIST_CENTER_IDS = new Set([34, 39]);
const ARRANCAR_HEAVY_DIAGONAL_IDS = new Set([4, 13, 17, 27, 36, 47]);
const ARRANCAR_COMPACT_DIAGONAL_IDS = new Set([12, 26, 38]);
const ARRANCAR_HANGING_CHAIN_MAP = {
  5: [0.40, 0.26, 0.48],
  11: [0.28, 0.24, 0.48],
  30: [0.72, 0.25, 0.48],
  45: [0.36, 0.25, 0.48],
  46: [0.46, 0.27, 0.48],
  50: [0.50, 0.16, 0.54],
};
const ARRANCAR_RIGHT_POLE_MAP = {
  7: [0.38, 0.65, 0.70],
  22: [0.38, 0.65, 0.70],
  37: [0.38, 0.65, 0.68],
};

// พิกัดหมัดซ้าย, หมัดขวา และสีผิวอ้างอิงจริงจากไฟล์สไปรท์ 135 ตัวละคร (Captain 15, Reaper 20, Arrancar R1/R2 100)
const CHAR_FIST_ANCHORS = {
  arrancar_01: [0.258, 0.749, 0.594, 0.758, '#d3ada7'],
  arrancar_01_r2: [0.319, 0.722, 0.623, 0.727, '#d9bfbf'],
  arrancar_02: [0.34, 0.753, 0.657, 0.764, '#caa39e'],
  arrancar_02_r2: [0.355, 0.726, 0.655, 0.731, '#cfbab9'],
  arrancar_03: [0.326, 0.765, 0.621, 0.768, '#c7a6a1'],
  arrancar_03_r2: [0.379, 0.715, 0.684, 0.728, '#decdcb'],
  arrancar_04: [0.289, 0.745, 0.639, 0.754, '#cca49f'],
  arrancar_04_r2: [0.406, 0.738, 0.599, 0.621, '#d6c4bd'],
  arrancar_05: [0.278, 0.746, 0.623, 0.753, '#cea9a6'],
  arrancar_05_r2: [0.362, 0.72, 0.689, 0.72, '#bfa8ad'],
  arrancar_06: [0.344, 0.762, 0.641, 0.767, '#d0aaa4'],
  arrancar_06_r2: [0.341, 0.733, 0.628, 0.73, '#cdb5b5'],
  arrancar_07: [0.341, 0.773, 0.638, 0.774, '#c7a49d'],
  arrancar_07_r2: [0.314, 0.719, 0.622, 0.726, '#c5b1b1'],
  arrancar_08: [0.316, 0.744, 0.658, 0.697, '#d0a390'],
  arrancar_08_r2: [0.263, 0.699, 0.669, 0.691, '#d7bd95'],
  arrancar_09: [0.319, 0.75, 0.644, 0.756, '#d7b3b0'],
  arrancar_09_r2: [0.346, 0.706, 0.608, 0.716, '#d7baba'],
  arrancar_10: [0.31, 0.761, 0.618, 0.762, '#cca09a'],
  arrancar_10_r2: [0.311, 0.731, 0.744, 0.629, '#ccb8bc'],
  arrancar_11: [0.285, 0.77, 0.63, 0.777, '#cba8a2'],
  arrancar_11_r2: [0.318, 0.743, 0.617, 0.746, '#d0bebc'],
  arrancar_12: [0.309, 0.77, 0.643, 0.782, '#c9a4a2'],
  arrancar_12_r2: [0.333, 0.739, 0.66, 0.741, '#d6c2be'],
  arrancar_13: [0.297, 0.775, 0.608, 0.783, '#c3a09c'],
  arrancar_13_r2: [0.373, 0.731, 0.689, 0.736, '#cbb9ba'],
  arrancar_14: [0.31, 0.76, 0.69, 0.66, '#e6d7d6'],
  arrancar_14_r2: [0.313, 0.689, 0.628, 0.69, '#d3bd98'],
  arrancar_15: [0.337, 0.778, 0.653, 0.781, '#c8a49c'],
  arrancar_15_r2: [0.352, 0.749, 0.66, 0.751, '#e0d1d0'],
  arrancar_16: [0.286, 0.769, 0.623, 0.772, '#c5a09a'],
  arrancar_16_r2: [0.337, 0.724, 0.663, 0.733, '#d3bebc'],
  arrancar_17: [0.273, 0.762, 0.669, 0.773, '#cbaaa6'],
  arrancar_17_r2: [0.27, 0.748, 0.655, 0.619, '#c39ba1'],
  arrancar_18: [0.297, 0.767, 0.641, 0.773, '#c3a5a2'],
  arrancar_18_r2: [0.285, 0.744, 0.578, 0.742, '#ccb8b4'],
  arrancar_19: [0.255, 0.761, 0.607, 0.772, '#c9a9a3'],
  arrancar_19_r2: [0.292, 0.745, 0.6, 0.753, '#cdb8b7'],
  arrancar_20: [0.311, 0.777, 0.638, 0.779, '#caaca4'],
  arrancar_20_r2: [0.343, 0.743, 0.645, 0.749, '#dbc8c4'],
  arrancar_21: [0.312, 0.784, 0.665, 0.782, '#c4a09f'],
  arrancar_21_r2: [0.328, 0.701, 0.637, 0.737, '#cdb5b7'],
  arrancar_22: [0.314, 0.773, 0.651, 0.783, '#ccb2ae'],
  arrancar_22_r2: [0.345, 0.718, 0.65, 0.74, '#d8c1c0'],
  arrancar_23: [0.322, 0.769, 0.669, 0.771, '#cbaca3'],
  arrancar_23_r2: [0.358, 0.71, 0.705, 0.711, '#c6b4b2'],
  arrancar_24: [0.267, 0.756, 0.659, 0.672, '#c69a76'],
  arrancar_24_r2: [0.334, 0.702, 0.693, 0.739, '#dcc49b'],
  arrancar_25: [0.325, 0.78, 0.685, 0.788, '#c8a9a5'],
  arrancar_25_r2: [0.378, 0.738, 0.698, 0.736, '#cab3b2'],
  arrancar_26: [0.287, 0.762, 0.661, 0.769, '#cfabaa'],
  arrancar_26_r2: [0.338, 0.74, 0.666, 0.734, '#d7c6c8'],
  arrancar_27: [0.273, 0.762, 0.64, 0.771, '#c9aaa5'],
  arrancar_27_r2: [0.245, 0.708, 0.611, 0.714, '#d0beb8'],
  arrancar_28: [0.301, 0.772, 0.641, 0.78, '#d2b8b6'],
  arrancar_28_r2: [0.405, 0.715, 0.64, 0.725, '#ebcbb9'],
  arrancar_29: [0.329, 0.781, 0.646, 0.781, '#cfafaa'],
  arrancar_29_r2: [0.34, 0.727, 0.646, 0.739, '#c8b5b2'],
  arrancar_30: [0.304, 0.778, 0.676, 0.667, '#c6a8a1'],
  arrancar_30_r2: [0.309, 0.68, 0.625, 0.736, '#d5c3ac'],
  arrancar_31: [0.322, 0.761, 0.674, 0.765, '#bd9e98'],
  arrancar_31_r2: [0.318, 0.737, 0.65, 0.744, '#c7b4b7'],
  arrancar_32: [0.298, 0.768, 0.655, 0.776, '#c7a3a1'],
  arrancar_32_r2: [0.324, 0.744, 0.676, 0.745, '#d4c1bf'],
  arrancar_33: [0.324, 0.769, 0.657, 0.776, '#c4a19c'],
  arrancar_33_r2: [0.385, 0.734, 0.64, 0.725, '#d1bdc6'],
  arrancar_34: [0.271, 0.755, 0.637, 0.764, '#c6a6a1'],
  arrancar_34_r2: [0.387, 0.742, 0.725, 0.749, '#ccb4b6'],
  arrancar_35: [0.384, 0.757, 0.77, 0.765, '#caa59f'],
  arrancar_35_r2: [0.365, 0.744, 0.695, 0.748, '#cab4b0'],
  arrancar_36: [0.311, 0.767, 0.65, 0.775, '#c2a4a0'],
  arrancar_36_r2: [0.315, 0.738, 0.642, 0.744, '#ceb4b6'],
  arrancar_37: [0.263, 0.766, 0.602, 0.768, '#c4a09a'],
  arrancar_37_r2: [0.306, 0.742, 0.632, 0.741, '#d0b2b0'],
  arrancar_38: [0.357, 0.763, 0.716, 0.774, '#c5a7a5'],
  arrancar_38_r2: [0.314, 0.75, 0.653, 0.75, '#d9c0c0'],
  arrancar_39: [0.333, 0.762, 0.66, 0.769, '#c8aeaa'],
  arrancar_39_r2: [0.303, 0.743, 0.616, 0.744, '#c3aba7'],
  arrancar_40: [0.243, 0.724, 0.645, 0.663, '#c69f74'],
  arrancar_40_r2: [0.328, 0.766, 0.721, 0.698, '#c9ad9d'],
  arrancar_41: [0.227, 0.749, 0.658, 0.763, '#dbbbb6'],
  arrancar_41_r2: [0.301, 0.706, 0.633, 0.712, '#d3c5c3'],
  arrancar_42: [0.298, 0.746, 0.704, 0.752, '#d2aaa6'],
  arrancar_42_r2: [0.291, 0.705, 0.631, 0.719, '#d4b7bd'],
  arrancar_43: [0.341, 0.74, 0.756, 0.757, '#d2abaa'],
  arrancar_43_r2: [0.367, 0.703, 0.66, 0.699, '#a4969a'],
  arrancar_44: [0.401, 0.754, 0.774, 0.761, '#d9b7b1'],
  arrancar_44_r2: [0.371, 0.715, 0.71, 0.716, '#d7bdc1'],
  arrancar_45: [0.323, 0.758, 0.667, 0.766, '#d5aea6'],
  arrancar_45_r2: [0.37, 0.716, 0.677, 0.714, '#d6bfc0'],
  arrancar_46: [0.3, 0.748, 0.677, 0.753, '#d3aba2'],
  arrancar_46_r2: [0.33, 0.723, 0.618, 0.727, '#d6bcc3'],
  arrancar_47: [0.262, 0.751, 0.712, 0.756, '#d2aeaa'],
  arrancar_47_r2: [0.273, 0.686, 0.633, 0.696, '#d1b8b8'],
  arrancar_48: [0.292, 0.748, 0.645, 0.755, '#d6b5af'],
  arrancar_48_r2: [0.289, 0.71, 0.608, 0.72, '#d3bbbe'],
  arrancar_49: [0.274, 0.749, 0.623, 0.753, '#cea197'],
  arrancar_49_r2: [0.27, 0.692, 0.612, 0.696, '#cab5b5'],
  arrancar_50: [0.319, 0.756, 0.661, 0.759, '#cfa6a2'],
  arrancar_50_r2: [0.329, 0.717, 0.621, 0.726, '#d5bcc0'],
  captain_01: [0.356, 0.675, 0.616, 0.678, '#e1b7ad'],
  captain_02: [0.309, 0.651, 0.601, 0.654, '#e0bbb5'],
  captain_03: [0.335, 0.675, 0.618, 0.673, '#e8b9b0'],
  captain_04: [0.338, 0.648, 0.631, 0.646, '#eabfb7'],
  captain_05: [0.354, 0.675, 0.636, 0.673, '#dfb8b1'],
  captain_06: [0.356, 0.661, 0.639, 0.656, '#e9bdb3'],
  captain_07: [0.35, 0.66, 0.643, 0.656, '#deaba8'],
  captain_08: [0.369, 0.679, 0.628, 0.681, '#e3c1bb'],
  captain_09: [0.336, 0.67, 0.644, 0.668, '#e5b9b1'],
  captain_10: [0.347, 0.681, 0.608, 0.687, '#e4b8b2'],
  captain_11: [0.359, 0.683, 0.629, 0.683, '#e9c9c0'],
  captain_12: [0.334, 0.673, 0.644, 0.671, '#e3b7af'],
  captain_13: [0.296, 0.662, 0.592, 0.658, '#f0cac1'],
  captain_14: [0.347, 0.682, 0.627, 0.676, '#e6b9b1'],
  captain_15: [0.303, 0.691, 0.585, 0.682, '#e9b7b1'],
  reaper_01: [0.329, 0.692, 0.677, 0.77, '#ccaca3'],
  reaper_02: [0.295, 0.689, 0.683, 0.774, '#cab0ac'],
  reaper_03: [0.326, 0.687, 0.654, 0.717, '#d4b4ae'],
  reaper_04: [0.306, 0.75, 0.696, 0.757, '#d59c93'],
  reaper_05: [0.323, 0.698, 0.694, 0.757, '#caafaf'],
  reaper_06: [0.298, 0.687, 0.648, 0.769, '#cdb6b2'],
  reaper_07: [0.241, 0.683, 0.599, 0.763, '#d1b3ae'],
  reaper_08: [0.355, 0.76, 0.613, 0.765, '#e9e3dd'],
  reaper_09: [0.355, 0.762, 0.685, 0.759, '#cf7bbd'],
  reaper_10: [0.357, 0.708, 0.709, 0.76, '#c7a7a5'],
  reaper_11: [0.357, 0.692, 0.628, 0.702, '#d2aba0'],
  reaper_12: [0.323, 0.702, 0.676, 0.758, '#c1a19d'],
  reaper_13: [0.307, 0.68, 0.695, 0.788, '#bf9a92'],
  reaper_14: [0.342, 0.69, 0.614, 0.604, '#caa79f'],
  reaper_15: [0.278, 0.716, 0.662, 0.752, '#cdaba7'],
  reaper_16: [0.335, 0.722, 0.705, 0.764, '#d1aa9c'],
  reaper_17: [0.26, 0.732, 0.72, 0.762, '#d6b3b8'],
  reaper_18: [0.291, 0.733, 0.641, 0.68, '#c6908a'],
  reaper_19: [0.335, 0.711, 0.671, 0.689, '#d0aeab'],
  reaper_20: [0.247, 0.643, 0.733, 0.673, '#cbafaf'],
};

function getUnitFistData(unit) {
  if (unit?.isModular) return [0.355, 0.678, 0.645, 0.678, '#f3c6ae'];
  const isR2 = unit?.faction === 'arrancar' && (unit?.releaseStage ?? 1) >= 2;
  const rawImg = isR2 && unit?.release2Image ? unit.release2Image : (unit?.effectiveImage || unit?.image);
  const match = rawImg?.match(/\/((?:captain|reaper|arrancar)_\d+(?:_r2)?)\.png$/i);
  let key = match ? match[1].toLowerCase() : null;
  if (key && isR2 && !key.endsWith('_r2') && CHAR_FIST_ANCHORS[`${key}_r2`]) {
    key = `${key}_r2`;
  }
  if (key && CHAR_FIST_ANCHORS[key]) {
    return CHAR_FIST_ANCHORS[key];
  }
  if (unit?.wideBody) return [0.30, 0.72, 0.67, 0.72, '#e1b7ad'];
  if (unit?.faction === 'arrancar') return [0.31, 0.755, 0.64, 0.76, '#d3ada7'];
  if (unit?.faction === 'reaper') return [0.325, 0.70, 0.66, 0.74, '#cfaea6'];
  return [0.345, 0.672, 0.625, 0.672, '#e3b9b0'];
}

// คำนวณตำแหน่งและขนาดการถืออาวุธอารันคาร์ให้จับตรงมือจริงของแต่ละตัวละคร (รองรับทั้งร่าง 1 และร่าง 2)
export function getArrancarHoldPose(ownerId, unit, stage = 1, tpl = null) {
  const [lx, ly, rx, ry, fistColor] = getUnitFistData(unit);
  const stageScale = stage >= 2 ? 1.04 : 1.0;

  // 1. วงแหวนพลังล้อมรอบตัว (อยู่ด้านหลัง/รอบตัวละคร)
  if (ownerId === 25) {
    return { fistX: 0.5, fistY: 0.60, gripX: 0.5, gripY: 0.5, scale: 0.90 * stageScale, behindChar: true, swingDir: 1, fistColor };
  }
  if (ownerId === 48) {
    return { fistX: 0.5, fistY: 0.63, gripX: 0.5, gripY: 0.5, scale: 0.90 * stageScale, behindChar: true, swingDir: 1, fistColor };
  }

  // 2. โล่น้ำแข็ง (#08) และปืนเจาะติดแขน (#20)
  if (ownerId === 8) {
    return { fistX: rx, fistY: ry, gripX: 0.48, gripY: 0.5, scale: 0.52 * stageScale, rotateDeg: 0, behindChar: false, swingDir: 1, fistColor };
  }
  if (ownerId === 20) {
    return { fistX: rx, fistY: ry, gripX: 0.48, gripY: 0.48, scale: 0.50 * stageScale, rotateDeg: 0, behindChar: false, swingDir: 1, fistColor };
  }

  // 3. กรงเล็บ (#10, #29, #33, #35) และสนับมือ/ลูกตุ้มมือ (#34, #39)
  if (ARRANCAR_CLAW_TOP_IDS.has(ownerId)) {
    return { fistX: rx, fistY: ry, gripX: 0.52, gripY: 0.34, scale: 0.44 * stageScale, rotateDeg: 0, behindChar: false, swingDir: 1, fistColor };
  }
  if (ARRANCAR_FIST_CENTER_IDS.has(ownerId)) {
    return { fistX: rx, fistY: ry, gripX: 0.48, gripY: 0.48, scale: 0.42 * stageScale, rotateDeg: 0, behindChar: false, swingDir: 1, fistColor };
  }

  // 4. กงจักรสุริยันถือมือซ้าย (#41)
  if (ownerId === 41) {
    return { fistX: lx, fistY: ly, gripX: 0.5, gripY: 0.52, scale: 0.52 * stageScale, rotateDeg: 0, behindChar: false, swingDir: -1, fistColor };
  }

  // 5. โซ่ลูกตุ้ม แส้ และลูกประคำที่ห้อยลงข้างมือขวา (#05, #11, #30, #45, #46, #50)
  if (ARRANCAR_HANGING_CHAIN_MAP[ownerId]) {
    const [gx, gy, sc] = ARRANCAR_HANGING_CHAIN_MAP[ownerId];
    return { fistX: rx, fistY: ry, gripX: gx, gripY: gy, scale: sc * stageScale, rotateDeg: 0, behindChar: false, swingDir: 1, fistColor };
  }

  // 6. ตรีศูล ธนู เคียวข้างลำตัวฝั่งขวา (#07, #22, #37)
  if (ARRANCAR_RIGHT_POLE_MAP[ownerId]) {
    const [gx, gy, sc] = ARRANCAR_RIGHT_POLE_MAP[ownerId];
    return { fistX: rx, fistY: ry, gripX: gx, gripY: gy, scale: sc * stageScale, rotateDeg: 0, behindChar: false, swingDir: 1, fistColor };
  }

  // 7. อาวุธแนวทแยง / ถือในมือขวาชี้เฉียงขึ้นด้านนอก (จับตรงด้ามของอาวุธแต่ละชิ้น + กำปั้นมือจริง)
  const rawGx = tpl?.gripX ?? 0.24;
  const rawGy = tpl?.gripY ?? 0.78;
  const gx = Math.min(0.36, rawGx + 0.028);
  const gy = Math.max(0.68, rawGy - 0.026);
  const sc = ARRANCAR_HEAVY_DIAGONAL_IDS.has(ownerId)
    ? 0.72
    : ARRANCAR_COMPACT_DIAGONAL_IDS.has(ownerId)
      ? 0.64
      : 0.68;

  return {
    fistX: rx,
    fistY: ry,
    rightFistX: lx,
    rightFistY: ly,
    gripX: gx,
    gripY: gy,
    scale: sc * stageScale,
    rotateDeg: ownerId === 27 ? 8 : -6,
    behindChar: false,
    swingDir: 1,
    fistColor,
  };
}

// คืนข้อมูลรูปอาวุธสำหรับไอคอน + รูปอาวุธที่ถือในมือ + พิกัด holdPose + จิตวิญญาณด้านหลัง
export function resolveWeaponDisplay(weapon, forceStage, unit = null) {
  const tpl = weapon ? ALL_WEAPONS_MAP[weapon.templateId ?? weapon.id] || weapon : null;
  const stage = forceStage ?? weapon?.stage ?? 1;
  const isArrancarWpn = (tpl?.signatureOwnerFaction || weapon?.signatureOwnerFaction) === 'arrancar';
  const padded = !isArrancarWpn && tpl?.id ? String(tpl.id).padStart(2, '0') : null;
  const fallbackSpirit = padded ? `/spirits/spirit_${padded}.png` : null;
  const fallbackHandV3 = padded ? `/weapons/weapon_${padded}_hand_v3.png` : null;

  const ownerId = tpl?.signatureOwnerId ?? weapon?.signatureOwnerId;
  const [unitFistX, unitFistY, unitRightFistX, unitRightFistY, fistColor] = getUnitFistData(unit);
  const wpnId = tpl?.id ?? weapon?.templateId ?? weapon?.id ?? 1;
  const isGreatSword = !isArrancarWpn && wpnId >= 11 && wpnId <= 15;
  const rawGripX = stage >= 3 ? (tpl?.gripX3 ?? 0.66) : (tpl?.gripX ?? 0.85);
  const rawGripY = stage >= 3 ? (tpl?.gripY3 ?? 0.64) : (tpl?.gripY ?? 0.71);
  // ขยับจุดจับให้แนบชิดโคนกั่นดาบพอดีกับฝ่ามือ และยกองศาใบดาบขึ้นไม่ให้ท้ายด้ามพาดลอยกลางลำตัว
  const snugGripX = stage >= 3
    ? (isGreatSword ? rawGripX - 0.03 : Math.max(0.50, rawGripX - 0.058))
    : (isGreatSword ? Math.max(0.68, rawGripX - 0.105) : Math.max(0.73, rawGripX - 0.095));
  const snugGripY = stage >= 3
    ? (isGreatSword ? rawGripY - 0.02 : Math.max(0.55, rawGripY - 0.032))
    : (isGreatSword ? Math.max(0.70, rawGripY - 0.085) : Math.max(0.62, rawGripY - 0.055));

  const holdPose = weapon?.isModularBlade
    ? {
        fistX: 0.355,
        fistY: 0.678,
        gripX: 0.355,
        gripY: 0.678,
        scale: 1.0,
        rotateDeg: 0,
        behindChar: false,
        swingDir: -1,
        fistColor,
      }
    : isArrancarWpn
      ? getArrancarHoldPose(ownerId, unit, stage, tpl)
      : {
          fistX: unitFistX,
          fistY: unitFistY,
          rightFistX: unitRightFistX,
          rightFistY: unitRightFistY,
          gripX: snugGripX,
          gripY: snugGripY,
          scale: stage >= 3 ? 0.86 : stage >= 2 ? 0.68 : 0.62,
          rotateDeg: stage >= 3 ? (isGreatSword ? 3 : 10) : (isGreatSword ? 3 : 14),
          behindChar: false,
          swingDir: -1,
          fistColor,
        };

  if (stage >= 3) {
    return {
      stage: 3,
      name: tpl?.stage3Name || tpl?.evolvedName || weapon?.name,
      size: tpl?.stage3Size || tpl?.evolvedSize || weapon?.size,
      image: tpl?.stage3Image || tpl?.evolvedImage || tpl?.image,
      handImage: tpl?.handV3Image || fallbackHandV3 || tpl?.evolvedImage || tpl?.image,
      spiritImage: tpl?.spiritImage || fallbackSpirit,
      gripX: holdPose.gripX,
      gripY: holdPose.gripY,
      holdPose,
      isArrancarWeapon: isArrancarWpn,
    };
  }
  if (stage >= 2) {
    return {
      stage: 2,
      name: tpl?.evolvedName || weapon?.name,
      size: tpl?.evolvedSize || weapon?.size,
      image: tpl?.evolvedImage || tpl?.image,
      handImage: tpl?.evolvedImage || tpl?.image,
      spiritImage: null,
      gripX: holdPose.gripX,
      gripY: holdPose.gripY,
      holdPose,
      isArrancarWeapon: isArrancarWpn,
    };
  }
  return {
    stage: 1,
    name: tpl?.name || weapon?.name,
    size: tpl?.size || weapon?.size,
    image: tpl?.image || weapon?.image,
    handImage: tpl?.image || weapon?.image,
    spiritImage: null,
    gripX: holdPose.gripX,
    gripY: holdPose.gripY,
    holdPose,
    isArrancarWeapon: isArrancarWpn,
  };
}

// ตรวจสอบว่าตัวละครถืออาวุธประจำตัวตรงสายหรือไม่ (ยมทูต #01–#50, หัวหน้าหน่วย #01–#15, หรือ อารันคาร์ #01–#50)
export function isSignatureWeaponMatch(unit, weapon = unit?.equippedWeapon) {
  if (!unit || !weapon || !weapon.signatureOwnerId) return false;
  const tpl = ALL_WEAPONS_MAP[weapon.templateId ?? weapon.id] || weapon;
  const ownerFaction = tpl.signatureOwnerFaction || weapon.signatureOwnerFaction || 'captain';
  const unitFaction = unit.faction || (unit.isArrancar ? 'arrancar' : 'captain');
  const unitTplId = Number(unit.templateId ?? unit.id);
  return unitFaction === ownerFaction && unitTplId === Number(weapon.signatureOwnerId);
}

// ค้นหาอาวุธประจำตัวของตัวละครอัตโนมัติ (หัวหน้าหน่วย / ยมทูต / อารันคาร์) สำหรับฉากต่อสู้
const SIGNATURE_WEAPON_CACHE = new Map();
export function getSignatureWeaponForUnit(unit) {
  if (!unit || unit.isModular) return null;
  const imgMatch = String(unit.effectiveImage || unit.image || '').match(
    /(captain|reaper|arrancar)_(\d+)/i
  );
  const faction = (
    imgMatch?.[1] ||
    unit.faction ||
    (unit.isArrancar ? 'arrancar' : String(unit.id || '').includes('captain') ? 'captain' : '')
  ).toLowerCase();
  const ownerId = Number(imgMatch?.[2] ?? unit.templateId ?? unit.id);
  if (!faction || !Number.isFinite(ownerId)) return null;

  const key = `${faction}_${ownerId}`;
  if (SIGNATURE_WEAPON_CACHE.has(key)) return SIGNATURE_WEAPON_CACHE.get(key);

  const pool =
    faction === 'reaper'
      ? REAPER_WEAPON_POOL
      : faction === 'arrancar'
        ? ARRANCAR_WEAPON_POOL
        : WEAPON_POOL;
  const found =
    pool.find(
      (w) =>
        (w.signatureOwnerFaction || 'captain') === faction &&
        Number(w.signatureOwnerId) === ownerId
    ) || null;
  const weapon = found
    ? { ...found, templateId: found.id, instanceId: `w_auto_${found.id}`, stage: 1 }
    : null;
  SIGNATURE_WEAPON_CACHE.set(key, weapon);
  return weapon;
}

// ตัวละครทุกตัวถือได้เฉพาะอาวุธประจำตัวของตัวเองเท่านั้น
export function canUnitEquipWeapon(unit, weapon = null) {
  if (!unit) return false;
  if (!weapon) return true;
  if (unit.isModular) return true;
  return isSignatureWeaponMatch(unit, weapon);
}

// โบนัส ATK พิเศษ (+30% หรือ +50% ในระดับ 3 / เซกุนด้า เอตาป้า) เมื่อสวมใส่อาวุธประจำตัว
export function getSignatureBonusAtk(unit, weapon = unit?.equippedWeapon) {
  if (!isSignatureWeaponMatch(unit, weapon)) return 0;
  const isHighRelease = (weapon?.stage ?? 1) >= 3 || (unit?.releaseStage ?? 1) >= 2;
  const ratio = isHighRelease ? 0.5 : 0.3;
  return Math.max(15, Math.round((weapon.bonusAtk || 0) * ratio));
}
