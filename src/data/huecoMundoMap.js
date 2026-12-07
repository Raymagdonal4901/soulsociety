// ข้อมูลแผนที่ฮูเอโกมุนโด้ (ปราสาทลาสโนเชส) สำหรับภาพฉากหลัง /maps/hueco_mundo_map.jpg
// แยกข้อมูลกริด พื้นที่เดินได้ (Walkable) จุดชน (Blocked) ถนน ลำธารผลึก สะพาน และอสูร/เอสปาด้า 100 ตัวออกจากส่วนวาด Canvas

export const HUECO_MAP_OVERLAY = {
  image: '/maps/hueco_mundo_map.jpg',
  width: 1427.3,
  height: 769.3,
  left: -727.6,
  top: 409.1,
};

export const LAS_NOCHES_BOUNDS = {
  minX: 18,
  maxX: 30,
  minY: 18,
  maxY: 30,
};

// จุดแลนด์มาร์กบนภาพฮูเอโกมุนโด้ (ลาสโนเชส • โดมเอสปาด้า • หุบเขาผลึก • ถ้ำยอดเขา • ซากวิหาร)
export const HUECO_LANDMARKS = [
  { id: 'lasnoches', label: 'พระราชวังลาสโนเชส (Las Noches)', gx: 21.8, gy: 21.6, color: '#e879f9', rx: 2.3, ry: 2.3 },
  { id: 'espada-domes', label: 'โดมเอสปาด้าตะวันออก', gx: 27.2, gy: 20.6, color: '#a855f7', rx: 1.0, ry: 1.0 },
  { id: 'crystal-valley', label: 'หุบเขาผลึกควอตซ์', gx: 12.6, gy: 20.4, color: '#38bdf8', rx: 1.4, ry: 1.2 },
  { id: 'hollow-cave', label: 'ถ้ำราชาฮอลโลว์ยอดเขา', gx: 18.6, gy: 10.2, color: '#f43f5e', rx: 1.3, ry: 0.9 },
  { id: 'east-ruins', label: 'ซากวิหารร้างตะวันออก', gx: 30.8, gy: 14.4, color: '#cbd5e1', rx: 1.3, ry: 1.1 },
];

// สิ่งปลูกสร้าง โดม กระท่อม ผลึก และหินบนภาพที่ต้องบล็อกไม่ให้ตัวละครเดินทะลุ
const HUECO_BLOCKED_BLOCKS = [
  // โดมและสิ่งก่อสร้างรองภายในกำแพงลาสโนเชส
  { gx: 19.6, gy: 26.2, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 21.4, gy: 26.2, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 25.0, gy: 26.2, rx: 0.75, ry: 0.75, reason: 'building' },
  { gx: 27.6, gy: 28.4, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 28.2, gy: 25.6, rx: 0.8, ry: 0.8, reason: 'building' },
  { gx: 20.2, gy: 24.4, rx: 0.8, ry: 0.8, reason: 'building' },

  // หมู่บ้านและผลึกฝั่งตะวันตก-ใต้
  { gx: 14.4, gy: 33.4, rx: 0.95, ry: 0.85, reason: 'building' },
  { gx: 16.0, gy: 32.4, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 20.6, gy: 33.8, rx: 0.85, ry: 0.85, reason: 'crystal' },
  { gx: 26.4, gy: 33.2, rx: 0.95, ry: 0.9, reason: 'building' },
  { gx: 28.6, gy: 33.2, rx: 0.95, ry: 0.9, reason: 'building' },
  { gx: 30.0, gy: 35.0, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 31.8, gy: 33.2, rx: 0.85, ry: 0.85, reason: 'building' },

  // ซากโบราณและโดมทะเลทรายขาวฝั่งเหนือ-ขวา
  { gx: 20.8, gy: 12.2, rx: 1.1, ry: 0.95, reason: 'ruins' },
  { gx: 27.8, gy: 16.8, rx: 0.85, ry: 0.85, reason: 'building' },
  { gx: 29.6, gy: 18.6, rx: 0.8, ry: 0.8, reason: 'building' },
  { gx: 32.2, gy: 20.4, rx: 0.9, ry: 0.9, reason: 'building' },
  { gx: 34.4, gy: 19.6, rx: 0.9, ry: 0.85, reason: 'building' },
  { gx: 34.0, gy: 24.8, rx: 0.8, ry: 0.8, reason: 'crystal' },
];

// กำแพงปราสาทลาสโนเชส (18..30) เปิดช่องประตูทั้ง 4 ทิศ
export function isHuecoWall(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  const onTopOrBot =
    (iy === LAS_NOCHES_BOUNDS.minY || iy === LAS_NOCHES_BOUNDS.maxY) &&
    ix >= LAS_NOCHES_BOUNDS.minX &&
    ix <= LAS_NOCHES_BOUNDS.maxX;
  const onLeftOrRight =
    (ix === LAS_NOCHES_BOUNDS.minX || ix === LAS_NOCHES_BOUNDS.maxX) &&
    iy >= LAS_NOCHES_BOUNDS.minY &&
    iy <= LAS_NOCHES_BOUNDS.maxY;
  if (!onTopOrBot && !onLeftOrRight) return false;
  // ประตูใต้ (23..24, 30), ประตูขวา (30, 23..24), ประตูซ้าย (18, 20..21), ประตูเหนือ (24..25, 18)
  if (iy === LAS_NOCHES_BOUNDS.maxY && (ix === 23 || ix === 24)) return false;
  if (ix === LAS_NOCHES_BOUNDS.maxX && (iy === 23 || iy === 24)) return false;
  if (ix === LAS_NOCHES_BOUNDS.minX && (iy === 20 || iy === 21)) return false;
  if (iy === LAS_NOCHES_BOUNDS.minY && (ix === 24 || ix === 25)) return false;
  return true;
}

// สะพานข้ามร่องน้ำผลึกฝั่งตะวันตกและฝั่งใต้
export function isHuecoBridge(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  if ((ix === 18 || ix === 19) && (iy === 32 || iy === 33)) return true;
  if ((ix === 31 || ix === 32) && iy === 29) return true;
  return false;
}

// แนวถนนศิลาขาวรอบลาสโนเชสและทางเชื่อมสู่ทุกโซน
export function isHuecoRoad(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  if ((ix === 23 || ix === 24) && iy >= 25 && iy <= 35) return true;
  if ((iy === 23 || iy === 24) && ix >= 25 && ix <= 35) return true;
  if ((ix === 24 || ix === 25) && iy >= 14 && iy <= 24) return true;
  if ((iy === 20 || iy === 21) && ix >= 13 && ix <= 19) return true;
  if ((iy === 32 || iy === 33) && ix >= 15 && ix <= 24) return true;
  if ((ix === 31 || ix === 32) && iy >= 23 && iy <= 31) return true;
  return false;
}

// ลำธารทรายควอตซ์และหน้าผาน้ำตกซ้าย–ขวา (บล็อก ยกเว้นตรงสะพาน)
export function isHuecoRiver(gx, gy) {
  const ix = Math.round(gx);
  const iy = Math.round(gy);
  if (isHuecoBridge(ix, iy)) return false;
  if (ix >= 15 && ix <= 20 && iy >= 29 && iy <= 35 && Math.abs(ix - iy - -14) <= 0.8) return true;
  if (iy === 29 && ix >= 29 && ix <= 34) return true;
  if (ix === 35 && iy >= 18 && iy <= 24) return true;
  if (ix === 36 && iy >= 20 && iy <= 24) return true;
  return false;
}

// ขอบเขตเกาะลอยฟ้าฮูเอโกมุนโด้ตามภาพ /maps/hueco_mundo_map.jpg
export function isOnHuecoIsland(gx, gy) {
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

export function getHuecoTileCollisionInfo(gx, gy) {
  if (!isOnHuecoIsland(gx, gy)) {
    return { walkable: false, reason: 'sky' };
  }
  if (isHuecoWall(gx, gy)) {
    return { walkable: false, reason: 'wall' };
  }
  if (isHuecoBridge(gx, gy)) {
    return { walkable: true, reason: 'bridge' };
  }
  if (isHuecoRiver(gx, gy)) {
    return { walkable: false, reason: 'water' };
  }
  for (const lm of HUECO_LANDMARKS) {
    if (Math.abs(gx - lm.gx) < lm.rx && Math.abs(gy - lm.gy) < lm.ry) {
      return { walkable: false, reason: 'building' };
    }
  }
  for (const b of HUECO_BLOCKED_BLOCKS) {
    if (Math.abs(gx - b.gx) < b.rx && Math.abs(gy - b.gy) < b.ry) {
      return { walkable: false, reason: b.reason };
    }
  }
  if (isHuecoRoad(gx, gy)) {
    return { walkable: true, reason: 'road' };
  }
  return { walkable: true, reason: 'sand' };
}

export function isHuecoBlockedTile(gx, gy) {
  return !getHuecoTileCollisionInfo(gx, gy).walkable;
}

// บอสเอสปาด้า & ผู้พิทักษ์ระดับสูง 10 ตัว ประจำฮูเอโกมุนโด้ (ร่างปลดปล่อยที่ 2)
const HUECO_BOSS_TEMPLATES = [
  { id: 1, name: 'ยามี่ ริยัลโก (Espada #10)', tier: 'Epic', lv: 70, image: '/arrancars/arrancar_04_r2.png', gx: 23.5, gy: 32.5 },
  { id: 2, name: 'อาร์โรนีโร่ (Espada #9)', tier: 'Epic', lv: 74, image: '/arrancars/arrancar_16_r2.png', gx: 15.0, gy: 31.0 },
  { id: 3, name: 'ซาเอลอพอร์โร่ กรานซ์ (Espada #8)', tier: 'Epic', lv: 78, image: '/arrancars/arrancar_10_r2.png', gx: 14.2, gy: 21.8 },
  { id: 4, name: 'โซมารี รูรูซ์ (Espada #7)', tier: 'Epic', lv: 82, image: '/arrancars/arrancar_17_r2.png', gx: 31.0, gy: 17.5 },
  { id: 5, name: 'กริมจอว์ แจ็กเกอร์แจ็ค (Segunda)', tier: 'SSR', lv: 85, image: '/arrancars/arrancar_07_r2.png', gx: 23.5, gy: 29.0 },
  { id: 6, name: 'นอยโทร่า จิลก้า (Segunda)', tier: 'SSR', lv: 88, image: '/arrancars/arrancar_05_r2.png', gx: 26.8, gy: 24.5 },
  { id: 7, name: 'เทียร์ ฮาริเบล (Segunda)', tier: 'SSR', lv: 91, image: '/arrancars/arrancar_08_r2.png', gx: 32.0, gy: 26.5 },
  { id: 8, name: 'เนลเลียล ทู โอเดลชูแวงค์ (Segunda)', tier: 'SSR', lv: 94, image: '/arrancars/arrancar_13_r2.png', gx: 19.8, gy: 13.5 },
  { id: 9, name: 'อุลคิโอร่า ซิเฟอร์ (Segunda Etapa)', tier: 'UR', lv: 97, image: '/arrancars/arrancar_01_r2.png', gx: 23.5, gy: 24.8 },
  { id: 10, name: 'จอมราชันย์แห่งลาสโนเชส (FINAL HUECO)', tier: 'UR', lv: 99, image: '/arrancars/arrancar_02_r2.png', gx: 29.0, gy: 15.0 },
];

// สร้างศัตรูในฮูเอโกมุนโด้ 100 ตัว (อสูรฮอลโลว์ & อารันคาร์ 90 ตัว + เอสปาด้าบอส 10 ตัว)
export function createHuecoMundoMonsters() {
  const spots = [];
  for (let gy = 10; gy <= 36; gy++) {
    for (let gx = 10; gx <= 36; gx++) {
      if (isHuecoBlockedTile(gx, gy)) continue;
      if (Math.hypot(gx - 23.5, gy - 26.8) < 2.1) continue; // เว้นลานประตูนรกตอนเข้า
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
    const arrNo = (i % 50) + 1;
    const isStrong = i >= 60;
    const isMid = i >= 30 && i < 60;
    const tier = isStrong ? 'Epic' : isMid ? 'Rare' : 'Common';
    const lv = isStrong ? 68 + ((i - 60) % 24) : isMid ? 48 + ((i - 30) % 20) : 34 + (i % 15);
    const power = Math.floor(13 * Math.pow(1.053, lv - 1));
    const rewardToken = isStrong ? 75 : isMid ? 45 : 25;
    const rewardExp = isStrong ? 140 : isMid ? 85 : 50;
    const useArrancar = i % 2 === 0;

    return {
      id: `hueco-m-${i + 1}`,
      stage: 12,
      tier,
      level: lv,
      isBoss: false,
      name: `${useArrancar ? 'นูเมรอสอารันคาร์' : 'เมโนสแกรนเด้'} #${arrNo} Lv.${lv}`,
      image: useArrancar
        ? `/arrancars/arrancar_${String(arrNo).padStart(2, '0')}.png`
        : `/monsters/monster_${String(((i + 24) % 50) + 1).padStart(2, '0')}.png`,
      power,
      rewardToken,
      rewardExp,
      dropChance: isStrong ? 0.5 : isMid ? 0.32 : 0.2,
      maxHp: power * 3,
      hp: power * 3,
      gx: pos.gx,
      gy: pos.gy,
      homeGx: pos.gx,
      homeGy: pos.gy,
      kind: 'ghost',
      color: isStrong ? '#e879f9' : '#cbd5e1',
      respawnAt: 0,
      hitFlash: 0,
      atkCooldown: 0,
    };
  });

  const bosses = HUECO_BOSS_TEMPLATES.map((b) => {
    let bx = b.gx;
    let by = b.gy;
    if (isHuecoBlockedTile(bx, by)) {
      const nearest = spots.reduce((best, s) =>
        Math.hypot(s.gx - b.gx, s.gy - b.gy) < Math.hypot(best.gx - b.gx, best.gy - b.gy) ? s : best
      );
      bx = nearest.gx;
      by = nearest.gy;
    }
    const power = Math.floor(20 * Math.pow(1.055, b.lv - 1));
    const rewardToken = b.tier === 'UR' ? 240 : b.tier === 'SSR' ? 180 : 110;
    const rewardExp = b.tier === 'UR' ? 450 : b.tier === 'SSR' ? 340 : 210;

    return {
      id: `hueco-boss-${b.id}`,
      stage: 12,
      tier: b.tier,
      level: b.lv,
      isBoss: true,
      name: `${b.name} Lv.${b.lv}`,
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
      color: '#f43f5e',
      respawnAt: 0,
      hitFlash: 0,
      atkCooldown: 0,
    };
  });

  return [...regulars, ...bosses];
}
