// ข้อมูลแผนที่โลกมนุษย์ (เมืองคาราคุระ) สำหรับภาพฉากหลัง /maps/human_world_map.jpg
// แยกข้อมูลกริด พื้นที่เดินได้ (Walkable) จุดชน (Blocked) ถนน สะพาน แม่น้ำ รถวิ่ง และมอนสเตอร์ 100 ตัวออกจากโค้ดวาด Canvas

export const HUMAN_MAP_OVERLAY = {
  image: '/maps/human_world_map.jpg',
  width: 1427.3,
  height: 769.3,
  left: -727.6,
  top: 409.1,
};

// จุดแลนด์มาร์กบนภาพเมืองคาราคุระ (สำหรับแสดงป้ายสถานที่สะอาดตาและบล็อกตัวอาคาร)
export const HUMAN_LANDMARKS = [
  { id: 'school', label: 'โรงเรียนมัธยมคาราคุระ', gx: 19.6, gy: 22.8, color: '#facc15', rx: 1.8, ry: 2.1 },
  { id: 'shrine', label: 'ศาลเจ้าโบราณ', gx: 19.8, gy: 11.4, color: '#f87171', rx: 1.5, ry: 1.3 },
  { id: 'konbini', label: 'ร้านสะดวกซื้อคาราคุระ', gx: 25.2, gy: 23.4, color: '#4ade80', rx: 1.1, ry: 0.95 },
  { id: 'west-apt', label: 'อาคารริมแม่น้ำคาราคุระ', gx: 21.3, gy: 27.6, color: '#38bdf8', rx: 1.1, ry: 1.1 },
];

// บล็อกอาคารและตึกบ้านพักอาศัยภายในย่านเมือง (ตรงกับตึกจริงบนภาพ /maps/human_world_map.jpg)
const HUMAN_BLOCKED_BLOCKS = [
  // สนามและตัวอาคารโรงเรียน + ตึกใกล้สะพาน
  { gx: 20.4, gy: 19.8, rx: 1.1, ry: 1.1, reason: 'schoolyard' }, // รั้วสนามบาส (ให้เดินรอบนอกได้)
  // ย่านร้านค้ากลางเมือง (ระหว่างถนน 23, 27 และ 16, 22, 28)
  { gx: 25.1, gy: 18.8, rx: 1.1, ry: 1.7, reason: 'building' },
  { gx: 25.1, gy: 25.2, rx: 1.1, ry: 1.8, reason: 'building' },
  { gx: 25.2, gy: 29.8, rx: 1.1, ry: 1.1, reason: 'building' },
  // ย่านบ้านเรือนแถวกลาง-ตะวันออก (ระหว่าง 27, 30, 33)
  { gx: 28.6, gy: 18.8, rx: 1.0, ry: 1.8, reason: 'building' },
  { gx: 28.6, gy: 25.0, rx: 1.0, ry: 1.8, reason: 'building' },
  { gx: 28.6, gy: 32.0, rx: 1.0, ry: 1.4, reason: 'building' },
  { gx: 31.6, gy: 18.8, rx: 1.0, ry: 1.8, reason: 'building' },
  { gx: 31.6, gy: 25.0, rx: 1.0, ry: 1.8, reason: 'building' },
  { gx: 31.6, gy: 30.8, rx: 1.0, ry: 1.7, reason: 'building' },
  // บ้านเรือนแนวบน-ขวา
  { gx: 25.5, gy: 14.4, rx: 1.8, ry: 0.9, reason: 'building' },
  { gx: 29.5, gy: 14.4, rx: 1.8, ry: 0.9, reason: 'building' },
  { gx: 33.4, gy: 15.2, rx: 1.1, ry: 0.9, reason: 'building' },
  { gx: 34.2, gy: 19.2, rx: 0.9, ry: 1.6, reason: 'building' },
  { gx: 34.2, gy: 24.5, rx: 0.9, ry: 1.6, reason: 'building' },
];

// สะพานข้ามแม่น้ำคาราคุระ (เดินข้ามได้ + รถวิ่งข้ามได้)
export function isHumanBridge(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  // สะพานคอนกรีตฝั่งตะวันตกข้ามแม่น้ำไปสวนฝั่งซ้าย
  if ((ix === 18 || ix === 19) && (iy === 32 || iy === 33)) return true;
  // ทางขึ้นบันไดหินสู่ศาลเจ้าด้านบน
  if ((ix === 20 || ix === 21) && (iy === 14 || iy === 15 || iy === 16)) return true;
  return false;
}

// ถนนลาดยางหลักและซอยในเมืองคาราคุระตามภาพ /maps/human_world_map.jpg
export function isHumanRoad(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  // ถนนสายหลัก (แนวตั้ง +gy)
  if (ix === 23 && iy >= 15 && iy <= 33) return true;
  if (ix === 27 && iy >= 16 && iy <= 29) return true;
  if (ix === 30 && iy >= 16 && iy <= 34) return true;
  if (ix === 33 && iy >= 16 && iy <= 28) return true;
  // ถนนตัดขวาง (แนวนอน +gx)
  if (iy === 16 && ix >= 21 && ix <= 33) return true;
  if (iy === 22 && ix >= 23 && ix <= 33) return true;
  if (iy === 28 && ix >= 23 && ix <= 33) return true;
  if (iy === 33 && ix >= 14 && ix <= 31) return true;
  // ลานหน้าศาลเจ้าและถนนปูหินเชื่อมสู่ถนนใหญ่
  if (ix >= 19 && ix <= 22 && iy >= 14 && iy <= 17) return true;
  return false;
}

// แม่น้ำ ลำธาร และน้ำตกขอบเกาะในภาพโลกมนุษย์ (บล็อก ยกเว้นตรงสะพาน)
export function isHumanRiver(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  if (isHumanBridge(ix, iy)) return false;
  // ลำธารฝั่งตะวันตกไหลลงหน้าผาน้ำตกซ้าย (15..20, 29..35) + แควแยกขึ้นเหนือ (17, 17..28)
  if (ix >= 15 && ix <= 20 && iy >= 28 && iy <= 35 && Math.abs(ix - iy - -14) <= 0.85) return true;
  if (ix === 17 && iy >= 17 && iy <= 28) return true;
  // สระน้ำสวนสาธารณะฝั่งใต้
  if (ix >= 26 && ix <= 28 && iy >= 30 && iy <= 32) return true;
  // แม่น้ำฝั่งตะวันออกไหลลงหน้าผาน้ำตกขวา
  if (ix === 35 && iy >= 12 && iy <= 24) return true;
  if (ix === 36 && iy >= 18 && iy <= 24) return true;
  return false;
}

// ขอบเขตเกาะลอยฟ้าโลกมนุษย์ตามภาพ /maps/human_world_map.jpg
export function isOnHumanIsland(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  if (ix < 10 || ix > 36 || iy < 10 || iy > 36) return false;
  if (ix < 12 && iy < 18) return false;
  if (ix > 24 && iy < 13) return false;
  if (ix > 32 && iy < 14) return false;
  if (ix < 15 && iy > 34) return false;
  if (ix > 33 && iy > 30) return false;
  if (ix + iy < 28 || ix + iy > 65) return false;
  if (ix - iy > 18 || iy - ix > 21) return false;
  return true;
}

// คืนสถานะเดินได้/ชนของแต่ละช่องบนแผนที่โลกมนุษย์ (ใช้ทั้งระบบชนและ Debug Grid)
export function getHumanTileCollisionInfo(gx, gy) {
  if (!isOnHumanIsland(gx, gy)) {
    return { walkable: false, reason: 'sky' };
  }
  if (isHumanBridge(gx, gy)) {
    return { walkable: true, reason: 'bridge' };
  }
  if (isHumanRiver(gx, gy)) {
    return { walkable: false, reason: 'water' };
  }
  for (const lm of HUMAN_LANDMARKS) {
    if (Math.abs(gx - lm.gx) < lm.rx && Math.abs(gy - lm.gy) < lm.ry) {
      return { walkable: false, reason: 'building' };
    }
  }
  for (const b of HUMAN_BLOCKED_BLOCKS) {
    if (Math.abs(gx - b.gx) < b.rx && Math.abs(gy - b.gy) < b.ry) {
      return { walkable: false, reason: b.reason };
    }
  }
  if (isHumanRoad(gx, gy)) {
    return { walkable: true, reason: 'road' };
  }
  return { walkable: true, reason: 'park' };
}

export function isHumanBlockedTile(gx, gy) {
  return !getHumanTileCollisionInfo(gx, gy).walkable;
}

// รถที่วิ่งบนถนนเมืองคาราคุระ (วิ่งตามแนวถนนจริงในภาพ)
export function createHumanCityCars() {
  const colors = ['#ef4444', '#facc15', '#38bdf8', '#f8fafc', '#22c55e', '#fb923c', '#a855f7'];
  const cars = [];
  const routes = [
    { horiz: false, lane: 23.0, min: 16.5, max: 32.5 },
    { horiz: false, lane: 27.0, min: 16.5, max: 28.5 },
    { horiz: false, lane: 30.0, min: 16.5, max: 33.5 },
    { horiz: true, lane: 16.0, min: 22.0, max: 32.5 },
    { horiz: true, lane: 22.0, min: 23.2, max: 32.5 },
    { horiz: true, lane: 28.0, min: 23.2, max: 32.5 },
    { horiz: true, lane: 33.0, min: 15.0, max: 30.5 },
  ];
  for (let i = 0; i < 14; i++) {
    const r = routes[i % routes.length];
    const dir = i % 2 === 0 ? 1 : -1;
    const span = r.max - r.min;
    const pos = r.min + ((i * 2.7) % span);
    cars.push({
      id: `car-${i}`,
      horiz: r.horiz,
      dir,
      lane: r.lane,
      min: r.min,
      max: r.max,
      gx: r.horiz ? pos : r.lane,
      gy: r.horiz ? r.lane : pos,
      speed: 2.2 + (i % 4) * 0.5,
      color: colors[i % colors.length],
      isBus: i % 5 === 0,
    });
  }
  return cars;
}

// รายชื่อบอสโลกมนุษย์ทั้ง 10 ตัว (กระจายตามย่านสำคัญบนภาพแผนที่โลกมนุษย์)
const HUMAN_BOSS_TEMPLATES = [
  { id: 1, name: 'อสูรเขากะโหลกแห่งป่าเหนือ', tier: 'Epic', lv: 55, image: '/monsters/boss_01.png', gx: 13.5, gy: 21.5 },
  { id: 2, name: 'ราชันย์มงกุฎม่วงแห่งศาลเจ้า', tier: 'Epic', lv: 62, image: '/monsters/boss_02.png', gx: 20.5, gy: 14.5 },
  { id: 3, name: 'ฮอลโลว์หนามอเวจีแห่งโรงเรียนคาราคุระ', tier: 'Epic', lv: 68, image: '/monsters/boss_03.png', gx: 22.8, gy: 20.5 },
  { id: 4, name: 'ยักษ์คลั่งศิลาแห่งสวนตะวันตก', tier: 'Epic', lv: 74, image: '/monsters/boss_04.png', gx: 15.2, gy: 32.2 },
  { id: 5, name: 'ยมทูตหน้ากากจิ้งจอกทมิฬ', tier: 'Epic', lv: 79, image: '/monsters/boss_05.png', gx: 25.5, gy: 34.5 },
  { id: 6, name: 'จอมอสูรหมาป่าเหมันต์', tier: 'SSR', lv: 84, image: '/monsters/boss_06.png', gx: 15.5, gy: 27.5 },
  { id: 7, name: 'ปีศาจปีกค้างคาวแยกกลางเมือง', tier: 'SSR', lv: 88, image: '/monsters/boss_07.png', gx: 27.0, gy: 22.0 },
  { id: 8, name: 'อสูรหนามโลหิตแห่งย่านตะวันออก', tier: 'SSR', lv: 92, image: '/monsters/boss_08.png', gx: 33.0, gy: 22.0 },
  { id: 9, name: 'นักบวชจอมลวงตาใต้สะพาน', tier: 'SSR', lv: 96, image: '/monsters/boss_09.png', gx: 22.0, gy: 33.0 },
  { id: 10, name: 'จักรพรรดิอสูรวาสโตลอร์เด้ (FINAL BOSS)', tier: 'SSR', lv: 99, image: '/monsters/boss_10.png', gx: 30.0, gy: 28.0 },
];

// มอนสเตอร์ 50 แบบ (90 ตัว) + บอส 10 ตัว กระจายบนพื้นที่เดินได้ทั่วเมืองคาราคุระ (รวม 100 ตัว)
export function createHumanCityMonsters() {
  const spots = [];
  for (let gy = 10; gy <= 36; gy++) {
    for (let gx = 10; gx <= 36; gx++) {
      if (isHumanBlockedTile(gx, gy)) continue;
      if (Math.hypot(gx - 23.0, gy - 22.5) < 2.1) continue; // เว้นลานประตูวาป
      spots.push({ gx, gy });
    }
  }

  const regularSpots = [];
  const step = spots.length / 90;
  for (let i = 0; i < 90; i++) {
    const idx = Math.min(spots.length - 1, Math.floor(i * step));
    regularSpots.push(spots[idx]);
  }

  const regulars = regularSpots.map((pos, i) => {
    const typeId = (i % 50) + 1;
    let tier = 'Common';
    let lv = 2 + (i % 20);
    let color = '#94a3b8';
    let dropChance = 0.16;
    let label = `อสูรฮอลโลว์ #${typeId}`;

    if (i >= 75) {
      tier = 'Epic';
      lv = 52 + (i - 75) * 2;
      color = '#c084fc';
      dropChance = 0.45;
      label = `อาจูคาส #${typeId}`;
    } else if (i >= 50) {
      tier = 'Rare';
      lv = 24 + (i - 50);
      color = '#38bdf8';
      dropChance = 0.28;
      label = `เมนอส #${typeId}`;
    }

    const power = Math.floor(11 * Math.pow(1.052, lv - 1));
    const rewardToken = tier === 'Epic' ? 55 : tier === 'Rare' ? 30 : 15;
    const rewardExp = tier === 'Epic' ? 110 : tier === 'Rare' ? 60 : 30;

    return {
      id: `human-m-${i + 1}`,
      stage: 11,
      tier,
      level: lv,
      isBoss: false,
      name: `${label} Lv.${lv}`,
      image: `/monsters/monster_${String(typeId).padStart(2, '0')}.png`,
      power,
      rewardToken,
      rewardExp,
      dropChance,
      maxHp: power * 3,
      hp: power * 3,
      gx: pos.gx,
      gy: pos.gy,
      homeGx: pos.gx,
      homeGy: pos.gy,
      kind: 'ghost',
      color,
      respawnAt: 0,
      hitFlash: 0,
      atkCooldown: 0,
    };
  });

  const bosses = HUMAN_BOSS_TEMPLATES.map((b) => {
    let bx = b.gx;
    let by = b.gy;
    if (isHumanBlockedTile(bx, by)) {
      const nearest = spots.reduce((best, s) =>
        Math.hypot(s.gx - b.gx, s.gy - b.gy) < Math.hypot(best.gx - b.gx, best.gy - b.gy) ? s : best
      );
      bx = nearest.gx;
      by = nearest.gy;
    }
    const power = Math.floor(18 * Math.pow(1.054, b.lv - 1));
    const rewardToken = b.tier === 'SSR' ? 150 : 85;
    const rewardExp = b.tier === 'SSR' ? 300 : 170;

    return {
      id: `human-boss-${b.id}`,
      stage: 11,
      tier: b.tier,
      level: b.lv,
      isBoss: true,
      name: `${b.name} Lv.${b.lv} (BOSS)`,
      image: b.image,
      power,
      rewardToken,
      rewardExp,
      dropChance: 1.0,
      maxHp: power * 4,
      hp: power * 4,
      gx: bx,
      gy: by,
      homeGx: bx,
      homeGy: by,
      kind: 'reaper',
      color: '#ef4444',
      respawnAt: 0,
      hitFlash: 0,
      atkCooldown: 0,
    };
  });

  return [...regulars, ...bosses];
}
