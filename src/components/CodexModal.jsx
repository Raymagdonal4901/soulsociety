import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  X,
  Check,
  Sparkles,
  Layers,
} from 'lucide-react';
import { CharacterAvatar, WeaponIcon, MaskIcon } from './CharacterAvatar';
import { REAPER_POOL, KIDO_TYPES } from '../data/reapers';
import { CHARACTER_POOL } from '../data/characters';
import { ARRANCAR_POOL, ARRANCAR_RARITIES, resolveArrancarDisplay } from '../data/arrancars';
import { WEAPON_POOL, ARRANCAR_WEAPON_POOL, resolveWeaponDisplay } from '../data/weapons';
import { MASK_POOL, canUnitEquipMask } from '../data/masks';
import { MASK_PASSIVE_TRAITS, RAID_BOSS_TEMPLATES, ZANPAKUTO_ELEMENTS } from '../data/economySchema';
import {
  BATTLE_BACKDROPS,
  ZONE_TERRAINS,
  ZONE1_BOSS,
  ZONE1_ENEMY_POOL,
  ZONE2_BOSS,
  ZONE2_ENEMY_POOL,
  ZONE3_BOSS,
  ZONE3_ENEMY_POOL,
} from '../data/combatSchema';
import { getRarityVisual, RARITY_RANK_SCORE } from '../data/rarityEffects';
import { SS_UR_SUMMON_THEMES } from '../data/summonThemes';
import {
  PixelSwordIcon,
  PixelShieldIcon,
  PixelBootIcon,
  PixelTargetIcon,
  PixelMaskIcon,
  PixelSkullIcon,
  PixelCompassIcon,
  PixelCrownIcon,
  PixelScrollIcon,
} from './PixelIcons';

const ARRANCAR_TIER_BY_RARITY = Object.fromEntries(
  ARRANCAR_RARITIES.map((t) => [t.rarity, t])
);

const ELEMENT_BY_ID = Object.fromEntries(
  ZANPAKUTO_ELEMENTS.map((el) => [el.id, el])
);

const CATEGORY_TABS = [
  { id: 'all', label: 'ทั้งหมด', icon: BookOpen },
  { id: 'reaper', label: 'ยมทูต', icon: PixelShieldIcon, isPixel: true },
  { id: 'captain', label: 'หัวหน้าหน่วย', icon: PixelCrownIcon, isPixel: true },
  { id: 'arrancar', label: 'อารันคาร์', icon: PixelSkullIcon, isPixel: true },
  { id: 'weapon', label: 'ดาบ & อาวุธ', icon: PixelSwordIcon, isPixel: true },
  { id: 'mask', label: 'หน้ากาก & ปลดปล่อย', icon: PixelMaskIcon, isPixel: true },
  { id: 'monster', label: 'มอนสเตอร์ & บอส', icon: PixelTargetIcon, isPixel: true },
  { id: 'zone', label: 'โซน & แผนที่', icon: PixelCompassIcon, isPixel: true },
];

const RARITY_FILTERS = [
  { id: 'ALL', label: 'ทุกระดับ' },
  { id: 'UR', label: 'UR' },
  { id: 'SS', label: 'SS' },
  { id: 'S', label: 'S / SSR' },
  { id: 'A', label: 'A / Epic' },
  { id: 'B', label: 'B / Rare' },
  { id: 'C', label: 'C / Common' },
  { id: 'BOSS', label: 'BOSS' },
];

function matchesRarityFilter(rarity, filterId) {
  if (filterId === 'ALL') return true;
  if (filterId === 'S') return rarity === 'S' || rarity === 'SSR';
  if (filterId === 'A') return rarity === 'A' || rarity === 'Epic';
  if (filterId === 'B') return rarity === 'B' || rarity === 'Rare';
  if (filterId === 'C') return rarity === 'C' || rarity === 'Common';
  return rarity === filterId;
}

function getSignatureWeaponForUnit(faction, id) {
  if (faction === 'captain') {
    return WEAPON_POOL.find((w) => Number(w.signatureOwnerId) === Number(id)) || null;
  }
  if (faction === 'arrancar') {
    return ARRANCAR_WEAPON_POOL.find((w) => Number(w.signatureOwnerId) === Number(id)) || null;
  }
  return null;
}

export function CodexModal({
  initialCategory = 'all',
  onClose,
  allUnits = [],
  weapons = [],
  masks = [],
}) {
  const [activeCategory, setActiveCategory] = useState(() =>
    CATEGORY_TABS.some((t) => t.id === initialCategory) ? initialCategory : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState('ALL');
  const [ownedFilter, setOwnedFilter] = useState('all'); // 'all' | 'owned' | 'missing'
  const [selectedKey, setSelectedKey] = useState(null);

  // Interactive preview controls in inspector
  const [previewReleaseStage, setPreviewReleaseStage] = useState(1);
  const [previewWeaponStage, setPreviewWeaponStage] = useState(1);
  const [previewSigWeapon, setPreviewSigWeapon] = useState(false);
  const [previewSampleMask, setPreviewSampleMask] = useState(false);

  const ownedCounters = useMemo(() => {
    const unitCounts = new Map();
    for (const u of allUnits) {
      const faction =
        u.faction ||
        (u.image?.includes('/arrancars/')
          ? 'arrancar'
          : u.image?.includes('/captains/')
            ? 'captain'
            : 'reaper');
      const tplId = Number(u.templateId ?? u.id);
      const k = `${faction}:${tplId}`;
      unitCounts.set(k, (unitCounts.get(k) || 0) + 1);
    }

    const weaponCounts = new Map();
    for (const w of weapons) {
      const tplId = Number(w.templateId ?? w.id);
      weaponCounts.set(tplId, (weaponCounts.get(tplId) || 0) + 1);
    }

    const maskCounts = new Map();
    for (const m of masks) {
      const tplId = Number(m.templateId ?? m.id);
      maskCounts.set(tplId, (maskCounts.get(tplId) || 0) + 1);
    }

    return { unitCounts, weaponCounts, maskCounts };
  }, [allUnits, weapons, masks]);

  const allEntries = useMemo(() => {
    const list = [];

    // 1. ยมทูต (50)
    for (const r of REAPER_POOL) {
      const k = `reaper:${r.id}`;
      const count = ownedCounters.unitCounts.get(k) || 0;
      list.push({
        key: k,
        category: 'reaper',
        type: 'unit',
        faction: 'reaper',
        id: r.id,
        name: r.name,
        subtitle: r.squad,
        rarity: r.rarity,
        image: r.image,
        ownedCount: count,
        owned: count > 0,
        searchBlob: `${r.name} ${r.nameEn || ''} ${r.squad} ${r.skillName || ''} ${r.skillDesc || ''} ${r.kidoType || ''}`.toLowerCase(),
        data: { ...r, faction: 'reaper', templateId: r.id },
      });
    }

    // 2. หัวหน้าหน่วย (15)
    for (const c of CHARACTER_POOL) {
      const k = `captain:${c.id}`;
      const count = ownedCounters.unitCounts.get(k) || 0;
      list.push({
        key: k,
        category: 'captain',
        type: 'unit',
        faction: 'captain',
        id: c.id,
        name: c.name,
        subtitle: c.squad,
        rarity: c.rarity,
        image: c.image,
        ownedCount: count,
        owned: count > 0,
        searchBlob: `${c.name} ${c.nameEn || ''} ${c.squad} ${c.skillName || ''} ${c.skillDesc || ''} ${c.kidoType || ''}`.toLowerCase(),
        data: { ...c, faction: 'captain', templateId: c.id },
      });
    }

    // 3. อารันคาร์ (50)
    for (const a of ARRANCAR_POOL) {
      const k = `arrancar:${a.id}`;
      const count = ownedCounters.unitCounts.get(k) || 0;
      const tier = ARRANCAR_TIER_BY_RARITY[a.rarity] || ARRANCAR_RARITIES[0];
      list.push({
        key: k,
        category: 'arrancar',
        type: 'unit',
        faction: 'arrancar',
        id: a.id,
        name: a.name,
        subtitle: a.squad,
        rarity: a.rarity,
        image: a.image,
        ownedCount: count,
        owned: count > 0,
        searchBlob: `${a.name} ${a.nameEn || ''} ${a.squad} ${a.resurreccionName || ''} ${tier.title}`.toLowerCase(),
        data: {
          ...a,
          faction: 'arrancar',
          templateId: a.id,
        },
      });
    }

    // 4. ดาบฟันวิญญาณ & อาวุธอารันคาร์ (15 + 50)
    for (const w of [...WEAPON_POOL, ...ARRANCAR_WEAPON_POOL]) {
      const k = `weapon:${w.id}`;
      const count = ownedCounters.weaponCounts.get(w.id) || 0;
      list.push({
        key: k,
        category: 'weapon',
        type: 'weapon',
        id: w.id,
        name: w.name,
        subtitle: w.signatureOwnerName ? `ประจำตัว: ${w.signatureOwnerName}` : w.effectName,
        rarity: w.rarity,
        image: w.image,
        ownedCount: count,
        owned: count > 0,
        searchBlob: `${w.name} ${w.evolvedName || ''} ${w.stage3Name || ''} ${w.signatureOwnerName || ''} ${w.skillName || ''} ${w.effectName || ''}`.toLowerCase(),
        data: w,
      });
    }

    // 5. หน้ากากประจำตัวของยมทูตและหัวหน้าหน่วยเท่านั้น
    for (const m of MASK_POOL.filter((mask) => mask.ownerFaction !== 'arrancar')) {
      const k = `mask:${m.id}`;
      const count = ownedCounters.maskCounts.get(m.id) || 0;
      list.push({
        key: k,
        category: 'mask',
        type: 'mask',
        id: m.id,
        name: m.name,
        subtitle: m.style,
        rarity: m.rarity,
        image: m.image,
        ownedCount: count,
        owned: count > 0,
        searchBlob: `${m.name} ${m.style}`.toLowerCase(),
        data: m,
      });
    }

    // อารันคาร์ไม่มีหน้ากาก ให้แสดงร่างปลดปล่อยแทน
    for (const a of ARRANCAR_POOL) {
      const k = `release:${a.id}`;
      const count = ownedCounters.unitCounts.get(`arrancar:${a.id}`) || 0;
      list.push({
        key: k,
        category: 'mask',
        type: 'unit',
        faction: 'arrancar',
        id: a.id,
        name: a.resurreccionName || 'ร่างปลดปล่อย',
        subtitle: `${a.name} • ร่างปลดปล่อย`,
        rarity: a.rarity,
        image: a.release2Image || a.image,
        ownedCount: count,
        owned: count > 0,
        defaultReleaseStage: 2,
        searchBlob: `${a.name} ${a.resurreccionName || ''} ร่างปลดปล่อย resurreccion`.toLowerCase(),
        data: {
          ...a,
          faction: 'arrancar',
          templateId: a.id,
          releaseStage: 2,
        },
      });
    }

    // 6. มอนสเตอร์ & บอส (โซน 1–3 + Raid Bosses)
    const monsterGroups = [
      { label: 'โซน 1: หมู่บ้านรูกอนไก', items: [ZONE1_BOSS, ...ZONE1_ENEMY_POOL] },
      { label: 'โซน 2: ป่าไผ่ศักดิ์สิทธิ์', items: [ZONE2_BOSS, ...ZONE2_ENEMY_POOL] },
      { label: 'โซน 3: ค่ายฝึกหน่วย 11', items: [ZONE3_BOSS, ...ZONE3_ENEMY_POOL] },
    ];
    for (const grp of monsterGroups) {
      for (const mon of grp.items) {
        list.push({
          key: `monster:${mon.id}`,
          category: 'monster',
          type: 'monster',
          id: mon.id,
          name: mon.name,
          subtitle: grp.label,
          rarity: mon.rarity,
          image: mon.image,
          ownedCount: 0,
          owned: true,
          isCollectible: false,
          searchBlob: `${mon.name} ${grp.label} ${mon.element || ''} ${mon.weakElement || ''}`.toLowerCase(),
          data: { ...mon, zoneLabel: grp.label },
        });
      }
    }
    for (const raid of RAID_BOSS_TEMPLATES) {
      list.push({
        key: `monster:${raid.id}`,
        category: 'monster',
        type: 'monster',
        id: raid.id,
        name: raid.name,
        subtitle: `เรดบอส Lv.${raid.level}`,
        rarity: 'BOSS',
        image: raid.image,
        ownedCount: 0,
        owned: true,
        isCollectible: false,
        searchBlob: `${raid.name} เรดบอส raid boss lv.${raid.level}`.toLowerCase(),
        data: { ...raid, isRaidBoss: true, zoneLabel: 'สมรภูมิเรดบอสหน่วย 11' },
      });
    }

    // 7. โซน & แผนที่ผจญภัย (1–10)
    for (const [zoneStr, terrain] of Object.entries(ZONE_TERRAINS)) {
      const zoneNum = Number(zoneStr);
      const backdrop = BATTLE_BACKDROPS[terrain.bgTheme] || {};
      list.push({
        key: `zone:${zoneNum}`,
        category: 'zone',
        type: 'zone',
        id: zoneNum,
        name: `โซน ${zoneNum}: ${terrain.name}`,
        subtitle: backdrop.subtitle || terrain.buffSummary,
        rarity: zoneNum === 10 ? 'BOSS' : zoneNum >= 7 ? 'S' : zoneNum >= 4 ? 'A' : 'B',
        image: backdrop.image || '',
        ownedCount: 0,
        owned: true,
        isCollectible: false,
        searchBlob: `โซน ${zoneNum} zone ${zoneNum} ${terrain.name} ${terrain.buffSummary} ${backdrop.subtitle || ''}`.toLowerCase(),
        data: { zoneNum, terrain, backdrop },
      });
    }

    return list;
  }, [ownedCounters]);

  const categoryCounts = useMemo(() => {
    const counts = {
      all: allEntries.length,
      reaper: 0,
      captain: 0,
      arrancar: 0,
      weapon: 0,
      mask: 0,
      monster: 0,
      zone: 0,
    };
    for (const entry of allEntries) {
      if (counts[entry.category] !== undefined) {
        counts[entry.category] += 1;
      }
    }
    return counts;
  }, [allEntries]);

  const collectionProgress = useMemo(() => {
    const collectibles = allEntries.filter(
      (e) =>
        e.category === 'reaper' ||
        e.category === 'captain' ||
        e.category === 'arrancar' ||
        e.category === 'weapon' ||
        e.category === 'mask'
    );
    const scope =
      activeCategory === 'all'
        ? collectibles
        : collectibles.filter((e) => e.category === activeCategory);
    const unlocked = scope.filter((e) => e.owned).length;
    return { unlocked, total: scope.length };
  }, [allEntries, activeCategory]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allEntries.filter((e) => {
      if (activeCategory !== 'all' && e.category !== activeCategory) return false;
      if (!matchesRarityFilter(e.rarity, rarityFilter)) return false;
      if (ownedFilter === 'owned' && !e.owned) return false;
      if (ownedFilter === 'missing' && (e.owned || e.isCollectible === false)) return false;
      if (q && !e.searchBlob.includes(q)) return false;
      return true;
    });

    if (activeCategory === 'reaper' || activeCategory === 'captain' || activeCategory === 'arrancar' || activeCategory === 'weapon' || activeCategory === 'mask') {
      return [...list].sort((a, b) => {
        const diff = (RARITY_RANK_SCORE[b.rarity] || 0) - (RARITY_RANK_SCORE[a.rarity] || 0);
        if (diff !== 0) return diff;
        return Number(a.id) - Number(b.id);
      });
    }
    return list;
  }, [allEntries, activeCategory, rarityFilter, ownedFilter, searchQuery]);

  const activeEntry = useMemo(() => {
    if (filteredEntries.length === 0) return null;
    return filteredEntries.find((e) => e.key === selectedKey) || filteredEntries[0];
  }, [filteredEntries, selectedKey]);

  const handleSelectEntry = (entry) => {
    setSelectedKey(entry.key);
    setPreviewReleaseStage(entry.defaultReleaseStage || 1);
    setPreviewWeaponStage(1);
    setPreviewSigWeapon(false);
    setPreviewSampleMask(false);
  };

  const renderInspector = () => {
    if (!activeEntry) {
      return (
        <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 text-xs">
          <BookOpen className="w-8 h-8 text-slate-600 mb-2" />
          <span>ไม่พบรายการที่ตรงกับคำค้นหา</span>
        </div>
      );
    }

    const vis = getRarityVisual(activeEntry.rarity);

    if (activeEntry.type === 'unit') {
      const baseUnit = activeEntry.data;
      const sigWeapon = getSignatureWeaponForUnit(activeEntry.faction, baseUnit.id);
      const previewUnit = {
        ...baseUnit,
        releaseStage: activeEntry.faction === 'arrancar' ? previewReleaseStage : 1,
        equippedWeapon: previewSigWeapon && sigWeapon ? { ...sigWeapon, stage: 2 } : null,
        equippedMask:
          previewSampleMask && activeEntry.faction !== 'arrancar'
            ? MASK_POOL.find((m) => canUnitEquipMask(baseUnit, m)) || MASK_POOL[0]
            : null,
      };
      const arrInfo = activeEntry.faction === 'arrancar' ? resolveArrancarDisplay(previewUnit, previewReleaseStage) : null;
      const summonTheme = activeEntry.faction === 'arrancar' ? SS_UR_SUMMON_THEMES[baseUnit.id] : null;
      const kidoMeta = baseUnit.kidoType ? KIDO_TYPES[baseUnit.kidoType] : null;

      return (
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b-2 border-[#352a48] pb-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`px-1.5 py-0.5 text-[10px] font-bold border ${vis.badgeClass}`}>
                  {vis.isRainbow ? 'UR' : activeEntry.rarity}
                </span>
                <span className="text-[11px] font-pixel text-slate-400">
                  #{String(baseUnit.id).padStart(2, '0')}
                </span>
                {activeEntry.owned ? (
                  <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-0.5">
                    <Check className="w-3 h-3" /> มีในคลัง x{activeEntry.ownedCount}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-slate-400">ยังไม่ปลดล็อก</span>
                )}
              </div>
              <h4 className="text-base font-black text-white mt-1 truncate">{baseUnit.name}</h4>
              <div className="text-xs text-amber-300">{baseUnit.squad}</div>
            </div>
          </div>

          {/* Interactive Sprite Stage */}
          <div className="pixel-slot-active p-4 flex flex-col items-center justify-center gap-3 relative overflow-hidden">
            <CharacterAvatar char={previewUnit} animated={true} sizeClass="w-24 h-24" />
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {activeEntry.faction === 'arrancar' && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewReleaseStage(1)}
                    className={`px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                      previewReleaseStage === 1 ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    ร่างปกติ
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewReleaseStage(2)}
                    className={`px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                      previewReleaseStage === 2 ? 'pixel-btn-crimson' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    เซกุนด้า เอตาป้า
                  </button>
                </>
              )}
              {sigWeapon && (
                <button
                  type="button"
                  onClick={() => setPreviewSigWeapon((v) => !v)}
                  className={`px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                    previewSigWeapon ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {previewSigWeapon ? 'ถอดอาวุธประจำตัว' : 'ลองถือดาบประจำตัว'}
                </button>
              )}
              {activeEntry.faction !== 'arrancar' && (
                <button
                  type="button"
                  onClick={() => setPreviewSampleMask((v) => !v)}
                  className={`px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                    previewSampleMask ? 'pixel-btn-violet' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {previewSampleMask ? 'ถอดหน้ากาก' : 'ลองใส่หน้ากาก'}
                </button>
              )}
            </div>
          </div>

          {/* Base Stats */}
          <div className="grid grid-cols-4 gap-1.5 text-center text-xs tabular-nums">
            <div className="pixel-slot p-2 flex flex-col items-center gap-0.5">
              <PixelSwordIcon className="w-3.5 h-3.5" />
              <span className="text-[10px] text-slate-400">ATK</span>
              <span className="font-bold text-rose-300">
                {baseUnit.baseAtk + (previewReleaseStage >= 2 ? (baseUnit.release2Bonus || 0) : 0)}
              </span>
            </div>
            <div className="pixel-slot p-2 flex flex-col items-center gap-0.5">
              <PixelShieldIcon className="w-3.5 h-3.5" />
              <span className="text-[10px] text-slate-400">DEF</span>
              <span className="font-bold text-cyan-300">{baseUnit.def || 18}</span>
            </div>
            <div className="pixel-slot p-2 flex flex-col items-center gap-0.5">
              <PixelBootIcon className="w-3.5 h-3.5" />
              <span className="text-[10px] text-slate-400">SPD</span>
              <span className="font-bold text-emerald-300">{baseUnit.speed || 110}</span>
            </div>
            <div className="pixel-slot p-2 flex flex-col items-center gap-0.5">
              <PixelTargetIcon className="w-3.5 h-3.5" />
              <span className="text-[10px] text-slate-400">CRT</span>
              <span className="font-bold text-amber-300">{baseUnit.crt || 12}%</span>
            </div>
          </div>

          {/* Skill / Resurrección Info */}
          <div className="pixel-slot p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={`font-bold ${kidoMeta ? kidoMeta.color : 'text-fuchsia-300'}`}>
                {kidoMeta ? kidoMeta.label : 'RESURRECCIÓN • ร่างปลดปล่อย'}
              </span>
              {activeEntry.faction === 'arrancar' && (
                <span className="text-fuchsia-300 font-bold tabular-nums">
                  ร่าง 2 +{baseUnit.release2Bonus} ATK
                </span>
              )}
            </div>
            <div className="text-xs font-black text-amber-200">
              {baseUnit.skillName || arrInfo?.resurreccionName || 'พลังวิญญาณประจำตัว'}
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {baseUnit.skillDesc ||
                `ปลดปล่อยขั้นสอง (${arrInfo?.resurreccionName || 'เซกุนด้า เอตาป้า'}) เพิ่มพลังโจมตี +${baseUnit.release2Bonus || 40} และเสริมการโจมตีด้วยพลัง Cero`}
            </p>
            {summonTheme && (
              <div className="pt-2 border-t border-[#2a213b] space-y-1">
                <div className="text-[10px] font-bold text-cyan-300">
                  {summonTheme.kanjiTitle} · {summonTheme.domainTitle}
                </div>
                <div className="text-[11px] italic text-slate-300">&ldquo;{summonTheme.chant}&rdquo;</div>
              </div>
            )}
          </div>

          {/* Signature Weapon Link Info */}
          {sigWeapon && (
            <div className="pixel-slot p-2.5 flex items-center gap-2.5">
              <WeaponIcon weapon={sigWeapon} sizeClass="w-10 h-10" forceStage={2} />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] text-slate-400">อาวุธประจำตัวตรงสาย (+30%–50% โบนัส)</div>
                <div className="text-xs font-bold text-amber-300 truncate">{sigWeapon.name}</div>
                <div className="text-[10px] text-slate-300 truncate">{sigWeapon.effectName}</div>
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeEntry.type === 'weapon') {
      const w = activeEntry.data;
      const isArrWpn = w.signatureOwnerFaction === 'arrancar';
      const maxStage = isArrWpn ? 2 : 3;
      const curStage = Math.min(maxStage, previewWeaponStage);
      const disp = resolveWeaponDisplay(w, curStage);

      return (
        <div className="space-y-3">
          <div className="border-b-2 border-[#352a48] pb-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-1.5 py-0.5 text-[10px] font-bold border ${vis.badgeClass}`}>
                {activeEntry.rarity}
              </span>
              <span className="text-[11px] font-pixel text-slate-400">
                #{String(w.id).padStart(2, '0')}
              </span>
              {activeEntry.owned ? (
                <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-0.5">
                  <Check className="w-3 h-3" /> มีในคลัง x{activeEntry.ownedCount}
                </span>
              ) : (
                <span className="text-[10px] font-bold text-slate-400">ยังไม่ปลดล็อก</span>
              )}
            </div>
            <h4 className="text-base font-black text-white mt-1">{disp.name}</h4>
            <div className="text-xs text-amber-300">
              {w.signatureOwnerName ? `อาวุธประจำตัวของ ${w.signatureOwnerName}` : 'ดาบฟันวิญญาณ'}
            </div>
          </div>

          <div className="pixel-slot-active p-4 flex flex-col items-center gap-3">
            <div className="flex items-center justify-center gap-4">
              <WeaponIcon weapon={w} sizeClass="w-24 h-24" forceStage={curStage} />
              {curStage >= 3 && disp.spiritImage && (
                <div className="flex flex-col items-center">
                  <img
                    src={disp.spiritImage}
                    alt={w.spiritName || disp.name}
                    className="w-20 h-20 object-contain drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]"
                  />
                  <span className="text-[10px] text-amber-200 font-bold mt-1">{w.spiritName}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewWeaponStage(1)}
                className={`px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                  curStage === 1 ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                }`}
              >
                ขั้น 1 พื้นฐาน
              </button>
              <button
                type="button"
                onClick={() => setPreviewWeaponStage(2)}
                className={`px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                  curStage === 2 ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                }`}
              >
                {isArrWpn ? 'ขั้น 2 เรซูเรคซิออน' : 'ขั้น 2 บังไค'}
              </button>
              {!isArrWpn && (
                <button
                  type="button"
                  onClick={() => setPreviewWeaponStage(3)}
                  className={`px-2 py-1 text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                    curStage === 3 ? 'pixel-btn-crimson' : 'pixel-btn text-slate-300'
                  }`}
                >
                  ขั้น 3 จิตวิญญาณ
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center text-xs tabular-nums">
            <div className="pixel-slot p-2">
              <div className="text-[10px] text-slate-400">ATK พื้นฐาน</div>
              <div className="font-bold text-rose-300">+{w.bonusAtk}</div>
            </div>
            <div className="pixel-slot p-2">
              <div className="text-[10px] text-slate-400">ตัวคูณสกิล</div>
              <div className="font-bold text-amber-300">
                {Math.round((curStage >= 3 ? (w.stage3SkillMultiplier || w.skillMultiplier) : w.skillMultiplier) * 100)}%
              </div>
            </div>
            <div className="pixel-slot p-2">
              <div className="text-[10px] text-slate-400">ขนาดอาวุธ</div>
              <div className="font-bold text-cyan-300">{disp.size || w.size}</div>
            </div>
          </div>

          <div className="pixel-slot p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
              <span
                className="w-3 h-3 rounded-sm border border-white/40 shrink-0"
                style={{ backgroundColor: w.effectColor || '#f59e0b' }}
              />
              <span>{w.effectName}</span>
            </div>
            <div className="text-xs font-black text-white">สกิล: {w.skillName}</div>
            <p className="text-[11px] text-slate-300 leading-relaxed">{w.skillDesc}</p>
          </div>
        </div>
      );
    }

    if (activeEntry.type === 'mask') {
      const m = activeEntry.data;
      const sampleTrait = MASK_PASSIVE_TRAITS[(m.id || 0) % MASK_PASSIVE_TRAITS.length];
      return (
        <div className="space-y-3">
          <div className="border-b-2 border-[#352a48] pb-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`px-1.5 py-0.5 text-[10px] font-bold border ${vis.badgeClass}`}>
                {activeEntry.rarity}
              </span>
              <span className="text-[11px] font-pixel text-slate-400">
                MASK #{String(m.id).padStart(2, '0')}
              </span>
              {activeEntry.owned ? (
                <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-0.5">
                  <Check className="w-3 h-3" /> มีในคลัง x{activeEntry.ownedCount}
                </span>
              ) : (
                <span className="text-[10px] font-bold text-slate-400">ยังไม่ปลดล็อก</span>
              )}
            </div>
            <h4 className="text-base font-black text-white mt-1">{m.name}</h4>
            <div className="text-xs text-purple-300">{m.style}</div>
          </div>

          <div className="pixel-slot-active p-5 flex flex-col items-center justify-center gap-2">
            <MaskIcon mask={m} sizeClass="w-24 h-24" />
            <div className="text-xs font-black text-amber-300 bg-amber-950/80 px-3 py-1 rounded border border-amber-500/50 text-center">
              👤 หน้ากากประจำตัวของ: {m.ownerName} ({m.ownerSquad})
            </div>
            <div className="text-[11px] text-slate-300 text-center">
              สวมใส่ได้เฉพาะ <span className="text-amber-300 font-bold">{m.ownerName}</span> (ไม่สามารถใส่หน้ากากของคนอื่นได้)
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center text-xs tabular-nums">
            <div className="pixel-slot p-2.5">
              <div className="text-[10px] text-slate-400">โบนัส ATK พื้นฐาน</div>
              <div className="font-bold text-rose-300">+{m.bonusAtk}</div>
            </div>
            <div className="pixel-slot p-2.5">
              <div className="text-[10px] text-slate-400">ความทนทานสูงสุด</div>
              <div className="font-bold text-emerald-300">100 / 100</div>
            </div>
          </div>

          <div className="pixel-slot p-3 space-y-1.5">
            <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>บัฟไวเซิร์ด: {sampleTrait.name}</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">{sampleTrait.desc}</p>
          </div>
        </div>
      );
    }

    if (activeEntry.type === 'monster') {
      const mon = activeEntry.data;
      const el = mon.element ? ELEMENT_BY_ID[mon.element] : null;
      const weak = mon.weakElement ? ELEMENT_BY_ID[mon.weakElement] : null;

      return (
        <div className="space-y-3">
          <div className="border-b-2 border-[#352a48] pb-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`px-1.5 py-0.5 text-[10px] font-bold border ${
                  mon.rarity === 'BOSS'
                    ? 'bg-rose-600/35 text-rose-200 border-rose-400'
                    : vis.badgeClass
                }`}
              >
                {mon.rarity}
              </span>
              <span className="text-[11px] text-amber-300 font-bold">{mon.zoneLabel}</span>
            </div>
            <h4 className="text-base font-black text-white mt-1">{mon.name}</h4>
          </div>

          <div className="pixel-slot-active p-5 flex items-center justify-center">
            <img
              src={mon.image}
              alt={mon.name}
              className="w-28 h-28 object-contain [image-rendering:pixelated]"
            />
          </div>

          {mon.isRaidBoss ? (
            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="pixel-slot p-2.5">
                <div className="text-[10px] text-slate-400">HP บอสสูงสุด</div>
                <div className="font-bold text-rose-300">{mon.maxHp.toLocaleString()}</div>
              </div>
              <div className="pixel-slot p-2.5">
                <div className="text-[10px] text-slate-400">รางวัลกองทุน $SOUL</div>
                <div className="font-bold text-amber-300">{mon.rewardPoolSoul.toLocaleString()}</div>
              </div>
              <div className="pixel-slot p-2.5">
                <div className="text-[10px] text-slate-400">พลังโจมตีแนะนำ</div>
                <div className="font-bold text-cyan-300">{mon.recommendedAtk}+ ATK</div>
              </div>
              <div className="pixel-slot p-2.5">
                <div className="text-[10px] text-slate-400">ความเร็ว (SPD)</div>
                <div className="font-bold text-emerald-300">{mon.speed}</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="pixel-slot p-2.5 space-y-1">
                <div className="text-[10px] text-slate-400">ธาตุประจำตัว</div>
                <div className="font-bold text-white">{el ? el.label : mon.element}</div>
              </div>
              <div className="pixel-slot p-2.5 space-y-1">
                <div className="text-[10px] text-slate-400">จุดอ่อนธาตุ (ดาเมจ x1.5)</div>
                <div className="font-bold text-amber-300">{weak ? weak.label : mon.weakElement}</div>
              </div>
            </div>
          )}
        </div>
      );
    }

    // Zone & Dungeon info
    const { zoneNum, terrain, backdrop } = activeEntry.data;
    return (
      <div className="space-y-3">
        <div className="border-b-2 border-[#352a48] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 text-[10px] font-bold border border-amber-400/70 bg-amber-500/20 text-amber-300">
              ZONE {zoneNum}
            </span>
            <span className="text-[11px] text-slate-400">{backdrop?.subtitle}</span>
          </div>
          <h4 className="text-base font-black text-white mt-1">{terrain.name}</h4>
        </div>

        {backdrop?.image && (
          <div className="pixel-slot overflow-hidden aspect-video">
            <img
              src={backdrop.image}
              alt={terrain.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="pixel-slot p-3 space-y-2">
          <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>บัฟสภาพสนามรบ</span>
          </div>
          <p className="text-xs text-slate-200">{terrain.buffSummary}</p>
          <div className="grid grid-cols-3 gap-1.5 pt-1 text-center text-[11px] tabular-nums">
            <div className="pixel-slot p-1.5">
              <div className="text-[10px] text-slate-400">ATK</div>
              <div className="font-bold text-rose-300">+{terrain.atkBonusPct}%</div>
            </div>
            <div className="pixel-slot p-1.5">
              <div className="text-[10px] text-slate-400">DEF</div>
              <div className="font-bold text-cyan-300">+{terrain.defBonusPct}%</div>
            </div>
            <div className="pixel-slot p-1.5">
              <div className="text-[10px] text-slate-400">CRIT</div>
              <div className="font-bold text-amber-300">+{terrain.critBonusPct}%</div>
            </div>
            <div className="pixel-slot p-1.5">
              <div className="text-[10px] text-slate-400">DODGE</div>
              <div className="font-bold text-emerald-300">+{terrain.dodgeBonusPct}%</div>
            </div>
            <div className="pixel-slot p-1.5">
              <div className="text-[10px] text-slate-400">REIATSU</div>
              <div className="font-bold text-purple-300">+{terrain.reiatsuGainBonusPct}%</div>
            </div>
            <div className="pixel-slot p-1.5">
              <div className="text-[10px] text-slate-400">เผา HP</div>
              <div className="font-bold text-orange-300">-{terrain.dotHpPct}%</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="pixel-frame w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden p-3 sm:p-4 gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#4d3e6d] pb-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="pixel-slot-active p-2 shrink-0">
              <PixelScrollIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black text-amber-300 truncate">
                สารานุกรมเซเรเทย์ (Codex)
              </h2>
              <div className="text-[11px] text-slate-300 tabular-nums">
                สะสมในคลังแล้ว{' '}
                <span className="text-emerald-300 font-bold">
                  {collectionProgress.unlocked}/{collectionProgress.total}
                </span>{' '}
                รายการ
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pixel-btn px-3 py-1.5 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>ปิด</span>
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveCategory(tab.id);
                  setSelectedKey(null);
                }}
                className={`px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  active ? 'pixel-btn-gold' : 'pixel-btn text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                <span className={active ? 'text-amber-950 font-black' : 'text-slate-400'}>
                  ({categoryCounts[tab.id] || 0})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อ, หน่วย, สกิล, ดาบ..."
              className="w-full pixel-slot pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'owned', label: 'ที่มีอยู่แล้ว' },
              { id: 'missing', label: 'ยังไม่ปลดล็อก' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOwnedFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  ownedFilter === f.id ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto max-w-full">
            {RARITY_FILTERS.map((rf) => (
              <button
                key={rf.id}
                type="button"
                onClick={() => setRarityFilter(rf.id)}
                className={`px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  rarityFilter === rf.id ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                }`}
              >
                {rf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Master-Detail Content */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-hidden">
          {/* Left Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {filteredEntries.map((entry) => {
                const isSelected = activeEntry?.key === entry.key;
                const vis = getRarityVisual(entry.rarity);
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => handleSelectEntry(entry)}
                    className={`p-2 text-left flex flex-col justify-between gap-1.5 cursor-pointer transition ${
                      isSelected ? 'pixel-slot-active' : 'pixel-slot hover:border-amber-400/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 border font-bold leading-none ${
                          entry.rarity === 'BOSS'
                            ? 'bg-rose-600/35 text-rose-200 border-rose-400'
                            : vis.badgeClass
                        }`}
                      >
                        {entry.rarity}
                      </span>
                      {entry.isCollectible !== false &&
                        (entry.owned ? (
                          <span className="text-emerald-300 font-bold flex items-center gap-0.5 tabular-nums">
                            <Check className="w-3 h-3" /> {entry.ownedCount > 1 ? `x${entry.ownedCount}` : 'มี'}
                          </span>
                        ) : (
                          <span className="text-slate-500">ยังไม่พบ</span>
                        ))}
                    </div>

                    <div className="flex items-center justify-center py-1">
                      {entry.type === 'unit' && (
                        <div>
                          <CharacterAvatar char={entry.data} sizeClass="w-14 h-14" />
                        </div>
                      )}
                      {entry.type === 'weapon' && (
                        <div>
                          <WeaponIcon weapon={entry.data} sizeClass="w-14 h-14" />
                        </div>
                      )}
                      {entry.type === 'mask' && (
                        <div className="flex flex-col items-center">
                          <MaskIcon mask={entry.data} sizeClass="w-14 h-14" />
                          <div className="text-[10px] text-amber-300 font-bold text-center mt-1 truncate max-w-full">
                            👤 {entry.data.ownerName || 'ยมทูต'}
                          </div>
                        </div>
                      )}
                      {entry.type === 'monster' && (
                        <img
                          src={entry.image}
                          alt={entry.name}
                          className="w-14 h-14 object-contain [image-rendering:pixelated]"
                        />
                      )}
                      {entry.type === 'zone' && (
                        <img
                          src={entry.image}
                          alt={entry.name}
                          className="w-full h-14 object-cover border border-amber-500/40"
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{entry.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{entry.subtitle}</div>
                    </div>
                  </button>
                );
              })}

              {filteredEntries.length === 0 && (
                <div className="col-span-full py-12 text-center text-xs text-slate-400">
                  ไม่พบรายการที่ตรงกับเงื่อนไขที่เลือก
                </div>
              )}
            </div>
          </div>

          {/* Right Inspector */}
          <aside className="w-full lg:w-[340px] xl:w-[370px] shrink-0 pixel-slot p-3.5 overflow-y-auto max-h-[42vh] lg:max-h-full">
            {renderInspector()}
          </aside>
        </div>
      </div>
    </div>
  );
}
