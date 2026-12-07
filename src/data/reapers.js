// ข้อมูลเหล่ายมทูต (Soul Reapers) ทั้ง 50 ตัว — แบ่งเป็น ระดับ C (30 ตัว) และ ระดับ B (20 ตัว)
export const REAPER_RARITIES = [
  {
    rarity: 'C',
    label: 'ระดับ C',
    title: 'ยมทูตแนวหน้า',
    color: 'text-sky-300 border-sky-500/60',
    badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-500/50',
    baseAtk: 14,
    weight: 65,
  },
  {
    rarity: 'B',
    label: 'ระดับ B',
    title: 'นักรบลำดับสูง',
    color: 'text-emerald-300 border-emerald-400/70',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60',
    baseAtk: 26,
    weight: 35,
  },
];

export const REAPER_POOL = [
  // Row 1
  { id: 1, name: 'Kurosaki Jin', squad: 'หน่วยที่ 1', rarity: 'C', image: '/reapers/reaper_01.png' },
  { id: 2, name: 'Inoue Sora', squad: 'หน่วยที่ 4', rarity: 'B', image: '/reapers/reaper_02.png' },
  { id: 3, name: 'Hitsugaya Kori', squad: 'หน่วยที่ 10', rarity: 'B', image: '/reapers/reaper_03.png' },
  { id: 4, name: 'Kuchiki Aya', squad: 'หน่วยที่ 13', rarity: 'C', image: '/reapers/reaper_04.png' },
  { id: 5, name: 'Iba Murasaki', squad: 'หน่วยที่ 7', rarity: 'B', image: '/reapers/reaper_05.png' },
  { id: 6, name: 'Shihoin Natsuki', squad: 'หน่วยที่ 2', rarity: 'C', image: '/reapers/reaper_06.png' },
  { id: 7, name: 'Kurosaki Kaen', squad: 'หน่วยที่ 13', rarity: 'B', image: '/reapers/reaper_07.png' },
  { id: 8, name: 'Kotetsu Rin', squad: 'หน่วยที่ 6', rarity: 'C', image: '/reapers/reaper_08.png' },
  { id: 9, name: 'Kusajishi Sakura', squad: 'หน่วยที่ 11', rarity: 'C', image: '/reapers/reaper_09.png' },
  { id: 10, name: 'Ukitake Ren', squad: 'หน่วยที่ 13', rarity: 'C', image: '/reapers/reaper_10.png' },

  // Row 2
  { id: 11, name: 'HyoriHakugin', squad: 'หน่วยที่ 10', rarity: 'B', image: '/reapers/reaper_11.png' },
  { id: 12, name: 'Kurose Riku', squad: 'หน่วยที่ 3', rarity: 'C', image: '/reapers/reaper_12.png' },
  { id: 13, name: 'Abarai Guren', squad: 'หน่วยที่ 6', rarity: 'B', image: '/reapers/reaper_13.png' },
  { id: 14, name: 'Ise Makoto', squad: 'หน่วยที่ 8', rarity: 'C', image: '/reapers/reaper_14.png' },
  { id: 15, name: 'Sarugaki Koharu', squad: 'หน่วยที่ 12', rarity: 'B', image: '/reapers/reaper_15.png' },
  { id: 16, name: 'Madarame Kai', squad: 'หน่วยที่ 11', rarity: 'C', image: '/reapers/reaper_16.png' },
  { id: 17, name: 'Shirasaki Setsuna', squad: 'หน่วยที่ 13', rarity: 'B', image: '/reapers/reaper_17.png' },
  { id: 18, name: 'Shiba Ganju', squad: 'หน่วยที่ 5', rarity: 'C', image: '/reapers/reaper_18.png' },
  { id: 19, name: 'Urahara Midori', squad: 'หน่วยที่ 12', rarity: 'C', image: '/reapers/reaper_19.png' },
  { id: 20, name: 'Senbon Hana', squad: 'หน่วยที่ 6', rarity: 'B', image: '/reapers/reaper_20.png' },

  // Row 3
  { id: 21, name: 'Nekomiya Shiori', squad: 'หน่วยที่ 2', rarity: 'B', image: '/reapers/reaper_21.png' },
  { id: 22, name: 'Tsunokage Shiro', squad: 'หน่วยที่ 11', rarity: 'B', image: '/reapers/reaper_22.png' },
  { id: 23, name: 'Sado Tetsu', squad: 'หน่วยที่ 7', rarity: 'C', image: '/reapers/reaper_23.png' },
  { id: 24, name: 'Hinamori Sumire', squad: 'หน่วยที่ 5', rarity: 'C', image: '/reapers/reaper_24.png' },
  { id: 25, name: 'Kira Haruto', squad: 'หน่วยที่ 3', rarity: 'C', image: '/reapers/reaper_25.png' },
  { id: 26, name: 'Aoi Hyouga', squad: 'หน่วยที่ 10', rarity: 'B', image: '/reapers/reaper_26.png' },
  { id: 27, name: 'Soifon Akari', squad: 'หน่วยที่ 2', rarity: 'C', image: '/reapers/reaper_27.png' },
  { id: 28, name: 'Hisagi Midori', squad: 'หน่วยที่ 9', rarity: 'C', image: '/reapers/reaper_28.png' },
  { id: 29, name: 'Dokugan Hakumei', squad: 'หน่วยที่ 11', rarity: 'B', image: '/reapers/reaper_29.png' },
  { id: 30, name: 'Kurotsuchi Neo', squad: 'หน่วยที่ 12', rarity: 'C', image: '/reapers/reaper_30.png' },

  // Row 4
  { id: 31, name: 'Ougon Oni', squad: 'หน่วยที่ 11', rarity: 'B', image: '/reapers/reaper_31.png' },
  { id: 32, name: 'Komamura Taro', squad: 'หน่วยที่ 7', rarity: 'C', image: '/reapers/reaper_32.png' },
  { id: 33, name: 'Akagami Homura', squad: 'หน่วยที่ 6', rarity: 'B', image: '/reapers/reaper_33.png' },
  { id: 34, name: 'Fubuki Yuuto', squad: 'หน่วยที่ 10', rarity: 'C', image: '/reapers/reaper_34.png' },
  { id: 35, name: 'Omeda Ayame', squad: 'หน่วยที่ 2', rarity: 'C', image: '/reapers/reaper_35.png' },
  { id: 36, name: 'Sasakibe Kou', squad: 'หน่วยที่ 1', rarity: 'C', image: '/reapers/reaper_36.png' },
  { id: 37, name: 'Kitsune Yukime', squad: 'หน่วยที่ 4', rarity: 'B', image: '/reapers/reaper_37.png' },
  { id: 38, name: 'Kurogane Shura', squad: 'หน่วยที่ 11', rarity: 'B', image: '/reapers/reaper_38.png' },
  { id: 39, name: 'Yachiru Momo', squad: 'หน่วยที่ 4', rarity: 'C', image: '/reapers/reaper_39.png' },
  { id: 40, name: 'Tosen Yui', squad: 'หน่วยที่ 9', rarity: 'C', image: '/reapers/reaper_40.png' },

  // Row 5
  { id: 41, name: 'Hachigen Daigo', squad: 'หน่วยที่ 1', rarity: 'C', image: '/reapers/reaper_41.png' },
  { id: 42, name: 'Seiryuu Aina', squad: 'หน่วยที่ 8', rarity: 'B', image: '/reapers/reaper_42.png' },
  { id: 43, name: 'Matsumoto Kanon', squad: 'หน่วยที่ 10', rarity: 'C', image: '/reapers/reaper_43.png' },
  { id: 44, name: 'Nanao Shizuku', squad: 'หน่วยที่ 8', rarity: 'C', image: '/reapers/reaper_44.png' },
  { id: 45, name: 'Ginrei Kaito', squad: 'หน่วยที่ 12', rarity: 'B', image: '/reapers/reaper_45.png' },
  { id: 46, name: 'Wakaba Shin', squad: 'หน่วยที่ 4', rarity: 'C', image: '/reapers/reaper_46.png' },
  { id: 47, name: 'Kyoraku Rena', squad: 'หน่วยที่ 8', rarity: 'C', image: '/reapers/reaper_47.png' },
  { id: 48, name: 'Mikazuki Nagi', squad: 'หน่วยที่ 3', rarity: 'C', image: '/reapers/reaper_48.png' },
  { id: 49, name: 'Arisawa Kei', squad: 'หน่วยที่ 5', rarity: 'C', image: '/reapers/reaper_49.png' },
  { id: 50, name: 'Enma Ashura', squad: 'หน่วยที่ 1', rarity: 'B', image: '/reapers/reaper_50.png' },
];
