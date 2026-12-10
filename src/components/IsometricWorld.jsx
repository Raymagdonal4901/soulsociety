import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Home, MapPin, Heart, Sparkles, RotateCcw, ZoomIn, ZoomOut, Grid } from 'lucide-react';
import {
  MAP_SIZE,
  TILE_W,
  TILE_H,
  SOUL_MAP_OVERLAY,
  SPAWN_POINTS,
  TOWN_BUILDINGS,
  TOWN_GATES,
  WORLD_ZONES,
  gridToIso,
  isoToGrid,
  isInTown,
  isBlockedTile,
  isWalkableTile,
  getTileCollisionInfo,
  getZoneAt,
} from '../data/worldMap';
import { getHellGateSprite, blitPixelSprite, drawCleanNameplate } from '../utils/soulModels';
import {
  HUMAN_MAP_OVERLAY,
  HUMAN_LANDMARKS,
  getHumanTileCollisionInfo,
  isHumanBlockedTile,
  createHumanCityCars,
  createHumanCityMonsters,
} from '../data/humanWorldMap';
import {
  HUECO_MAP_OVERLAY,
  HUECO_LANDMARKS,
  getHuecoTileCollisionInfo,
  isHuecoBlockedTile,
  createHuecoMundoMonsters,
} from '../data/huecoMundoMap';
import { isSignatureWeaponMatch, resolveWeaponDisplay } from '../data/weapons';
import { resolveArrancarDisplay } from '../data/arrancars';
import { canUnitEquipMask, getMaskFacePlacement } from '../data/masks';
import { getPixelMaskCanvas } from '../utils/pixelMask';
import { getRarityVisual } from '../data/rarityEffects';
import { CharacterAvatar } from './CharacterAvatar';
import { drawModularCharacterToCanvas } from '../utils/modularCharacter';

const SOUL_WARP_GATE = SPAWN_POINTS.senkaimon;
const SOUL_HELL_GATE = SPAWN_POINTS.hellGate;
const HUMAN_RETURN_GATE = SPAWN_POINTS.humanReturn;
const HUECO_RETURN_GATE = SPAWN_POINTS.huecoReturn;

function pickWalkableSpot(baseGx, baseGy) {
  if (isWalkableTile(baseGx, baseGy) && !isInTown(baseGx, baseGy)) {
    return { gx: baseGx, gy: baseGy };
  }
  for (let r = 0.6; r <= 3.0; r += 0.6) {
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const nx = baseGx + Math.cos(ang) * r;
      const ny = baseGy + Math.sin(ang) * r;
      if (isWalkableTile(nx, ny) && !isInTown(nx, ny)) {
        return { gx: nx, gy: ny };
      }
    }
  }
  return { gx: baseGx, gy: baseGy };
}

// สร้างมอนสเตอร์และบอสประจำทั้ง 10 โซน (ไล่เลเวล Lv.1 ถึง Lv.99 ต่อเนื่อง)
function createInitialEnemies(stages) {
  const list = [];
  for (const z of WORLD_ZONES) {
    const stageData = stages[z.stage - 1];
    const levels = z.monsterLevels || [z.stage * 8 - 4, z.stage * 8 - 2, z.stage * 8];
    // มอนสเตอร์ทั่วไป 3 ตัวต่อโซน
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2 + z.stage;
      const dist = 1.6 + (i % 2) * 0.9;
      const spot = pickWalkableSpot(z.cx + Math.cos(angle) * dist, z.cy + Math.sin(angle) * dist);
      const gx = spot.gx;
      const gy = spot.gy;
      const lv = levels[i] ?? z.stage * 8;
      const power = Math.floor(11 * Math.pow(1.055, lv - 1));
      const rewardToken = Math.max(10, Math.round(stageData.monster.rewardToken * (0.7 + i * 0.2)));
      const rewardExp = Math.max(20, Math.round(stageData.monster.rewardExp * (0.7 + i * 0.2)));
      const mobNo = String(((z.stage - 1) * 5 + i + 1)).padStart(2, '0');
      list.push({
        id: `z${z.stage}-m${i}`,
        stage: z.stage,
        level: lv,
        isBoss: false,
        name: `อสูรวิญญาณ Lv.${lv}`,
        image: stageData?.monster?.image || `/monsters/monster_${mobNo}.png`,
        power,
        rewardToken,
        rewardExp,
        maxHp: power * 3,
        hp: power * 3,
        gx,
        gy,
        homeGx: gx,
        homeGy: gy,
        kind: z.enemyKind,
        color: z.enemyColor,
        respawnAt: 0,
        hitFlash: 0,
        atkCooldown: 0,
      });
    }
    // บอสประจำโซน 1 ตัว
    const bossLv = z.bossLevel ?? z.stage * 9;
    const bossPower = Math.floor(18 * Math.pow(1.057, bossLv - 1));
    const bossNo = String(z.stage).padStart(2, '0');
    list.push({
      id: `z${z.stage}-boss`,
      stage: z.stage,
      level: bossLv,
      isBoss: true,
      name: `จอมอสูรชั้น ${z.stage} Lv.${bossLv} (BOSS)`,
      image: stageData?.boss?.image || `/monsters/boss_${bossNo}.png`,
      power: bossPower,
      rewardToken: stageData.boss.rewardToken,
      rewardExp: stageData.boss.rewardExp,
      maxHp: bossPower * 4,
      hp: bossPower * 4,
      gx: z.cx,
      gy: z.cy,
      homeGx: z.cx,
      homeGy: z.cy,
      kind: z.enemyKind,
      color: '#ef4444',
      respawnAt: 0,
      hitFlash: 0,
      atkCooldown: 0,
    });
  }
  return list;
}

export function IsometricWorld({
  visible = true,
  activeChar,
  allUnits,
  stages,
  getUnitPower,
  currentStage,
  onSelectStage,
  onDefeatEnemy,
  onDropWeapon,
  onClearHumanWorld,
  onClearHuecoMundo,
  onOpenPanel,
  onLog,
}) {
  const canvasRef = useRef(null);
  const imgCacheRef = useRef({});
  const keysRef = useRef({});
  const zoomRef = useRef(0.84);
  const debugGridRef = useRef(false);

  const [worldMode, setWorldMode] = useState('soul');
  const [zoomUi, setZoomUi] = useState(0.84);
  const [showDebugGrid, setShowDebugGrid] = useState(false);
  const [hudState, setHudState] = useState({
    hp: 100,
    maxHp: 100,
    zoneName: 'เซเรเทย์ • นครโซลโซไซตี้ (Safe Zone)',
    zoneStage: 0,
    gx: 23.5,
    gy: 25.8,
    unitDots: [],
    humanKills: 0,
    humanCleared: false,
    humanEnemyDots: [],
    huecoKills: 0,
    huecoCleared: false,
    huecoEnemyDots: [],
  });

  // Refs สำหรับอัปเดตลูป 60fps โดยไม่ต้องรีสตาร์ท canvas
  const propsRef = useRef({
    activeChar,
    allUnits,
    getUnitPower,
    currentStage,
    onDefeatEnemy,
    onDropWeapon,
    onClearHumanWorld,
    onClearHuecoMundo,
    onOpenPanel,
    onSelectStage,
    onLog,
  });
  useEffect(() => {
    propsRef.current = {
      activeChar,
      allUnits,
      getUnitPower,
      currentStage,
      onDefeatEnemy,
      onDropWeapon,
      onClearHumanWorld,
      onClearHuecoMundo,
      onOpenPanel,
      onSelectStage,
      onLog,
    };
  });

  const simRef = useRef({
    worldMode: 'soul',
    spirit: {
      gx: SPAWN_POINTS.soulPlayer.gx,
      gy: SPAWN_POINTS.soulPlayer.gy,
      targetGx: null,
      targetGy: null,
      facingLeft: false,
      walkPhase: 0,
    },
    hunters: [],
    enemies: createInitialEnemies(stages),
    humanEnemies: createHumanCityMonsters(),
    humanCars: createHumanCityCars(),
    humanKills: 0,
    humanCleared: false,
    huecoEnemies: createHuecoMundoMonsters(),
    huecoKills: 0,
    huecoCleared: false,
    popups: [],
    slashes: [],
    hoverBuildingId: null,
    lastZoneStage: 0,
  });

  // โหลดรูปสไปรท์ลง Cache
  const getImg = (src) => {
    if (!src) return null;
    const cache = imgCacheRef.current;
    if (cache[src]) return cache[src].complete && cache[src].naturalWidth > 0 ? cache[src] : null;
    const img = new Image();
    img.src = src;
    cache[src] = img;
    return null;
  };

  // ซิงค์ตัวละครที่สุ่มมาทั้งหมดให้เป็น Hunter ออกล่าอัตโนมัติในแผนที่
  useEffect(() => {
    const sim = simRef.current;
    const prevMap = new Map(sim.hunters.map((h) => [h.id, h]));
    sim.hunters = allUnits.map((unit, i) => {
      const power = getUnitPower ? getUnitPower(unit) : unit.baseAtk || 15;
      const maxHp = Math.max(120, 100 + power * 2);
      const existing = prevMap.get(unit.id);
      if (existing) {
        const ratio = existing.hp / Math.max(1, existing.maxHp);
        return {
          ...existing,
          unit,
          power,
          maxHp,
          hp: Math.min(maxHp, Math.max(20, Math.round(maxHp * ratio))),
        };
      }
      const angle = (i * 2.1) % (Math.PI * 2);
      return {
        id: unit.id,
        unit,
        power,
        gx: 23.5 + Math.cos(angle) * (1.6 + (i % 3) * 0.7),
        gy: 25.4 + Math.sin(angle) * (1.2 + (i % 2) * 0.6),
        manualGx: null,
        manualGy: null,
        facingLeft: false,
        walkPhase: i,
        swingTimer: 0,
        hp: maxHp,
        maxHp,
        atkCooldown: 0,
        healing: false,
      };
    });
  }, [allUnits, getUnitPower]);

  // รับปุ่ม WASD / ลูกศร
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysRef.current[k] = true;
      }
    };
    const onKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // ซิงค์ขนาด Canvas เมื่อสลับกลับมาที่หน้าแผนที่โลก 2.5D
  useEffect(() => {
    if (!visible || !canvasRef.current) return;
    window.dispatchEvent(new Event('resize'));
  }, [visible]);

  const getCameraTarget = () => {
    const sim = simRef.current;
    const focusId = propsRef.current.activeChar?.id;
    return sim.hunters.find((h) => h.id === focusId) || sim.hunters[0] || sim.spirit;
  };

  // วาร์ปกลับเมือง
  const warpToTown = () => {
    const p = getCameraTarget();
    p.gx = SPAWN_POINTS.soulPlayer.gx;
    p.gy = SPAWN_POINTS.soulPlayer.gy;
    p.manualGx = null;
    p.manualGy = null;
    p.targetGx = null;
    p.targetGy = null;
    if ('hp' in p) p.hp = p.maxHp;
    onLog?.('🏙️ วาร์ปกลับเมืองหลักเซเรเทย์ และฟื้นฟูพลังชีวิตเต็มแล้ว');
  };

  // วาร์ปไปยังหน้าทางเข้าโซนที่เลือกจาก Mini-map
  const warpToZone = (zone) => {
    const p = getCameraTarget();
    p.gx = zone.cx;
    p.gy = zone.cy + 2.2;
    p.manualGx = null;
    p.manualGy = null;
    p.targetGx = null;
    p.targetGy = null;
    onSelectStage?.(zone.stage);
    onLog?.(`🧭 วาร์ปไปยังชั้นที่ ${zone.stage}: ${zone.name}`);
  };

  // เปิดประตูวาปเข้าสู่โลกมนุษย์ (เมืองคาราคุระ 100 มอนสเตอร์)
  const enterHumanWorld = () => {
    const sim = simRef.current;
    sim.worldMode = 'human';
    setWorldMode('human');
    sim.spirit.gx = SPAWN_POINTS.humanPlayer.gx;
    sim.spirit.gy = SPAWN_POINTS.humanPlayer.gy;
    sim.spirit.targetGx = null;
    sim.spirit.targetGy = null;
    sim.hunters.forEach((h, i) => {
      const ang = (i * 1.9) % (Math.PI * 2);
      h.gx = SPAWN_POINTS.humanPlayer.gx + Math.cos(ang) * 1.1;
      h.gy = SPAWN_POINTS.humanPlayer.gy + Math.sin(ang) * 1.1;
      h.manualGx = null;
      h.manualGy = null;
      h.healing = false;
      h.hp = h.maxHp;
    });
    sim.popups = [];
    sim.slashes = [];
    onLog?.('🌀 เปิดประตูเซนไคมอน! วาร์ปสู่โลกมนุษย์ (กำจัดมอนสเตอร์ให้ครบ 100 ตัวเพื่อรับรางวัลใหญ่)');
  };

  // เปิดประตูนรกทะลุมิติสู่ฮูเอโกมุนโด้ (100 อารันคาร์ & เอสปาด้า)
  const enterHuecoMundo = () => {
    const sim = simRef.current;
    sim.worldMode = 'hueco';
    setWorldMode('hueco');
    sim.spirit.gx = SPAWN_POINTS.huecoPlayer.gx;
    sim.spirit.gy = SPAWN_POINTS.huecoPlayer.gy;
    sim.spirit.targetGx = null;
    sim.spirit.targetGy = null;
    sim.hunters.forEach((h, i) => {
      const ang = (i * 1.9) % (Math.PI * 2);
      h.gx = SPAWN_POINTS.huecoPlayer.gx + Math.cos(ang) * 1.1;
      h.gy = SPAWN_POINTS.huecoPlayer.gy + Math.sin(ang) * 1.1;
      h.manualGx = null;
      h.manualGy = null;
      h.healing = false;
      h.hp = h.maxHp;
    });
    sim.popups = [];
    sim.slashes = [];
    onLog?.('🔥 เปิดประตูนรก! ทะลุมิติสู่ฮูเอโกมุนโด้ (กำจัดอสูรและเอสปาด้าครบ 100 ตัวเพื่อรับรางวัลใหญ่)');
  };

  // รีเซ็ตมอนสเตอร์ 100 ตัวในฮูเอโกมุนโด้เพื่อล่าซ้ำ
  const resetHuecoMundoInvasion = () => {
    const sim = simRef.current;
    sim.huecoEnemies = createHuecoMundoMonsters();
    sim.huecoKills = 0;
    sim.huecoCleared = false;
    sim.hunters.forEach((h) => {
      h.hp = h.maxHp;
      h.healing = false;
    });
    onLog?.('🔄 รีเซ็ตอสูรและเอสปาด้า 100 ตัวในฮูเอโกมุนโด้แล้ว!');
  };

  // วาร์ปกลับโซลโซไซตี้
  const returnToSoulSociety = () => {
    const sim = simRef.current;
    sim.worldMode = 'soul';
    setWorldMode('soul');
    sim.spirit.gx = SPAWN_POINTS.soulPlayer.gx;
    sim.spirit.gy = SPAWN_POINTS.soulPlayer.gy;
    sim.hunters.forEach((h, i) => {
      const ang = (i * 2.1) % (Math.PI * 2);
      h.gx = SPAWN_POINTS.soulPlayer.gx + Math.cos(ang) * 1.6;
      h.gy = SPAWN_POINTS.soulPlayer.gy - 0.4 + Math.sin(ang) * 1.2;
      h.manualGx = null;
      h.manualGy = null;
      h.healing = false;
      h.hp = h.maxHp;
    });
    sim.popups = [];
    sim.slashes = [];
    onLog?.('🏙️ วาร์ปกลับสู่โซลโซไซตี้เรียบร้อย');
  };

  // รีเซ็ตมอนสเตอร์ 100 ตัวในโลกมนุษย์เพื่อล่าซ้ำ
  const resetHumanWorldInvasion = () => {
    const sim = simRef.current;
    sim.humanEnemies = createHumanCityMonsters();
    sim.humanKills = 0;
    sim.humanCleared = false;
    sim.hunters.forEach((h) => {
      h.hp = h.maxHp;
      h.healing = false;
    });
    onLog?.('🔄 รีเซ็ตมอนสเตอร์ 100 ตัวในโลกมนุษย์แล้ว! ลุยล่าต่อได้เลย');
  };

  // ลูปหลัก Canvas 60fps
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // จุดโต้ตอบอาคารหลักบนฉากภาพแผนที่ (ไม่วาดตัวอาคารทับงานภาพ)
    const drawTownBuilding = (b, wx, wy, isHovered, nowSec) => {
      const baseY = wy + TILE_H / 2;
      const pulse = 0.65 + 0.35 * Math.sin(nowSec * 3.5 + b.gx);

      // วงแหวนแสงใต้จุดทางเข้าอาคารให้รู้ว่าคลิกโต้ตอบได้
      ctx.save();
      ctx.strokeStyle = isHovered ? '#fde047' : b.color || '#f59e0b';
      ctx.lineWidth = isHovered ? 2.4 : 1.5;
      ctx.globalAlpha = isHovered ? 0.95 : 0.45 * pulse;
      ctx.beginPath();
      ctx.ellipse(wx, baseY + 4, isHovered ? 30 : 21, isHovered ? 13 : 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const ly = b.id === 'tower' ? baseY - 102 : b.id === 'smith' ? baseY - 82 : baseY - 54;
      drawCleanNameplate(ctx, wx, ly, b.label, isHovered, b.color);
    };

    // ประตูวาปเซ็นไกมง + มิติพลังงาน & ผีเสื้อนรก (วางตรงลานกว้างบนภาพทั้งโซลโซไซตี้และโลกมนุษย์)
    const drawWarpGate = (wx, wy, label, isHovered, nowSec) => {
      const baseY = wy + TILE_H / 2;
      const pulse = 1 + Math.sin(nowSec * 4) * 0.08;
      const vortexY = baseY - 20;

      ctx.save();
      ctx.translate(wx, vortexY);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 * pulse);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.45, '#38bdf8');
      grad.addColorStop(0.85, '#c026d3');
      grad.addColorStop(1, 'rgba(192, 38, 211, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#fef08a' : '#7dd3fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // ผีเสื้อนรก (Hell Butterfly) บินวนรอบประตูเซ็นไกมง
      for (let i = 0; i < 3; i++) {
        const ang = nowSec * 1.9 + i * 2.1;
        const bx = wx + Math.cos(ang) * (18 + i * 5);
        const by = vortexY - 6 + Math.sin(ang * 1.6) * 9;
        const wing = Math.abs(Math.sin(nowSec * 14 + i * 2));
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx - 1, by - 2, 2, 4);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(bx - 4 * wing - 1, by - 2, 3 * wing + 1, 3);
        ctx.fillRect(bx + 1, by - 2, 3 * wing + 1, 3);
      }

      drawCleanNameplate(ctx, wx, baseY - 56, `🦋 ${label}`, isHovered, '#38bdf8');
    };

    // ประตูนรก (Hell Gate) สำหรับวาร์ปข้ามมิติสู่ฮูเอโกมุนโด้
    const drawHellGate = (wx, wy, label, isHovered, nowSec) => {
      const baseY = wy + TILE_H / 2;
      const pulse = 1 + Math.sin(nowSec * 4.8) * 0.1;

      blitPixelSprite(ctx, getHellGateSprite(), wx, baseY);

      // วังวนเปลวไฟอเวจีสีแดง-ดำ-ม่วงกลางประตูนรก
      ctx.save();
      ctx.translate(wx, baseY - 26);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 21 * pulse);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.35, '#ef4444');
      grad.addColorStop(0.75, '#7f1d1d');
      grad.addColorStop(1, 'rgba(30, 27, 75, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // สะเก็ดไฟอเวจีลอยขึ้นรอบเสาประตูนรก
      for (let i = 0; i < 4; i++) {
        const p = (nowSec * 0.9 + i * 0.25) % 1;
        const ex = wx + Math.sin(nowSec * 3.5 + i * 1.7) * 16;
        const ey = baseY - 12 - p * 44;
        ctx.fillStyle = i % 2 === 0 ? `rgba(248, 113, 113, ${1 - p})` : `rgba(251, 191, 36, ${1 - p})`;
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }

      drawCleanNameplate(ctx, wx, baseY - 94, `🔥 ${label}`, isHovered, '#ef4444');
    };

    // รถยนต์และรถบัสที่วิ่งบนถนนเมืองมนุษย์
    const drawCityCar = (car, wx, wy) => {
      const baseY = wy + TILE_H / 2;
      const len = car.isBus ? 26 : 16;
      const h = car.isBus ? 14 : 9;
      ctx.save();
      ctx.translate(wx, baseY - 3);
      // เงารถ
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 4, len * 0.65, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // ตัวถังรถ
      ctx.fillStyle = car.color;
      ctx.fillRect(-len / 2, -h, len, h);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-len / 2, -h, len, h);
      // หลังคา / กระจกรถ
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(-len * 0.3, -h - 4, len * 0.6, 5);
      // ล้อรถ
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-len * 0.35, -1, 4, 3);
      ctx.fillRect(len * 0.2, -1, 4, 3);
      // ไฟหน้ารถ
      ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
      const lightX = car.dir > 0 ? len / 2 : -len / 2 - 4;
      ctx.fillRect(lightX, -5, 4, 3);
      ctx.restore();
    };

    const drawUnitSprite = (unit, wx, wy, walkPhase, facingLeft, swingTimer, hp, maxHp, isPlayer, nowSec = 0) => {
      const baseY = wy + TILE_H / 2;
      const bob = Math.abs(Math.sin(walkPhase)) * 3.5;
      const weapon = unit?.equippedWeapon;
      const wStage = weapon?.stage ?? 1;
      const isStage2 = wStage >= 2;
      const isStage3 = wStage >= 3;
      const isSig = isSignatureWeaponMatch(unit, weapon);
      const auraHex = weapon?.effectColor || '#fbbf24';

      // เงาใต้เท้า + ออร่าขั้น 2 / ขั้น 3 ปลดปล่อยวิญญาณ
      ctx.fillStyle = isPlayer ? 'rgba(251, 191, 36, 0.38)' : 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(wx, baseY + 3, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isStage2 || isSig) {
        const pulse = 0.5 + 0.3 * Math.sin(nowSec * 5 + wx * 0.05);
        ctx.save();
        ctx.strokeStyle = auraHex;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = isStage3 ? 2.8 : isStage2 ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.ellipse(wx, baseY + 3, isStage3 ? 26 : 22, isStage3 ? 12 : 10, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (isStage3) {
          ctx.strokeStyle = '#fde047';
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(wx, baseY + 3, 19, 8.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // อนุภาคพลังธาตุ & จิตวิญญาณลอยรอบตัว
        if (isStage2) {
          const moteCount = isStage3 ? 6 : 4;
          for (let p = 0; p < moteCount; p++) {
            const ang = nowSec * (isStage3 ? 4.0 : 3.2) + (p * Math.PI * 2) / moteCount;
            const px = wx + Math.cos(ang) * (isStage3 ? 23 : 18);
            const py = baseY - 20 - bob + Math.sin(ang * 1.4) * 10 - ((nowSec * 16 + p * 7) % 12);
            ctx.fillStyle = isStage3 && p % 2 === 0 ? '#fde047' : auraHex;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.arc(px, py, isStage3 ? 2.6 : 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      } else if (isPlayer) {
        // วงแหวนใต้เท้าผู้เล่นหลัก
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(wx, baseY + 3, 18, 8.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!unit) {
        // ลูกแก้ววิญญาณกรณีผู้เล่นยังไม่ได้สุ่มตัวละครแรก
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(wx, baseY - 18 - bob, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(wx - 3, baseY - 21 - bob, 4, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      const size = 56;
      const drawX = wx - size / 2;
      const drawY = baseY - size + 6 - bob;

      const arrancarInfo = unit.faction === 'arrancar' ? resolveArrancarDisplay(unit) : null;
      const isSegunda = (arrancarInfo?.releaseStage ?? 1) >= 2;
      const rarityVis = getRarityVisual(unit.rarity);
      const urRainbowColor = `hsl(${Math.floor((nowSec * 150) % 360)}, 95%, 64%)`;
      const unitAuraColor = rarityVis.isRainbow ? urRainbowColor : rarityVis.hasGlow ? rarityVis.auraColor : null;
      const charImg = getImg(arrancarInfo?.image || unit.image);
      if (unit.isModular && unit.modularConfig) {
        if (unitAuraColor) {
          ctx.save();
          const pulse = 0.72 + 0.28 * Math.sin(nowSec * 4 + wx * 0.03);
          ctx.strokeStyle = unitAuraColor;
          ctx.lineWidth = rarityVis.isRainbow ? 2.4 : 1.5;
          ctx.globalAlpha = rarityVis.isRainbow ? 0.85 : 0.45 * pulse;
          ctx.shadowColor = unitAuraColor;
          ctx.shadowBlur = rarityVis.isRainbow ? 14 : 8;
          ctx.beginPath();
          ctx.ellipse(wx, baseY + 2, 19 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        const resolvedW = unit.equippedWeapon ? resolveWeaponDisplay(unit.equippedWeapon, undefined, unit) : null;
        const wImg = resolvedW?.handImage ? getImg(resolvedW.handImage) : null;
        const sImg = resolvedW?.spiritImage ? getImg(resolvedW.spiritImage) : null;
        const mImg = canUnitEquipMask(unit) && unit.equippedMask?.image ? getImg(unit.equippedMask.image) : null;
        const modPose = swingTimer > 0 ? 'slash' : walkPhase > 0.05 ? 'walk' : 'idle';
        const modTime = swingTimer > 0 ? Math.max(0, (0.25 - swingTimer) * 2.2) : nowSec;
        drawModularCharacterToCanvas(ctx, unit.modularConfig, {
          x: drawX,
          y: drawY,
          size,
          pose: modPose,
          timeSec: modTime,
          facingLeft,
          weapon: unit.equippedWeapon,
          mask: unit.equippedMask,
          weaponImg: wImg,
          spiritImg: sImg,
          maskImg: mImg,
          includeEquipment: true,
        });
      } else if (charImg) {
        if (unitAuraColor) {
          ctx.save();
          const pulse = 0.72 + 0.28 * Math.sin(nowSec * 4 + wx * 0.03);
          ctx.strokeStyle = unitAuraColor;
          ctx.lineWidth = rarityVis.isRainbow ? 2.4 : 1.5;
          ctx.globalAlpha = rarityVis.isRainbow ? 0.85 : 0.45 * pulse;
          ctx.shadowColor = unitAuraColor;
          ctx.shadowBlur = rarityVis.isRainbow ? 14 : 8;
          ctx.beginPath();
          ctx.ellipse(wx, baseY + 2, 19 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        if (facingLeft) {
          ctx.translate(wx, 0);
          ctx.scale(-1, 1);
          ctx.translate(-wx, 0);
        }

        // ระดับ 3 (ปลดปล่อยวิญญาณ): วาดจิตวิญญาณประจำดาบแบบจางๆ อลังการด้านหลังตัวละคร
        const effectiveUnit = arrancarInfo?.image ? { ...unit, effectiveImage: arrancarInfo.image } : unit;
        const resolvedW = unit.equippedWeapon ? resolveWeaponDisplay(unit.equippedWeapon, undefined, effectiveUnit) : null;
        if (isStage3 && resolvedW?.spiritImage) {
          const spiritImg = getImg(resolvedW.spiritImage);
          if (spiritImg) {
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.globalAlpha = 0.42 + 0.08 * Math.sin(nowSec * 3.2 + wx * 0.04);
            ctx.shadowColor = auraHex;
            ctx.shadowBlur = 14;
            const sw = size * 1.85;
            const sh = size * 1.85;
            const floatY = Math.sin(nowSec * 2.5 + wx * 0.03) * 2.5;
            ctx.drawImage(spiritImg, wx - sw / 2, drawY - size * 0.62 + floatY, sw, sh);
            ctx.restore();
          }
        }

        const wPose = resolvedW?.holdPose;
        if (unit.equippedWeapon && resolvedW && wPose?.behindChar) {
          const ringImg = getImg(resolvedW.handImage);
          if (ringImg) {
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            const rw = size * wPose.scale;
            ctx.shadowColor = unit.equippedWeapon.effectColor || '#a855f7';
            ctx.shadowBlur = resolvedW.stage >= 2 ? 12 : 6;
            ctx.drawImage(ringImg, drawX + size * (wPose.fistX - wPose.scale * wPose.gripX), drawY + size * (wPose.fistY - wPose.scale * wPose.gripY), rw, rw);
            ctx.restore();
          }
        }

        ctx.save();
        if (rarityVis.hasGlow || isSegunda) {
          ctx.shadowColor = unitAuraColor || arrancarInfo?.auraColor || '#e879f9';
          ctx.shadowBlur = rarityVis.isRainbow ? 16 : isSegunda ? 12 : 9;
        }
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(charImg, drawX, drawY, size, size);
        ctx.restore();

        // หน้ากากฮอลโลว์เนียนสมูท สวมเต็มใบหน้าจากหน้าผากถึงปลายคางและหันตามทิศทางใบหน้า
        if (canUnitEquipMask(unit) && unit.equippedMask) {
          const mPos = getMaskFacePlacement(unit, unit.equippedMask);
          const maskCanvas = getPixelMaskCanvas(unit.equippedMask.image, unit.equippedMask, mPos.faceYaw);
          if (maskCanvas) {
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.shadowColor = 'rgba(10, 6, 18, 0.55)';
            ctx.shadowBlur = 1.5;
            ctx.shadowOffsetY = 1;
            const mw = size * mPos.widthRatio;
            const mh = size * mPos.heightRatio;
            const mx = drawX + size * mPos.leftRatio;
            const my = drawY + size * mPos.topRatio;
            ctx.drawImage(maskCanvas, mx, my, mw, mh);
            ctx.restore();
          }
        }

        // ดาบฟันวิญญาณและอาวุธอารันคาร์ที่ถือ (วางตรงตามตำแหน่งมือจริงทุกตัวละคร + กำปั้นสีผิวเดียวกันกุมด้าม)
        if (unit.equippedWeapon && resolvedW && !wPose?.behindChar) {
          const w = unit.equippedWeapon;
          const wStage2 = resolvedW.stage >= 2;
          const wStage3 = resolvedW.stage >= 3;
          const wImg = getImg(resolvedW.handImage);
          if (wImg) {
            const scaleMul = wPose?.scale ?? (wStage3 ? 0.86 : wStage2 ? 0.68 : 0.62);
            const ww = size * scaleMul;
            const wh = size * scaleMul;
            const fistX = wPose?.fistX ?? (unit.wideBody ? 0.30 : 0.355);
            const fistY = wPose?.fistY ?? 0.68;
            const gxPct = wPose?.gripX ?? 0.76;
            const gyPct = wPose?.gripY ?? 0.64;
            const baseRotRad = ((wPose?.rotateDeg ?? 0) * Math.PI) / 180;
            const swingAngle = swingTimer > 0 ? Math.sin(swingTimer * 24) * 0.85 : 0;
            const fistCol = wPose?.fistColor || '#e3b9b0';

            ctx.save();
            ctx.imageSmoothingEnabled = true;
            if (wStage2) {
              ctx.shadowColor = wStage3 ? '#fde047' : w.effectColor || '#facc15';
              ctx.shadowBlur = wStage3 ? 13 : 9;
            }

            // มือหลัก (จุดหมุนอยู่ที่ด้ามจับบนมือพอดี)
            ctx.save();
            const gripX = drawX + size * fistX;
            const gripY = drawY + size * fistY;
            ctx.translate(gripX, gripY);
            ctx.rotate(baseRotRad + (wPose?.swingDir ?? -1) * swingAngle);
            ctx.drawImage(wImg, -ww * gxPct, -wh * gyPct, ww, wh);
            ctx.restore();

            // วาดกำปั้นจับทับด้ามดาบสำหรับทุกตัวละครที่ไม่ใช่โมดูลาร์
            if (!unit.isModular) {
              const fistR = Math.max(2.0, size * 0.036);
              ctx.fillStyle = '#18101c';
              ctx.fillRect(gripX - fistR * 1.1, gripY - fistR * 1.1, fistR * 2.2, fistR * 2.2);
              ctx.fillStyle = fistCol;
              ctx.fillRect(gripX - fistR * 0.78, gripY - fistR * 0.78, fistR * 1.56, fistR * 1.56);
            }

            // มือรองกรณีดาบคู่
            if (w.dual) {
              const rightFistX = wPose?.rightFistX ?? (unit.wideBody ? 0.67 : 0.625);
              const rightFistY = wPose?.rightFistY ?? fistY;
              ctx.save();
              const rgx = drawX + size * rightFistX;
              const rgy = drawY + size * rightFistY;
              ctx.translate(rgx, rgy);
              ctx.scale(-1, 1);
              ctx.rotate(baseRotRad - swingAngle);
              ctx.drawImage(wImg, -ww * gxPct, -wh * gyPct, ww, wh);
              ctx.restore();
            }
            ctx.restore();
          }
        }
        ctx.restore();
      }

      // ชื่อ + เลเวล + เครื่องหมายดาบประจำตัว + หลอดเลือด
      const labelY = drawY - 8;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isSig ? '#fef08a' : isPlayer ? '#fde047' : '#cbd5e1';
      ctx.fillText(`${isSig ? '★ ' : ''}${unit.name} Lv.${unit.level}`, wx, labelY);

      if (isPlayer) {
        const bw = 44;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(wx - bw / 2, labelY + 3, bw, 5);
        ctx.fillStyle = hp / maxHp > 0.35 ? '#22c55e' : '#ef4444';
        ctx.fillRect(wx - bw / 2, labelY + 3, bw * Math.max(0, hp / maxHp), 5);
      }
    };

    const drawEnemy = (e, wx, wy, nowSec) => {
      const baseY = wy + TILE_H / 2;
      const hover = Math.sin(nowSec * 4 + e.homeGx) * (e.image ? 1.8 : 3);
      const scale = e.isBoss ? 1.45 : 1.0;

      ctx.fillStyle = e.isBoss ? 'rgba(239, 68, 68, 0.32)' : 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(wx, baseY + 2, 13 * scale, 6 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.isBoss) {
        const pulse = 0.45 + 0.25 * Math.sin(nowSec * 4.5 + e.homeGx);
        ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(wx, baseY + 2, 22, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const enemyImg = e.image ? getImg(e.image) : null;
      let labelY = baseY - 30 * scale + hover;

      if (enemyImg) {
        const sprSize = e.isBoss ? 78 : 54;
        const drawX = wx - sprSize / 2;
        const drawY = baseY - sprSize + 4 + hover;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (e.hitFlash > 0) {
          ctx.filter = 'brightness(2.2) contrast(1.2)';
        }
        ctx.drawImage(enemyImg, drawX, drawY, sprSize, sprSize);
        ctx.restore();
        labelY = baseY - sprSize - 2 + hover;
      } else {
        const bodyColor = e.hitFlash > 0 ? '#ffffff' : e.color;

        // วาดตัวมอนสเตอร์สไตล์ Pixel 2.5D ตามชนิด
        ctx.save();
        ctx.translate(wx, baseY - 12 * scale + hover);
        ctx.scale(scale, scale);

        if (e.kind === 'ghost' || e.kind === 'wraith') {
          ctx.fillStyle = bodyColor;
          ctx.beginPath();
          ctx.arc(0, -4, 11, Math.PI, 0);
          ctx.lineTo(11, 10);
          ctx.lineTo(5, 6);
          ctx.lineTo(0, 10);
          ctx.lineTo(-5, 6);
          ctx.lineTo(-11, 10);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else {
          // โครงกระดูก / ปีศาจ / นักรบเงา
          ctx.fillStyle = bodyColor;
          ctx.fillRect(-8, -6, 16, 15);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(-8, -6, 16, 15);
          ctx.beginPath();
          ctx.arc(0, -10, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // ดวงตาเรืองแสงของมอนสเตอร์
        ctx.fillStyle = e.isBoss ? '#fef08a' : '#0f172a';
        ctx.fillRect(-5, -12, 3, 3);
        ctx.fillRect(2, -12, 3, 3);

        // มงกุฎบอส
        if (e.isBoss) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(-7, -18);
          ctx.lineTo(-4, -24);
          ctx.lineTo(0, -19);
          ctx.lineTo(4, -24);
          ctx.lineTo(7, -18);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // ป้ายเลเวล + หลอดเลือดมอนสเตอร์แบบกระชับ ไม่บังภูมิทัศน์แผนที่
      ctx.font = e.isBoss ? 'bold 10px sans-serif' : '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      const badge = e.isBoss ? `👑 BOSS Lv.${e.level}` : `Lv.${e.level}`;
      ctx.fillText(badge, wx + 1, labelY - 5);
      ctx.fillStyle = e.isBoss ? '#fca5a5' : '#e2e8f0';
      ctx.fillText(badge, wx, labelY - 6);

      const bw = e.isBoss ? 48 : 30;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(wx - bw / 2, labelY - 2, bw, 4);
      ctx.fillStyle = e.isBoss ? '#ef4444' : '#f97316';
      ctx.fillRect(wx - bw / 2, labelY - 2, bw * Math.max(0, e.hp / e.maxHp), 4);
    };

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const nowSec = now / 1000;

      const sim = simRef.current;
      const isHuman = sim.worldMode === 'human';
      const isHueco = sim.worldMode === 'hueco';
      const isSoul = !isHuman && !isHueco;
      const blockedCheck = isHuman ? isHumanBlockedTile : isHueco ? isHuecoBlockedTile : isBlockedTile;
      const activeEnemies = isHuman ? sim.humanEnemies : isHueco ? sim.huecoEnemies : sim.enemies;
      const {
        activeChar: curChar,
        onDefeatEnemy: defeatCb,
        onDropWeapon: dropWeaponCb,
        onClearHumanWorld: clearHumanCb,
        onClearHuecoMundo: clearHuecoCb,
        onSelectStage: stageCb,
        onLog: logCb,
      } = propsRef.current;
      const focusId = curChar?.id ?? sim.hunters[0]?.id;

      // Helper: เดินพร้อมนำทางอ้อมหอคอยและออกประตูเมือง + สไลด์หลบสิ่งกีดขวาง
      const moveEntityToward = (entity, destX, destY, speed, dt) => {
        let wpX = destX;
        let wpY = destY;
        if (isSoul && isInTown(entity.gx, entity.gy) && !isInTown(destX, destY)) {
          let bestGate = TOWN_GATES[0];
          let bestGateDist = Infinity;
          for (const g of TOWN_GATES) {
            const gd = Math.hypot(destX - g.gx, destY - g.gy);
            if (gd < bestGateDist) {
              bestGateDist = gd;
              bestGate = g;
            }
          }
          const towerDist = Math.hypot(entity.gx - 23.5, entity.gy - 23.5);
          if (towerDist < 2.2 && Math.hypot(bestGate.gx - entity.gx, bestGate.gy - entity.gy) > 4.2) {
            wpX = entity.gx < 23.5 ? 21.5 : 25.5;
            wpY = entity.gy < 23.5 ? 21.5 : 25.5;
          } else {
            wpX = bestGate.gx;
            wpY = bestGate.gy;
          }
        }
        const dx = wpX - entity.gx;
        const dy = wpY - entity.gy;
        const dist = Math.hypot(dx, dy);
        if (dist <= 0.18) {
          entity.walkPhase = 0;
          return false;
        }
        const vx = (dx / dist) * speed * dt;
        const vy = (dy / dist) * speed * dt;
        const screenDx = dx - dy;
        if (Math.abs(screenDx) > 0.05) entity.facingLeft = screenDx > 0;

        const movedX = !blockedCheck(entity.gx + vx, entity.gy);
        if (movedX) entity.gx += vx;
        const movedY = !blockedCheck(entity.gx, entity.gy + vy);
        if (movedY) entity.gy += vy;

        if (!movedX && Math.abs(vy) < 0.01) {
          const slide = speed * dt * 0.8;
          if (!blockedCheck(entity.gx, entity.gy + slide)) entity.gy += slide;
          else if (!blockedCheck(entity.gx, entity.gy - slide)) entity.gy -= slide;
        } else if (!movedY && Math.abs(vx) < 0.01) {
          const slide = speed * dt * 0.8;
          if (!blockedCheck(entity.gx + slide, entity.gy)) entity.gx += slide;
          else if (!blockedCheck(entity.gx - slide, entity.gy)) entity.gx -= slide;
        }
        entity.walkPhase += dt * 11;
        return true;
      };

      // อัปเดตรถยนต์ที่วิ่งตามถนนจริงในภาพเมืองคาราคุระ
      if (isHuman) {
        for (const car of sim.humanCars) {
          const min = car.min ?? 16;
          const max = car.max ?? 33;
          if (car.horiz) {
            car.gx += car.dir * car.speed * dt;
            if (car.gx > max) {
              car.gx = max;
              car.dir = -1;
            } else if (car.gx < min) {
              car.gx = min;
              car.dir = 1;
            }
          } else {
            car.gy += car.dir * car.speed * dt;
            if (car.gy > max) {
              car.gy = max;
              car.dir = -1;
            } else if (car.gy < min) {
              car.gy = min;
              car.dir = 1;
            }
          }
        }
      }

      // 1. อัปเดตการเคลื่อนที่และออกล่าอัตโนมัติของตัวละครทุกตัวที่มี
      const keys = keysRef.current;
      let manualX = 0;
      let manualY = 0;
      if (keys['w'] || keys['arrowup']) { manualX -= 1; manualY -= 1; }
      if (keys['s'] || keys['arrowdown']) { manualX += 1; manualY += 1; }
      if (keys['a'] || keys['arrowleft']) { manualX -= 1; manualY += 1; }
      if (keys['d'] || keys['arrowright']) { manualX += 1; manualY -= 1; }

      if (sim.hunters.length === 0) {
        const sp = sim.spirit;
        if (manualX !== 0 || manualY !== 0) {
          sp.targetGx = null;
          sp.targetGy = null;
          const len = Math.hypot(manualX, manualY) || 1;
          const nx = sp.gx + (manualX / len) * 5.2 * dt;
          const ny = sp.gy + (manualY / len) * 5.2 * dt;
          if (!blockedCheck(nx, sp.gy)) sp.gx = nx;
          if (!blockedCheck(sp.gx, ny)) sp.gy = ny;
          sp.walkPhase += dt * 8;
        } else if (sp.targetGx !== null && sp.targetGy !== null) {
          if (!moveEntityToward(sp, sp.targetGx, sp.targetGy, 5.2, dt)) {
            sp.targetGx = null;
            sp.targetGy = null;
          }
        }
      }

      for (const h of sim.hunters) {
        if (h.swingTimer > 0) h.swingTimer = Math.max(0, h.swingTimer - dt);
        if (h.atkCooldown > 0) h.atkCooldown = Math.max(0, h.atkCooldown - dt);

        if ((isSoul && isInTown(h.gx, h.gy)) && h.hp < h.maxHp) {
          h.hp = Math.min(h.maxHp, h.hp + 45 * dt);
          if (h.hp >= h.maxHp) h.healing = false;
        } else if (!isSoul && h.healing) {
          h.hp = Math.min(h.maxHp, h.hp + 60 * dt);
          if (h.hp >= h.maxHp) h.healing = false;
        }

        const isFocused = h.id === focusId;
        if (isFocused && (manualX !== 0 || manualY !== 0)) {
          h.manualGx = null;
          h.manualGy = null;
          const len = Math.hypot(manualX, manualY) || 1;
          const nx = h.gx + (manualX / len) * 5.4 * dt;
          const ny = h.gy + (manualY / len) * 5.4 * dt;
          const screenDx = manualX - manualY;
          if (Math.abs(screenDx) > 0.05) h.facingLeft = screenDx > 0;
          if (!blockedCheck(nx, h.gy)) h.gx = nx;
          if (!blockedCheck(h.gx, ny)) h.gy = ny;
          h.walkPhase += dt * 11;
          continue;
        }

        if (isFocused && h.manualGx !== null && h.manualGy !== null) {
          if (!moveEntityToward(h, h.manualGx, h.manualGy, 5.4, dt)) {
            h.manualGx = null;
            h.manualGy = null;
          }
          continue;
        }

        if (h.healing) {
          if (isSoul && !isInTown(h.gx, h.gy)) moveEntityToward(h, 23.5, 25.5, 5.0, dt);
          else h.walkPhase = 0;
          continue;
        }

        const unitLv = h.unit.level || 1;
        let searchList;
        if (!isSoul) {
          const aliveInRealm = activeEnemies.filter((e) => e.hp > 0);
          const nearLv = aliveInRealm.filter((e) => Math.abs(e.level - unitLv) <= 5);
          searchList = nearLv.length > 0 ? nearLv : aliveInRealm;
        } else {
          const matchingPool = activeEnemies.filter((e) => Math.abs(e.level - unitLv) <= 5);
          const aliveMatching = matchingPool.filter((e) => e.hp > 0);
          searchList = aliveMatching.length > 0 ? aliveMatching : matchingPool;
        }

        let chosen = null;
        let bestScore = Infinity;
        for (const e of searchList) {
          const tx = e.hp > 0 ? e.gx : e.homeGx;
          const ty = e.hp > 0 ? e.gy : e.homeGy;
          const d = Math.hypot(tx - h.gx, ty - h.gy);
          const lvDiff = Math.abs(e.level - unitLv);
          const score = d + (!isSoul ? lvDiff * 0.25 : lvDiff * 0.5) + (e.isBoss && h.power < e.power ? 25 : 0);
          if (score < bestScore) {
            bestScore = score;
            chosen = e;
          }
        }

        if (chosen) {
          const destX = chosen.hp > 0 ? chosen.gx : chosen.homeGx;
          const destY = chosen.hp > 0 ? chosen.gy : chosen.homeGy;
          if (Math.hypot(destX - h.gx, destY - h.gy) > 1.25) {
            moveEntityToward(h, destX, destY, 5.0, dt);
          } else {
            h.walkPhase = 0;
          }
        } else {
          h.walkPhase = 0;
        }
      }

      const focusEntity = sim.hunters.find((h) => h.id === focusId) || sim.hunters[0] || sim.spirit;
      const curZone = isSoul ? getZoneAt(focusEntity.gx, focusEntity.gy) : null;
      const curStage = curZone ? curZone.stage : 0;
      if (isSoul && curStage !== sim.lastZoneStage) {
        sim.lastZoneStage = curStage;
        if (curStage > 0) stageCb?.(curStage);
      }

      // 2. อัปเดตมอนสเตอร์ & การต่อสู้แบบเรียลไทม์สำหรับตัวละครทุกตัว
      for (const e of activeEnemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.atkCooldown > 0) e.atkCooldown = Math.max(0, e.atkCooldown - dt);

        if (e.hp <= 0) {
          if (isSoul && now >= e.respawnAt) {
            e.hp = e.maxHp;
            e.gx = e.homeGx;
            e.gy = e.homeGy;
          }
          continue;
        }

        let nearestHunter = null;
        let minDist = Infinity;
        for (const h of sim.hunters) {
          if ((isSoul && isInTown(h.gx, h.gy)) || h.healing) continue;
          const d = Math.hypot(e.gx - h.gx, e.gy - h.gy);
          if (d < minDist) {
            minDist = d;
            nearestHunter = h;
          }
        }

        if (nearestHunter && minDist < 4.5 && minDist > 1.15) {
          const mx = ((nearestHunter.gx - e.gx) / minDist) * 1.7 * dt;
          const my = ((nearestHunter.gy - e.gy) / minDist) * 1.7 * dt;
          if (!blockedCheck(e.gx + mx, e.gy + my) && (!isSoul || !isInTown(e.gx + mx, e.gy + my))) {
            e.gx += mx;
            e.gy += my;
          }
        } else if (!nearestHunter || minDist >= 4.5) {
          const patrolX = e.homeGx + Math.cos(nowSec * 0.7 + e.level) * 1.0;
          const patrolY = e.homeGy + Math.sin(nowSec * 0.7 + e.level) * 1.0;
          if (!blockedCheck(patrolX, patrolY)) {
            e.gx += (patrolX - e.gx) * 0.8 * dt;
            e.gy += (patrolY - e.gy) * 0.8 * dt;
          }
        }

        // ฟังก์ชันคำนวณดาเมจ & เคลียร์มอนสเตอร์ (ใช้ร่วมกันทั้งตีปกติและท่าไม้ตายวงกว้าง)
        const strikeEnemy = (targetEnemy, dmgAmount, isUltStrike, skillTitle, fxColor) => {
          if (targetEnemy.hp <= 0) return;
          targetEnemy.hp = Math.max(0, targetEnemy.hp - dmgAmount);
          targetEnemy.hitFlash = isUltStrike ? 0.22 : 0.12;

          const tIso = gridToIso(targetEnemy.gx, targetEnemy.gy);
          sim.popups.push({
            wx: tIso.x,
            wy: tIso.y - (isUltStrike ? 32 : 24),
            text: isUltStrike && skillTitle ? `⚡ ${skillTitle}! -${dmgAmount}` : `-${dmgAmount}`,
            color: isUltStrike ? fxColor : hPowerOk(hPowerRef, targetEnemy.power) ? '#fde047' : '#cbd5e1',
            life: isUltStrike ? 1.15 : 0.75,
          });

          if (targetEnemy.hp <= 0) {
            targetEnemy.respawnAt = !isSoul ? Infinity : now + (targetEnemy.isBoss ? 8000 : 5500);
            sim.popups.push({
              wx: tIso.x,
              wy: tIso.y - 46,
              text: `+${targetEnemy.rewardToken} $SOUL  +${targetEnemy.rewardExp} EXP`,
              color: '#4ade80',
              life: 1.2,
            });
            defeatCb?.(hIdRef, targetEnemy);

            if (!isSoul) {
              if (targetEnemy.dropChance && Math.random() <= targetEnemy.dropChance) {
                const dropped = dropWeaponCb?.(targetEnemy.tier || 'Common', targetEnemy.name);
                if (dropped) {
                  sim.popups.push({
                    wx: tIso.x,
                    wy: tIso.y - 62,
                    text: `🗡️ ดรอป [${dropped.rarity}] ${dropped.name}!`,
                    color: '#facc15',
                    life: 1.8,
                  });
                }
              }
              if (isHuman) {
                sim.humanKills += 1;
                if (sim.humanKills >= 100 && !sim.humanCleared) {
                  sim.humanCleared = true;
                  clearHumanCb?.();
                }
              } else if (isHueco) {
                sim.huecoKills += 1;
                if (sim.huecoKills >= 100 && !sim.huecoCleared) {
                  sim.huecoCleared = true;
                  clearHuecoCb?.();
                }
              }
            }
          }
        };

        // ตัวละครทุกตัวที่อยู่ในระยะประชิด (< 1.65) โจมตีศัตรูพร้อมกันได้ + ปลดปล่อยท่าไม้ตายประจำตัว
        let hIdRef = null;
        let hPowerRef = 0;
        const hPowerOk = (hpw, epw) => hpw >= epw;

        for (const h of sim.hunters) {
          if (e.hp <= 0) break;
          if ((isSoul && isInTown(h.gx, h.gy)) || h.healing) continue;
          const d = Math.hypot(e.gx - h.gx, e.gy - h.gy);
          if (d < 1.65 && h.atkCooldown <= 0) {
            h.atkCooldown = 0.45;
            h.swingTimer = 0.25;
            h.ultCounter = (h.ultCounter || 0) + 1;

            const w = h.unit.equippedWeapon;
            const wStage = w?.stage ?? 1;
            const isStage2 = wStage >= 2;
            const isStage3 = wStage >= 3;
            const isSigUlt = isSignatureWeaponMatch(h.unit, w) && h.ultCounter >= 3;
            if (isSigUlt) h.ultCounter = 0;

            const fxColor = w?.effectColor || (isStage2 ? '#fbbf24' : '#38bdf8');
            const baseHit = Math.max(5, Math.round(h.power * (h.power >= e.power ? 1.15 : 0.4)));
            const ultMul = isStage3 ? (w?.stage3SkillMultiplier || 3.4) : (w?.skillMultiplier || 2.3);
            const dmg = isSigUlt ? Math.round(baseHit * ultMul) : baseHit;

            hIdRef = h.unit.id;
            hPowerRef = h.power;

            const eIso = gridToIso(e.gx, e.gy);
            const slashLife = isSigUlt ? (isStage3 ? 0.52 : 0.42) : isStage3 ? 0.34 : isStage2 ? 0.28 : 0.22;
            sim.slashes.push({
              wx: eIso.x,
              wy: eIso.y,
              life: slashLife,
              maxLife: slashLife,
              color: fxColor,
              isStage2,
              isStage3,
              isUlt: isSigUlt,
            });

            strikeEnemy(e, dmg, isSigUlt, w?.skillName, fxColor);

            // ถ้าออกท่าไม้ตายประจำตัว โจมตีกระจายใส่มอนสเตอร์ใกล้เคียง (ระดับ 3 รัศมีกว้างขึ้นเป็น 2.6 ช่อง!)
            if (isSigUlt) {
              const splashRadius = isStage3 ? 2.6 : 2.1;
              const splashDmg = Math.round(dmg * (isStage3 ? 0.82 : 0.7));
              for (const other of activeEnemies) {
                if (other.id !== e.id && other.hp > 0 && Math.hypot(other.gx - e.gx, other.gy - e.gy) <= splashRadius) {
                  strikeEnemy(other, splashDmg, true, null, fxColor);
                }
              }
            }
          }
        }

        // ศัตรูตีสวนกลับตัวละครที่ใกล้ที่สุด
        if (e.hp > 0 && nearestHunter && minDist < 1.65 && e.atkCooldown <= 0) {
          e.atkCooldown = 1.05;
          const enemyDmg =
            nearestHunter.power >= e.power
              ? Math.max(2, Math.floor(e.power * 0.08))
              : Math.max(15, Math.floor(e.power * 0.55));
          nearestHunter.hp = Math.max(0, nearestHunter.hp - enemyDmg);
          const hIso = gridToIso(nearestHunter.gx, nearestHunter.gy);
          sim.popups.push({ wx: hIso.x, wy: hIso.y - 36, text: `-${enemyDmg}`, color: '#f87171', life: 0.7 });

          if (nearestHunter.hp <= 0) {
            const sp = isHuman ? SPAWN_POINTS.humanPlayer : isHueco ? SPAWN_POINTS.huecoPlayer : SPAWN_POINTS.soulPlayer;
            nearestHunter.gx = sp.gx + (Math.random() - 0.5) * 1.1;
            nearestHunter.gy = sp.gy + (Math.random() - 0.5) * 1.1;
            nearestHunter.manualGx = null;
            nearestHunter.manualGy = null;
            nearestHunter.healing = true;
            logCb?.(`💀 ${nearestHunter.unit.name} พ่ายแพ้ต่อ ${e.name} — ฟื้นฟูพลังก่อนออกล่าต่อ`);
          }
        }
      }

      // อัปเดต popups & slash VFX
      sim.popups = sim.popups.filter((pop) => {
        pop.life -= dt;
        pop.wy -= 28 * dt;
        return pop.life > 0;
      });
      sim.slashes = sim.slashes.filter((s) => {
        s.life -= dt;
        return s.life > 0;
      });

      // 4. วาดฉาก 2.5D Isometric
      const rect = canvas.getBoundingClientRect();
      const vw = rect.width;
      const vh = rect.height;

      // เลเยอร์ 0: พื้นหลังท้องฟ้า (ฟ้าสว่างสำหรับโซลโซไซตี้/โลกมนุษย์ และฟ้ารัตติกาลสำหรับฮูเอโกมุนโด้)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
      if (isHueco) {
        skyGrad.addColorStop(0, '#070b14');
        skyGrad.addColorStop(0.6, '#141d2e');
        skyGrad.addColorStop(1, '#26334a');
      } else {
        skyGrad.addColorStop(0, '#0f5fa8');
        skyGrad.addColorStop(0.55, '#2b86c5');
        skyGrad.addColorStop(1, '#a9d6f0');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, vw, vh);

      if (isHueco) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
        for (let i = 0; i < 36; i++) {
          const sx = ((i * 197) % 1000) * (vw / 1000);
          const sy = ((i * 83) % 450) * (vh / 600);
          ctx.fillRect(sx, sy, 2, 2);
        }
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        for (let c = 0; c < 5; c++) {
          const cx = ((c * 280 + nowSec * 8) % (vw + 280)) - 140;
          const cy = 22 + (c % 3) * 34;
          ctx.fillRect(Math.round(cx - 48), Math.round(cy - 3), 96, 6);
          ctx.fillRect(Math.round(cx - 28), Math.round(cy - 7), 56, 4);
        }
      }

      // กล้องติดตามตัวละครที่เลือกอยู่ พร้อมระบบซูมมุมมองเกาะลอยฟ้า
      const pIso = gridToIso(focusEntity.gx, focusEntity.gy);
      const zoom = zoomRef.current;
      const viewW = vw / zoom;
      const viewH = vh / zoom;
      const camX = pIso.x - viewW / 2;
      const camY = pIso.y + 12 - viewH / 2;

      ctx.save();
      ctx.translate(vw / 2, vh / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-pIso.x, -(pIso.y + 12));

      // เลเยอร์ 1 (Background Layer): แสดงภาพ /maps/human_world_map.jpg, /maps/hueco_mundo_map.jpg หรือ /maps/soul_society_map.jpg
      const activeOverlay = isHuman ? HUMAN_MAP_OVERLAY : isHueco ? HUECO_MAP_OVERLAY : SOUL_MAP_OVERLAY;
      const mapImg = getImg(activeOverlay.image);
      if (mapImg) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(mapImg, activeOverlay.left, activeOverlay.top, activeOverlay.width, activeOverlay.height);
        ctx.restore();
      }

      // โหมด Debug Grid: วาดกริดสีแสดงพื้นที่เดินได้ (เขียว) และจุดชน (แดง/น้ำเงิน) ทับบนภาพจริงทั้ง 3 โลก
      if (debugGridRef.current) {
        const hw = TILE_W / 2;
        const hh = TILE_H / 2;
        const collisionFn = isHuman ? getHumanTileCollisionInfo : isHueco ? getHuecoTileCollisionInfo : getTileCollisionInfo;
        for (let gy = 8; gy <= 38; gy++) {
          for (let gx = 8; gx <= 38; gx++) {
            const iso = gridToIso(gx, gy);
            if (
              iso.x + TILE_W < camX - 40 ||
              iso.x - TILE_W > camX + viewW + 40 ||
              iso.y + TILE_H < camY - 40 ||
              iso.y - 20 > camY + viewH + 40
            ) {
              continue;
            }
            const info = collisionFn(gx, gy);
            let fillC = 'rgba(74, 222, 128, 0.14)';
            let strokeC = 'rgba(74, 222, 128, 0.42)';
            if (!info.walkable) {
              if (info.reason === 'sky') {
                fillC = 'rgba(15, 23, 42, 0.22)';
                strokeC = 'rgba(244, 63, 94, 0.2)';
              } else if (info.reason === 'water') {
                fillC = 'rgba(37, 99, 235, 0.42)';
                strokeC = 'rgba(248, 113, 113, 0.85)';
              } else {
                fillC = 'rgba(239, 68, 68, 0.36)';
                strokeC = 'rgba(252, 165, 165, 0.8)';
              }
            } else if (info.reason === 'road' || info.reason === 'bridge') {
              fillC = 'rgba(34, 197, 94, 0.26)';
              strokeC = 'rgba(134, 239, 172, 0.72)';
            }

            ctx.beginPath();
            ctx.moveTo(iso.x, iso.y);
            ctx.lineTo(iso.x + hw, iso.y + hh);
            ctx.lineTo(iso.x, iso.y + TILE_H);
            ctx.lineTo(iso.x - hw, iso.y + hh);
            ctx.closePath();
            ctx.fillStyle = fillC;
            ctx.fill();
            ctx.strokeStyle = strokeC;
            ctx.lineWidth = 0.9;
            ctx.stroke();

            if (gx % 2 === 0 && gy % 2 === 0 && info.reason !== 'sky') {
              ctx.font = '8px monospace';
              ctx.textAlign = 'center';
              ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
              ctx.fillText(`${gx},${gy}`, iso.x, iso.y + hh + 3);
            }
          }
        }

        if (sim.hoverGrid) {
          const hx = Math.round(sim.hoverGrid.gx);
          const hy = Math.round(sim.hoverGrid.gy);
          const hIso = gridToIso(hx, hy);
          const hInfo = collisionFn(hx, hy);
          ctx.beginPath();
          ctx.moveTo(hIso.x, hIso.y);
          ctx.lineTo(hIso.x + hw, hIso.y + hh);
          ctx.lineTo(hIso.x, hIso.y + TILE_H);
          ctx.lineTo(hIso.x - hw, hIso.y + hh);
          ctx.closePath();
          ctx.strokeStyle = hInfo.walkable ? '#fde047' : '#ef4444';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          const txt = `(${hx}, ${hy}) ${hInfo.walkable ? 'WALK' : 'BLOCK'}: ${hInfo.reason}`;
          const tw = ctx.measureText(txt).width + 10;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.fillRect(hIso.x - tw / 2, hIso.y - 16, tw, 15);
          ctx.fillStyle = hInfo.walkable ? '#4ade80' : '#fca5a5';
          ctx.fillText(txt, hIso.x, hIso.y - 5);
        }
      }

      const drawables = [];

      if (isHuman) {
        // ประตูกลับโซลโซไซตี้ตรงแยกกลางเมืองคาราคุระ
        drawables.push({
          depth: HUMAN_RETURN_GATE.gx + HUMAN_RETURN_GATE.gy,
          render: () => {
            const iso = gridToIso(HUMAN_RETURN_GATE.gx, HUMAN_RETURN_GATE.gy);
            drawWarpGate(iso.x, iso.y, HUMAN_RETURN_GATE.label, sim.hoverBuildingId === 'return-gate', nowSec);
          },
        });

        // ป้ายชื่อสถานที่สำคัญบนภาพเมืองคาราคุระ
        for (const lm of HUMAN_LANDMARKS) {
          drawables.push({
            depth: lm.gx + lm.gy + 1.5,
            render: () => {
              const iso = gridToIso(lm.gx, lm.gy);
              drawCleanNameplate(ctx, iso.x, iso.y - 48, lm.label, false, lm.color);
            },
          });
        }

        // รถยนต์ที่กำลังวิ่งตามถนนจริงในภาพ
        for (const car of sim.humanCars) {
          const iso = gridToIso(car.gx, car.gy);
          if (iso.x < camX - 80 || iso.x > camX + viewW + 80 || iso.y < camY - 80 || iso.y > camY + viewH + 80) continue;
          drawables.push({
            depth: car.gx + car.gy,
            render: () => drawCityCar(car, iso.x, iso.y),
          });
        }
      } else if (isHueco) {
        // ประตูนรกกลับโซลโซไซตี้ตรงลานหน้าปราสาทลาสโนเชส
        drawables.push({
          depth: HUECO_RETURN_GATE.gx + HUECO_RETURN_GATE.gy,
          render: () => {
            const iso = gridToIso(HUECO_RETURN_GATE.gx, HUECO_RETURN_GATE.gy);
            drawHellGate(iso.x, iso.y, HUECO_RETURN_GATE.label, sim.hoverBuildingId === 'return-hueco-gate', nowSec);
          },
        });

        // ป้ายชื่อสถานที่สำคัญบนภาพฮูเอโกมุนโด้
        for (const lm of HUECO_LANDMARKS) {
          drawables.push({
            depth: lm.gx + lm.gy + 1.5,
            render: () => {
              const iso = gridToIso(lm.gx, lm.gy);
              drawCleanNameplate(ctx, iso.x, iso.y - 54, lm.label, false, lm.color);
            },
          });
        }
      } else {
        // เลเยอร์ 3 (Interactive Hotspots + Entities): ประตูเซ็นไกมง, ประตูนรก และจุดคลิกอาคารหลักบนภาพ
        drawables.push({
          depth: SOUL_WARP_GATE.gx + SOUL_WARP_GATE.gy,
          render: () => {
            const iso = gridToIso(SOUL_WARP_GATE.gx, SOUL_WARP_GATE.gy);
            drawWarpGate(iso.x, iso.y, SOUL_WARP_GATE.label, sim.hoverBuildingId === 'warp-human', nowSec);
          },
        });

        drawables.push({
          depth: SOUL_HELL_GATE.gx + SOUL_HELL_GATE.gy,
          render: () => {
            const iso = gridToIso(SOUL_HELL_GATE.gx, SOUL_HELL_GATE.gy);
            drawHellGate(iso.x, iso.y, SOUL_HELL_GATE.label, sim.hoverBuildingId === 'warp-hueco', nowSec);
          },
        });

        for (const b of TOWN_BUILDINGS) {
          drawables.push({
            depth: b.gx + b.gy + 1.5,
            render: () => {
              const iso = gridToIso(b.gx, b.gy);
              drawTownBuilding(b, iso.x, iso.y, sim.hoverBuildingId === b.id, nowSec);
            },
          });
        }
      }

      // ตัวละครที่สุ่มมาทั้งหมด
      if (sim.hunters.length === 0) {
        drawables.push({
          depth: sim.spirit.gx + sim.spirit.gy,
          render: () => {
            const iso = gridToIso(sim.spirit.gx, sim.spirit.gy);
            drawUnitSprite(null, iso.x, iso.y, sim.spirit.walkPhase, sim.spirit.facingLeft, 0, 100, 100, true, nowSec);
          },
        });
      } else {
        for (const h of sim.hunters) {
          drawables.push({
            depth: h.gx + h.gy,
            render: () => {
              const iso = gridToIso(h.gx, h.gy);
              drawUnitSprite(h.unit, iso.x, iso.y, h.walkPhase, h.facingLeft, h.swingTimer, h.hp, h.maxHp, h.id === focusId || !isSoul || !isInTown(h.gx, h.gy), nowSec);
            },
          });
        }
      }

      // มอนสเตอร์ในแผนที่ปัจจุบัน
      for (const e of activeEnemies) {
        if (e.hp <= 0) continue;
        const iso = gridToIso(e.gx, e.gy);
        if (iso.x < camX - 90 || iso.x > camX + viewW + 90 || iso.y < camY - 90 || iso.y > camY + viewH + 90) continue;
        drawables.push({
          depth: e.gx + e.gy,
          render: () => drawEnemy(e, iso.x, iso.y, nowSec),
        });
      }

      drawables.sort((a, b) => a.depth - b.depth);
      for (const d of drawables) d.render();

      // จุดหมายปลายทางเมื่อคลิกเดิน
      const manualDestX = sim.hunters.length === 0 ? sim.spirit.targetGx : focusEntity.manualGx;
      const manualDestY = sim.hunters.length === 0 ? sim.spirit.targetGy : focusEntity.manualGy;
      if (manualDestX !== null && manualDestX !== undefined && manualDestY !== null && manualDestY !== undefined) {
        const tIso = gridToIso(manualDestX, manualDestY);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(tIso.x, tIso.y + TILE_H / 2, 10, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // เอฟเฟกต์ฟันดาบ + คลื่นเอฟเฟคขั้น 2/3 + ระเบิดท่าไม้ตายปลดปล่อยวิญญาณ
      for (const s of sim.slashes) {
        const ratio = s.life / (s.maxLife || 0.22);
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = ratio;
        if (s.isUlt) {
          const radius = 16 + (1 - ratio) * (s.isStage3 ? 62 : 44);
          ctx.lineWidth = s.isStage3 ? 4.5 : 4;
          ctx.beginPath();
          ctx.arc(s.wx, s.wy + 2, radius, 0, Math.PI * 2);
          ctx.stroke();

          if (s.isStage3) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(s.wx, s.wy + 2, radius * 0.65, 0, Math.PI * 2);
            ctx.stroke();
          }

          // แฉกท่าไม้ตายไขว้ X
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(s.wx - radius * 0.85, s.wy - radius * 0.55);
          ctx.lineTo(s.wx + radius * 0.85, s.wy + radius * 0.55);
          ctx.moveTo(s.wx + radius * 0.85, s.wy - radius * 0.55);
          ctx.lineTo(s.wx - radius * 0.85, s.wy + radius * 0.55);
          ctx.stroke();
        } else if (s.isStage3) {
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(s.wx, s.wy + 2, 28, -Math.PI * 0.85, Math.PI * 0.45);
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(s.wx, s.wy + 2, 36, -Math.PI * 0.55, Math.PI * 0.65);
          ctx.stroke();
        } else if (s.isStage2) {
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(s.wx, s.wy + 2, 26, -Math.PI * 0.8, Math.PI * 0.35);
          ctx.stroke();
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(s.wx, s.wy + 2, 32, -Math.PI * 0.5, Math.PI * 0.55);
          ctx.stroke();
        } else {
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.wx, s.wy + 2, 22, -Math.PI * 0.7, Math.PI * 0.2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // ตัวเลขดาเมจ & รางวัลลอยขึ้น
      for (const pop of sim.popups) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.4);
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(pop.text, pop.wx + 1, pop.wy + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.wx, pop.wy);
        ctx.restore();
      }

      ctx.restore();

      // อัปเดต HUD เป็นระยะ (~8 ครั้ง/วินาที)
      hudTick += dt;
      if (hudTick > 0.12) {
        hudTick = 0;
        const zName = isHuman
          ? 'โลกมนุษย์: เมืองคาราคุระ (ภารกิจกำจัด 100 ตัว)'
          : isHueco
            ? 'ฮูเอโกมุนโด้: ปราสาทลาสโนเชส (ภารกิจกำจัด 100 ตัว)'
            : curZone
              ? `ชั้นที่ ${curZone.stage}: ${curZone.name}`
              : isInTown(focusEntity.gx, focusEntity.gy)
                ? 'เซเรเทย์ • นครโซลโซไซตี้ (Safe Zone)'
                : 'เส้นทางระหว่างโซน';
        setHudState({
          hp: Math.round(focusEntity.hp ?? 100),
          maxHp: Math.round(focusEntity.maxHp ?? 100),
          zoneName: zName,
          zoneStage: curStage,
          gx: focusEntity.gx,
          gy: focusEntity.gy,
          unitDots: sim.hunters.map((h) => ({
            id: h.id,
            gx: h.gx,
            gy: h.gy,
            isFocused: h.id === focusId,
            isArrancar: h.unit.faction === 'arrancar',
          })),
          humanKills: sim.humanKills,
          humanCleared: sim.humanCleared,
          humanEnemyDots: isHuman
            ? sim.humanEnemies.filter((e) => e.hp > 0).map((e) => ({ id: e.id, gx: e.gx, gy: e.gy, isBoss: e.isBoss }))
            : [],
          huecoKills: sim.huecoKills,
          huecoCleared: sim.huecoCleared,
          huecoEnemyDots: isHueco
            ? sim.huecoEnemies.filter((e) => e.hp > 0).map((e) => ({ id: e.id, gx: e.gx, gy: e.gy, isBoss: e.isBoss }))
            : [],
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // ตรวจจับตำแหน่งคลิก/ชี้เมาส์ตรงกับประตูวาป ประตูนรก หรืออาคารหลักในเมือง
  const findInteractiveBuilding = (wx, wy) => {
    const mode = simRef.current.worldMode;
    if (mode === 'human') {
      const rgIso = gridToIso(HUMAN_RETURN_GATE.gx, HUMAN_RETURN_GATE.gy);
      if (Math.abs(wx - rgIso.x) <= 46 && wy >= rgIso.y - 96 && wy <= rgIso.y + 28) {
        return { kind: 'return-gate' };
      }
      return null;
    }

    if (mode === 'hueco') {
      const hgIso = gridToIso(HUECO_RETURN_GATE.gx, HUECO_RETURN_GATE.gy);
      if (Math.abs(wx - hgIso.x) <= 50 && wy >= hgIso.y - 102 && wy <= hgIso.y + 28) {
        return { kind: 'return-hueco-gate' };
      }
      return null;
    }

    const wgIso = gridToIso(SOUL_WARP_GATE.gx, SOUL_WARP_GATE.gy);
    if (Math.abs(wx - wgIso.x) <= 46 && wy >= wgIso.y - 96 && wy <= wgIso.y + 28) {
      return { kind: 'warp-human' };
    }

    const hellIso = gridToIso(SOUL_HELL_GATE.gx, SOUL_HELL_GATE.gy);
    if (Math.abs(wx - hellIso.x) <= 50 && wy >= hellIso.y - 102 && wy <= hellIso.y + 28) {
      return { kind: 'warp-hueco' };
    }

    for (const b of TOWN_BUILDINGS) {
      const bIso = gridToIso(b.gx, b.gy);
      const hitW = b.hitW || 46;
      const hitH = b.hitH || 76;
      if (Math.abs(wx - bIso.x) <= hitW && wy >= bIso.y - hitH && wy <= bIso.y + 26) {
        return { kind: 'building', building: b };
      }
    }
    return null;
  };

  // แปลงพิกัดเมาส์บนหน้าจอเป็นพิกัดโลก Isometric โดยรองรับระดับการซูมปัจจุบัน
  const screenToWorld = (sx, sy, rect) => {
    const p = getCameraTarget();
    const pIso = gridToIso(p.gx, p.gy);
    const zoom = zoomRef.current;
    return {
      p,
      wx: (sx - rect.width / 2) / zoom + pIso.x,
      wy: (sy - rect.height / 2) / zoom + pIso.y + 12,
    };
  };

  // แปลงคลิกเมาส์บน Canvas เป็นคลิกประตูวาป / ประตูนรก / อาคาร หรือเดินไปยังจุดนั้น
  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { p, wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect);

    const hit = findInteractiveBuilding(wx, wy);
    if (hit?.kind === 'return-gate' || hit?.kind === 'return-hueco-gate') {
      returnToSoulSociety();
      return;
    }
    if (hit?.kind === 'warp-human') {
      enterHumanWorld();
      return;
    }
    if (hit?.kind === 'warp-hueco') {
      enterHuecoMundo();
      return;
    }
    if (hit?.kind === 'building') {
      const b = hit.building;
      if (b.action === 'heal' && 'hp' in p) {
        p.hp = p.maxHp;
      }
      onOpenPanel?.(b.action);
      return;
    }

    const g = isoToGrid(wx, wy);
    const mode = simRef.current.worldMode;
    const tileOk =
      mode === 'human' ? !isHumanBlockedTile(g.gx, g.gy) : mode === 'hueco' ? !isHuecoBlockedTile(g.gx, g.gy) : isWalkableTile(g.gx, g.gy);
    const canWalkTarget = g.gx >= 1.5 && g.gx <= MAP_SIZE - 2.5 && g.gy >= 1.5 && g.gy <= MAP_SIZE - 2.5 && tileOk;
    if (canWalkTarget) {
      if (simRef.current.hunters.length === 0) {
        p.targetGx = g.gx;
        p.targetGy = g.gy;
      } else {
        p.manualGx = g.gx;
        p.manualGy = g.gy;
      }
    }
  };

  const handleCanvasMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top, rect);

    simRef.current.hoverGrid = isoToGrid(wx, wy);
    const hit = findInteractiveBuilding(wx, wy);
    const hovered = hit ? (hit.kind === 'building' ? hit.building.id : hit.kind) : null;
    simRef.current.hoverBuildingId = hovered;
    canvas.style.cursor = hovered ? 'pointer' : 'crosshair';
  };

  const toggleDebugGrid = () => {
    const next = !debugGridRef.current;
    debugGridRef.current = next;
    setShowDebugGrid(next);
  };

  const adjustZoom = (delta) => {
    const next = Math.max(0.52, Math.min(1.3, Number((zoomRef.current + delta).toFixed(2))));
    zoomRef.current = next;
    setZoomUi(next);
  };

  const handleCanvasWheel = (e) => {
    e.preventDefault();
    adjustZoom(e.deltaY < 0 ? 0.08 : -0.08);
  };

  return (
    <div className="relative w-full h-[640px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl select-none">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onWheel={handleCanvasWheel}
        className="w-full h-full block"
      />

      {/* Top-Center 100-Monster Progress Banner (โลกมนุษย์ & ฮูเอโกมุนโด้) */}
      {(worldMode === 'human' || worldMode === 'hueco') && (() => {
        const isHuecoMode = worldMode === 'hueco';
        const kills = isHuecoMode ? hudState.huecoKills : hudState.humanKills;
        const cleared = isHuecoMode ? hudState.huecoCleared : hudState.humanCleared;
        const onReset = isHuecoMode ? resetHuecoMundoInvasion : resetHumanWorldInvasion;
        return (
          <div
            className={`absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-slate-900/95 backdrop-blur px-4 py-2 rounded-xl shadow-xl min-w-[270px] text-center border ${
              isHuecoMode ? 'border-rose-500/60' : 'border-sky-500/60'
            }`}
          >
            <div className={`text-xs font-bold flex items-center justify-center gap-1.5 ${isHuecoMode ? 'text-rose-300' : 'text-sky-300'}`}>
              {cleared
                ? `🎉 เคลียร์${isHuecoMode ? 'ฮูเอโกมุนโด้' : 'โลกมนุษย์'}สำเร็จ! (100/100)`
                : isHuecoMode
                  ? `🔥 ล่าอสูร & เอสปาด้าฮูเอโกมุนโด้: ${kills} / 100 ตัว`
                  : `🏙️ ล่ามอนสเตอร์โลกมนุษย์: ${kills} / 100 ตัว`}
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-1.5">
              <div
                className={`h-full transition-all ${cleared ? 'bg-amber-400' : isHuecoMode ? 'bg-rose-500' : 'bg-sky-400'}`}
                style={{ width: `${Math.min(100, kills)}%` }}
              />
            </div>
            {cleared && (
              <div className="flex items-center justify-center gap-2 mt-2">
                <button
                  onClick={onReset}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> รีเซ็ต 100 ตัวใหม่
                </button>
                <button
                  onClick={returnToSoulSociety}
                  className="bg-purple-600 hover:bg-purple-500 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold"
                >
                  🌀 กลับโซลโซไซตี้
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* Top-Left Zone & Controls Pill */}
      <div className="absolute top-3 left-3 flex flex-col gap-2 pointer-events-none">
        <div className="bg-slate-900/90 backdrop-blur border border-slate-700/80 px-3.5 py-2 rounded-xl shadow-lg">
          <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> {hudState.zoneName}
          </div>
          {allUnits.length > 0 && (
            <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">
              {worldMode !== 'soul'
                ? `⚔️ ทีม ${allUnits.length} ตัวกำลังกวาดล้าง 100 ศัตรู (ดรอปเหรียญ & อาวุธทุกระดับ)`
                : `⚔️ ออกล่าอัตโนมัติทุกตัว (${allUnits.length} ตัว) • ช่วง ±5 Lv`}
            </div>
          )}
          <div className="text-[11px] text-slate-400 mt-0.5">
            {worldMode === 'human'
              ? 'กำจัดครบ 100 ตัวรับโบนัส 500 $SOUL + อาวุธระดับสูง!'
              : worldMode === 'hueco'
                ? 'กำจัดครบ 100 ตัวรับโบนัส 850 $SOUL + อาวุธ SSR/Epic!'
                : 'คลิกประตูเซ็นไกมง (โลกมนุษย์) หรือประตูนรก (ฮูเอโกมุนโด้) เพื่อวาร์ป!'}
          </div>
        </div>
      </div>

      {/* Top-Right Interactive Mini-Map */}
      <div className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur border border-slate-700/80 p-2.5 rounded-xl shadow-lg w-44">
        <div className="text-[11px] font-bold text-slate-300 mb-1.5 flex items-center justify-between">
          <span>
            {worldMode === 'human' ? 'แผนที่โลกมนุษย์' : worldMode === 'hueco' ? 'แผนที่ฮูเอโกมุนโด้' : 'แผนที่โลก (คลิกวาร์ป)'}
          </span>
          <span className="text-[10px] text-emerald-400">
            {worldMode === 'human'
              ? `เหลือ ${100 - hudState.humanKills}`
              : worldMode === 'hueco'
                ? `เหลือ ${100 - hudState.huecoKills}`
                : `${allUnits.length} ตัว`}
          </span>
        </div>
        <div className="relative w-full aspect-square bg-slate-950 rounded-lg border border-slate-800 overflow-hidden">
          {worldMode === 'human' ? (
            <>
              {/* ถนนตัดขวางบน Mini-map เมืองมนุษย์ */}
              {[33, 47.9, 58, 68.7].map((pct) => (
                <React.Fragment key={pct}>
                  <div style={{ left: `${pct}%`, top: '25%', width: '4%', height: '55%' }} className="absolute bg-slate-800" />
                  <div style={{ top: `${pct}%`, left: '25%', height: '4%', width: '55%' }} className="absolute bg-slate-800" />
                </React.Fragment>
              ))}
              {/* จุดมอนสเตอร์ที่เหลือในโลกมนุษย์ */}
              {hudState.humanEnemyDots.map((ed) => (
                <div
                  key={ed.id}
                  style={{ left: `${(ed.gx / MAP_SIZE) * 100}%`, top: `${(ed.gy / MAP_SIZE) * 100}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none ${
                    ed.isBoss ? 'w-2 h-2 bg-red-500 ring-1 ring-amber-300' : 'w-1 h-1 bg-rose-400/80'
                  }`}
                />
              ))}
            </>
          ) : worldMode === 'hueco' ? (
            <>
              {/* กำแพงปราสาทลาสโนเชสบน Mini-map */}
              <div
                style={{ left: '37.5%', top: '37.5%', width: '25%', height: '25%' }}
                className="absolute bg-slate-800/70 border border-purple-400/60 rounded-sm"
              />
              {hudState.huecoEnemyDots.map((ed) => (
                <div
                  key={ed.id}
                  style={{ left: `${(ed.gx / MAP_SIZE) * 100}%`, top: `${(ed.gy / MAP_SIZE) * 100}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none ${
                    ed.isBoss ? 'w-2 h-2 bg-fuchsia-400 ring-1 ring-white' : 'w-1 h-1 bg-slate-300/80'
                  }`}
                />
              ))}
            </>
          ) : (
            <>
              {/* เมืองตรงกลาง */}
              <button
                onClick={warpToTown}
                title="วาร์ปกลับเมืองหลัก"
                style={{ left: '37.5%', top: '37.5%', width: '25%', height: '25%' }}
                className="absolute bg-slate-700/90 hover:bg-amber-500/80 border border-amber-400/60 rounded-sm text-[9px] font-bold text-amber-200 flex items-center justify-center"
              >
                เมือง
              </button>

              {/* จุดวาร์ป 10 โซน */}
              {WORLD_ZONES.map((z) => {
                const levels = [...(z.monsterLevels || [z.stage * 8]), z.bossLevel || z.stage * 9];
                const matchesLv = activeChar && levels.some((lv) => Math.abs(lv - activeChar.level) <= 5);
                const lvRange = `${levels[0]}–${levels[levels.length - 1]}`;
                return (
                  <button
                    key={z.stage}
                    onClick={() => warpToZone(z)}
                    title={`วาร์ปไปชั้นที่ ${z.stage}: ${z.name} (มอนสเตอร์ Lv.${lvRange})`}
                    style={{ left: `${(z.cx / MAP_SIZE) * 100}%`, top: `${(z.cy / MAP_SIZE) * 100}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-[9px] font-bold border transition flex items-center justify-center ${
                      hudState.zoneStage === z.stage
                        ? 'bg-amber-400 text-slate-950 border-white scale-110'
                        : matchesLv
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-white ring-2 ring-emerald-400/50'
                          : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300 border-slate-600'
                    }`}
                  >
                    {z.stage}
                  </button>
                );
              })}
            </>
          )}

          {/* จุดตำแหน่งตัวละครทั้งหมดในโลก */}
          {hudState.unitDots.length > 0 ? (
            hudState.unitDots.map((dot) => (
              <div
                key={dot.id}
                style={{ left: `${(dot.gx / MAP_SIZE) * 100}%`, top: `${(dot.gy / MAP_SIZE) * 100}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none ${
                  dot.isFocused
                    ? 'w-2.5 h-2.5 bg-yellow-300 ring-2 ring-white z-10'
                    : dot.isArrancar
                      ? 'w-2 h-2 bg-rose-400'
                      : 'w-2 h-2 bg-cyan-300'
                }`}
              />
            ))
          ) : (
            <div
              style={{ left: `${(hudState.gx / MAP_SIZE) * 100}%`, top: `${(hudState.gy / MAP_SIZE) * 100}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-yellow-300 ring-2 ring-white pointer-events-none"
            />
          )}
        </div>
      </div>

      {/* Bottom HUD Bar */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Active Character Status */}
        <div className="bg-slate-900/90 backdrop-blur border border-slate-700/80 px-3 py-2 rounded-xl flex items-center gap-3 pointer-events-auto shadow-lg">
          {activeChar ? (
            <>
              <div className="bg-slate-950 rounded-lg p-1 border border-slate-800">
                <CharacterAvatar char={activeChar} sizeClass="w-11 h-11" />
              </div>
              <div>
                <div className="text-xs font-bold text-amber-300">
                  {activeChar.name} <span className="text-slate-400">Lv.{activeChar.level}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-28 h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${Math.max(0, Math.min(100, (hudState.hp / hudState.maxHp) * 100))}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-300 flex items-center gap-0.5">
                    <Heart className="w-3 h-3 text-rose-400" /> {hudState.hp}/{hudState.maxHp}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                  พลังโจมตีรวม: {getUnitPower ? getUnitPower(activeChar) : activeChar.baseAtk} ATK
                </div>
              </div>
            </>
          ) : (
            <button
              onClick={() => onOpenPanel?.('roster')}
              className="text-xs font-bold text-amber-300 hover:text-amber-200 px-2 py-1"
            >
              ⚠️ ยังไม่มีตัวละคร — คลิกที่นี่เพื่อสุ่มตัวละครออกล่าอัตโนมัติ!
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 pointer-events-auto flex-wrap">
          {worldMode === 'human' || worldMode === 'hueco' ? (
            <>
              <button
                onClick={worldMode === 'hueco' ? resetHuecoMundoInvasion : resetHumanWorldInvasion}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-300 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                <RotateCcw className="w-4 h-4" /> รีเซ็ต 100 ตัว
              </button>
              <button
                onClick={returnToSoulSociety}
                className="bg-purple-600 hover:bg-purple-500 text-white border border-purple-400/50 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                <Sparkles className="w-4 h-4" /> กลับโซลโซไซตี้
              </button>
            </>
          ) : (
            <>
              <button
                onClick={enterHuecoMundo}
                className="bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white border border-rose-300/60 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                🔥 ประตูนรก (ฮูเอโกมุนโด้)
              </button>

              <button
                onClick={enterHumanWorld}
                className="bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white border border-sky-300/60 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                <Sparkles className="w-4 h-4" /> ประตูวาปโลกมนุษย์ (100 ตัว)
              </button>

              <button
                onClick={warpToTown}
                className="bg-slate-900/90 hover:bg-slate-800 text-amber-300 border border-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                <Home className="w-4 h-4" /> กลับเมือง
              </button>

              <button
                onClick={() => {
                  const target = WORLD_ZONES.find((z) => z.stage === currentStage) || WORLD_ZONES[0];
                  warpToZone(target);
                }}
                className="bg-blue-600/95 hover:bg-blue-500 text-white border border-blue-400/50 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg transition"
              >
                <Crosshair className="w-4 h-4" /> ไปด่าน {currentStage}
              </button>
            </>
          )}

          {/* ปุ่มเปิด/ปิด Debug Grid (เช็กพื้นที่เดินได้ / จุดชนทั้งโซลโซไซตี้และโลกมนุษย์) */}
          <button
            onClick={toggleDebugGrid}
            title="เปิด/ปิดกริดตรวจสอบช่องเดินได้และจุดชนบนภาพแผนที่"
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border shadow-lg transition ${
              showDebugGrid
                ? 'bg-emerald-500/95 text-slate-950 border-emerald-300'
                : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <Grid className="w-3.5 h-3.5" /> Debug Grid
          </button>

          {/* ปุ่มซูมเข้า-ออก */}
          <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-700 rounded-xl px-1.5 py-1 shadow-lg">
            <button
              onClick={() => adjustZoom(-0.12)}
              title="ซูมออกดูแผนที่กว้าง"
              className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[10px] font-bold text-slate-300 px-1 min-w-[34px] text-center">
              {Math.round(zoomUi * 100)}%
            </span>
            <button
              onClick={() => adjustZoom(0.12)}
              title="ซูมเข้า"
              className="p-1 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
