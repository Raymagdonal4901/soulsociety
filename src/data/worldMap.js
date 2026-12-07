// ข้อมูลแผนที่เกาะลอยฟ้าโซลโซไซตี้สำหรับภาพฉากหลัง /maps/soul_society_map.jpg
// แยกข้อมูลกริด พื้นที่เดินได้ (Walkable) จุดชน (Blocked) แม่น้ำ สะพาน และจุดเกิด/วาร์ปออกจากส่วนวาด Canvas

export const MAP_SIZE = 48;
export const TILE_W = 64;
export const TILE_H = 32;

// ค่าจัดวางภาพฉากหลัง /maps/soul_society_map.jpg (1024x571) ให้ตรงกับระบบกริด gridToIso แบบ 1:1
export const SOUL_MAP_OVERLAY = {
  image: '/maps/soul_society_map.jpg',
  width: 1427.3,
  height: 769.3,
  left: -727.6,
  top: 409.1,
};

// แปลงพิกัดกริด (gx, gy) -> พิกัดโลก Isometric บน Canvas
export function gridToIso(gx, gy) {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2),
  };
}

// แปลงพิกัดโลก Isometric (wx, wy) -> พิกัดกริด (gx, gy)
export function isoToGrid(wx, wy) {
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  return {
    gx: (wx / halfW + wy / halfH) / 2,
    gy: (wy / halfH - wx / halfW) / 2,
  };
}

// ขอบเขตกำแพงเมืองหลักเซเรเทย์ตรงกลางภาพ (18..30)
export const TOWN_BOUNDS = {
  minX: 18,
  maxX: 30,
  minY: 18,
  maxY: 30,
};

// จุดเกิดผู้เล่นและจุดวาร์ปเชื่อมโลก (โซลโซไซตี้ • โลกมนุษย์ • ฮูเอโกมุนโด้)
export const SPAWN_POINTS = {
  soulPlayer: { gx: 23.5, gy: 26.2 },
  senkaimon: { gx: 23.5, gy: 28.0, label: 'ประตูเซ็นไกมง (โลกมนุษย์)' },
  hellGate: { gx: 25.4, gy: 23.5, label: 'ประตูนรก (ไปฮูเอโกมุนโด้)' },
  humanPlayer: { gx: 23.0, gy: 23.6 },
  humanReturn: { gx: 23.0, gy: 22.0, label: 'ประตูกลับโซลโซไซตี้' },
  huecoPlayer: { gx: 23.5, gy: 27.6 },
  huecoReturn: { gx: 23.5, gy: 26.2, label: 'ประตูนรก (กลับโซลโซไซตี้)' },
};

export function isInTown(gx, gy) {
  return gx >= TOWN_BOUNDS.minX && gx <= TOWN_BOUNDS.maxX && gy >= TOWN_BOUNDS.minY && gy <= TOWN_BOUNDS.maxY;
}

// 5 จุดโต้ตอบอาคารหลักภายในเซเรเทย์ (พิกัดตรงกับอาคารจริงบนภาพ /maps/soul_society_map.jpg)
export const TOWN_BUILDINGS = [
  { id: 'tower', label: 'หอคอยขาวเซเรเทย์ (คลังสะสม)', action: 'codex', gx: 20.0, gy: 19.2, color: '#f59e0b', hitW: 44, hitH: 112, rx: 0.9, ry: 0.9 },
  { id: 'apothecary', label: 'หน่วย 4 พยาบาล & พักฟื้น', action: 'heal', gx: 19.8, gy: 21.8, color: '#10b981', hitW: 42, hitH: 68, rx: 0.9, ry: 0.85 },
  { id: 'guild', label: 'ที่ทำการหน่วย 1 (สุ่มตัวละคร)', action: 'roster', gx: 21.6, gy: 25.4, color: '#d97706', hitW: 48, hitH: 72, rx: 1.0, ry: 0.95 },
  { id: 'smith', label: 'เจดีย์หน่วย 12 & โรงตีดาบ', action: 'weapon', gx: 27.4, gy: 20.6, color: '#ea580c', hitW: 48, hitH: 96, rx: 1.1, ry: 1.1 },
  { id: 'maskshop', label: 'ลานฝึก & ศูนย์หน้ากากไวเซิร์ด', action: 'mask', gx: 26.6, gy: 26.8, color: '#8b5cf6', hitW: 44, hitH: 68, rx: 0.9, ry: 0.9 },
];

// สิ่งปลูกสร้างอื่นบนภาพที่ต้องบล็อกไม่ให้ตัวละครเดินทะลุ (ศาลา จุดสวนหิน กระท่อมหมู่บ้าน เต็นท์ และหน้าผาปากถ้ำ)
export const BLOCKED_STRUCTURES = [
  // อาคารเสริมและสระน้ำในเซเรเทย์
  { gx: 21.6, gy: 21.4, rx: 0.75, ry: 0.75, reason: 'building' },
  { gx: 23.6, gy: 22.8, rx: 0.75, ry: 0.75, reason: 'building' },
  { gx: 25.8, gy: 21.8, rx: 0.8, ry: 0.75, reason: 'building' },
  { gx: 25.6, gy: 28.4, rx: 1.1, ry: 0.8, reason: 'water' }, // สระน้ำสวนหินในเมือง
  { gx: 28.2, gy: 28.4, rx: 0.8, ry: 0.8, reason: 'building' },

  // กระท่อมและโรงตีเหล็กด้านล่างเมือง
  { gx: 22.6, gy: 31.0, rx: 0.8, ry: 0.8, reason: 'building' },
  { gx: 27.6, gy: 32.0, rx: 0.8, ry: 0.8, reason: 'building' },
  { gx: 29.6, gy: 32.2, rx: 0.8, ry: 0.8, reason: 'building' },
  { gx: 29.8, gy: 34.4, rx: 0.8, ry: 0.8, reason: 'building' },
  { gx: 31.6, gy: 34.8, rx: 0.8, ry: 0.8, reason: 'building' },

  // กระท่อมฝั่งเกษตรตะวันตก
  { gx: 14.0, gy: 32.4, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 15.2, gy: 31.6, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 16.4, gy: 30.8, rx: 0.85, ry: 0.85, reason: 'building' },

  // กระท่อมป่าเถ้า & ค่ายโจร & ปากถ้ำยอดเขา
  { gx: 13.0, gy: 20.0, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 19.6, gy: 13.4, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 22.2, gy: 12.6, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 18.6, gy: 9.8, rx: 1.4, ry: 0.9, reason: 'building' }, // หน้าผาถ้ำด้านบน

  // กระท่อมและเต็นท์ทะเลทรายฝั่งขวา
  { gx: 30.4, gy: 14.2, rx: 0.9, ry: 0.9, reason: 'building' },
  { gx: 32.4, gy: 15.2, rx: 0.8, ry: 0.8, reason: 'building' },
  { gx: 32.2, gy: 19.6, rx: 0.9, ry: 0.9, reason: 'building' },
  { gx: 34.2, gy: 18.8, rx: 0.9, ry: 0.9, reason: 'building' },
];

// จุดนำทางหน้าประตูเมือง 4 ทิศ (ตรงช่องถนนของภาพ)
export const TOWN_GATES = [
  { gx: 23.5, gy: 17.5 },
  { gx: 23.5, gy: 30.5 },
  { gx: 17.5, gy: 23.5 },
  { gx: 30.5, gy: 23.5 },
];

// 10 โซนมอนสเตอร์รอบเมือง (วางบนพื้นที่โล่งเดินได้ของภาพ /maps/soul_society_map.jpg)
export const WORLD_ZONES = [
  {
    stage: 1,
    name: 'หมู่บ้านลูคอนไกใต้',
    cx: 26.8,
    cy: 34.2,
    radius: 2.8,
    biome: 'forest',
    enemyKind: 'slime',
    enemyColor: '#4ade80',
    monsterLevels: [1, 3, 5],
    bossLevel: 7,
  },
  {
    stage: 2,
    name: 'ป่าเถ้ามรณะ',
    cx: 13.8,
    cy: 22.4,
    radius: 2.6,
    biome: 'graveyard',
    enemyKind: 'skeleton',
    enemyColor: '#cbd5e1',
    monsterLevels: [9, 12, 15],
    bossLevel: 18,
  },
  {
    stage: 3,
    name: 'หุบเขาหินร้าง',
    cx: 15.6,
    cy: 16.6,
    radius: 2.6,
    biome: 'ruins',
    enemyKind: 'ghost',
    enemyColor: '#818cf8',
    monsterLevels: [18, 21, 24],
    bossLevel: 27,
  },
  {
    stage: 4,
    name: 'ค่ายโจรภูเขาหิน',
    cx: 21.0,
    cy: 14.4,
    radius: 2.6,
    biome: 'ruins',
    enemyKind: 'knight',
    enemyColor: '#94a3b8',
    monsterLevels: [27, 30, 33],
    bossLevel: 36,
  },
  {
    stage: 5,
    name: 'ทุ่งนาริมน้ำตกตะวันตก',
    cx: 16.8,
    cy: 32.8,
    radius: 2.5,
    biome: 'swamp',
    enemyKind: 'mushroom',
    enemyColor: '#c084fc',
    monsterLevels: [37, 40, 43],
    bossLevel: 46,
  },
  {
    stage: 6,
    name: 'ทะเลทรายฮูเอโกตะวันออก',
    cx: 31.2,
    cy: 16.2,
    radius: 2.6,
    biome: 'desert',
    enemyKind: 'demon',
    enemyColor: '#fb923c',
    monsterLevels: [47, 50, 53],
    bossLevel: 56,
  },
  {
    stage: 7,
    name: 'ค่ายทะเลทรายริมผาน้ำตก',
    cx: 33.4,
    cy: 20.8,
    radius: 2.4,
    biome: 'desert',
    enemyKind: 'yeti',
    enemyColor: '#7dd3fc',
    monsterLevels: [57, 61, 65],
    bossLevel: 68,
  },
  {
    stage: 8,
    name: 'ทุ่งสะพานข้ามลำธาร',
    cx: 31.8,
    cy: 29.2,
    radius: 2.4,
    biome: 'forest',
    enemyKind: 'wraith',
    enemyColor: '#e879f9',
    monsterLevels: [68, 72, 76],
    bossLevel: 80,
  },
  {
    stage: 9,
    name: 'ป่ารัตติกาลด้านเหนือ',
    cx: 12.2,
    cy: 21.0,
    radius: 2.2,
    biome: 'shadow',
    enemyKind: 'oni',
    enemyColor: '#f87171',
    monsterLevels: [80, 84, 88],
    bossLevel: 92,
  },
  {
    stage: 10,
    name: 'ถ้ำราชาวิญญาณยอดเขา',
    cx: 18.8,
    cy: 11.4,
    radius: 2.0,
    biome: 'throne',
    enemyKind: 'reaper',
    enemyColor: '#facc15',
    monsterLevels: [92, 95, 98],
    bossLevel: 99,
  },
];

// แนวถนนหลักและทางเชื่อมหมู่บ้านในภาพ /maps/soul_society_map.jpg
export function isRoadTile(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  // ถนนกากบาทกลางเซเรเทย์ & ทางออกจาก 4 ประตูเมือง
  if ((ix === 23 || ix === 24) && iy >= 13 && iy <= 34) return true;
  if ((iy === 23 || iy === 24) && ix >= 14 && ix <= 34) return true;
  // ทางแยกขวาเข้าทะเลทรายและลงใต้ผ่านสะพาน
  if ((iy === 15 || iy === 16) && ix >= 24 && ix <= 32) return true;
  if ((ix === 32 || ix === 33) && iy >= 22 && iy <= 30) return true;
  // ทางแยกซ้ายไปป่าเถ้าและขึ้นเขา
  if ((ix === 14 || ix === 15) && iy >= 16 && iy <= 23) return true;
  if (iy === 16 && ix >= 15 && ix <= 23) return true;
  // ทางแยกไปทุ่งนาตะวันตกและสะพานน้ำตกซ้าย
  if ((iy === 32 || iy === 33) && ix >= 16 && ix <= 24) return true;
  return false;
}

// แนวกำแพงเมืองเซเรเทย์รอบขอบ 18..30 (เปิดช่องประตู 4 ทิศตรง 23..24)
export function isTownWall(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  const onTopOrBot = (iy === TOWN_BOUNDS.minY || iy === TOWN_BOUNDS.maxY) && ix >= TOWN_BOUNDS.minX && ix <= TOWN_BOUNDS.maxX;
  const onLeftOrRight = (ix === TOWN_BOUNDS.minX || ix === TOWN_BOUNDS.maxX) && iy >= TOWN_BOUNDS.minY && iy <= TOWN_BOUNDS.maxY;
  if (!onTopOrBot && !onLeftOrRight) return false;
  if (ix === 23 || ix === 24 || iy === 23 || iy === 24) return false;
  return true;
}

// สะพานไม้ข้ามลำธารในภาพ (เดินข้ามได้)
export function isBridgeTile(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  // สะพานฝั่งตะวันตก (ก่อนตกหน้าผาน้ำตกซ้าย)
  if ((ix === 18 || ix === 19) && (iy === 32 || iy === 33)) return true;
  // สะพานฝั่งใต้ (ข้ามลำธารหมู่บ้านลูคอนไกใต้)
  if ((ix === 31 || ix === 32 || ix === 33) && iy === 29) return true;
  // สะพานฝั่งทะเลทรายขวาบน
  if (ix === 35 && (iy === 15 || iy === 16)) return true;
  return false;
}

// ลำธารและหน้าผาน้ำตกในภาพ (บล็อกการเดิน ยกเว้นตรงสะพาน)
export function isStreamTile(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  // ลำธารฝั่งตะวันตกไหลลงน้ำตกซ้าย (บริเวณ gx - gy ≈ -14..-15)
  if (ix >= 15 && ix <= 20 && iy >= 29 && iy <= 35 && Math.abs(ix - iy - -14) <= 0.8) return true;
  // ลำธารฝั่งใต้
  if (iy === 29 && ix >= 29 && ix <= 34) return true;
  if (ix === 34 && iy >= 26 && iy <= 29) return true;
  // ลำธารฝั่งตะวันออกไหลลงน้ำตกขวา
  if (ix === 35 && iy >= 13 && iy <= 23) return true;
  if (ix === 36 && iy >= 19 && iy <= 23) return true;
  return false;
}

// ขอบเขตเกาะลอยฟ้าโซลโซไซตี้ตามรูปร่างเกาะจริงใน /maps/soul_society_map.jpg
export function isOnSoulIsland(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  if (ix < 10 || ix > 36 || iy < 10 || iy > 36) return false;
  // ตัดมุมท้องฟ้าบนซ้าย / บนขวา / ล่างซ้าย / ล่างขวาตามภาพ
  if (ix < 12 && iy < 18) return false;
  if (ix > 24 && iy < 13) return false;
  if (ix > 32 && iy < 14) return false;
  if (ix < 15 && iy > 34) return false;
  if (ix > 33 && iy > 30) return false;
  if (ix + iy < 28 || ix + iy > 65) return false;
  if (ix - iy > 18 || iy - ix > 21) return false;
  return true;
}

// คืนสถานะเดินได้/ชน พร้อมเหตุผลสำหรับใช้ทั้งระบบชนและโหมด Debug Grid
export function getTileCollisionInfo(gx, gy) {
  if (!isOnSoulIsland(gx, gy)) {
    return { walkable: false, reason: 'sky' };
  }
  if (isTownWall(gx, gy)) {
    return { walkable: false, reason: 'wall' };
  }
  if (isBridgeTile(gx, gy)) {
    return { walkable: true, reason: 'bridge' };
  }
  if (isStreamTile(gx, gy)) {
    return { walkable: false, reason: 'water' };
  }
  for (const b of TOWN_BUILDINGS) {
    if (Math.abs(gx - b.gx) < b.rx && Math.abs(gy - b.gy) < b.ry) {
      return { walkable: false, reason: 'building' };
    }
  }
  for (const s of BLOCKED_STRUCTURES) {
    if (Math.abs(gx - s.gx) < s.rx && Math.abs(gy - s.gy) < s.ry) {
      return { walkable: false, reason: s.reason };
    }
  }
  if (isRoadTile(gx, gy)) {
    return { walkable: true, reason: 'road' };
  }
  if (isInTown(gx, gy)) {
    return { walkable: true, reason: 'town' };
  }
  return { walkable: true, reason: 'land' };
}

// ตรวจสอบการชนสิ่งกีดขวาง (ขอบหน้าผาเกาะลอยฟ้า, กำแพง, อาคาร, แม่น้ำ/น้ำตก)
export function isBlockedTile(gx, gy) {
  return !getTileCollisionInfo(gx, gy).walkable;
}

export function isWalkableTile(gx, gy) {
  return getTileCollisionInfo(gx, gy).walkable;
}

// หาโซนปัจจุบันของตำแหน่ง (gx, gy)
export function getZoneAt(gx, gy) {
  if (isInTown(gx, gy)) return null;
  let best = null;
  let bestDist = Infinity;
  for (const z of WORLD_ZONES) {
    const d = Math.hypot(gx - z.cx, gy - z.cy);
    if (d <= z.radius + 1.5 && d < bestDist) {
      best = z;
      bestDist = d;
    }
  }
  return best;
}
