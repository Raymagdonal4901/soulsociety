import React, { useState } from 'react';
import { Sword, Shield, Sparkles, Coins, Trophy, Flame, Wallet, RefreshCw, ArrowUpCircle, BookOpen, X, Zap, Skull, VenetianMask, Map, LayoutGrid } from 'lucide-react';
import { REAPER_POOL, REAPER_RARITIES } from './data/reapers';
import { CHARACTER_POOL, CAPTAIN_RARITIES } from './data/characters';
import { ARRANCAR_POOL, ARRANCAR_RARITIES, resolveArrancarDisplay } from './data/arrancars';
import {
  WEAPON_POOL,
  WEAPON_RARITY_WEIGHTS,
  ARRANCAR_WEAPON_POOL,
  ARRANCAR_WEAPON_RARITY_WEIGHTS,
  isSignatureWeaponMatch,
  getSignatureBonusAtk,
  resolveWeaponDisplay,
} from './data/weapons';
import { MASK_POOL, MASK_RARITY_WEIGHTS, canUnitEquipMask } from './data/masks';
import { UNIFIED_SUMMON_TIERS, getRarityVisual } from './data/rarityEffects';
import { CharacterAvatar, WeaponIcon, MaskIcon } from './components/CharacterAvatar';
import { IsometricWorld } from './components/IsometricWorld';
import { BloodWarGacha } from './components/BloodWarGacha';
import { SenkaimonModal } from './components/SenkaimonModal';

// ข้อมูลมอนสเตอร์และบอส 10 ด่าน
const STAGES = Array.from({ length: 10 }, (_, i) => {
  const stage = i + 1;
  return {
    stage,
    name: `ชั้นที่ ${stage}: ${['ป่าวิญญาณ', 'สุสานดาบหัก', 'หุบเขาเงา', 'ป้อมปราการเหล็ก', 'บึงพิษทมิฬ', 'วิหารเพลิง', 'ยอดเขาน้ำแข็ง', 'มิติรอยแยก', 'วังราชาปีศาจ', 'บัลลังก์ยมทูต'][i]}`,
    monster: {
      name: `อสูรวิญญาณ Lv.${stage * 8}`,
      power: Math.floor(25 * Math.pow(1.45, i)),
      rewardToken: 15 * stage,
      rewardExp: 30 * stage,
    },
    boss: {
      name: `จอมอสูรประจำชั้น ${stage} (BOSS)`,
      power: Math.floor(60 * Math.pow(1.48, i)),
      rewardToken: 15 * stage * 2, // บอสได้ 2 เท่า
      rewardExp: 30 * stage * 2,     // บอสได้ 2 เท่า
    }
  };
});

// ตารางกำหนดค่าทั้ง 3 ฝ่ายในสมรภูมิสงครามเทพมรณะ
const FACTION_META = {
  reaper: {
    label: 'ยมทูต',
    codexTitle: 'ทำเนียบเหล่ายมทูตทั้งหมด',
    pool: REAPER_POOL,
    rarities: REAPER_RARITIES,
    cost: 30,
    maxSlots: 15,
    filterKeys: ['All', 'B', 'C'],
    accentText: 'text-sky-300',
    accentBorder: 'border-sky-400/70',
    badgeClass: 'bg-sky-500/20 text-sky-300',
  },
  captain: {
    label: 'หัวหน้าหน่วย',
    codexTitle: 'คลังหัวหน้าหน่วยทั้งหมด',
    pool: CHARACTER_POOL,
    rarities: CAPTAIN_RARITIES,
    cost: 50,
    maxSlots: 10,
    filterKeys: ['All', 'S', 'A'],
    accentText: 'text-amber-400',
    accentBorder: 'border-amber-400/70',
    badgeClass: 'bg-amber-500/20 text-amber-300',
  },
  arrancar: {
    label: 'อารันคาร์',
    codexTitle: 'คลังอารันคาร์ทั้งหมด',
    pool: ARRANCAR_POOL,
    rarities: ARRANCAR_RARITIES,
    cost: 50,
    maxSlots: 10,
    filterKeys: ['All', 'UR', 'SS', 'S', 'A', 'B', 'C'],
    accentText: 'text-rose-400',
    accentBorder: 'border-rose-400/70',
    badgeClass: 'bg-rose-500/20 text-rose-300',
  },
};

const ALL_WEAPON_RARITY_STYLES = [...WEAPON_RARITY_WEIGHTS, ...ARRANCAR_WEAPON_RARITY_WEIGHTS];

// สุ่มระดับความแรร์ตามน้ำหนัก
function rollByWeight(tiers) {
  const roll = Math.random() * 100;
  let acc = 0;
  for (const tier of tiers) {
    acc += tier.weight;
    if (roll <= acc) return tier;
  }
  return tiers[0];
}

export default function App() {
  // Wallet & Economy State
  const [walletAddress, setWalletAddress] = useState(null);
  const [tokens, setTokens] = useState(200); // แจกทุนเริ่มต้นไว้ทดสอบสุ่ม

  // NFT Characters: สุ่มรวม 3 ฝ่าย 115 ตัว (ยมทูต 50 • หัวหน้าหน่วย 15 • อารันคาร์ 50)
  const [reapers, setReapers] = useState([]);
  const [characters, setCharacters] = useState([]);
  const [arrancars, setArrancars] = useState([]);
  const [lastSummonBatch, setLastSummonBatch] = useState(null);
  const [senkaimonSession, setSenkaimonSession] = useState(null);
  const [activeRosterTab, setActiveRosterTab] = useState('all');
  const [selectedCharId, setSelectedCharId] = useState(null);

  // Weapons & Masks Inventory
  const [weapons, setWeapons] = useState([]);
  const [masks, setMasks] = useState([]);
  const [activeGearTab, setActiveGearTab] = useState('weapon');

  // Stage, Top Tab & Battle Log
  const [topTab, setTopTab] = useState('world');
  const [currentStage, setCurrentStage] = useState(1);
  const [logs, setLogs] = useState(['ยินดีต้อนรับสู่สงครามเทพมรณะ! อัญเชิญยมทูต หัวหน้าหน่วย หรืออารันคาร์เพื่อเริ่มต้น']);
  const [dexFaction, setDexFaction] = useState(null);
  const [dexRarityFilter, setDexRarityFilter] = useState('All');
  const [arrancarDexForm, setArrancarDexForm] = useState(1);
  const [showWeaponDex, setShowWeaponDex] = useState(false);
  const [weaponDexFaction, setWeaponDexFaction] = useState('captain');
  const [weaponDexFilter, setWeaponDexFilter] = useState('All');
  const [weaponDexStage, setWeaponDexStage] = useState(1);
  const [showMaskDex, setShowMaskDex] = useState(false);
  const [maskDexFilter, setMaskDexFilter] = useState('All');

  const addLog = (msg) => setLogs((prev) => [msg, ...prev.slice(0, 7)]);

  const factionListMap = {
    reaper: reapers,
    captain: characters,
    arrancar: arrancars,
  };
  const updateAllFactions = (updater) => {
    setReapers(updater);
    setCharacters(updater);
    setArrancars(updater);
  };

  // 1. เชื่อมต่อ Phantom Wallet (Solana)
  const connectSolanaWallet = async () => {
    try {
      if (window.solana && window.solana.isPhantom) {
        const resp = await window.solana.connect();
        const addr = resp.publicKey.toString();
        setWalletAddress(addr);
        addLog(`เชื่อมต่อ Phantom สำเร็จ: ${addr.slice(0, 4)}...${addr.slice(-4)}`);
      } else {
        // Fallback กรณีทดสอบบนเครื่องที่ไม่มี Extension
        const mockAddr = 'SoL9xK8m...7vPqDemo';
        setWalletAddress(mockAddr);
        addLog('ไม่พบ Phantom Extension — เข้าสู่โหมดทดสอบ (Demo Wallet)');
      }
    } catch {
      addLog('ยกเลิกการเชื่อมต่อกระเป๋า');
    }
  };

  // พูลรวม 115 ตัวละครจากทั้ง 3 ฝ่าย สำหรับประตูมิติเซ็นไกมง
  const COMBINED_SUMMON_POOL = [
    ...REAPER_POOL.map((c) => ({ ...c, faction: 'reaper' })),
    ...CHARACTER_POOL.map((c) => ({ ...c, faction: 'captain' })),
    ...ARRANCAR_POOL.map((c) => ({ ...c, faction: 'arrancar' })),
  ];

  // 2. อัญเชิญรวมผ่านประตูมิติเซ็นไกมง (ผีเสื้อนรกนำทางข้ามโลกมนุษย์ <-> โซลโซไซตี้)
  const summonUnified = (requestedCount = 1) => {
    const MAX_ARMY = 35;
    const PULL_COST = 40;
    const totalCurrent = reapers.length + characters.length + arrancars.length;
    const freeSlots = MAX_ARMY - totalCurrent;

    if (freeSlots <= 0) {
      addLog(`⚠️ กองทัพรวมครบสูงสุด ${MAX_ARMY} ตัวแล้ว!`);
      return;
    }

    const affordable = Math.floor(tokens / PULL_COST);
    const pullCount = Math.min(requestedCount, freeSlots, affordable);

    if (pullCount <= 0) {
      addLog(`⚠️ Token ไม่พอเปิดประตูเซ็นไกมง (ต้องการ ${PULL_COST} $SOUL)`);
      return;
    }

    const summoned = Array.from({ length: pullCount }, () => {
      const chosen = rollByWeight(UNIFIED_SUMMON_TIERS);
      const tierPool = COMBINED_SUMMON_POOL.filter((c) => c.rarity === chosen.rarity);
      const picked = tierPool[Math.floor(Math.random() * tierPool.length)] || COMBINED_SUMMON_POOL[0];
      const facMeta = FACTION_META[picked.faction];
      const rarityMeta = facMeta?.rarities?.find((r) => r.rarity === chosen.rarity);
      return {
        id: Date.now() + Math.random(),
        faction: picked.faction,
        templateId: picked.id,
        name: picked.name,
        squad: picked.squad || null,
        image: picked.image,
        releaseStage: 1,
        release2Image: picked.release2Image || null,
        resurreccionName: picked.resurreccionName || null,
        auraColor: picked.auraColor || null,
        release2Bonus: picked.release2Bonus || chosen.release2Bonus || 0,
        wideBody: Boolean(picked.wideBody),
        rarity: chosen.rarity,
        color: rarityMeta?.color || 'text-slate-200',
        level: 1,
        exp: 0,
        baseAtk: rarityMeta?.baseAtk || chosen.baseAtk,
        equippedWeapon: null,
        equippedMask: null,
      };
    });

    const newReapers = summoned.filter((u) => u.faction === 'reaper');
    const newCaptains = summoned.filter((u) => u.faction === 'captain');
    const newArrancars = summoned.filter((u) => u.faction === 'arrancar');

    setTokens((t) => t - pullCount * PULL_COST);
    if (newReapers.length) setReapers((prev) => [...prev, ...newReapers]);
    if (newCaptains.length) setCharacters((prev) => [...prev, ...newCaptains]);
    if (newArrancars.length) setArrancars((prev) => [...prev, ...newArrancars]);

    setActiveRosterTab('all');
    setLastSummonBatch({ units: summoned });
    setSenkaimonSession({ key: Date.now(), units: summoned });
    if (!selectedCharId && summoned[0]) setSelectedCharId(summoned[0].id);

    const summaryText =
      summoned.length === 1
        ? `${summoned[0].name} [ระดับ ${summoned[0].rarity}]`
        : `${summoned.length} ตัว (${summoned.map((u) => `${u.name} [${u.rarity}]`).join(', ')})`;
    addLog(`🦋 ประตูเซ็นไกมงเปิดออก! อัญเชิญสำเร็จ: ${summaryText}`);
  };

  // ปลดปล่อยร่างที่ 2 ของอารันคาร์ (Resurrección Segunda Etapa)
  const evolveArrancar = (charId) => {
    const target = arrancars.find((c) => c.id === charId);
    if (!target) return;
    if ((target.releaseStage ?? 1) >= 2) {
      addLog(`🦋 ${target.name} ปลดปล่อยร่าง 2 (${target.resurreccionName || 'เซกุนด้า เอตาป้า'}) แล้ว!`);
      return;
    }
    const cost = 80;
    if (tokens < cost) {
      addLog(`⚠️ Token ไม่พอปลดปล่อยร่าง 2 (ต้องการ ${cost} $SOUL)`);
      return;
    }
    const info = resolveArrancarDisplay(target, 2);
    const bonusAtk = info.release2Bonus || 40;
    setTokens((t) => t - cost);
    setArrancars((prev) =>
      prev.map((c) =>
        c.id === charId
          ? {
              ...c,
              releaseStage: 2,
              image: info.image || c.image,
              auraColor: info.auraColor,
              resurreccionName: info.resurreccionName,
              baseAtk: c.baseAtk + bonusAtk,
            }
          : c
      )
    );
    addLog(
      `🦋 เซกุนด้า เอตาป้า! ${target.name} ปลดปล่อยร่าง 2 "${info.resurreccionName}" (+${bonusAtk} Base ATK)!`
    );
  };

  // สร้างออบเจ็กต์อาวุธจากพูล (รองรับทั้ง 15 ดาบยมทูต และ 50 อาวุธอารันคาร์)
  const buildWeaponInstance = (template) => ({
    id: Date.now() + Math.random(),
    templateId: template.id,
    signatureOwnerFaction: template.signatureOwnerFaction || 'captain',
    signatureOwnerId: template.signatureOwnerId || null,
    signatureOwnerName: template.signatureOwnerName || '',
    handSide: template.handSide || 'left',
    name: template.name,
    evolvedName: template.evolvedName,
    stage3Name: template.stage3Name,
    spiritName: template.spiritName,
    bonusAtk: template.bonusAtk,
    rarity: template.rarity,
    size: template.size,
    evolvedSize: template.evolvedSize,
    stage3Size: template.stage3Size,
    dual: Boolean(template.dual),
    gripX: template.gripX ?? 0.85,
    gripY: template.gripY ?? 0.71,
    gripX3: template.gripX3 ?? 0.66,
    gripY3: template.gripY3 ?? 0.64,
    effectColor: template.effectColor || '#facc15',
    effectName: template.effectName || 'ออร่าพลังวิญญาณ',
    skillName: template.skillName || 'คลื่นดาบผ่าวิญญาณ',
    skillMultiplier: template.skillMultiplier || 2.0,
    stage3SkillMultiplier: template.stage3SkillMultiplier || 3.4,
    skillDesc: template.skillDesc || '',
    image: template.image,
    evolvedImage: template.evolvedImage,
    stage3Image: template.stage3Image,
    handV3Image: template.handV3Image,
    spiritImage: template.spiritImage,
    stage: 1,
    evolvedBonusAtk: 0,
    upgradeLv: 1,
  });

  // 3. สุ่มอาวุธดาบฟันวิญญาณประจำตัว 15 เล่ม (หัวหน้าหน่วย) และอาวุธประจำตัวอารันคาร์ 50 ชิ้น
  const gachaWeapon = () => {
    const cost = 40;
    if (tokens < cost) {
      addLog('⚠️ Token ไม่พอสุ่มดาบ (ต้องการ 40 $SOUL)');
      return;
    }
    const chosenTier = rollByWeight(WEAPON_RARITY_WEIGHTS);
    const tierPool = WEAPON_POOL.filter((w) => w.rarity === chosenTier.rarity);
    const template = tierPool[Math.floor(Math.random() * tierPool.length)] || WEAPON_POOL[0];
    const newWeapon = buildWeaponInstance(template);
    setTokens((t) => t - cost);
    setWeapons((prev) => [...prev, newWeapon]);
    setActiveGearTab('weapon');
    addLog(
      `🗡️ สุ่มได้ ${newWeapon.name} [${newWeapon.rarity}] (ประจำตัว ${newWeapon.signatureOwnerName} • ท่าไม้ตาย "${newWeapon.skillName}" • +${newWeapon.bonusAtk} ATK)`
    );
  };

  const gachaArrancarWeapon = () => {
    const cost = 40;
    if (tokens < cost) {
      addLog('⚠️ Token ไม่พอสุ่มอาวุธอารันคาร์ (ต้องการ 40 $SOUL)');
      return;
    }
    const chosenTier = rollByWeight(ARRANCAR_WEAPON_RARITY_WEIGHTS);
    const tierPool = ARRANCAR_WEAPON_POOL.filter((w) => w.rarity === chosenTier.rarity);
    const template = tierPool[Math.floor(Math.random() * tierPool.length)] || ARRANCAR_WEAPON_POOL[0];
    const newWeapon = buildWeaponInstance(template);
    setTokens((t) => t - cost);
    setWeapons((prev) => [...prev, newWeapon]);
    setActiveGearTab('weapon');
    addLog(
      `💀 สุ่มได้ ${newWeapon.name} [ระดับ ${newWeapon.rarity}] (ประจำตัวอารันคาร์ ${newWeapon.signatureOwnerName} • ท่าไม้ตาย "${newWeapon.skillName}" • +${newWeapon.bonusAtk} ATK)`
    );
  };

  // ช่วยอัปเดตอาวุธในคลังและตัวละครทุกฝ่ายที่ถืออาวุธนั้นอยู่ให้ตรงกัน
  const syncWeaponUpdate = (updatedWeapon) => {
    setWeapons((prev) => prev.map((w) => (w.id === updatedWeapon.id ? updatedWeapon : w)));
    updateAllFactions((prev) =>
      prev.map((c) => (c.equippedWeapon?.id === updatedWeapon.id ? { ...c, equippedWeapon: updatedWeapon } : c))
    );
  };

  // ติดตั้งอาวุธให้ตัวละครที่เลือก (รองรับทั้งยมทูต หัวหน้าหน่วย และอารันคาร์)
  const equipWeapon = (weapon) => {
    if (!selectedCharId) {
      addLog('⚠️ กรุณาเลือกตัวละครทางซ้ายก่อนกดสวมใส่อาวุธ');
      return;
    }
    const targetUnit = allOwnedUnits.find((c) => c.id === selectedCharId);
    const displayName = resolveWeaponDisplay(weapon).name;
    updateAllFactions((prev) =>
      prev.map((c) => (c.id === selectedCharId ? { ...c, equippedWeapon: weapon } : c))
    );
    if (isSignatureWeaponMatch(targetUnit, weapon)) {
      const sigBonus = getSignatureBonusAtk(targetUnit, weapon);
      addLog(
        `🌟 ตรงสายดาบประจำตัว! ${targetUnit.name} ปลดล็อกท่าไม้ตาย "${weapon.skillName}" (+${sigBonus} ATK Resonance!)`
      );
    } else {
      addLog(`⚔️ สวมใส่ ${displayName} +${weapon.upgradeLv} ให้ตัวละครเรียบร้อย`);
    }
  };

  // อัปเกรดอาวุธ (ตีบวก)
  const upgradeWeapon = (weaponId) => {
    const target = weapons.find((w) => w.id === weaponId);
    if (!target) return;

    const cost = 30;
    if (tokens < cost) {
      addLog('⚠️ Token ไม่พออัปเกรดอาวุธ (ต้องการ 30 $SOUL)');
      return;
    }

    const upgraded = {
      ...target,
      upgradeLv: target.upgradeLv + 1,
      bonusAtk: Math.floor(target.bonusAtk * 1.25),
    };
    const displayName = resolveWeaponDisplay(upgraded).name;

    setTokens((t) => t - cost);
    syncWeaponUpdate(upgraded);
    addLog(`🔨 อัปเกรด ${displayName} เป็น +${upgraded.upgradeLv} (ATK +${upgraded.bonusAtk})`);
  };

  // ปลดปล่อยอาวุธเป็นระดับ 2 (เอฟเฟคธาตุ/เรซูเรคซิออน) และระดับ 3 (ปลดปล่อยวิญญาณ)
  const evolveWeapon = (weaponId) => {
    const target = weapons.find((w) => w.id === weaponId);
    if (!target) return;

    const isArrancarWpn = target.signatureOwnerFaction === 'arrancar';
    const maxStage = isArrancarWpn ? 2 : 3;
    const curStage = target.stage ?? 1;
    if (curStage >= maxStage) {
      addLog(
        isArrancarWpn
          ? `🌟 ${target.evolvedName || target.name} ปลดปล่อยเรซูเรคซิออนระดับสูงสุดแล้ว!`
          : `🌟 ${target.stage3Name} ปลดปล่อยวิญญาณระดับ 3 สูงสุดแล้ว!`
      );
      return;
    }

    const stepCfg = curStage === 1
      ? { nextStage: 2, cost: 50, minGain: 15, basePct: 0.35, spanPct: 0.6, label: 'ระดับ 2' }
      : { nextStage: 3, cost: 100, minGain: 45, basePct: 0.6, spanPct: 0.6, label: 'ระดับ 3 ปลดปล่อยวิญญาณ' };

    if (tokens < stepCfg.cost) {
      addLog(`⚠️ Token ไม่พอปลดปล่อยดาบ${stepCfg.label} (ต้องการ ${stepCfg.cost} $SOUL)`);
      return;
    }

    const randomGain = Math.max(
      stepCfg.minGain,
      Math.floor(target.bonusAtk * (stepCfg.basePct + Math.random() * stepCfg.spanPct))
    );
    const evolved = {
      ...target,
      stage: stepCfg.nextStage,
      evolvedBonusAtk: (target.evolvedBonusAtk || 0) + randomGain,
      bonusAtk: target.bonusAtk + randomGain,
    };
    const nextInfo = resolveWeaponDisplay(evolved);

    setTokens((t) => t - stepCfg.cost);
    syncWeaponUpdate(evolved);
    addLog(
      stepCfg.nextStage === 3
        ? `🐉 ปลดปล่อยวิญญาณระดับ 3 สำเร็จ! ${evolved.evolvedName} ➔ ${nextInfo.name} (อัญเชิญจิตวิญญาณ: ${evolved.spiritName} • +${randomGain} ATK • รวม +${evolved.bonusAtk} ATK)`
        : `⚡ ปลดปล่อยระดับ 2 สำเร็จ! ${target.name} ➔ ${nextInfo.name} (เอฟเฟค: ${evolved.effectName} • สุ่มเพิ่ม +${randomGain} ATK • รวม +${evolved.bonusAtk} ATK)`
    );
  };

  // 3B. สุ่มหน้ากากฮอลโลว์จากพูล 30 แบบ (ระดับ C – UR • ใส่ได้เฉพาะยมทูตและหัวหน้าหน่วย)
  const gachaMask = () => {
    const cost = 40;
    if (tokens < cost) {
      addLog('⚠️ Token ไม่พอสุ่มหน้ากาก (ต้องการ 40 $SOUL)');
      return;
    }
    const chosenTier = rollByWeight(MASK_RARITY_WEIGHTS);
    const tierPool = MASK_POOL.filter((m) => m.rarity === chosenTier.rarity);
    const template = tierPool[Math.floor(Math.random() * tierPool.length)] || MASK_POOL[0];
    const newMask = {
      id: Date.now() + Math.random(),
      templateId: template.id,
      name: template.name,
      style: template.style,
      bonusAtk: template.bonusAtk,
      rarity: template.rarity,
      image: template.image,
      upgradeLv: 1,
    };
    setTokens((t) => t - cost);
    setMasks((prev) => [...prev, newMask]);
    setActiveGearTab('mask');
    addLog(`🎭 สุ่มได้ ${newMask.name} [ระดับ ${newMask.rarity}] (${newMask.style} • +${newMask.bonusAtk} ATK)`);
  };

  // ติดตั้งหน้ากากให้ตัวละครที่เลือก (เฉพาะ ยมทูต และ หัวหน้าหน่วย เท่านั้น)
  const equipMask = (mask) => {
    if (!selectedCharId) {
      addLog('⚠️ กรุณาเลือกยมทูตหรือหัวหน้าหน่วยทางซ้ายก่อนกดสวมใส่หน้ากาก');
      return;
    }
    const targetUnit = allOwnedUnits.find((c) => c.id === selectedCharId);
    if (!canUnitEquipMask(targetUnit)) {
      addLog(`⚠️ ${targetUnit?.name || 'อารันคาร์'} เป็นฝ่ายอารันคาร์ — หน้ากากใส่ได้เฉพาะ ยมทูต และ หัวหน้าหน่วย เท่านั้น!`);
      return;
    }
    updateAllFactions((prev) =>
      prev.map((c) => (c.id === selectedCharId ? { ...c, equippedMask: mask } : c))
    );
    addLog(`🎭 สวมใส่ ${mask.name} +${mask.upgradeLv} ให้ ${targetUnit.name} เรียบร้อย`);
  };

  // อัปเกรดหน้ากาก (ตีบวก)
  const upgradeMask = (maskId) => {
    const target = masks.find((m) => m.id === maskId);
    if (!target) return;

    const cost = 30;
    if (tokens < cost) {
      addLog('⚠️ Token ไม่พออัปเกรดหน้ากาก (ต้องการ 30 $SOUL)');
      return;
    }

    const upgraded = {
      ...target,
      upgradeLv: target.upgradeLv + 1,
      bonusAtk: Math.floor(target.bonusAtk * 1.25),
    };
    setTokens((t) => t - cost);
    setMasks((prev) => prev.map((m) => (m.id === upgraded.id ? upgraded : m)));
    updateAllFactions((prev) =>
      prev.map((c) => (c.equippedMask?.id === upgraded.id ? { ...c, equippedMask: upgraded } : c))
    );
    addLog(`🔨 อัปเกรด ${upgraded.name} เป็น +${upgraded.upgradeLv} (ATK +${upgraded.bonusAtk})`);
  };

  // คำนวณพลังโจมตีรวมของตัวละคร (รวมอาวุธ + โบนัสดาบประจำตัว + หน้ากาก)
  const getTotalPower = (char) => {
    if (!char) return 0;
    const lvBonus = (char.level - 1) * 8;
    const weaponAtk = char.equippedWeapon ? char.equippedWeapon.bonusAtk : 0;
    const sigBonus = getSignatureBonusAtk(char);
    const maskAtk = char.equippedMask ? char.equippedMask.bonusAtk : 0;
    return char.baseAtk + lvBonus + weaponAtk + sigBonus + maskAtk;
  };

  const allOwnedUnits = [...reapers, ...characters, ...arrancars];

  // ดรอปอาวุธตามระดับความแรร์เข้าคลัง (จากมอนสเตอร์โลกมนุษย์หรือรางวัลเคลียร์ด่าน)
  const grantWeaponByTier = (tier, sourceLabel) => {
    const tierPool = WEAPON_POOL.filter((w) => w.rarity === tier);
    const template = tierPool[Math.floor(Math.random() * tierPool.length)] || WEAPON_POOL[0];
    const dropped = buildWeaponInstance(template);
    setWeapons((prev) => [...prev, dropped]);
    addLog(`🎁 [${sourceLabel}] ดรอปอาวุธ [${dropped.rarity}] ${dropped.name} (+${dropped.bonusAtk} ATK)!`);
    return dropped;
  };

  // รางวัลใหญ่เมื่อเคลียร์มิติครบ 100/100 ตัว (ใช้ร่วมกันทั้งโลกมนุษย์และฮูเอโกมุนโด้)
  const grantRealmClearBonus = (realmLabel, bonusCoins, bonusExp, ssrChance) => {
    setTokens((t) => t + bonusCoins);
    updateAllFactions((prev) =>
      prev.map((c) => {
        let newExp = c.exp + bonusExp;
        let newLv = c.level;
        let reqExp = newLv * 50;
        while (newExp >= reqExp && newLv < 99) {
          newExp -= reqExp;
          newLv += 1;
          reqExp = newLv * 50;
        }
        if (newLv >= 99) newExp = 0;
        return { ...c, level: newLv, exp: newExp };
      })
    );
    const rewardTier = Math.random() < ssrChance ? 'SSR' : 'Epic';
    grantWeaponByTier(rewardTier, `เคลียร์${realmLabel} 100/100`);
    addLog(`🎉 เคลียร์${realmLabel}ครบ 100/100 ตัวสำเร็จ! รับโบนัส +${bonusCoins} $SOUL, +${bonusExp} EXP ทุกตัว และอาวุธ [${rewardTier}]!`);
  };

  const handleClearHumanWorld = () => grantRealmClearBonus('โลกมนุษย์', 500, 500, 0.4);
  const handleClearHuecoMundo = () => grantRealmClearBonus('ฮูเอโกมุนโด้', 850, 800, 0.65);

  // มอบรางวัล Token และ EXP ให้ตัวละครที่สู้ (ใช้ร่วมกันทั้งในแผนที่ 2.5D และดันเจี้ยนด่วน)
  const grantBattleRewards = (charId, rewardToken, rewardExp, logText) => {
    setTokens((t) => t + rewardToken);
    updateAllFactions((prev) =>
      prev.map((c) => {
        if (c.id !== charId) return c;
        let newExp = c.exp + rewardExp;
        let newLv = c.level;
        let reqExp = newLv * 50;

        while (newExp >= reqExp && newLv < 99) {
          newExp -= reqExp;
          newLv += 1;
          reqExp = newLv * 50;
        }
        if (newLv >= 99) newExp = 0;

        return { ...c, level: newLv, exp: newExp };
      })
    );
    addLog(logText);
  };

  // 4. ระบบลงดันเจี้ยน (สู้มอนสเตอร์ / บอส)
  const fight = (isBoss) => {
    const activeChar = allOwnedUnits.find((c) => c.id === selectedCharId);
    if (!activeChar) {
      addLog('⚠️ กรุณาเลือกตัวละครก่อนลงดันเจี้ยน');
      return;
    }

    const stageData = STAGES[currentStage - 1];
    const enemy = isBoss ? stageData.boss : stageData.monster;
    const playerPower = getTotalPower(activeChar);
    const hasSig = isSignatureWeaponMatch(activeChar);
    const effectivePower = hasSig ? Math.round(playerPower * 1.2) : playerPower;

    if (effectivePower >= enemy.power) {
      const ultNote = hasSig ? ` [ใช้ท่าไม้ตาย "${activeChar.equippedWeapon.skillName}"!]` : '';
      grantBattleRewards(
        activeChar.id,
        enemy.rewardToken,
        enemy.rewardExp,
        `🏆 ${activeChar.name} ชนะ ${enemy.name}!${ultNote} +${enemy.rewardToken} $SOUL และ +${enemy.rewardExp} EXP ${isBoss ? '(โบนัส 2x!)' : ''}`
      );
    } else {
      addLog(
        `💀 พ่ายแพ้ต่อ ${enemy.name} (พลังคุณ ${playerPower} vs ศัตรู ${enemy.power}) — ลองสวมดาบประจำตัวหรือปลดปล่อยระดับ 2!`
      );
    }
  };

  const activeChar = allOwnedUnits.find((c) => c.id === selectedCharId);
  const displayedRoster = activeRosterTab === 'all' ? allOwnedUnits : factionListMap[activeRosterTab] || allOwnedUnits;

  const handleOpenPanelFromWorld = (action) => {
    if (action === 'codex') {
      setDexRarityFilter('All');
      setDexFaction('reaper');
      return;
    }
    if (action === 'roster') {
      setTopTab('manage');
      return;
    }
    if (action === 'weapon') {
      setActiveGearTab('weapon');
      setTopTab('manage');
      return;
    }
    if (action === 'mask') {
      setActiveGearTab('mask');
      setTopTab('manage');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Top Header Bar (หัวข้อด้านบนสุด) */}
        <header className="bg-gradient-to-r from-slate-900 via-red-950/30 to-slate-900 border border-red-900/40 p-3.5 rounded-xl space-y-3 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg md:text-2xl font-bold text-amber-400 flex items-center gap-2">
                <Flame className="w-6 h-6 text-red-500" /> SOUL REAPER: SOLANA WORLD (2.5D)
              </h1>
              <p className="text-xs text-slate-400">
                สงครามเทพมรณะ • 50 ยมทูต (C–B) • 15 หัวหน้าหน่วย (A–S) • 50 อารันคาร์ (C–UR + ร่าง 2) • 65 อาวุธประจำตัว • 30 หน้ากาก
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="bg-slate-800 px-3.5 py-1.5 rounded-lg flex items-center gap-2 border border-amber-500/30">
                <Coins className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-sm text-amber-300">{tokens} $SOUL</span>
              </div>

              <button
                onClick={connectSolanaWallet}
                className="bg-purple-600 hover:bg-purple-500 px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 transition"
              >
                <Wallet className="w-4 h-4" />
                {walletAddress ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}` : 'Connect Phantom'}
              </button>
            </div>
          </div>

          {/* แถบเมนูหัวข้อด้านบนสุด */}
          <nav className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/90">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setTopTab('world')}
                className={`px-3.5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition ${
                  topTab === 'world'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <Map className="w-4 h-4" /> แผนที่โลก 2.5D (เมือง & ออกล่า)
              </button>

              <button
                onClick={() => setTopTab('manage')}
                className={`px-3.5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition ${
                  topTab === 'manage'
                    ? 'bg-gradient-to-r from-red-600 to-amber-500 text-slate-950 shadow'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <LayoutGrid className="w-4 h-4" /> สงครามเทพมรณะ • สุ่มตัวละคร ({allOwnedUnits.length})
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => {
                  setDexRarityFilter('All');
                  setDexFaction('reaper');
                }}
                className="bg-slate-800 hover:bg-slate-700 border border-sky-500/40 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                ยมทูต ({REAPER_POOL.length})
              </button>

              <button
                onClick={() => {
                  setDexRarityFilter('All');
                  setDexFaction('captain');
                }}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
              >
                <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                หัวหน้าหน่วย ({CHARACTER_POOL.length})
              </button>

              <button
                onClick={() => {
                  setDexRarityFilter('All');
                  setDexFaction('arrancar');
                }}
                className="bg-slate-800 hover:bg-slate-700 border border-rose-500/40 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Skull className="w-3.5 h-3.5 text-rose-400" />
                อารันคาร์ ({ARRANCAR_POOL.length})
              </button>

              <button
                onClick={() => {
                  setWeaponDexFilter('All');
                  setShowWeaponDex(true);
                }}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Sword className="w-3.5 h-3.5 text-amber-400" />
                อาวุธ ({WEAPON_POOL.length}+{ARRANCAR_WEAPON_POOL.length})
              </button>

              <button
                onClick={() => setShowMaskDex(true)}
                className="bg-slate-800 hover:bg-slate-700 border border-purple-500/40 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
              >
                <VenetianMask className="w-3.5 h-3.5 text-purple-400" />
                หน้ากาก ({MASK_POOL.length})
              </button>
            </div>
          </nav>
        </header>

        {/* Isometric 2.5D World View (คงสถานะการเดินและมอนสเตอร์ไว้ตลอด) */}
        <div className={topTab === 'world' ? 'block' : 'hidden'}>
          <IsometricWorld
            visible={topTab === 'world'}
            activeChar={activeChar}
            allUnits={allOwnedUnits}
            stages={STAGES}
            getUnitPower={getTotalPower}
            currentStage={currentStage}
            onSelectStage={setCurrentStage}
            onDefeatEnemy={(killerId, enemy) => {
              const killer = allOwnedUnits.find((u) => u.id === killerId);
              if (!killer) return;
              grantBattleRewards(
                killer.id,
                enemy.rewardToken,
                enemy.rewardExp,
                `⚔️ ${killer.name} (Lv.${killer.level}) ชนะ ${enemy.name}! +${enemy.rewardToken} $SOUL • +${enemy.rewardExp} EXP`
              );
            }}
            onDropWeapon={grantWeaponByTier}
            onClearHumanWorld={handleClearHumanWorld}
            onClearHuecoMundo={handleClearHuecoMundo}
            onOpenPanel={handleOpenPanelFromWorld}
            onLog={addLog}
          />
        </div>

        {/* Blood War Summon & Command Page (ประตูมิติเซ็นไกมง • สุ่มรวม 115 ตัวละคร) */}
        <div className={topTab === 'manage' ? 'space-y-5' : 'hidden'}>
          <BloodWarGacha
            tokens={tokens}
            reaperCount={reapers.length}
            captainCount={characters.length}
            arrancarCount={arrancars.length}
            onSummon={summonUnified}
            lastSummonBatch={lastSummonBatch}
            onOpenCodex={(factionId) => {
              setDexRarityFilter('All');
              setDexFaction(factionId);
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Column 1: กองทัพทั้ง 3 ฝ่าย (ทั้งหมด • ยมทูต • หัวหน้า • อารันคาร์) */}
            <div className="bg-slate-900/95 border border-red-900/40 rounded-xl p-4 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-sky-400" /> กองทัพนักรบวิญญาณ
                </h2>
                <span className="text-[11px] text-slate-400">ทั้งหมด {allOwnedUnits.length}/35 ตัว</span>
              </div>

              {/* 4 Roster Tabs */}
              <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  onClick={() => setActiveRosterTab('all')}
                  className={`py-1.5 px-1 rounded-md text-[10px] font-bold transition flex items-center justify-center gap-0.5 ${
                    activeRosterTab === 'all'
                      ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  รวม ({allOwnedUnits.length})
                </button>
                <button
                  onClick={() => setActiveRosterTab('reaper')}
                  className={`py-1.5 px-1 rounded-md text-[10px] font-bold transition flex items-center justify-center gap-0.5 ${
                    activeRosterTab === 'reaper'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ยมทูต ({reapers.length})
                </button>
                <button
                  onClick={() => setActiveRosterTab('captain')}
                  className={`py-1.5 px-1 rounded-md text-[10px] font-bold transition flex items-center justify-center gap-0.5 ${
                    activeRosterTab === 'captain'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  หัวหน้า ({characters.length})
                </button>
                <button
                  onClick={() => setActiveRosterTab('arrancar')}
                  className={`py-1.5 px-1 rounded-md text-[10px] font-bold transition flex items-center justify-center gap-0.5 ${
                    activeRosterTab === 'arrancar'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  อารันคาร์ ({arrancars.length})
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                {displayedRoster.map((char) => {
                  const rVis = getRarityVisual(char.rarity);
                  return (
                  <div
                    key={char.id}
                    onClick={() => setSelectedCharId(char.id)}
                    className={`p-3 rounded-lg cursor-pointer transition ${
                      selectedCharId === char.id
                        ? rVis.isRainbow
                          ? 'ur-rainbow-border ring-2 ring-white/70'
                          : 'bg-slate-800 border border-amber-400 ring-1 ring-amber-400'
                        : `${rVis.cardClass} hover:brightness-110`
                    }`}
                  >
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className={`px-1.5 py-0.2 rounded border text-[10px] font-bold ${rVis.badgeClass}`}>
                        {rVis.isRainbow ? '🌈 UR' : `ระดับ ${char.rarity}`}
                      </span>
                      <span className="bg-slate-800 px-1.5 py-0.5 rounded text-amber-300">Lv.{char.level}/99</span>
                    </div>
                    <div className="flex justify-center my-1.5 bg-slate-900/80 rounded-lg py-2 px-3 border border-slate-800/80">
                      <CharacterAvatar char={char} sizeClass="w-14 h-14" />
                    </div>
                    <div className="font-semibold text-sm truncate flex items-center gap-1">
                      <span className="truncate">{char.name}</span>
                      {char.faction === 'arrancar' && (char.releaseStage ?? 1) >= 2 && (
                        <span className="text-[9px] bg-fuchsia-500/25 text-fuchsia-300 border border-fuchsia-400/60 px-1 rounded shrink-0 font-bold">
                          ร่าง 2
                        </span>
                      )}
                    </div>
                    {char.squad && <div className="text-[10px] text-sky-400 truncate">{char.squad}</div>}
                    <div className="text-xs text-slate-400 mt-1">ATK รวม: {getTotalPower(char)}</div>
                    <div className="text-[11px] text-cyan-400 truncate mt-0.5">
                      {char.equippedWeapon
                        ? `🗡️ ${resolveWeaponDisplay(char.equippedWeapon).name} +${char.equippedWeapon.upgradeLv}`
                        : 'มือเปล่า'}
                    </div>
                    {isSignatureWeaponMatch(char) && (
                      <div className="text-[10px] text-amber-300 font-bold truncate">
                        ⚡ ท่าไม้ตาย: {char.equippedWeapon.skillName}
                      </div>
                    )}
                    {char.equippedMask && (
                      <div className="text-[11px] text-purple-300 truncate">
                        🎭 {char.equippedMask.name} +{char.equippedMask.upgradeLv}
                      </div>
                    )}
                    {char.faction === 'arrancar' && (char.releaseStage ?? 1) < 2 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          evolveArrancar(char.id);
                        }}
                        className="mt-1.5 w-full py-1 px-2 rounded bg-gradient-to-r from-fuchsia-600 to-rose-500 hover:brightness-110 text-white text-[10px] font-bold flex items-center justify-center gap-1 shadow"
                      >
                        <Sparkles className="w-3 h-3" /> ปลดปล่อยร่าง 2 (80)
                      </button>
                    )}
                  </div>
                  );
                })}
                {displayedRoster.length === 0 && (
                  <div className="col-span-2 text-center py-10 text-slate-500 text-sm">
                    ยังไม่มีนักรบในหมวดนี้ กดเปิดประตูเซ็นไกมงด้านบนเพื่ออัญเชิญ
                  </div>
                )}
              </div>
            </div>

            {/* Column 2: สมรภูมิ 10 ด่าน (Blood War Dungeons) */}
            <div className="bg-slate-900/95 border border-red-900/40 rounded-xl p-4 space-y-4 shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base md:text-lg flex items-center gap-2 text-amber-300">
                  <Trophy className="w-5 h-5 text-amber-400" /> สมรภูมิดันเจี้ยน 10 ด่าน
                </h2>
                <select
                  value={currentStage}
                  onChange={(e) => setCurrentStage(Number(e.target.value))}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-sm"
                >
                  {STAGES.map((s) => (
                    <option key={s.stage} value={s.stage}>
                      ด่านที่ {s.stage}
                    </option>
                  ))}
                </select>
              </div>

              {activeChar ? (
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="bg-slate-900 rounded-lg py-1.5 px-2.5 border border-slate-800 shrink-0">
                      <CharacterAvatar char={activeChar} sizeClass="w-12 h-12" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        <span>นักรบที่เลือก</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                            FACTION_META[activeChar.faction]?.badgeClass || 'bg-slate-700 text-slate-200'
                          }`}
                        >
                          {FACTION_META[activeChar.faction]?.label || 'นักรบ'} ({activeChar.rarity})
                        </span>
                        {activeChar.faction === 'arrancar' && (activeChar.releaseStage ?? 1) >= 2 && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-fuchsia-500/25 text-fuchsia-300 border border-fuchsia-400/60 font-bold">
                            ร่าง 2
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-amber-300 truncate">
                        {activeChar.name} (Lv.{activeChar.level})
                      </div>
                      <div className="text-[11px] text-cyan-400 truncate">
                        {activeChar.equippedWeapon
                          ? `ถือ: ${resolveWeaponDisplay(activeChar.equippedWeapon).name} +${activeChar.equippedWeapon.upgradeLv}`
                          : 'ยังไม่ได้ถืออาวุธ'}
                      </div>
                      {isSignatureWeaponMatch(activeChar) && (
                        <div className="text-[10px] text-amber-300 font-bold truncate">
                          🌟 อาวุธประจำตัว • ท่าไม้ตาย: {activeChar.equippedWeapon.skillName}
                        </div>
                      )}
                      {activeChar.equippedMask && (
                        <div className="text-[11px] text-purple-300 truncate">
                          สวม: {activeChar.equippedMask.name} +{activeChar.equippedMask.upgradeLv}
                        </div>
                      )}
                      {activeChar.faction === 'arrancar' && (activeChar.releaseStage ?? 1) < 2 && (
                        <button
                          type="button"
                          onClick={() => evolveArrancar(activeChar.id)}
                          className="mt-1 px-2 py-0.5 rounded bg-gradient-to-r from-fuchsia-600 to-rose-500 hover:brightness-110 text-white text-[10px] font-bold inline-flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" /> ปลดปล่อยร่าง 2 (80 $SOUL)
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs text-slate-400">พลังโจมตีรวม</div>
                    <div className="text-lg font-bold text-emerald-400">{getTotalPower(activeChar)} ATK</div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs text-center text-slate-400">
                  เลือกนักรบจากกองทัพทางซ้ายก่อนลงสมรภูมิ หรือติดอาวุธ
                </div>
              )}

              {/* Stage Enemies */}
              {(() => {
                const stageObj = STAGES[currentStage - 1];
                return (
                  <div className="space-y-3">
                    <div className="text-sm font-semibold text-amber-200">{stageObj.name}</div>

                    {/* Normal Monster */}
                    <div className="bg-slate-800/70 p-3 rounded-lg border border-slate-700 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-sm">{stageObj.monster.name}</div>
                        <div className="text-xs text-slate-400">
                          พลังศัตรู: {stageObj.monster.power} • รางวัล: {stageObj.monster.rewardToken} $SOUL / {stageObj.monster.rewardExp} EXP
                        </div>
                      </div>
                      <button
                        onClick={() => fight(false)}
                        className="bg-blue-600 hover:bg-blue-500 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <Sword className="w-4 h-4" /> ตีมอน
                      </button>
                    </div>

                    {/* Stage Boss (2x Rewards) */}
                    <div className="bg-red-950/40 p-3 rounded-lg border border-red-800/60 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-sm text-red-400">{stageObj.boss.name}</div>
                        <div className="text-xs text-slate-300">
                          พลังบอส: {stageObj.boss.power} • รางวัล 2x: {stageObj.boss.rewardToken} $SOUL / {stageObj.boss.rewardExp} EXP
                        </div>
                      </div>
                      <button
                        onClick={() => fight(true)}
                        className="bg-red-600 hover:bg-red-500 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1"
                      >
                        <Shield className="w-4 h-4" /> ท้าชิงบอส
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Column 3: คลังดาบฟันวิญญาณ & หน้ากากฮอลโลว์ */}
            <div className="bg-slate-900/95 border border-red-900/40 rounded-xl p-4 space-y-3 shadow-lg">
              {/* Gear Tabs */}
              <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                <button
                  onClick={() => setActiveGearTab('weapon')}
                  className={`py-1.5 px-2 rounded-md text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    activeGearTab === 'weapon' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sword className="w-3.5 h-3.5" /> ดาบ ({weapons.length})
                </button>
                <button
                  onClick={() => setActiveGearTab('mask')}
                  className={`py-1.5 px-2 rounded-md text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    activeGearTab === 'mask' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <VenetianMask className="w-3.5 h-3.5" /> หน้ากาก ({masks.length})
                </button>
              </div>

              {/* Gacha Action Row */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={gachaWeapon}
                  className="bg-amber-600 hover:bg-amber-500 px-2 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition"
                  title="สุ่มดาบฟันวิญญาณประจำตัว 15 หัวหน้าหน่วย"
                >
                  <RefreshCw className="w-3 h-3 shrink-0" /> ดาบยมทูต (40)
                </button>
                <button
                  onClick={gachaArrancarWeapon}
                  className="bg-rose-600 hover:bg-rose-500 px-2 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition"
                  title="สุ่มอาวุธเฉพาะประจำตัวอารันคาร์ 50 แบบ"
                >
                  <Skull className="w-3 h-3 shrink-0" /> อาวุธอารันคาร์ (40)
                </button>
                <button
                  onClick={gachaMask}
                  className="bg-purple-600 hover:bg-purple-500 px-2 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition"
                  title="สุ่มหน้ากากฮอลโลว์ 30 แบบ"
                >
                  <VenetianMask className="w-3 h-3 shrink-0" /> หน้ากาก (40)
                </button>
              </div>

              {activeGearTab === 'weapon' ? (
                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {weapons.map((w) => {
                    const rarityStyle = ALL_WEAPON_RARITY_STYLES.find((r) => r.rarity === w.rarity)?.color || 'text-slate-300';
                    const isEquipped = activeChar?.equippedWeapon?.id === w.id;
                    const resolved = resolveWeaponDisplay(w);
                    const isStage2 = resolved.stage >= 2;
                    const isStage3 = resolved.stage >= 3;
                    const isArrancarWpn = resolved.isArrancarWeapon;
                    const isSigForActive = isSignatureWeaponMatch(activeChar, w);
                    return (
                      <div
                        key={w.id}
                        className={`p-2.5 rounded-lg border flex flex-col gap-2 transition ${
                          isEquipped
                            ? 'bg-slate-800/90 border-amber-400/80'
                            : isStage3
                              ? 'bg-gradient-to-br from-purple-950/40 via-slate-950 to-amber-950/30 border-amber-400/60'
                              : isSigForActive
                                ? 'bg-amber-950/25 border-amber-500/60'
                                : isStage2
                                  ? 'bg-slate-950/90 border-purple-500/50'
                                  : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`bg-slate-900 rounded-lg p-1 border shrink-0 ${
                                isStage3
                                  ? 'border-amber-400/80 ring-1 ring-purple-500/40'
                                  : isStage2
                                    ? 'border-amber-400/60'
                                    : 'border-slate-800'
                              }`}
                            >
                              <WeaponIcon weapon={w} sizeClass="w-12 h-12" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold truncate flex items-center gap-1.5 flex-wrap">
                                <span className="truncate">{resolved.name}</span>
                                <span className="text-amber-400 shrink-0">+{w.upgradeLv}</span>
                                {isStage3 ? (
                                  <span className="text-[10px] bg-gradient-to-r from-purple-500 via-amber-400 to-rose-500 text-slate-950 font-black px-1.5 py-0.5 rounded shrink-0">
                                    ระดับ 3 • วิญญาณ
                                  </span>
                                ) : isStage2 ? (
                                  <span className="text-[10px] bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-bold px-1.5 py-0.5 rounded shrink-0">
                                    ระดับ 2
                                  </span>
                                ) : null}
                                {isSigForActive && (
                                  <span className="text-[10px] bg-amber-400/20 text-amber-300 border border-amber-400/50 font-bold px-1.5 py-0.5 rounded shrink-0">
                                    ตรงสาย!
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap">
                                <span className={`font-bold ${rarityStyle}`}>[{w.rarity}]</span>
                                <span>• ขนาด{resolved.size}</span>
                                <span className="text-emerald-400 font-semibold">+{w.bonusAtk} ATK</span>
                                {isStage2 && w.evolvedBonusAtk > 0 && (
                                  <span className="text-amber-300">(ปลดปล่อย +{w.evolvedBonusAtk})</span>
                                )}
                              </div>
                              {w.signatureOwnerName && (
                                <div className="text-[10px] text-sky-300 truncate mt-0.5">
                                  ประจำตัว: {w.signatureOwnerName} • ⚡ {w.skillName}
                                </div>
                              )}
                              {isStage3 && w.spiritName ? (
                                <div className="text-[10px] text-amber-300 truncate">
                                  🐉 จิตวิญญาณ: {w.spiritName} (ท่าไม้ตาย {Math.round((w.stage3SkillMultiplier || 3.4) * 100)}%)
                                </div>
                              ) : isStage2 && w.effectName ? (
                                <div className="text-[10px] text-fuchsia-300 truncate">
                                  ✨ เอฟเฟค: {w.effectName}
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            onClick={() => equipWeapon(w)}
                            className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                              isEquipped
                                ? 'bg-amber-500 text-slate-950 font-bold'
                                : 'bg-slate-800 hover:bg-slate-700'
                            }`}
                          >
                            {isEquipped ? 'กำลังถือ' : 'สวมใส่'}
                          </button>
                          <button
                            onClick={() => upgradeWeapon(w.id)}
                            className="bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1"
                            title="ตีบวกอาวุธ (30 $SOUL)"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" /> 30
                          </button>
                          {resolved.stage === 1 && (
                            <button
                              onClick={() => evolveWeapon(w.id)}
                              className="bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1"
                              title="ปลดปล่อยดาบเป็นระดับ 2 พร้อมเอฟเฟคธาตุ + สุ่มเพิ่ม ATK (50 $SOUL)"
                            >
                              <Zap className="w-3.5 h-3.5" /> ระดับ 2 (50)
                            </button>
                          )}
                          {resolved.stage === 2 && !isArrancarWpn && (
                            <button
                              onClick={() => evolveWeapon(w.id)}
                              className="bg-gradient-to-r from-purple-500 via-amber-400 to-rose-500 hover:brightness-110 text-slate-950 px-2.5 py-1 rounded text-xs font-black flex items-center gap-1 shadow-md"
                              title="ปลดปล่อยวิญญาณดาบระดับ 3 อัญเชิญจิตวิญญาณประจำดาบ + เพิ่ม ATK มหาศาล (100 $SOUL)"
                            >
                              <Sparkles className="w-3.5 h-3.5" /> ปลดปล่อยวิญญาณ 3 (100)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {weapons.length === 0 && (
                    <div className="text-center py-10 text-slate-500 text-sm">
                      ยังไม่มีอาวุธ สู้บอสไม่ไหวลองกด &quot;สุ่มดาบ (40)&quot; ด้านบน
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {masks.map((m) => {
                    const rarityStyle = MASK_RARITY_WEIGHTS.find((r) => r.rarity === m.rarity)?.color || 'text-slate-300';
                    const isEquipped = activeChar?.equippedMask?.id === m.id;
                    return (
                      <div
                        key={m.id}
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 transition ${
                          isEquipped
                            ? 'bg-slate-800/90 border-purple-400/80'
                            : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="bg-slate-900 rounded-lg p-1 border border-slate-800 shrink-0">
                            <MaskIcon mask={m} sizeClass="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">
                              {m.name} <span className="text-purple-300">+{m.upgradeLv}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap">
                              <span className={`font-bold ${rarityStyle}`}>[{m.rarity}]</span>
                              <span>{m.style}</span>
                              <span className="text-emerald-400 font-semibold">+{m.bonusAtk} ATK</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            onClick={() => equipMask(m)}
                            disabled={Boolean(activeChar && !canUnitEquipMask(activeChar))}
                            title="สวมใส่ได้เฉพาะ ยมทูต และ หัวหน้าหน่วย"
                            className={`px-2.5 py-1 rounded text-xs font-medium transition ${
                              isEquipped
                                ? 'bg-purple-500 text-white font-bold'
                                : activeChar && !canUnitEquipMask(activeChar)
                                  ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                                  : 'bg-slate-800 hover:bg-slate-700'
                            }`}
                          >
                            {isEquipped
                              ? 'กำลังใส่'
                              : activeChar && !canUnitEquipMask(activeChar)
                                ? 'เฉพาะยมทูต/หัวหน้า'
                                : 'สวมใส่'}
                          </button>
                          <button
                            onClick={() => upgradeMask(m.id)}
                            className="bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1"
                            title="ตีบวกหน้ากาก (30 $SOUL)"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" /> 30
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {masks.length === 0 && (
                    <div className="text-center py-10 text-slate-500 text-sm">
                      ยังไม่มีหน้ากาก กดปุ่ม &quot;สุ่มหน้ากาก (40)&quot; ด้านบน
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Battle & Action Logs */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">บันทึกการต่อสู้ & ระบบ</h3>
          <div className="space-y-1 text-sm font-mono">
            {logs.map((log, idx) => (
              <div key={idx} className={idx === 0 ? 'text-amber-300' : 'text-slate-400'}>
                &gt; {log}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 50 Reapers (C/B) / 15 Captains (A/S) / 50 Arrancars (C-UR + Release 2) Codex Modal */}
      {dexFaction && (() => {
        const meta = FACTION_META[dexFaction];
        if (!meta) return null;
        const pool = meta.pool;
        const ownedList = factionListMap[dexFaction] || [];
        const title = `${meta.codexTitle} (${pool.length} ตัว)`;
        const hasLetterRank = true;

        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setDexFaction(null)}
          >
            <div
              className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-lg font-bold flex items-center gap-2 ${meta.accentText}`}>
                    {dexFaction === 'arrancar' ? (
                      <Skull className="w-5 h-5" />
                    ) : dexFaction === 'reaper' ? (
                      <Shield className="w-5 h-5" />
                    ) : (
                      <BookOpen className="w-5 h-5" />
                    )}{' '}
                    {title}
                  </h2>
                  <p className="text-xs text-slate-400">
                    สะสมแล้ว {new Set(ownedList.map((c) => c.templateId)).size}/{pool.length} แบบ
                    {dexFaction === 'reaper'
                      ? ' • ระดับ C (30 ตัว) และ ระดับ B (20 ตัว)'
                      : dexFaction === 'captain'
                        ? ' • ระดับ A (10 ตัว) และ ระดับ S (5 ตัว)'
                        : ' • ระดับ C–UR • คลิกสลับดูร่างปลดปล่อยที่ 2 (เซกุนด้า เอตาป้า) ได้ทุกตัว'}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {dexFaction === 'arrancar' && (
                    <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 mr-1">
                      <button
                        onClick={() => setArrancarDexForm(1)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                          arrancarDexForm === 1 ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        ร่างปกติ
                      </button>
                      <button
                        onClick={() => setArrancarDexForm(2)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1 ${
                          arrancarDexForm === 2
                            ? 'bg-gradient-to-r from-fuchsia-600 to-rose-500 text-white font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" /> ร่างปลดปล่อย 2
                      </button>
                    </div>
                  )}

                  {meta.filterKeys.map((r) => {
                    const countInPool = r === 'All' ? pool.length : pool.filter((c) => c.rarity === r).length;
                    const label = hasLetterRank && r !== 'All' ? `ระดับ ${r} (${countInPool})` : r === 'All' ? `ทั้งหมด (${countInPool})` : r;
                    return (
                      <button
                        key={r}
                        onClick={() => setDexRarityFilter(r)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                          dexRarityFilter === r
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setDexFaction(null)}
                    className="ml-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {pool.filter((c) => dexRarityFilter === 'All' || c.rarity === dexRarityFilter).map((char) => {
                  const rarityInfo = meta.rarities.find((r) => r.rarity === char.rarity) || meta.rarities[0];
                  const owned = ownedList.some((ownedChar) => ownedChar.templateId === char.id);
                  const showR2 = dexFaction === 'arrancar' && arrancarDexForm === 2;
                  const spriteSrc = showR2 ? char.release2Image || char.image : char.image;
                  const cVis = getRarityVisual(char.rarity);
                  return (
                    <div
                      key={char.id}
                      className={`p-2.5 rounded-xl text-center transition ${
                        cVis.isRainbow
                          ? 'ur-rainbow-border'
                          : owned
                            ? `border bg-slate-800/90 ${meta.accentBorder}`
                            : cVis.hasGlow
                              ? cVis.cardClass
                              : showR2
                                ? 'border bg-gradient-to-b from-fuchsia-950/30 to-slate-950 border-fuchsia-500/40'
                                : 'border bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[11px] mb-1">
                        <span className="text-slate-500 font-mono">#{String(char.id).padStart(2, '0')}</span>
                        <span className={`px-1.5 py-0.2 rounded border text-[10px] font-bold ${cVis.badgeClass}`}>
                          {cVis.isRainbow ? '🌈 UR' : `ระดับ ${char.rarity}`}
                        </span>
                      </div>
                      <div className="relative bg-slate-900/90 rounded-lg py-2 flex justify-center border border-slate-800/70">
                        {cVis.hasGlow && (
                          <div
                            style={
                              cVis.isRainbow
                                ? undefined
                                : { background: `radial-gradient(circle, ${cVis.auraColor}52 0%, transparent 72%)` }
                            }
                            className={`absolute inset-1.5 rounded-full pointer-events-none ${cVis.avatarRing}`}
                          />
                        )}
                        <img
                          src={spriteSrc}
                          alt={char.name}
                          style={cVis.hasGlow ? { filter: cVis.avatarShadow } : undefined}
                          className="relative w-16 h-16 object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="font-semibold text-xs truncate mt-2 text-slate-100">{char.name}</div>
                      {char.squad && <div className="text-[10px] text-sky-400 truncate">{char.squad}</div>}
                      {showR2 && char.resurreccionName && (
                        <div className="text-[10px] text-fuchsia-300 truncate">{char.resurreccionName}</div>
                      )}
                      <div className="text-[11px] text-slate-400">
                        {showR2
                          ? `ATK ${rarityInfo.baseAtk + (char.release2Bonus || 0)} (+${char.release2Bonus || 0})`
                          : `Base ATK ${rarityInfo.baseAtk}`}{' '}
                        {owned ? '• ✅' : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 15 Zanpakuto & 50 Arrancar Signature Weapons Codex Modal */}
      {showWeaponDex && (() => {
        const isArrancarDex = weaponDexFaction === 'arrancar';
        const dexPool = isArrancarDex ? ARRANCAR_WEAPON_POOL : WEAPON_POOL;
        const dexWeights = isArrancarDex ? ARRANCAR_WEAPON_RARITY_WEIGHTS : WEAPON_RARITY_WEIGHTS;
        const dexFilters = isArrancarDex ? ['All', 'UR', 'SS', 'S', 'A', 'B', 'C'] : ['All', 'SSR', 'Epic', 'Rare', 'Common'];
        const effectiveStage = isArrancarDex ? Math.min(2, weaponDexStage) : weaponDexStage;

        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowWeaponDex(false)}
          >
            <div
              className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className={`text-lg font-bold flex items-center gap-2 ${isArrancarDex ? 'text-rose-400' : 'text-amber-400'}`}>
                    {isArrancarDex ? <Skull className="w-5 h-5" /> : <Sword className="w-5 h-5" />}
                    {isArrancarDex
                      ? `คลังอาวุธเฉพาะประจำตัวอารันคาร์ (${ARRANCAR_WEAPON_POOL.length} ชิ้น)`
                      : `คลังดาบฟันวิญญาณประจำตัว (${WEAPON_POOL.length} เล่ม)`}
                  </h2>
                  <p className="text-xs text-slate-400">
                    สวมให้เจ้าของตรงสายเพื่อปลดล็อกท่าไม้ตายพิเศษ (+30% ถึง +50% ATK)
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 mr-1">
                    <button
                      onClick={() => {
                        setWeaponDexFaction('captain');
                        setWeaponDexFilter('All');
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        !isArrancarDex ? 'bg-amber-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      ⚔️ ดาบยมทูต ({WEAPON_POOL.length})
                    </button>
                    <button
                      onClick={() => {
                        setWeaponDexFaction('arrancar');
                        setWeaponDexFilter('All');
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        isArrancarDex ? 'bg-rose-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      💀 อาวุธอารันคาร์ ({ARRANCAR_WEAPON_POOL.length})
                    </button>
                  </div>

                  <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 mr-1">
                    <button
                      onClick={() => setWeaponDexStage(1)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                        effectiveStage === 1 ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      ระดับ 1
                    </button>
                    <button
                      onClick={() => setWeaponDexStage(2)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1 ${
                        effectiveStage === 2
                          ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Zap className="w-3 h-3" /> {isArrancarDex ? 'เรซูเรคซิออน' : 'ระดับ 2'}
                    </button>
                    {!isArrancarDex && (
                      <button
                        onClick={() => setWeaponDexStage(3)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1 ${
                          effectiveStage === 3
                            ? 'bg-gradient-to-r from-purple-500 via-amber-400 to-rose-500 text-slate-950 font-black'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" /> ระดับ 3 (ปลดปล่อยวิญญาณ)
                      </button>
                    )}
                  </div>

                  {dexFilters.map((f) => (
                    <button
                      key={f}
                      onClick={() => setWeaponDexFilter(f)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                        weaponDexFilter === f
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {f === 'All' ? 'All' : isArrancarDex ? `ระดับ ${f}` : f}
                    </button>
                  ))}
                  <button
                    onClick={() => setShowWeaponDex(false)}
                    className="ml-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {dexPool.filter((w) => weaponDexFilter === 'All' || w.rarity === weaponDexFilter).map((w) => {
                  const rarityStyle = dexWeights.find((r) => r.rarity === w.rarity)?.color || 'text-slate-300';
                  const owned = weapons.some((ownedW) => ownedW.templateId === w.id);
                  const resolved = resolveWeaponDisplay(w, effectiveStage);
                  const isStage2 = effectiveStage >= 2;
                  const isStage3 = effectiveStage >= 3;
                  return (
                    <div
                      key={w.id}
                      className={`p-2.5 rounded-xl border text-center transition ${
                        owned
                          ? 'bg-slate-800/90 border-amber-400/70'
                          : isStage3
                            ? 'bg-gradient-to-b from-purple-950/35 to-slate-950 border-purple-500/40'
                            : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[11px] mb-1">
                        <span className="text-slate-500 font-mono">
                          #{String(isArrancarDex ? w.signatureOwnerId : w.id).padStart(2, '0')}
                        </span>
                        <span className={`font-bold ${rarityStyle}`}>
                          {isArrancarDex ? `ระดับ ${w.rarity}` : w.rarity}
                        </span>
                      </div>
                      <div
                        className={`bg-slate-900/90 rounded-lg py-2 flex justify-center border ${
                          isStage3
                            ? 'border-purple-400/60'
                            : isStage2
                              ? 'border-amber-400/50'
                              : 'border-slate-800/70'
                        }`}
                      >
                        <WeaponIcon weapon={w} sizeClass={isStage3 ? 'w-20 h-20' : 'w-16 h-16'} forceStage={effectiveStage} />
                      </div>
                      <div className="font-semibold text-xs truncate mt-2 text-slate-100">{resolved.name}</div>
                      <div className="text-[10px] text-sky-300 truncate mt-0.5">
                        คู่: {w.signatureOwnerName}
                      </div>
                      <div className="text-[10px] text-amber-300 truncate">
                        ⚡ {w.skillName} ({Math.round((isStage2 ? w.stage3SkillMultiplier : w.skillMultiplier) * 100)}%)
                      </div>
                      <div className="text-[10px] text-slate-300 truncate">
                        {isStage3 ? `🐉 ${w.spiritName}` : isStage2 ? `✨ ${w.effectName}` : `ขนาด${resolved.size}`}
                      </div>
                      <div className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                        {isStage3
                          ? `+${w.bonusAtk} + วิญญาณ (200%+)`
                          : isStage2
                            ? `+${w.bonusAtk} + สุ่ม (35-95%)`
                            : `+${w.bonusAtk} ATK`}{' '}
                        {owned ? '• ✅' : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 30 Hollow Masks Codex Modal (C–UR • Reaper & Captain Only) */}
      {showMaskDex && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowMaskDex(false)}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-purple-300 flex items-center gap-2">
                  <VenetianMask className="w-5 h-5" /> คลังหน้ากากฮอลโลว์ทั้งหมด ({MASK_POOL.length} แบบ)
                </h2>
                <p className="text-xs text-slate-400">
                  สะสมแล้ว {new Set(masks.map((m) => m.templateId)).size}/{MASK_POOL.length} แบบ • สวมใส่ได้เฉพาะ ยมทูต และ หัวหน้าหน่วย เท่านั้น
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {['All', 'UR', 'SS', 'S', 'A', 'B', 'C'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setMaskDexFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      maskDexFilter === f
                        ? 'bg-purple-500 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {f === 'All' ? `ทั้งหมด (${MASK_POOL.length})` : `ระดับ ${f}`}
                  </button>
                ))}
                <button
                  onClick={() => setShowMaskDex(false)}
                  className="ml-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {MASK_POOL.filter((m) => maskDexFilter === 'All' || m.rarity === maskDexFilter).map((m) => {
                const rarityStyle = MASK_RARITY_WEIGHTS.find((r) => r.rarity === m.rarity)?.color || 'text-slate-300';
                const owned = masks.some((ownedM) => ownedM.templateId === m.id);
                return (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-xl border text-center transition ${
                      owned
                        ? 'bg-slate-800/90 border-purple-400/70'
                        : 'bg-slate-950/70 border-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[11px] mb-1">
                      <span className="text-slate-500 font-mono">#{String(m.id).padStart(2, '0')}</span>
                      <span className={`font-bold ${rarityStyle}`}>ระดับ {m.rarity}</span>
                    </div>
                    <div className="bg-slate-900/90 rounded-lg py-2 flex justify-center border border-slate-800/70">
                      <MaskIcon mask={m} sizeClass="w-16 h-16" />
                    </div>
                    <div className="font-semibold text-xs truncate mt-2 text-slate-100">{m.name}</div>
                    <div className="text-[11px] text-slate-400">{m.style}</div>
                    <div className="text-[11px] text-emerald-400 font-semibold">
                      +{m.bonusAtk} ATK {owned ? '• ✅ มีแล้ว' : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* อนิเมชั่นประตูมิติเซ็นไกมง & ผีเสื้อนรก */}
      <SenkaimonModal
        key={senkaimonSession?.key || 'idle'}
        session={senkaimonSession}
        onClose={() => setSenkaimonSession(null)}
      />
    </div>
  );
}
