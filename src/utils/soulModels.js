// ระบบสร้างโมเดลสิ่งปลูกสร้าง 2.5D Pixel-Art สำหรับโซลโซไซตี้ (ความละเอียด 1:1 คมชัด + กำแพงและประตูเชื่อมต่อไร้รอยต่อ)
import { TILE_W, TILE_H } from '../data/worldMap';

const spriteCache = new Map();
const OUTLINE_DARK = [24, 24, 32, 255];

// เครื่องมือวาดลงผืนผ้าใบพิกเซลแบบ 1:1 Integer-grid พร้อม auto-outline ขอบ 1px คมชัด
function makeSprite(artW, artH, drawFn, { outline = true, anchorX, anchorY } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = artW;
  canvas.height = artH;
  const ctx = canvas.getContext('2d', { willReadFrequently: outline });
  ctx.imageSmoothingEnabled = false;

  const px = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };

  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  const line = (x0, y0, x1, y1, color) => {
    ctx.fillStyle = color;
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    for (let guard = 0; guard < 800; guard++) {
      ctx.fillRect(ix0, iy0, 1, 1);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  };

  const poly = (pts, color) => {
    ctx.fillStyle = color;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of pts) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const yStart = Math.floor(minY);
    const yEnd = Math.ceil(maxY);
    for (let y = yStart; y <= yEnd; y++) {
      const scanY = y + 0.5;
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= scanY && y2 > scanY) || (y2 <= scanY && y1 > scanY)) {
          xs.push(x1 + ((scanY - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const x0 = Math.round(xs[i]);
        const x1 = Math.round(xs[i + 1]);
        if (x1 >= x0) ctx.fillRect(x0, y, x1 - x0 + 1, 1);
      }
    }
  };

  const isoBox = (cx, baseY, rx, ry, h, topC, leftC, rightC, edgeC = '#1e2430') => {
    const tPts = [
      [cx, baseY - ry - h],
      [cx + rx, baseY - h],
      [cx, baseY + ry - h],
      [cx - rx, baseY - h],
    ];
    const lPts = [
      [cx - rx, baseY - h],
      [cx, baseY + ry - h],
      [cx, baseY + ry],
      [cx - rx, baseY],
    ];
    const rPts = [
      [cx, baseY + ry - h],
      [cx + rx, baseY - h],
      [cx + rx, baseY],
      [cx, baseY + ry],
    ];
    poly(lPts, leftC);
    poly(rPts, rightC);
    poly(tPts, topC);
    if (edgeC) {
      line(cx, baseY + ry - h, cx, baseY + ry, edgeC);
      line(cx - rx, baseY - h, cx, baseY + ry - h, edgeC);
      line(cx, baseY + ry - h, cx + rx, baseY - h, edgeC);
      line(cx, baseY - ry - h, cx + rx, baseY - h, edgeC);
      line(cx - rx, baseY - h, cx, baseY - ry - h, edgeC);
    }
  };

  const barrel = (bx, by) => {
    rect(bx - 4, by - 9, 8, 10, '#7c4a26');
    rect(bx - 2, by - 9, 4, 10, '#9c6236');
    rect(bx - 4, by - 7, 8, 1, '#334155');
    rect(bx - 4, by - 2, 8, 1, '#334155');
    rect(bx - 3, by - 10, 6, 1, '#b47a4c');
  };

  const crate = (cx, cy) => {
    isoBox(cx, cy, 6, 3, 7, '#c0874f', '#9a6536', '#784b26', '#472c15');
    line(cx - 4, cy - 5, cx - 1, cy - 1, '#5e3819');
    line(cx + 4, cy - 5, cx + 1, cy - 1, '#5e3819');
  };

  drawFn({ ctx, px, rect, line, poly, isoBox, barrel, crate, w: artW, h: artH });

  if (outline) {
    const imgData = ctx.getImageData(0, 0, artW, artH);
    const d = imgData.data;
    const copy = new Uint8ClampedArray(d);
    const hasAlpha = (x, y) => {
      if (x < 0 || y < 0 || x >= artW || y >= artH) return false;
      return copy[(y * artW + x) * 4 + 3] > 24;
    };
    for (let y = 0; y < artH; y++) {
      for (let x = 0; x < artW; x++) {
        const idx = (y * artW + x) * 4;
        if (copy[idx + 3] <= 24) {
          if (hasAlpha(x - 1, y) || hasAlpha(x + 1, y) || hasAlpha(x, y - 1) || hasAlpha(x, y + 1)) {
            d[idx] = OUTLINE_DARK[0];
            d[idx + 1] = OUTLINE_DARK[1];
            d[idx + 2] = OUTLINE_DARK[2];
            d[idx + 3] = OUTLINE_DARK[3];
          }
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return {
    canvas,
    drawW: artW,
    drawH: artH,
    anchorX: anchorX ?? Math.floor(artW / 2),
    anchorY: anchorY ?? artH - 4,
  };
}

function getCached(key, factory) {
  if (!spriteCache.has(key)) {
    spriteCache.set(key, factory());
  }
  return spriteCache.get(key);
}

// =========================================================
// 1. กระเบื้องพื้นผิว 64x32 Isometric คมชัด 1:1 (ไร้รอยต่อระหว่างช่อง)
// =========================================================
function diamondRows64(fn) {
  for (let y = 0; y < 32; y++) {
    const r = y < 16 ? y : 31 - y;
    const x0 = 30 - 2 * r;
    const x1 = 33 + 2 * r;
    for (let x = x0; x <= x1; x++) {
      fn(x, y);
    }
  }
}

export function getGroundTileSprite(kind, variant = 0) {
  const v = ((variant % 4) + 4) % 4;
  return getCached(`tile64:${kind}:${v}`, () =>
    makeSprite(
      64,
      32,
      ({ px }) => {
        const hash = (x, y) => Math.abs((x * 47 + y * 97 + v * 179 + 19) % 100);

        if (kind === 'cobble') {
          // พื้นหินปูถนนก้อนกรวดมนในเซเรเทย์ (สีเทาเงินสลับร่องหินละเอียด)
          const stones = ['#8c92a4', '#7e8496', '#9aa0b2', '#707687'];
          diamondRows64((x, y) => {
            const gx = Math.floor(x / 2);
            const gy = Math.floor(y / 2);
            const sx = (gx + (gy % 3 === 0 ? 2 : 0)) % 4;
            const sy = gy % 3;
            if (sx === 0 || sy === 0) {
              px(x, y, '#555b6b');
            } else {
              const cell = Math.floor((gx + (gy % 3 === 0 ? 2 : 0)) / 4) * 7 + Math.floor(gy / 3) * 5 + v;
              px(x, y, sy === 1 && sx === 1 ? '#aeb4c7' : stones[cell % stones.length]);
            }
          });
          return;
        }

        if (kind === 'dirt') {
          diamondRows64((x, y) => {
            const h = hash(Math.floor(x / 2), Math.floor(y / 2));
            const fine = hash(x, y);
            const col = h < 14 ? '#63462d' : h < 26 ? '#856242' : fine > 93 ? '#947250' : '#735337';
            px(x, y, col);
          });
          return;
        }

        if (kind === 'sand') {
          diamondRows64((x, y) => {
            const h = hash(Math.floor(x / 2), Math.floor(y / 2));
            const ripple = (x + y * 2) % 14 === 0 && h < 65;
            px(x, y, ripple ? '#b8883e' : h < 14 ? '#deb362' : '#cda050');
          });
          return;
        }

        if (kind === 'ash') {
          diamondRows64((x, y) => {
            const h = hash(Math.floor(x / 2), Math.floor(y / 2));
            px(x, y, h < 16 ? '#363d47' : h > 88 ? '#555f6e' : '#454d59');
          });
          return;
        }

        if (kind === 'ruins') {
          diamondRows64((x, y) => {
            const h = hash(Math.floor(x / 2), Math.floor(y / 2));
            const crack = (x + y) % 11 === 0 && h < 45;
            px(x, y, crack ? '#2c313b' : h < 24 ? '#5f6775' : '#4c5361');
          });
          return;
        }

        if (kind === 'water') {
          diamondRows64((x, y) => {
            const wave = (x + y * 2 + v * 3) % 13 === 0;
            px(x, y, wave ? '#7dd3fc' : (x + y) % 7 === 0 ? '#1d4ed8' : '#2563eb');
          });
          return;
        }

        if (kind === 'bridge') {
          diamondRows64((x, y) => {
            const plank = (x - y * 2 + 64) % 8 === 0;
            const edge = y % 6 === 0;
            px(x, y, plank ? '#422613' : edge ? '#a66e3c' : '#8a582c');
          });
          return;
        }

        if (kind === 'shadow') {
          diamondRows64((x, y) => {
            const h = hash(Math.floor(x / 2), Math.floor(y / 2));
            px(x, y, h < 18 ? '#1d2922' : h > 88 ? '#334738' : '#26362b');
          });
          return;
        }

        if (kind === 'throne') {
          diamondRows64((x, y) => {
            const h = hash(Math.floor(x / 2), Math.floor(y / 2));
            px(x, y, h > 96 ? '#a855f7' : h < 20 ? '#1b1629' : '#2a2340');
          });
          return;
        }

        // grass / courtyard / swamp (พื้นหญ้าละเอียดสลับกอหญ้าและกลีบดอกไม้เล็กๆ)
        const base = kind === 'courtyard' ? '#49823f' : kind === 'swamp' ? '#33613e' : '#3d6b32';
        const dark = kind === 'courtyard' ? '#3d6e35' : kind === 'swamp' ? '#274d31' : '#325929';
        const light = kind === 'courtyard' ? '#5c9c4e' : kind === 'swamp' ? '#437a4e' : '#4d823e';
        diamondRows64((x, y) => {
          const h = hash(Math.floor(x / 2), Math.floor(y / 2));
          if (h < 15) px(x, y, dark);
          else if (h > 86) px(x, y, light);
          else if (kind === 'courtyard' && hash(x, y) === 42) px(x, y, '#fbcfe8');
          else px(x, y, base);
        });
      },
      { outline: false, anchorX: 32, anchorY: 16 }
    )
  );
}

// วาดหน้าผาเกาะลอยฟ้าแบบหินดินเรียงชั้น (ลึก 92px) + น้ำตกยาวไหลลงสู่ท้องฟ้า
export function drawIslandCliff(ctx, wx, wy, leftExposed, rightExposed, hasWaterfall, nowSec) {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const depth = 92;

  if (leftExposed) {
    ctx.fillStyle = '#63422b';
    ctx.beginPath();
    ctx.moveTo(wx - hw, wy + hh);
    ctx.lineTo(wx, wy + TILE_H);
    ctx.lineTo(wx, wy + TILE_H + depth);
    ctx.lineTo(wx - hw, wy + hh + depth);
    ctx.closePath();
    ctx.fill();

    // ร่องหินแนวตั้งและเงาผาหินแบบพิกเซล
    ctx.fillStyle = '#472f1e';
    ctx.fillRect(wx - hw + 6, wy + hh + 10, 5, depth - 14);
    ctx.fillRect(wx - 15, wy + TILE_H + 6, 6, depth - 10);
    ctx.fillStyle = '#7a5439';
    ctx.fillRect(wx - hw + 15, wy + hh + 14, 4, depth - 24);
    // ขอบหญ้าห้อยลงหน้าผา
    ctx.fillStyle = '#2d5225';
    ctx.beginPath();
    ctx.moveTo(wx - hw, wy + hh);
    ctx.lineTo(wx, wy + TILE_H);
    ctx.lineTo(wx, wy + TILE_H + 7);
    ctx.lineTo(wx - hw, wy + hh + 7);
    ctx.closePath();
    ctx.fill();
  }

  if (rightExposed) {
    ctx.fillStyle = '#4a3120';
    ctx.beginPath();
    ctx.moveTo(wx, wy + TILE_H);
    ctx.lineTo(wx + hw, wy + hh);
    ctx.lineTo(wx + hw, wy + hh + depth);
    ctx.lineTo(wx, wy + TILE_H + depth);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#332014';
    ctx.fillRect(wx + 8, wy + TILE_H + 8, 6, depth - 12);
    ctx.fillRect(wx + hw - 13, wy + hh + 12, 5, depth - 18);
    ctx.fillStyle = '#61412b';
    ctx.fillRect(wx + 19, wy + TILE_H + 16, 3, depth - 26);
    ctx.fillStyle = '#23421d';
    ctx.beginPath();
    ctx.moveTo(wx, wy + TILE_H);
    ctx.lineTo(wx + hw, wy + hh);
    ctx.lineTo(wx + hw, wy + hh + 7);
    ctx.lineTo(wx, wy + TILE_H + 7);
    ctx.closePath();
    ctx.fill();
  }

  if (hasWaterfall) {
    const flow = Math.floor(nowSec * 22) % 16;
    const fx = leftExposed ? wx - hw * 0.45 : wx + hw * 0.45;
    const fy = wy + hh + 4;
    // น้ำตกยาว 165px ไหลลงไปในชั้นเมฆ
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(fx - 13, fy, 26, 165);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(fx - 9, fy, 18, 165);
    ctx.fillStyle = '#e0f2fe';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(fx - 8 + s * 4, fy + ((flow + s * 9) % 22), 2, 138);
    }
    // ละอองฟองน้ำที่ปากผาและปลายน้ำตก
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.fillRect(fx - 14, fy - 2, 28, 5);
    ctx.beginPath();
    ctx.ellipse(fx, fy + 164, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// =========================================================
// 2. กำแพงขาวเซเรเทย์แบบไร้รอยต่อ + หอคอยมุม + ซุ้มประตูญี่ปุ่น 4 ทิศ
// =========================================================
export function getWallSprite(axis) {
  return getCached(`wall64:${axis}`, () =>
    makeSprite(
      68,
      54,
      ({ px, poly, line }) => {
        // วาดเชื่อมเต็มช่วง (+32, +16) / (-32, +16) พร้อมทับปลายข้างละ 1px ไม่ให้มีช่องโหว่ระหว่างก้อน
        const cx = 34;
        const baseY = 34;
        const wallH = 22;
        if (axis === 'x') {
          const x0 = cx - 17;
          const y0 = baseY - 8;
          const x1 = cx + 17;
          const y1 = baseY + 9;
          // ผนังปูนขาวเซ็กกิเซกิ + ฐานหินเทา
          poly([[x0, y0], [x1, y1], [x1, y1 - wallH], [x0, y0 - wallH]], '#e5e9f0');
          poly([[x0, y0], [x1, y1], [x1, y1 - 4], [x0, y0 - 4]], '#94a3b8');
          // หลังคาสันกำแพงสีครามเข้มญี่ปุ่น
          poly([[x0, y0 - wallH], [x1, y1 - wallH], [x1 + 3, y1 - wallH - 3], [x0 + 3, y0 - wallH - 3]], '#1e293b');
          poly([[x0 - 2, y0 - wallH - 1], [x1 - 2, y1 - wallH - 1], [x1 + 1, y1 - wallH - 4], [x0 + 1, y0 - wallH - 4]], '#334155');
          // ขอบเฉพาะบนและล่าง (ไม่ขีดขอบแนวตั้งเพื่อให้ผนังเชื่อมยาวเป็นผืนเดียว)
          line(x0, y0 - wallH - 3, x1 + 2, y1 - wallH - 2, '#0f172a');
          line(x0, y0 - wallH, x1, y1 - wallH, '#475569');
          line(x0, y0, x1, y1, '#334155');
          // รอยอิฐจางๆ
          for (let i = -2; i <= 2; i += 2) {
            px(cx + i * 5, baseY - 12 + i * 2, '#cbd5e1');
          }
        } else {
          const x0 = cx - 17;
          const y0 = baseY + 9;
          const x1 = cx + 17;
          const y1 = baseY - 8;
          poly([[x0, y0], [x1, y1], [x1, y1 - wallH], [x0, y0 - wallH]], '#d8dee9');
          poly([[x0, y0], [x1, y1], [x1, y1 - 4], [x0, y0 - 4]], '#7e8ba0');
          poly([[x0 - 3, y0 - wallH - 3], [x1 - 3, y1 - wallH - 3], [x1, y1 - wallH], [x0, y0 - wallH]], '#1e293b');
          poly([[x0 - 1, y0 - wallH - 4], [x1 - 1, y1 - wallH - 4], [x1 + 2, y1 - wallH - 1], [x0 + 2, y0 - wallH - 1]], '#334155');
          line(x0 - 2, y0 - wallH - 2, x1, y1 - wallH - 3, '#0f172a');
          line(x0, y0 - wallH, x1, y1 - wallH, '#475569');
          line(x0, y0, x1, y1, '#334155');
          for (let i = -2; i <= 2; i += 2) {
            px(cx + i * 5, baseY - 12 - i * 2, '#b8c3d4');
          }
        }
      },
      { outline: false, anchorX: 34, anchorY: 34 }
    )
  );
}

export function getCornerTowerSprite() {
  return getCached('corner-tower64', () =>
    makeSprite(
      62,
      86,
      ({ rect, poly, line, isoBox }) => {
        const cx = 31;
        const baseY = 74;
        isoBox(cx, baseY, 15, 7.5, 6, '#94a3b8', '#708094', '#566478');
        isoBox(cx, baseY - 6, 13, 6.5, 29, '#f1f5f9', '#e5e9f0', '#cbd5e1');
        // เสาไม้กรอบมุม & หน้าต่างป้อม
        rect(cx - 1, baseY - 35 + 6, 2, 29, '#334155');
        rect(cx - 9, baseY - 26, 3, 6, '#1e293b');
        rect(cx + 6, baseY - 26, 3, 6, '#1e293b');
        // หลังคาปั้นหยาญี่ปุ่น
        poly([[cx, baseY - 56], [cx + 22, baseY - 35], [cx, baseY - 27], [cx - 22, baseY - 35]], '#1e3a5f');
        poly([[cx, baseY - 56], [cx, baseY - 27], [cx - 22, baseY - 35]], '#2b4c7e');
        line(cx - 14, baseY - 40, cx, baseY - 32, '#4f7bb5');
        line(cx, baseY - 32, cx + 14, baseY - 40, '#162b47');
        rect(cx - 1, baseY - 62, 2, 7, '#facc15');
      },
      { anchorX: 31, anchorY: 74 }
    )
  );
}

export function getGatehouseSprite(axis) {
  return getCached(`gatehouse64:${axis}`, () =>
    makeSprite(
      144,
      108,
      ({ rect, poly, line, isoBox }) => {
        const cx = 72;
        const baseY = 82;
        if (axis === 'x') {
          // เสาประตูซ้าย-ขวาตั้งแนบสนิทกับปลายกำแพง (gx=22 และ gx=25) เหลือช่องตรงกลาง 64px เดินทะลุได้
          isoBox(cx - 44, baseY - 22, 12, 6, 28, '#94a3b8', '#e5e9f0', '#cbd5e1');
          isoBox(cx + 44, baseY + 22, 12, 6, 28, '#94a3b8', '#e5e9f0', '#cbd5e1');
          // บานประตูไม้เปิดชิดเสา + ธงหน่วย
          rect(cx - 35, baseY - 36, 5, 18, '#5c3a21');
          rect(cx + 30, baseY - 12, 5, 18, '#5c3a21');
          rect(cx - 46, baseY - 36, 4, 14, '#b91c1c');
          rect(cx + 42, baseY + 8, 4, 14, '#b91c1c');
          // คานเชื่อมประตู & ชั้นบนประตู (ลอยเหนือหัวตัวละคร)
          poly([[cx - 48, baseY - 52], [cx + 48, baseY - 4], [cx + 48, baseY + 6], [cx - 48, baseY - 42]], '#472c15');
          poly([[cx - 36, baseY - 58], [cx + 36, baseY - 22], [cx + 36, baseY - 10], [cx - 36, baseY - 46]], '#e2e8f0');
          // หลังคาญี่ปุ่นขนาดใหญ่ทรงตรงกับแกน Isometric (+2, +1)
          poly([[cx - 52, baseY - 62], [cx + 52, baseY - 10], [cx + 58, baseY - 20], [cx - 46, baseY - 72]], '#1e3a5f');
          poly([[cx - 46, baseY - 72], [cx + 58, baseY - 20], [cx + 44, baseY - 36], [cx - 32, baseY - 74]], '#2b4c7e');
          line(cx - 32, baseY - 74, cx + 44, baseY - 36, '#64748b');
          rect(cx - 2, baseY - 60, 4, 4, '#facc15');
        } else {
          isoBox(cx + 44, baseY - 22, 12, 6, 28, '#94a3b8', '#e5e9f0', '#cbd5e1');
          isoBox(cx - 44, baseY + 22, 12, 6, 28, '#94a3b8', '#e5e9f0', '#cbd5e1');
          rect(cx + 30, baseY - 36, 5, 18, '#5c3a21');
          rect(cx - 35, baseY - 12, 5, 18, '#5c3a21');
          rect(cx + 42, baseY - 36, 4, 14, '#1d4ed8');
          rect(cx - 46, baseY + 8, 4, 14, '#1d4ed8');
          poly([[cx - 48, baseY - 4], [cx + 48, baseY - 52], [cx + 48, baseY - 42], [cx - 48, baseY + 6]], '#472c15');
          poly([[cx - 36, baseY - 22], [cx + 36, baseY - 58], [cx + 36, baseY - 46], [cx - 36, baseY - 10]], '#e2e8f0');
          poly([[cx - 52, baseY - 10], [cx + 52, baseY - 62], [cx + 46, baseY - 72], [cx - 58, baseY - 20]], '#1e3a5f');
          poly([[cx - 58, baseY - 20], [cx + 46, baseY - 72], [cx + 32, baseY - 74], [cx - 44, baseY - 36]], '#2b4c7e');
          line(cx - 44, baseY - 36, cx + 32, baseY - 74, '#64748b');
          rect(cx - 2, baseY - 60, 4, 4, '#facc15');
        }
      },
      { anchorX: 72, anchorY: 82 }
    )
  );
}

// =========================================================
// 3. โมเดลอาคารสไตล์ญี่ปุ่นและหมู่บ้านลูคอนไก (คมชัด 1:1 วางบนพื้นธรรมชาติ)
// =========================================================
function drawJapaneseBuilding(
  { px, rect, line, poly, isoBox, barrel, crate },
  {
    cx = 64,
    baseY = 96,
    wallW = 28,
    wallD = 14,
    wallH = 26,
    roofPeak = 22,
    wallLeft = '#f0ece1',
    wallRight = '#d8d2c5',
    timber = '#472e1c',
    roofLight = '#294c80',
    roofDark = '#1b355c',
    roofTrim = '#5280c4',
    windowColor = '#fde68a',
    bannerColor = '#b91c1c',
    hasStonePatio = true,
    hasDormer = false,
    propsMode = 'none',
  }
) {
  if (hasStonePatio) {
    // ฐานหินกรวดพอดีตัวบ้าน (สำหรับอาคารในเซเรเทย์)
    poly(
      [
        [cx, baseY - wallD - 4],
        [cx + wallW + 5, baseY],
        [cx, baseY + wallD + 5],
        [cx - wallW - 5, baseY],
      ],
      '#6b7280'
    );
  } else {
    // เงาดินใต้กระท่อมหมู่บ้านลูคอนไก (ไม่สร้างแผ่นหินเหลี่ยมเทอะทะ)
    poly(
      [
        [cx, baseY - wallD - 2],
        [cx + wallW + 4, baseY + 1],
        [cx, baseY + wallD + 4],
        [cx - wallW - 4, baseY + 1],
      ],
      'rgba(30, 24, 16, 0.35)'
    );
  }

  // ฐานราก & ผนังปูนขาว/ไม้
  isoBox(cx, baseY, wallW, wallD, 4, '#94a3b8', '#64748b', '#475569');
  isoBox(cx, baseY - 4, wallW, wallD, wallH, '#cbd5e1', wallLeft, wallRight);

  // เสาไม้ญี่ปุ่นแนวตั้ง-แนวนอน
  rect(cx - 1, baseY + wallD - 4 - wallH, 2, wallH + 4, timber);
  rect(cx - wallW + 1, baseY - 4 - wallH, 2, wallH + 3, timber);
  rect(cx + wallW - 2, baseY - 4 - wallH, 2, wallH + 3, timber);
  line(cx - wallW + 2, baseY - 4 - Math.floor(wallH * 0.55), cx - 1, baseY + wallD - 4 - Math.floor(wallH * 0.55), timber);
  line(cx + 1, baseY + wallD - 4 - Math.floor(wallH * 0.55), cx + wallW - 2, baseY - 4 - Math.floor(wallH * 0.55), timber);

  // ประตูบานเลื่อนโชจิ / ประตูไม้
  const doorX = cx - Math.floor(wallW * 0.52);
  const doorY = baseY + Math.floor(wallD * 0.48);
  poly(
    [
      [doorX - 5, doorY - 17],
      [doorX + 5, doorY - 12],
      [doorX + 5, doorY],
      [doorX - 5, doorY - 5],
    ],
    timber
  );
  poly(
    [
      [doorX - 4, doorY - 16],
      [doorX + 4, doorY - 11],
      [doorX + 4, doorY - 1],
      [doorX - 4, doorY - 6],
    ],
    '#7c4a26'
  );
  px(doorX + 2, doorY - 6, '#facc15');

  // หน้าต่างบานเกล็ดญี่ปุ่น
  for (let w = 0; w < 2; w++) {
    const wx = cx + 6 + w * 10;
    const wy = baseY + wallD - 14 - w * 5;
    rect(wx, wy - 7, 6, 7, timber);
    rect(wx + 1, wy - 6, 4, 5, windowColor);
    line(wx + 3, wy - 6, wx + 3, wy - 2, timber);
  }

  // หลังคาทรงญี่ปุ่นปูกระเบื้องซ้อนชั้น
  const eaveY = baseY - 4 - wallH;
  const ridgeY = eaveY - roofPeak;
  const rxL = cx - wallW - 5;
  const rxR = cx + wallW + 5;

  // หน้าจั่วซ้าย
  poly(
    [
      [cx - wallW, eaveY],
      [cx, eaveY + wallD],
      [cx - wallW / 2, ridgeY + wallD / 2],
    ],
    wallLeft
  );
  line(cx - wallW / 2, ridgeY + wallD / 2, cx, eaveY + wallD, timber);

  // หลังคาลาดหน้า (ฝั่งสว่าง)
  poly(
    [
      [cx - wallW / 2 - 4, ridgeY + wallD / 2 - 3],
      [cx + wallW / 2 + 2, ridgeY - wallD / 2],
      [rxR, eaveY + 1],
      [cx, eaveY + wallD + 4],
    ],
    roofLight
  );
  // หลังคาลาดหลัง (ฝั่งเงา)
  poly(
    [
      [cx - wallW / 2 - 4, ridgeY + wallD / 2 - 3],
      [cx + wallW / 2 + 2, ridgeY - wallD / 2],
      [cx, eaveY - wallD - 2],
      [rxL, eaveY + 1],
    ],
    roofDark
  );

  // ลายแถวกระเบื้องบนหลังคา
  for (let s = 1; s < 6; s++) {
    const t = s / 6;
    const y0 = Math.round(ridgeY + wallD / 2 - 2 + t * (eaveY + wallD + 3 - (ridgeY + wallD / 2 - 2)));
    const x0 = Math.round(cx - wallW / 2 - 3 + t * (wallW / 2 + 3));
    const y1 = Math.round(ridgeY - wallD / 2 + t * (eaveY - (ridgeY - wallD / 2)));
    const x1 = Math.round(cx + wallW / 2 + 2 + t * (wallW / 2 + 3));
    line(x0, y0, x1, y1, roofTrim);
  }
  line(cx - wallW / 2 - 4, ridgeY + wallD / 2 - 3, cx + wallW / 2 + 2, ridgeY - wallD / 2, '#94a3b8');

  if (hasDormer) {
    const dx = cx + 7;
    const dy = eaveY - 5;
    poly([[dx - 5, dy], [dx + 5, dy - 3], [dx + 5, dy - 10], [dx - 5, dy - 7]], roofDark);
    rect(dx - 2, dy - 7, 4, 4, windowColor);
  }

  if (bannerColor) {
    rect(doorX - 10, doorY - 19, 6, 9, timber);
    rect(doorX - 9, doorY - 18, 4, 7, bannerColor);
  }

  // พร็อพข้างบ้าน
  if (propsMode === 'headquarters') {
    rect(cx + 22, baseY + 2, 10, 2, '#5e3819');
    line(cx + 24, baseY + 2, cx + 24, baseY - 10, '#e2e8f0');
    line(cx + 28, baseY + 2, cx + 28, baseY - 10, '#e2e8f0');
    barrel(cx - wallW - 2, baseY + 4);
  } else if (propsMode === 'vizard') {
    crate(cx + 20, baseY + 4);
    rect(cx + 3, baseY + wallD - 12, 6, 6, '#f8fafc');
    px(cx + 4, baseY + wallD - 10, '#0f172a');
    px(cx + 7, baseY + wallD - 10, '#0f172a');
  } else if (propsMode === 'clinic') {
    barrel(cx + 18, baseY + 5);
    rect(cx + 6, baseY + wallD + 2, 11, 4, '#5e3819');
    px(cx + 8, baseY + wallD + 1, '#4ade80');
    px(cx + 11, baseY + wallD + 1, '#f472b6');
    px(cx + 14, baseY + wallD + 1, '#4ade80');
  }
}

export function getBuildingSprite(id) {
  return getCached(`building64:${id}`, () => {
    if (id === 'tower') {
      return makeSprite(
        112,
        164,
        ({ rect, line, poly, isoBox, barrel }) => {
          const cx = 56;
          const baseY = 148;
          poly([[cx, baseY - 22], [cx + 42, baseY], [cx, baseY + 22], [cx - 42, baseY]], '#6b7280');
          poly([[cx, baseY - 18], [cx + 36, baseY], [cx, baseY + 18], [cx - 36, baseY]], '#828899');
          isoBox(cx, baseY, 24, 12, 6, '#94a3b8', '#64748b', '#475569');
          isoBox(cx, baseY - 6, 22, 11, 32, '#f8fafc', '#eef2f6', '#cbd5e1');
          rect(cx - 12, baseY - 22, 8, 16, '#472e1c');
          rect(cx - 10, baseY - 20, 4, 13, '#7c4a26');
          rect(cx - 21, baseY - 24, 5, 13, '#b91c1c');
          rect(cx + 16, baseY - 24, 5, 13, '#b91c1c');
          // กันสาดชั้นกลาง
          poly([[cx, baseY - 52], [cx + 34, baseY - 38], [cx, baseY - 24], [cx - 34, baseY - 38]], '#1e3a5f');
          poly([[cx, baseY - 52], [cx, baseY - 24], [cx - 34, baseY - 38]], '#2b4c7e');
          // หอคอยชั้นบนสีขาวสูงตระหง่าน
          isoBox(cx, baseY - 40, 16, 8, 48, '#ffffff', '#f1f5f9', '#cbd5e1');
          line(cx, baseY - 32, cx, baseY - 80, '#475569');
          rect(cx - 10, baseY - 66, 5, 9, '#1e293b');
          rect(cx - 9, baseY - 65, 3, 7, '#fde047');
          rect(cx + 5, baseY - 66, 5, 9, '#1e293b');
          rect(cx + 6, baseY - 65, 3, 7, '#fde047');
          // หลังคาเจดีย์ยอดขาว & เสายอดทอง
          poly([[cx, baseY - 120], [cx + 28, baseY - 82], [cx, baseY - 70], [cx - 28, baseY - 82]], '#1e3a5f');
          poly([[cx, baseY - 120], [cx, baseY - 70], [cx - 28, baseY - 82]], '#2b4c7e');
          line(cx - 19, baseY - 86, cx + 19, baseY - 86, '#5280c4');
          rect(cx - 2, baseY - 138, 4, 19, '#facc15');
          rect(cx - 4, baseY - 130, 8, 3, '#f59e0b');
          barrel(cx + 26, baseY + 3);
        },
        { anchorX: 56, anchorY: 146 }
      );
    }

    if (id === 'guild') {
      return makeSprite(
        136,
        120,
        (tools) =>
          drawJapaneseBuilding(tools, {
            cx: 68,
            baseY: 102,
            wallW: 30,
            wallD: 15,
            wallH: 26,
            roofPeak: 24,
            wallLeft: '#f5f2eb',
            wallRight: '#dcd6c8',
            roofLight: '#294c80',
            roofDark: '#1b355c',
            roofTrim: '#5280c4',
            bannerColor: '#eab308',
            hasDormer: true,
            propsMode: 'headquarters',
          }),
        { anchorX: 68, anchorY: 100 }
      );
    }

    if (id === 'smith') {
      return makeSprite(
        126,
        158,
        ({ rect, line, poly, isoBox, barrel, crate }) => {
          const cx = 63;
          const baseY = 140;
          poly([[cx, baseY - 22], [cx + 38, baseY], [cx, baseY + 22], [cx - 38, baseY]], '#6b7280');
          poly([[cx, baseY - 18], [cx + 34, baseY], [cx, baseY + 18], [cx - 34, baseY]], '#828899');
          isoBox(cx, baseY, 21, 10.5, 6, '#94a3b8', '#64748b', '#475569');
          for (let tier = 0; tier < 4; tier++) {
            const w = 18 - tier * 2.5;
            const d = w * 0.5;
            const ty = baseY - 6 - tier * 24;
            isoBox(cx, ty, w, d, 16, '#cbd5e1', '#f0ece1', '#d8d2c5');
            rect(cx - 1, ty - 16 + d, 2, 16, '#5c3a21');
            const ew = w + 8;
            const ed = d + 4;
            poly([[cx, ty - 26], [cx + ew, ty - 16], [cx, ty - 16 + ed], [cx - ew, ty - 16]], '#1e3a5f');
            poly([[cx, ty - 26], [cx, ty - 16 + ed], [cx - ew, ty - 16]], '#2b4c7e');
            line(cx - ew + 3, ty - 18, cx, ty - 18 + ed - 1, '#5280c4');
          }
          rect(cx - 2, baseY - 124, 4, 24, '#facc15');
          rect(cx - 4, baseY - 116, 8, 3, '#f59e0b');
          // เตาหลอมดาบข้างเจดีย์
          isoBox(cx + 24, baseY + 2, 7, 3.5, 11, '#64748b', '#475569', '#334155');
          rect(cx + 21, baseY - 4, 5, 5, '#f97316');
          rect(cx + 22, baseY - 2, 3, 3, '#fde047');
          barrel(cx - 24, baseY + 4);
          crate(cx - 31, baseY + 1);
        },
        { anchorX: 63, anchorY: 138 }
      );
    }

    if (id === 'maskshop') {
      return makeSprite(
        130,
        118,
        (tools) =>
          drawJapaneseBuilding(tools, {
            cx: 65,
            baseY: 100,
            wallW: 28,
            wallD: 14,
            wallH: 25,
            roofPeak: 22,
            wallLeft: '#ede9f2',
            wallRight: '#d0c7db',
            roofLight: '#6d28d9',
            roofDark: '#4c1d95',
            roofTrim: '#8b5cf6',
            windowColor: '#e9d5ff',
            bannerColor: '#a855f7',
            propsMode: 'vizard',
          }),
        { anchorX: 65, anchorY: 98 }
      );
    }

    return makeSprite(
      128,
      116,
      (tools) =>
        drawJapaneseBuilding(tools, {
          cx: 64,
          baseY: 98,
          wallW: 26,
          wallD: 13,
          wallH: 24,
          roofPeak: 21,
          wallLeft: '#eef5ef',
          wallRight: '#d0e0d4',
          roofLight: '#0f766e',
          roofDark: '#115e59',
          roofTrim: '#2dd4bf',
          windowColor: '#a7f3d0',
          bannerColor: '#10b981',
          propsMode: 'clinic',
        }),
      { anchorX: 64, anchorY: 96 }
    );
  });
}

// =========================================================
// 4. ซุ้มประตูมิติเซ็นไกมง & ประตูนรก (2.5D Gate Models)
// =========================================================
export function getHellGateSprite() {
  return getCached('hell-gate64', () =>
    makeSprite(
      96,
      102,
      ({ rect, poly, line, isoBox }) => {
        const cx = 48;
        const baseY = 90;
        // แท่นหินออบซิเดียนสีดำ-แดง
        isoBox(cx, baseY, 27, 13.5, 4, '#334155', '#1e293b', '#0f172a');
        isoBox(cx, baseY - 4, 21, 10.5, 3, '#475569', '#334155', '#1e293b');
        // เสาประตูนรกสีดำทมิฬคาดโซ่ทอง-แดง
        isoBox(cx - 15, baseY - 6, 4.5, 2.2, 40, '#1e293b', '#0f172a', '#334155');
        isoBox(cx + 15, baseY - 6, 4.5, 2.2, 40, '#1e293b', '#0f172a', '#334155');
        rect(cx - 17, baseY - 28, 5, 2, '#b91c1c');
        rect(cx + 12, baseY - 28, 5, 2, '#b91c1c');
        // บานประตูนรกโครงกระดูกเปิดอ้า
        poly([[cx - 14, baseY - 42], [cx - 6, baseY - 37], [cx - 6, baseY - 6], [cx - 14, baseY - 11]], '#27141a');
        poly([[cx + 6, baseY - 37], [cx + 14, baseY - 42], [cx + 14, baseY - 11], [cx + 6, baseY - 6]], '#27141a');
        rect(cx - 12, baseY - 26, 4, 4, '#f8fafc');
        rect(cx + 8, baseY - 26, 4, 4, '#f8fafc');
        // คานบนโค้งเขาปีศาจ & หัวกะโหลกอเวจีตรงกลาง
        poly([[cx - 26, baseY - 50], [cx, baseY - 64], [cx + 26, baseY - 50], [cx + 20, baseY - 43], [cx - 20, baseY - 43]], '#450a0a');
        line(cx - 26, baseY - 50, cx, baseY - 64, '#ef4444');
        line(cx, baseY - 64, cx + 26, baseY - 50, '#ef4444');
        rect(cx - 4, baseY - 58, 8, 7, '#f8fafc');
        rect(cx - 3, baseY - 55, 2, 2, '#ef4444');
        rect(cx + 1, baseY - 55, 2, 2, '#ef4444');
        // เขาสีทองสองข้างยอดประตู
        poly([[cx - 20, baseY - 52], [cx - 28, baseY - 68], [cx - 16, baseY - 58]], '#dc2626');
        poly([[cx + 20, baseY - 52], [cx + 28, baseY - 68], [cx + 16, baseY - 58]], '#dc2626');
      },
      { anchorX: 48, anchorY: 88 }
    )
  );
}

export function getSenkaimonSprite() {
  return getCached('senkaimon-gate64', () =>
    makeSprite(
      104,
      106,
      ({ rect, poly, line, isoBox }) => {
        const cx = 52;
        const baseY = 92;
        isoBox(cx, baseY, 30, 15, 5, '#94a3b8', '#64748b', '#475569');
        isoBox(cx, baseY - 5, 24, 12, 4, '#cbd5e1', '#94a3b8', '#64748b');
        isoBox(cx - 17, baseY - 7, 5, 2.5, 38, '#991b1b', '#dc2626', '#7f1d1d');
        isoBox(cx + 17, baseY - 7, 5, 2.5, 38, '#991b1b', '#dc2626', '#7f1d1d');
        poly([[cx - 17, baseY - 38], [cx - 7, baseY - 34], [cx - 7, baseY - 6], [cx - 17, baseY - 10]], '#3f2a1d');
        poly([[cx + 7, baseY - 34], [cx + 17, baseY - 38], [cx + 17, baseY - 10], [cx + 7, baseY - 6]], '#3f2a1d');
        rect(cx - 13, baseY - 26, 3, 4, '#facc15');
        rect(cx + 10, baseY - 26, 3, 4, '#facc15');
        rect(cx - 25, baseY - 50, 50, 5, '#7f1d1d');
        poly([[cx, baseY - 72], [cx + 38, baseY - 54], [cx + 31, baseY - 45], [cx - 31, baseY - 45], [cx - 38, baseY - 54]], '#1e293b');
        line(cx - 30, baseY - 55, cx + 30, baseY - 55, '#64748b');
        rect(cx - 3, baseY - 77, 6, 5, '#facc15');
      },
      { anchorX: 52, anchorY: 90 }
    )
  );
}

// =========================================================
// 5. บ้านเรือนหมู่บ้านลูคอนไก ค่ายโจร ปากถ้ำ และพร็อพตกแต่งโลก
// =========================================================
export function getRukongaiSprite(kind, roofHex = '#9a542c') {
  return getCached(`rukongai64:${kind}:${roofHex}`, () => {
    if (kind === 'watchtower') {
      return makeSprite(
        60,
        82,
        ({ rect, poly, isoBox }) => {
          isoBox(30, 70, 12, 6, 7, '#64748b', '#94a3b8', '#475569');
          isoBox(30, 63, 10, 5, 26, '#e2e8f0', '#cbd5e1', '#94a3b8');
          rect(27, 42, 6, 7, '#1e293b');
          poly([[30, 16], [47, 35], [30, 44], [13, 35]], roofHex);
        },
        { anchorX: 30, anchorY: 70 }
      );
    }

    if (kind === 'pagoda_small') {
      return makeSprite(
        82,
        120,
        ({ rect, line, poly, isoBox }) => {
          const cx = 41;
          const baseY = 108;
          isoBox(cx, baseY, 16, 8, 5, '#94a3b8', '#64748b', '#475569');
          for (let tier = 0; tier < 3; tier++) {
            const w = 13 - tier * 2;
            const d = w * 0.5;
            const ty = baseY - 5 - tier * 22;
            isoBox(cx, ty, w, d, 14, '#cbd5e1', '#f0ece1', '#d8d2c5');
            const ew = w + 7;
            const ed = d + 3.5;
            poly([[cx, ty - 24], [cx + ew, ty - 14], [cx, ty - 14 + ed], [cx - ew, ty - 14]], '#1e3a5f');
            poly([[cx, ty - 24], [cx, ty - 14 + ed], [cx - ew, ty - 14]], '#2b4c7e');
            line(cx - ew + 2, ty - 16, cx, ty - 16 + ed - 1, '#5280c4');
          }
          rect(cx - 1, baseY - 90, 2, 16, '#facc15');
        },
        { anchorX: 41, anchorY: 108 }
      );
    }

    if (kind === 'pavilion') {
      return makeSprite(
        104,
        96,
        (tools) =>
          drawJapaneseBuilding(tools, {
            cx: 52,
            baseY: 84,
            wallW: 22,
            wallD: 11,
            wallH: 20,
            roofPeak: 18,
            wallLeft: '#f5f2eb',
            wallRight: '#dcd6c8',
            roofLight: '#294c80',
            roofDark: '#1b355c',
            roofTrim: '#5280c4',
            hasStonePatio: false,
          }),
        { anchorX: 52, anchorY: 82 }
      );
    }

    if (kind === 'tent') {
      return makeSprite(
        56,
        48,
        ({ poly, line, rect }) => {
          const cx = 28;
          const baseY = 40;
          poly([[cx, baseY - 28], [cx + 20, baseY - 6], [cx, baseY + 5], [cx - 20, baseY - 6]], '#d2b98c');
          poly([[cx, baseY - 28], [cx, baseY + 5], [cx - 20, baseY - 6]], '#b59a6e');
          poly([[cx - 7, baseY - 2], [cx, baseY - 14], [cx + 4, baseY + 2]], '#291e14');
          line(cx, baseY - 30, cx, baseY - 24, '#5c3a21');
          rect(cx - 1, baseY - 32, 2, 3, '#94a3b8');
        },
        { anchorX: 28, anchorY: 40 }
      );
    }

    if (kind === 'cave') {
      return makeSprite(
        128,
        88,
        ({ poly, line, rect }) => {
          const cx = 64;
          const baseY = 80;
          poly([[cx - 56, baseY], [cx - 34, 30], [cx - 8, 12], [cx + 20, 20], [cx + 48, 36], [cx + 58, baseY]], '#57534e');
          poly([[cx - 48, baseY], [cx - 26, 36], [cx - 6, 18], [cx + 8, 38], [cx, baseY]], '#78716c');
          poly([[cx - 17, baseY], [cx - 14, 46], [cx, 38], [cx + 14, 46], [cx + 17, baseY]], '#0f172a');
          rect(cx - 22, baseY - 18, 4, 18, '#44403c');
          rect(cx + 18, baseY - 18, 4, 18, '#44403c');
          rect(cx - 22, baseY - 21, 4, 3, '#a855f7');
          rect(cx + 18, baseY - 21, 4, 3, '#a855f7');
          line(cx - 8, 12, cx - 26, 36, '#a8a29e');
        },
        { anchorX: 64, anchorY: 78 }
      );
    }

    const isMansion = kind === 'mansion';
    const isThatch = kind === 'thatch';
    return makeSprite(
      100,
      92,
      (tools) =>
        drawJapaneseBuilding(tools, {
          cx: 50,
          baseY: 80,
          wallW: isMansion ? 22 : 19,
          wallD: isMansion ? 11 : 9.5,
          wallH: isMansion ? 20 : 17,
          roofPeak: isMansion ? 18 : 15,
          wallLeft: isThatch ? '#e0ceb2' : '#ebe4d8',
          wallRight: isThatch ? '#bfa989' : '#cfc5b4',
          roofLight: roofHex,
          roofDark: '#69391c',
          roofTrim: isThatch ? '#b58952' : '#c77f4e',
          hasStonePatio: false,
          hasDormer: isMansion,
        }),
      { anchorX: 50, anchorY: 78 }
    );
  });
}

export function getWorldPropSprite(kind, variant = 0) {
  const v = variant % 2;
  return getCached(`prop64:${kind}:${v}`, () => {
    if (kind === 'streetlamp') {
      return makeSprite(
        28,
        54,
        ({ rect, px }) => {
          rect(13, 15, 2, 34, '#334155');
          rect(11, 46, 6, 4, '#475569');
          rect(6, 16, 16, 2, '#334155');
          rect(6, 18, 4, 6, '#fde047');
          rect(18, 18, 4, 6, '#fde047');
          px(7, 20, '#fffbeb');
          px(19, 20, '#fffbeb');
          rect(5, 15, 6, 1, '#1e293b');
          rect(17, 15, 6, 1, '#1e293b');
        },
        { anchorX: 14, anchorY: 50 }
      );
    }

    if (kind === 'toro') {
      return makeSprite(
        26,
        42,
        ({ rect, poly }) => {
          rect(10, 33, 6, 4, '#64748b');
          rect(12, 21, 2, 12, '#94a3b8');
          rect(9, 15, 8, 6, '#cbd5e1');
          rect(11, 16, 4, 4, '#fde047');
          poly([[13, 7], [21, 15], [5, 15]], '#64748b');
        },
        { anchorX: 13, anchorY: 37 }
      );
    }

    if (kind === 'banner') {
      return makeSprite(
        22,
        48,
        ({ rect, px }) => {
          rect(10, 7, 2, 36, '#5c3a21');
          rect(6, 8, 8, 2, '#5c3a21');
          rect(6, 10, 6, 21, v === 0 ? '#dc2626' : '#2563eb');
          px(8, 15, '#facc15');
          px(9, 18, '#facc15');
          px(8, 21, '#facc15');
        },
        { anchorX: 11, anchorY: 43 }
      );
    }

    if (kind === 'sakura' || kind === 'tree' || kind === 'pine') {
      return makeSprite(
        56,
        72,
        ({ rect, px }) => {
          rect(25, 42, 6, 22, '#5c3a21');
          rect(27, 43, 3, 21, '#784e2e');
          const blob = (bx, by, r, col) => {
            for (let y = -r; y <= r; y++) {
              for (let x = -r; x <= r; x++) {
                if (x * x + y * y <= r * r) px(bx + x, by + y, col);
              }
            }
          };
          if (kind === 'pine') {
            blob(28, 34, 15, '#194a29');
            blob(20, 32, 10, '#226337');
            blob(36, 32, 10, '#226337');
            blob(28, 22, 13, '#226337');
            blob(24, 19, 8, '#30854b');
            blob(28, 12, 8, '#30854b');
            return;
          }
          const cMain = kind === 'sakura' ? '#f472b6' : v === 0 ? '#2e6e3f' : '#377d49';
          const cHi = kind === 'sakura' ? '#fbcfe8' : v === 0 ? '#4ea160' : '#5bb36d';
          const cSh = kind === 'sakura' ? '#db2777' : '#1e4d2b';
          blob(28, 32, 15, cSh);
          blob(19, 28, 11, cMain);
          blob(37, 29, 11, cMain);
          blob(28, 21, 13, cMain);
          blob(23, 17, 8, cHi);
          blob(34, 21, 7, cHi);
        },
        { anchorX: 28, anchorY: 64 }
      );
    }

    if (kind === 'farm') {
      return makeSprite(
        60,
        36,
        ({ rect, poly, px }) => {
          poly([[30, 6], [54, 18], [30, 30], [6, 18]], '#5a3d28');
          poly([[30, 9], [49, 18], [30, 27], [11, 18]], '#472e1d');
          for (let i = 0; i < 6; i++) {
            const gx = 18 + i * 5;
            const gy = 15 + (i % 2) * 5;
            rect(gx, gy, 3, 3, v === 0 ? '#4ade80' : '#facc15');
            px(gx + 1, gy - 1, v === 0 ? '#bbf7d0' : '#86efac');
          }
        },
        { anchorX: 30, anchorY: 27 }
      );
    }

    if (kind === 'scarecrow') {
      return makeSprite(
        32,
        44,
        ({ rect, poly }) => {
          rect(15, 19, 3, 19, '#6b4226');
          rect(7, 22, 18, 3, '#9a6236');
          rect(12, 19, 9, 11, '#b91c1c');
          rect(13, 11, 6, 7, '#e5c199');
          poly([[16, 5], [25, 11], [7, 11]], '#ca8a04');
        },
        { anchorX: 16, anchorY: 38 }
      );
    }

    if (kind === 'well') {
      return makeSprite(
        44,
        48,
        ({ rect, poly, isoBox }) => {
          isoBox(22, 38, 11, 5.5, 9, '#38bdf8', '#94a3b8', '#64748b');
          rect(12, 19, 3, 18, '#5c3a21');
          rect(29, 19, 3, 18, '#5c3a21');
          poly([[22, 8], [36, 19], [8, 19]], '#9e5832');
        },
        { anchorX: 22, anchorY: 38 }
      );
    }

    if (kind === 'fence') {
      return makeSprite(
        46,
        30,
        ({ rect, line }) => {
          for (let i = 0; i < 4; i++) {
            rect(7 + i * 10, 16 - i * 2, 3, 11, '#8c5a32');
          }
          line(7, 19, 39, 13, '#a67042');
          line(7, 24, 39, 18, '#6b4226');
        },
        { anchorX: 23, anchorY: 27 }
      );
    }

    if (kind === 'barrel' || kind === 'crate') {
      return makeSprite(
        34,
        32,
        ({ barrel, crate }) => {
          if (kind === 'barrel') {
            barrel(13, 24);
            barrel(22, 21);
          } else {
            crate(16, 23);
            crate(24, 19);
          }
        },
        { anchorX: 17, anchorY: 26 }
      );
    }

    if (kind === 'cactus') {
      return makeSprite(
        28,
        42,
        ({ rect }) => {
          rect(12, 11, 5, 25, '#15803d');
          rect(6, 17, 6, 3, '#16a34a');
          rect(6, 13, 3, 6, '#16a34a');
          rect(17, 20, 6, 3, '#16a34a');
          rect(20, 16, 3, 6, '#16a34a');
        },
        { anchorX: 14, anchorY: 36 }
      );
    }

    if (kind === 'tomb') {
      return makeSprite(
        28,
        36,
        ({ rect }) => {
          rect(9, 26, 11, 5, '#475569');
          rect(11, 13, 7, 13, '#94a3b8');
          rect(12, 11, 5, 2, '#cbd5e1');
        },
        { anchorX: 14, anchorY: 31 }
      );
    }

    if (kind === 'deadtree') {
      return makeSprite(
        40,
        54,
        ({ rect, line }) => {
          rect(19, 26, 4, 22, '#473c38');
          line(19, 28, 9, 16, '#574a45');
          line(22, 25, 32, 14, '#574a45');
          line(20, 26, 20, 11, '#574a45');
        },
        { anchorX: 20, anchorY: 48 }
      );
    }

    if (kind === 'ruin' || kind === 'obelisk') {
      const cTop = kind === 'obelisk' ? '#c084fc' : '#cbd5e1';
      const cLeft = kind === 'obelisk' ? '#581c87' : '#94a3b8';
      const cRight = kind === 'obelisk' ? '#3b0764' : '#64748b';
      return makeSprite(
        34,
        52,
        ({ isoBox }) => {
          isoBox(17, 44, 7, 3.5, kind === 'obelisk' ? 28 : 20, cTop, cLeft, cRight);
        },
        { anchorX: 17, anchorY: 44 }
      );
    }

    return makeSprite(
      34,
      32,
      ({ poly, rect }) => {
        if (kind === 'campfire') {
          rect(9, 20, 16, 4, '#5c3a21');
          poly([[17, 8], [24, 20], [10, 20]], '#f97316');
          rect(15, 14, 4, 6, '#fde047');
        } else {
          poly([[17, 9], [27, 19], [17, 26], [7, 19]], '#94a3b8');
          poly([[17, 9], [17, 26], [7, 19]], '#cbd5e1');
        }
      },
      { anchorX: 17, anchorY: 26 }
    );
  });
}

// วางสไปรท์พิกเซลลง Canvas หลักโดยปิด Smoothing เพื่อความคมกริบ
export function blitPixelSprite(ctx, sprite, wx, wy) {
  if (!sprite) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite.canvas, Math.round(wx - sprite.anchorX), Math.round(wy - sprite.anchorY), sprite.drawW, sprite.drawH);
  ctx.restore();
}

// แสงอุ่นจากโคมไฟถนนตกกระทบพื้นหินศิลา
export function drawLampGlow(ctx, wx, wy, nowSec) {
  const flicker = 0.94 + 0.06 * Math.sin(nowSec * 6 + wx * 0.1);
  const r = 48 * flicker;
  const g = ctx.createRadialGradient(wx, wy, 2, wx, wy, r);
  g.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
  g.addColorStop(0.5, 'rgba(249, 115, 22, 0.12)');
  g.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(wx, wy, r, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ป้ายชื่อสิ่งปลูกสร้างแบบสะอาดตา
export function drawCleanNameplate(ctx, wx, yTop, label, isHovered, accent = '#f59e0b') {
  ctx.save();
  ctx.font = 'bold 11px sans-serif';
  const tw = ctx.measureText(label).width + 14;
  const x0 = Math.round(wx - tw / 2);
  const y0 = Math.round(yTop - 10);

  ctx.fillStyle = isHovered ? 'rgba(245, 158, 11, 0.94)' : 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, tw, 17, 4);
  ctx.fill();

  ctx.strokeStyle = isHovered ? '#fef3c7' : accent;
  ctx.globalAlpha = isHovered ? 1 : 0.45;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.fillStyle = isHovered ? '#0f172a' : '#f8fafc';
  ctx.textAlign = 'center';
  ctx.fillText(label, wx, y0 + 12);
  ctx.restore();
}
