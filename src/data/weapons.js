// พูลดาบฟันวิญญาณประจำตัว 15 หัวหน้าหน่วย (ตรงคู่กับ CHARACTER_POOL #01–#15)
// ระดับ 1 (พื้นฐาน) -> ระดับ 2 (ปลดปล่อยเอฟเฟคธาตุ) -> ระดับ 3 (ดาบเปลวเพลิงปลดปล่อยวิญญาณ + จิตวิญญาณด้านหลังตัวละคร)
export const WEAPON_RARITY_WEIGHTS = [
  { rarity: 'Common', weight: 46, color: 'text-slate-300 border-slate-500' },
  { rarity: 'Rare', weight: 32, color: 'text-blue-400 border-blue-500' },
  { rarity: 'Epic', weight: 16, color: 'text-purple-400 border-purple-500' },
  { rarity: 'SSR', weight: 6, color: 'text-amber-400 border-amber-400' },
];

export const WEAPON_POOL = [
  // แถวบน: ดาบประจำตัว 10 หัวหน้าหน่วย ระดับ A (#01–#10)
  {
    id: 1,
    signatureOwnerId: 1,
    signatureOwnerName: 'Zaraki Raiden',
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
    signatureOwnerName: 'Unohana Shiori',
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
    signatureOwnerName: 'Abarai Akane',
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
    signatureOwnerName: 'Kuchiki Yami',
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
    signatureOwnerName: 'Hitsugaya Haku',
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
    signatureOwnerName: 'Aizen Sosuke',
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
    signatureOwnerName: 'Ichimaru Shion',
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
    signatureOwnerName: 'Kuchiki Kuro',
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
    signatureOwnerName: 'Kyoraku Dokugan',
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
    signatureOwnerName: 'Soifon Aoi',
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
    signatureOwnerName: 'Yamamoto Jin',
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
    signatureOwnerName: 'Shirasaki Fubuki',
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
    signatureOwnerName: 'Kuchiki Murasaki',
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
    signatureOwnerName: 'Komamura Midori',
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
    signatureOwnerName: 'Yoruichi Homura',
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

// น้ำหนักการสุ่มอาวุธเฉพาะประจำตัวฝ่ายอารันคาร์ (50 ชิ้น • ระดับ C – UR)
export const ARRANCAR_WEAPON_RARITY_WEIGHTS = [
  { rarity: 'C', weight: 38, baseAtk: 22, mult: 2.0, mult2: 2.9, color: 'text-sky-300 border-sky-500/60' },
  { rarity: 'B', weight: 26, baseAtk: 36, mult: 2.2, mult2: 3.2, color: 'text-emerald-300 border-emerald-400/70' },
  { rarity: 'A', weight: 18, baseAtk: 54, mult: 2.4, mult2: 3.5, color: 'text-purple-300 border-purple-400/70' },
  { rarity: 'S', weight: 10, baseAtk: 78, mult: 2.7, mult2: 3.9, color: 'text-amber-300 border-amber-400/80' },
  { rarity: 'SS', weight: 5, baseAtk: 110, mult: 3.0, mult2: 4.3, color: 'text-rose-300 border-rose-400/80' },
  { rarity: 'UR', weight: 3, baseAtk: 150, mult: 3.4, mult2: 4.8, color: 'text-fuchsia-300 border-fuchsia-400/90' },
];

const RAW_ARRANCAR_WEAPONS = [
  // Row 1 (#01–#10)
  [1, 'Ulquiorra Cifer', 'UR', 'ดาบมูร์ซิเอลาโก', 'เรซูเรคซิออน • ลันซา เดล เรลัมปาโก', 'หอกอัสนีสีเขียวซีโร่', 'ออร่าจันทรามืดมรกต', '#10b981', 0.213, 0.788, 'กลาง', 'มหากาพย์'],
  [2, 'Shiro Cifer', 'SS', 'ดาบเอลาโด้ ซีโร่', 'เรซูเรคซิออน • มังกรเหมันต์เยือกแข็ง', 'ซีโร่น้ำแข็งนิรันดร์', 'ออร่าเกล็ดน้ำแข็งทมิฬ', '#38bdf8', 0.214, 0.775, 'กลาง', 'มหากาพย์'],
  [3, 'Zaraki Hollow', 'S', 'ดาบเขี้ยวโกรเอ็น', 'เรซูเรคซิออน • อสูรคลั่งโลหิต', 'คมเขี้ยวผ่าอเวจี', 'ออร่าเพลิงโลหิตชาด', '#ef4444', 0.202, 0.776, 'ใหญ่', 'มหากาพย์'],
  [4, 'Yammy Llargo', 'A', 'ค้อนยักษ์อิรา อะซูล', 'เรซูเรคซิออน • มหายักษ์พิโรธ', 'ทุบปฐพีสะเทือนฮูเอโก', 'ออร่าคลื่นกระแทกส้ม', '#f97316', 0.197, 0.807, 'ใหญ่', 'มหากาพย์'],
  [5, 'Nnoitra Gilga', 'SS', 'โซ่ลูกตุ้มซานตา เทเรซา', 'เรซูเรคซิออน • หกแขนยมทูต', 'พายุโซ่เคียวฉีกวิญญาณ', 'ออร่าอัสนีอเมทิสต์', '#a855f7', 0.162, 0.794, 'กลาง', 'มหากาพย์'],
  [6, 'Lilith Vesper', 'B', 'เคียวลูน่า น็อคเทิร์น', 'เรซูเรคซิออน • จันทราดับสูญ', 'เกี่ยววิญญาณใต้แสงจันทร์', 'ออร่าจันทราสีม่วง', '#c084fc', 0.191, 0.803, 'กลาง', 'ใหญ่'],
  [7, 'Grimmjow Jaegerjaquez', 'UR', 'ตรีศูลพันเทรา', 'เรซูเรคซิออน • กรัง เรย์ เซโร่ พันเทรา', 'กรงเล็บเดสกาเรร่า', 'ออร่าสายฟ้าสีคราม', '#0ea5e9', 0.271, 0.795, 'ใหญ่', 'มหากาพย์'],
  [8, 'Tier Harribel', 'UR', 'โล่ผลึกติบูรอน', 'เรซูเรคซิออน • มหาสมุทรคลั่งทมิฬ', 'คาสกาดา คลื่นยักษ์สวรรค์', 'ออร่าวารีทองคำ', '#eab308', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],
  [9, 'Verda Cifer', 'B', 'หอกเฟรซ่า นีเวส', 'เรซูเรคซิออน • หอกน้ำแข็งนิรันดร์', 'แทงทะลวงเยือกแข็ง', 'ออร่าหิมะสีคราม', '#22d3ee', 0.272, 0.818, 'ยาว', 'มหากาพย์'],
  [10, 'Szayelaporro Granz', 'SS', 'กรงเล็บฟอร์นิคารัส', 'เรซูเรคซิออน • ราชันย์บุปผาพิษ', 'พันธนาการพฤกษาชาด', 'ออร่าบุปผาพิษชมพู', '#ec4899', 0.42, 0.48, 'กลาง', 'มหากาพย์'],

  // Row 2 (#11–#20)
  [11, 'Kurogane Vesper', 'C', 'ลูกตุ้มโซ่คาเดนา', 'เรซูเรคซิออน • โซ่เหล็กอสูร', 'เหวี่ยงโซ่ทลายศิลา', 'ออร่าควันม่วงดำ', '#8b5cf6', 0.188, 0.781, 'กลาง', 'ใหญ่'],
  [12, 'Stark Veil', 'S', 'หน้าไม้ลอส โลบอส', 'เรซูเรคซิออน • ห่ากระสุนวิญญาณ', 'ซีโร่ เมทราเยต้า', 'ออร่าหมาป่าสีคราม', '#6366f1', 0.178, 0.739, 'กลาง', 'ใหญ่'],
  [13, 'Nelliel Tu', 'UR', 'ขวานมรกตกามูซ่า', 'เรซูเรคซิออน • ลันซาโดร์ เบร์เด', 'หอกอัศวินมรกตทะลวงฟ้า', 'ออร่ามรกตพิสุทธิ์', '#22c55e', 0.226, 0.809, 'ใหญ่', 'มหากาพย์'],
  [14, 'Apache Flame', 'B', 'ขวานเพลิงเอ็นคาห์นา', 'เรซูเรคซิออน • กวางเพลิงโลหิต', 'ขวานเพลิงผ่าสมรภูมิ', 'ออร่าอัคคีสีส้ม', '#fb923c', 0.282, 0.804, 'กลาง', 'ใหญ่'],
  [15, 'Findorr Calius', 'A', 'หอกผลึกปิซาร์', 'เรซูเรคซิออน • ก้ามปูผลึกน้ำแข็ง', 'คลื่นหอกพิซาร์ตัดสายน้ำ', 'ออร่าผลึกฟ้า', '#38bdf8', 0.251, 0.788, 'ยาว', 'มหากาพย์'],
  [16, 'Tesla Shade', 'A', 'ดาบมารเบร์เซร์กา', 'เรซูเรคซิออน • หมูป่าคลั่งอเวจี', 'คมดาบสายฟ้าสีม่วง', 'ออร่าแสงม่วงเข้ม', '#a855f7', 0.255, 0.793, 'กลาง', 'ใหญ่'],
  [17, 'Cirucci Violet', 'C', 'ค้อนโกโลนดรินา', 'เรซูเรคซิออน • นกนางแอ่นเหล็ก', 'ทุบกระแทกคลื่นสั่นสะเทือน', 'ออร่าม่วงทมิฬ', '#9333ea', 0.25, 0.815, 'ใหญ่', 'มหากาพย์'],
  [18, 'Rudbornn Chelute', 'SS', 'เคียวโซ่อาร์โบลา', 'เรซูเรคซิออน • กองทัพหัวกะโหลก', 'เรียกสมุนกะโหลกพิฆาต', 'ออร่าขาวมรณะ', '#94a3b8', 0.286, 0.815, 'กลาง', 'มหากาพย์'],
  [19, 'Ggio Noir', 'B', 'ดาบขนนกติเกร เอสตอค', 'เรซูเรคซิออน • เสือเขี้ยวดาบ', 'ฟาดขนนกเหล็กนับพัน', 'ออร่าเงินมืดมิด', '#cbd5e1', 0.305, 0.807, 'กลาง', 'ใหญ่'],
  [20, 'Dondochakka Drill', 'C', 'ปืนสว่านบูลลา กาญ่อน', 'เรซูเรคซิออน • ปืนใหญ่อเวจี', 'กระสุนสว่านทะลุเกราะ', 'ออร่าประกายเหล็ก', '#64748b', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],

  // Row 3 (#21–#30)
  [21, 'Crimson Espada', 'S', 'เคียวซานเกร เรอาล', 'เรซูเรคซิออน • จักรพรรดิเคียวโลหิต', 'สะบั้นวิญญาณสีเลือด', 'ออร่าโลหิตเดือด', '#ef4444', 0.176, 0.785, 'ใหญ่', 'มหากาพย์'],
  [22, 'Frost Archer', 'A', 'ธนูอาร์โก ยิเอโล', 'เรซูเรคซิออน • ฝนศรเหมันต์', 'ศรน้ำแข็งร้อยทิศ', 'ออร่าเหมันต์สีฟ้า', '#60a5fa', 0.276, 0.802, 'กลาง', 'ใหญ่'],
  [23, 'Shawlong Koufang', 'C', 'กระบองติเคเรตา', 'เรซูเรคซิออน • ปลอกแขนกิ้งก่าหิน', 'ฟาดกระบองหนามบดขยี้', 'ออร่าเกราะเหล็กดำ', '#64748b', 0.232, 0.8, 'ใหญ่', 'มหากาพย์'],
  [24, 'Charlotte Gold', 'B', 'หอกโรซา เบลังกา', 'เรซูเรคซิออน • ราชินีกุหลาบหนาม', 'แทงกุหลาบพิษทองคำ', 'ออร่าประกายทองคำ', '#facc15', 0.253, 0.804, 'ยาว', 'มหากาพย์'],
  [25, 'Pantera Zero', 'S', 'วงล้อทอร์เมนตา ริน', 'เรซูเรคซิออน • พายุวายุคราม', 'จักรหมุนวายุตัดมิติ', 'ออร่าวายุคราม', '#06b6d4', 0.45, 0.56, 'กลาง', 'ใหญ่'],
  [26, 'Zommari Thorn', 'A', 'แส้บรูเฮเรีย วิป', 'เรซูเรคซิออน • ดวงเนตรสะกดวิญญาณ', 'อามอร์ ฟาดสะกดเป้าหมาย', 'ออร่าหนามวิญญาณม่วง', '#9333ea', 0.249, 0.832, 'กลาง', 'มหากาพย์'],
  [27, 'Skull Breaker', 'SS', 'ขวานยักษ์อาโรกานเต', 'เรซูเรคซิออน • จักรพรรดิความเสื่อมสลาย', 'เรสปิรา สลายสรรพสิ่ง', 'ออร่ามรกตมรณะ', '#22c55e', 0.263, 0.801, 'ใหญ่', 'มหากาพย์'],
  [28, 'Emerald Reaper', 'A', 'เคียวเวเนโน แกวต', 'เรซูเรคซิออน • มัจจุราชมรกต', 'คลื่นพิษมรกตสับวิญญาณ', 'ออร่าพิษสีเขียวสด', '#10b981', 0.223, 0.779, 'ใหญ่', 'มหากาพย์'],
  [29, 'Vesper Claw', 'B', 'กรงเล็บโซมบรา การ์รา', 'เรซูเรคซิออน • เงาปีศาจรัตติกาล', 'ขย้ำห้าเล็บอเวจี', 'ออร่าเงาม่วงเข้ม', '#7c3aed', 0.269, 0.767, 'กลาง', 'ใหญ่'],
  [30, 'Coyote Starrk', 'SS', 'โซ่โคลมิโย่ มอร์ตัล', 'เรซูเรคซิออน • ฝูงหมาป่าวิญญาณ', 'ระเบิดหมาป่าซีโร่', 'ออร่าเปลวทองคำ', '#f59e0b', 0.309, 0.772, 'กลาง', 'มหากาพย์'],

  // Row 4 (#31–#40)
  [31, 'Amethyst Sickle', 'C', 'เคียวโซ่อะเมทิสต์', 'เรซูเรคซิออน • ผลึกมนตราม่วง', 'เหวี่ยงเคียวระเบิดผลึก', 'ออร่าอเมทิสต์สว่าง', '#a855f7', 0.219, 0.819, 'กลาง', 'ใหญ่'],
  [32, 'Ggio Vega', 'C', 'หอกคัวร์โน ลันซา', 'เรซูเรคซิออน • สัตว์ป่าเขี้ยวกะโหลก', 'พุ่งหอกกระดูกทะลวงแนว', 'ออร่าเขี้ยวอสูร', '#9ca3af', 0.244, 0.806, 'ยาว', 'มหากาพย์'],
  [33, 'Yylfordt Ice', 'B', 'กรงเล็บเอสกูโด ฮีเอโล', 'เรซูเรคซิออน • กระทิงน้ำแข็งขาว', 'คมเล็บเยือกแข็งสี่ทิศ', 'ออร่าน้ำแข็งฟ้าใส', '#38bdf8', 0.42, 0.48, 'กลาง', 'ใหญ่'],
  [34, 'Mila Rose Fist', 'B', 'สนับมือเลโอน่า ฟิสต์', 'เรซูเรคซิออน • ราชสีห์ทองคำ', 'หมัดราชสีห์กระแทกฟ้า', 'ออร่าพลังเหล็กกล้า', '#818cf8', 0.42, 0.48, 'กลาง', 'ใหญ่'],
  [35, 'Luppi Claw', 'A', 'กรงเล็บเทรปาโดรา', 'เรซูเรคซิออน • แปดหนวดอสูร', 'ขย้ำแปดกรงเล็บทะลวงเกราะ', 'ออร่าม่วงทมิฬ', '#c084fc', 0.42, 0.48, 'กลาง', 'ใหญ่'],
  [36, 'Frost Knight', 'A', 'ดาบใหญ่อัลมา อซูล', 'เรซูเรคซิออน • ดาบราชันย์น้ำแข็ง', 'ฟันคลื่นดาบน้ำแข็งยักษ์', 'ออร่าครามสุกสว่าง', '#3b82f6', 0.252, 0.775, 'ใหญ่', 'มหากาพย์'],
  [37, 'Sung-Sun Crescent', 'B', 'เคียวอนาคอนดา', 'เรซูเรคซิออน • งูขาวพิฆาต', 'จันทร์เสี้ยวเงาอสรพิษ', 'ออร่าจันทราม่วงเข้ม', '#a855f7', 0.45, 0.58, 'กลาง', 'ใหญ่'],
  [38, 'Aaroniero Cannon', 'S', 'ปืนใหญ่โกลโตเนเรีย', 'เรซูเรคซิออน • กลืนกินวิญญาณหมื่นศพ', 'ยิงซีโร่กลืนกินวิญญาณ', 'ออร่ามรกตอเวจี', '#10b981', 0.268, 0.809, 'ใหญ่', 'มหากาพย์'],
  [39, 'Edrad Spiked', 'C', 'ลูกตุ้มโวลคานิกา', 'เรซูเรคซิออน • ภูเขาไฟระเบิด', 'ระเบิดลูกตุ้มเพลิงโลหิต', 'ออร่าเพลิงชาดเข้ม', '#ef4444', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],
  [40, 'Apache Sun', 'S', 'ดาบซิเออร์วา ออโรรา', 'เรซูเรคซิออน • แสงสุริยันฮูเอโก', 'ดาบสุริยันแผดเผามิติ', 'ออร่าแสงทองสุกสกาว', '#facc15', 0.295, 0.79, 'กลาง', 'ใหญ่'],

  // Row 5 (#41–#50)
  [41, 'Barragan Mask', 'S', 'กงจักรโกโรนา ดอร์ดา', 'เรซูเรคซิออน • มงกุฎแห่งความชรา', 'จักรทองคำพิพากษา', 'ออร่าสุริยันทองคำ', '#f59e0b', 0.45, 0.56, 'กลาง', 'ใหญ่'],
  [42, 'Obsidian Shade', 'C', 'ทวนนิกรุม สเปียร์', 'เรซูเรคซิออน • อัคคีอเวจี', 'แทงทวนโลหิตไร้เงา', 'ออร่าชาดเข้มข้น', '#dc2626', 0.207, 0.755, 'ยาว', 'มหากาพย์'],
  [43, 'Nakeem Skull', 'C', 'ดาบกราเนโอ ซอร์ด', 'เรซูเรคซิออน • หัวกะโหลกอสูร', 'ฟันเขี้ยวกระดูกยักษ์', 'ออร่ากระดูกขาวทมิฬ', '#cbd5e1', 0.261, 0.769, 'กลาง', 'ใหญ่'],
  [44, 'Aivirrne Ice', 'B', 'ดาบโซ่กลาเซียร์ เชน', 'เรซูเรคซิออน • โซ่ธารน้ำแข็ง', 'ฟาดโซ่ผลึกเยือกแข็ง', 'ออร่าน้ำแข็งคราม', '#0ea5e9', 0.242, 0.791, 'กลาง', 'ใหญ่'],
  [45, 'Menoly Thorn', 'C', 'แส้มาร์ตินี วิป', 'เรซูเรคซิออน • กุหลาบหนามชาด', 'สะบัดแส้หนามคลั่ง', 'ออร่ากุหลาบชมพูเข้ม', '#ec4899', 0.212, 0.764, 'กลาง', 'ใหญ่'],
  [46, 'Wonderweiss Orb', 'A', 'ลูกประคำเอกซ์ติงกีร์', 'เรซูเรคซิออน • เจ้าชายผนึกเพลิง', 'ระเบิดลูกแก้ววิญญาณ', 'ออร่าลูกแก้วม่วง', '#8b5cf6', 0.278, 0.792, 'กลาง', 'ใหญ่'],
  [47, 'Halibel Flame', 'A', 'ดาบใหญ่ฟูเอโก้ คลีฟเวอร์', 'เรซูเรคซิออน • คมดาบโซ่เพลิง', 'สับคลื่นดาบเพลิงอเวจี', 'ออร่าเปลวเพลิงส้ม', '#f97316', 0.212, 0.746, 'ใหญ่', 'มหากาพย์'],
  [48, 'Segunda Nova', 'S', 'วงแหวนเอสเตรยา ริน', 'เรซูเรคซิออน • เนบิวลาดาราจักร', 'วงแหวนดาราระเบิดซีโร่', 'ออร่าเนบิวลาม่วง', '#a855f7', 0.45, 0.56, 'ใหญ่', 'มหากาพย์'],
  [49, 'Aizen Shadow', 'C', 'คทาโนเช เซ็ปเตอร์', 'เรซูเรคซิออน • จันทรามายา', 'ปล่อยคลื่นคทารัตติกาล', 'ออร่ารัตติกาลคราม', '#818cf8', 0.231, 0.782, 'ยาว', 'ใหญ่'],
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
      signatureOwnerName: ownerName,
      handSide: 'right',
      name,
      evolvedName,
      stage3Name: `${evolvedName} • เซโร่ ออสคิวราส`,
      spiritName: `ออร่าฮอลโลว์ • ${ownerName}`,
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

export const ALL_WEAPONS_MAP = Object.fromEntries(
  [...WEAPON_POOL, ...ARRANCAR_WEAPON_POOL].map((item) => [item.id, item])
);

const ARRANCAR_CLAW_TOP_IDS = new Set([10, 29, 33, 35]);
const ARRANCAR_FIST_CENTER_IDS = new Set([34, 39]);
const ARRANCAR_HANGING_CHAIN_MAP = {
  5: [0.40, 0.26, 0.50],
  11: [0.28, 0.24, 0.50],
  30: [0.72, 0.25, 0.50],
  45: [0.36, 0.25, 0.50],
  46: [0.46, 0.27, 0.50],
  50: [0.50, 0.16, 0.56],
};
const ARRANCAR_RIGHT_POLE_MAP = {
  7: [0.66, 0.70, 0.38, 0.65, 0.72],
  22: [0.66, 0.70, 0.38, 0.65, 0.72],
  37: [0.66, 0.71, 0.38, 0.65, 0.70],
};

// คำนวณตำแหน่งและขนาดการถืออาวุธอารันคาร์ให้ตรงตามภาพตัวอย่าง 50 แบบเป๊ะ (รองรับทั้งร่าง 1 และร่าง 2)
export function getArrancarHoldPose(ownerId, unit, stage = 1) {
  const isR2 = unit?.faction === 'arrancar' && (unit?.releaseStage ?? 1) >= 2;
  const bodyShiftY = isR2 ? 0.038 : 0;
  const stageScale = stage >= 2 ? 1.05 : 1.0;
  const scaleAdj = (isR2 ? 0.90 : 1.0) * stageScale;

  // 1. วงแหวนพลังล้อมรอบตัว (อยู่ด้านหลัง/รอบตัวละคร)
  if (ownerId === 25) {
    return { fistX: 0.5, fistY: 0.60 + bodyShiftY, gripX: 0.5, gripY: 0.5, scale: 0.94 * scaleAdj, behindChar: true, swingDir: 1 };
  }
  if (ownerId === 48) {
    return { fistX: 0.5, fistY: 0.63 + bodyShiftY, gripX: 0.5, gripY: 0.5, scale: 0.94 * scaleAdj, behindChar: true, swingDir: 1 };
  }

  // 2. โล่น้ำแข็ง (#08) และปืนเจาะติดแขน (#20)
  if (ownerId === 8) {
    return { fistX: 0.63, fistY: 0.66 + bodyShiftY, gripX: 0.48, gripY: 0.5, scale: 0.56 * scaleAdj, behindChar: false, swingDir: 1 };
  }
  if (ownerId === 20) {
    return { fistX: 0.73, fistY: 0.73 + bodyShiftY, gripX: 0.48, gripY: 0.48, scale: 0.54 * scaleAdj, behindChar: false, swingDir: 1 };
  }

  // 3. กรงเล็บ (#10, #29, #33, #35) และสนับมือ/ลูกตุ้มมือ (#34, #39)
  if (ARRANCAR_CLAW_TOP_IDS.has(ownerId)) {
    return { fistX: 0.67, fistY: 0.72 + bodyShiftY, gripX: 0.52, gripY: 0.32, scale: 0.46 * scaleAdj, behindChar: false, swingDir: 1 };
  }
  if (ARRANCAR_FIST_CENTER_IDS.has(ownerId)) {
    return { fistX: 0.68, fistY: 0.73 + bodyShiftY, gripX: 0.48, gripY: 0.48, scale: 0.44 * scaleAdj, behindChar: false, swingDir: 1 };
  }

  // 4. กงจักรสุริยันถือมือซ้าย (#41)
  if (ownerId === 41) {
    return { fistX: 0.27, fistY: 0.71 + bodyShiftY, gripX: 0.5, gripY: 0.52, scale: 0.54 * scaleAdj, behindChar: false, swingDir: -1 };
  }

  // 5. โซ่ลูกตุ้ม แส้ และลูกประคำที่ห้อยลงข้างเอว-ขา (#05, #11, #30, #45, #46, #50)
  if (ARRANCAR_HANGING_CHAIN_MAP[ownerId]) {
    const [gx, gy, sc] = ARRANCAR_HANGING_CHAIN_MAP[ownerId];
    return { fistX: 0.64, fistY: 0.70 + bodyShiftY, gripX: gx, gripY: gy, scale: sc * scaleAdj, behindChar: false, swingDir: 1 };
  }

  // 6. ตรีศูล ธนู เคียวข้างลำตัวฝั่งขวา (#07, #22, #37)
  if (ARRANCAR_RIGHT_POLE_MAP[ownerId]) {
    const [fx, fy, gx, gy, sc] = ARRANCAR_RIGHT_POLE_MAP[ownerId];
    return { fistX: fx, fistY: fy + bodyShiftY, gripX: gx, gripY: gy, scale: sc * scaleAdj, behindChar: false, swingDir: 1 };
  }

  // 7. อาวุธพาดทแยงหน้าอก-เอว (ดาบ ขวาน ค้อน หอก เคียว ปืน หน้าไม้) + ปรับจุดย่อยเฉพาะชิ้น
  let fx = unit?.wideBody ? 0.35 : 0.37;
  let fy = 0.74 + bodyShiftY;
  let gx = 0.35;
  let gy = 0.66;
  let sc = 0.84;

  if (ownerId === 4) { fx = 0.39; }
  else if (ownerId === 6) { fx = 0.41; }
  else if (ownerId === 12) { fx = 0.40; fy += 0.06; sc = 0.70; }
  else if (ownerId === 13) { fx = 0.40; sc = 0.80; }
  else if (ownerId === 17) { fx = 0.40; fy += 0.05; sc = 0.78; }
  else if (ownerId === 18) { fx = 0.41; fy += 0.04; sc = 0.78; }
  else if (ownerId === 26) { fy += 0.04; sc = 0.74; }
  else if (ownerId === 27) { fx = 0.41; fy += 0.04; sc = 0.78; }
  else if (ownerId === 36) { fy += 0.04; sc = 0.80; }
  else if (ownerId === 38) { fx = 0.40; fy += 0.07; sc = 0.72; }
  else if (ownerId === 42) { fy += 0.02; }
  else if (ownerId === 43) { fy += 0.04; sc = 0.80; }

  return { fistX: fx, fistY: fy, gripX: gx, gripY: gy, scale: sc * scaleAdj, behindChar: false, swingDir: -1 };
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
  const holdPose = isArrancarWpn
    ? getArrancarHoldPose(ownerId, unit, stage)
    : {
        fistX: unit?.wideBody ? 0.29 : 0.355,
        fistY: 0.678,
        gripX: stage >= 3 ? (tpl?.gripX3 ?? 0.66) : (tpl?.gripX ?? 0.85),
        gripY: stage >= 3 ? (tpl?.gripY3 ?? 0.64) : (tpl?.gripY ?? 0.71),
        scale: stage >= 3 ? 1.05 : stage >= 2 ? 0.82 : 0.78,
        behindChar: false,
        swingDir: -1,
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

// ตรวจสอบว่าตัวละครถืออาวุธประจำตัวตรงสายหรือไม่ (หัวหน้าหน่วย #01–#15 หรือ อารันคาร์ #01–#50)
export function isSignatureWeaponMatch(unit, weapon = unit?.equippedWeapon) {
  if (!unit || !weapon || !weapon.signatureOwnerId) return false;
  const tpl = ALL_WEAPONS_MAP[weapon.templateId ?? weapon.id] || weapon;
  const ownerFaction = tpl.signatureOwnerFaction || weapon.signatureOwnerFaction || 'captain';
  return unit.faction === ownerFaction && unit.templateId === weapon.signatureOwnerId;
}

// โบนัส ATK พิเศษ (+30% หรือ +50% ในระดับ 3 / เซกุนด้า เอตาป้า) เมื่อสวมใส่อาวุธประจำตัว
export function getSignatureBonusAtk(unit, weapon = unit?.equippedWeapon) {
  if (!isSignatureWeaponMatch(unit, weapon)) return 0;
  const isHighRelease = (weapon?.stage ?? 1) >= 3 || (unit?.releaseStage ?? 1) >= 2;
  const ratio = isHighRelease ? 0.5 : 0.3;
  return Math.max(15, Math.round((weapon.bonusAtk || 0) * ratio));
}
