// ข้อมูลตัวละครหัวหน้าหน่วยทั้ง 15 ตัว — แถวบน ระดับ A (10 ตัว) และ แถวล่าง ระดับ S (5 ตัว)
export const CAPTAIN_RARITIES = [
  {
    rarity: 'A',
    label: 'ระดับ A',
    title: 'หัวหน้าหน่วยแนวหน้า',
    color: 'text-purple-300 border-purple-400/70',
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-400/60',
    baseAtk: 48,
    weight: 70,
  },
  {
    rarity: 'S',
    label: 'ระดับ S',
    title: 'จอมทัพหัวหน้าหน่วย',
    color: 'text-amber-300 border-amber-400/80',
    badgeBg: 'bg-amber-500/25 text-amber-300 border-amber-400/70',
    baseAtk: 85,
    weight: 30,
  },
];

export const CHARACTER_POOL = [
  // แถวบน: ระดับ A (10 ตัว)
  { id: 1, name: 'Zaraki Raiden', squad: 'หน่วยที่ 11', rarity: 'A', image: '/captains/captain_01.png' },
  { id: 2, name: 'Unohana Shiori', squad: 'หน่วยที่ 4', rarity: 'A', image: '/captains/captain_02.png' },
  { id: 3, name: 'Abarai Akane', squad: 'หน่วยที่ 6', rarity: 'A', image: '/captains/captain_03.png' },
  { id: 4, name: 'Kuchiki Yami', squad: 'หน่วยที่ 13', rarity: 'A', image: '/captains/captain_04.png' },
  { id: 5, name: 'Hitsugaya Haku', squad: 'หน่วยที่ 10', rarity: 'A', image: '/captains/captain_05.png' },
  { id: 6, name: 'Aizen Sosuke', squad: 'หน่วยที่ 5', rarity: 'A', image: '/captains/captain_06.png' },
  { id: 7, name: 'Ichimaru Shion', squad: 'หน่วยที่ 3', rarity: 'A', image: '/captains/captain_07.png' },
  { id: 8, name: 'Kuchiki Kuro', squad: 'หน่วยที่ 6', rarity: 'A', image: '/captains/captain_08.png' },
  { id: 9, name: 'Kyoraku Dokugan', squad: 'หน่วยที่ 8', rarity: 'A', image: '/captains/captain_09.png' },
  { id: 10, name: 'Soifon Aoi', squad: 'หน่วยที่ 2', rarity: 'A', image: '/captains/captain_10.png' },

  // แถวล่าง: ระดับ S (5 ตัว)
  { id: 11, name: 'Yamamoto Jin', squad: 'หัวหน้าใหญ่หน่วย 1', rarity: 'S', image: '/captains/captain_11.png' },
  { id: 12, name: 'Shirasaki Fubuki', squad: 'หน่วยที่ 10 (สูงสุด)', rarity: 'S', image: '/captains/captain_12.png' },
  { id: 13, name: 'Kuchiki Murasaki', squad: 'หน่วยที่ 6 (สูงสุด)', rarity: 'S', image: '/captains/captain_13.png' },
  { id: 14, name: 'Komamura Midori', squad: 'หน่วยที่ 7 (สูงสุด)', rarity: 'S', image: '/captains/captain_14.png' },
  { id: 15, name: 'Yoruichi Homura', squad: 'หน่วยที่ 2 (สูงสุด)', rarity: 'S', image: '/captains/captain_15.png' },
];
