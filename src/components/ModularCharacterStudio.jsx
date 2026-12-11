import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sword,
  VenetianMask,
  User,
  Shirt,
  Shuffle,
  FlipHorizontal2,
  Play,
  Footprints,
  Zap,
  Check,
  X,
  RotateCcw,
  UserPlus,
} from 'lucide-react';
import {
  SKIN_TONES,
  HAIR_STYLES,
  HAIR_COLORS,
  EYE_STYLES,
  EYE_COLORS,
  FACE_MARKS,
  OUTFIT_STYLES,
  OUTFIT_COLORS,
  SASH_COLORS,
  MODULAR_SWORD_STYLES,
  MODULAR_PRESETS,
  DEFAULT_MODULAR_CONFIG,
  drawModularCharacterToCanvas,
  renderModularBodyDataURL,
  buildCustomWeaponFromModularSword,
} from '../utils/modularCharacter';
import {
  WEAPON_POOL,
  ARRANCAR_WEAPON_POOL,
  resolveWeaponDisplay,
} from '../data/weapons';
import { MASK_POOL, MASK_RARITY_WEIGHTS } from '../data/masks';
import { applyRarityStatVariation, RARITY_RANK_SCORE } from '../data/rarityEffects';
import { getThaiCharacterName } from '../data/thaiCharacterNames';
import { WeaponIcon, MaskIcon } from './CharacterAvatar';

const POSES = [
  { id: 'idle', label: 'ยืนนิ่ง', icon: Play },
  { id: 'walk', label: 'เดิน', icon: Footprints },
  { id: 'slash', label: 'ฟันดาบ', icon: Sword },
  { id: 'release', label: 'ปลดปล่อยพลัง', icon: Zap },
];

const RARITY_OPTIONS = [
  { rarity: 'S', label: 'ระดับ S', baseAtk: 85 },
  { rarity: 'A', label: 'ระดับ A', baseAtk: 48 },
  { rarity: 'B', label: 'ระดับ B', baseAtk: 28 },
  { rarity: 'C', label: 'ระดับ C', baseAtk: 16 },
];

const AURA_PALETTE = [
  '#a855f7',
  '#38bdf8',
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#ec4899',
  '#f8fafc',
];

export function ModularCharacterStudio({
  editingUnit = null,
  onClearEditing,
  onSaveUnit,
}) {
  const initialPreset = !editingUnit?.modularConfig && editingUnit?.name
    ? MODULAR_PRESETS.find((p) => p.name === editingUnit.name || p.nameEn === editingUnit.name)
    : null;

  const [config, setConfig] = useState(() => {
    if (editingUnit?.modularConfig) return { ...DEFAULT_MODULAR_CONFIG, ...editingUnit.modularConfig };
    if (initialPreset) return { ...DEFAULT_MODULAR_CONFIG, ...initialPreset.config };
    return { ...DEFAULT_MODULAR_CONFIG };
  });
  const [unitName, setUnitName] = useState(() => getThaiCharacterName(editingUnit?.name || 'Zaraki Raiden'));
  const [unitSquad, setUnitSquad] = useState(() => editingUnit?.squad || 'หน่วยที่ 11');
  const [unitRarity, setUnitRarity] = useState(() =>
    editingUnit?.rarity && ['C', 'B', 'A', 'S'].includes(editingUnit.rarity) ? editingUnit.rarity : 'A'
  );
  const [unitFaction, setUnitFaction] = useState(() => (editingUnit?.faction === 'reaper' ? 'reaper' : 'captain'));

  // อาวุธและหน้ากากที่ทดลองสวมใส่บนตัวละคร Modular 2D
  const [selectedWeapon, setSelectedWeapon] = useState(() => {
    if (editingUnit) {
      if (!editingUnit.equippedWeapon) return null;
      const ew = editingUnit.equippedWeapon;
      return { ...ew, templateId: ew.templateId ?? ew.id, stage: ew.stage || 1, upgradeLv: ew.upgradeLv || 1 };
    }
    const w = WEAPON_POOL[0];
    return w ? { ...w, templateId: w.id, stage: 1, upgradeLv: 1 } : null;
  });
  const [weaponStagePreview, setWeaponStagePreview] = useState(() => editingUnit?.equippedWeapon?.stage || 1);
  const [selectedMask, setSelectedMask] = useState(() => {
    if (!editingUnit?.equippedMask) return null;
    const em = editingUnit.equippedMask;
    return { ...em, templateId: em.templateId ?? em.id, upgradeLv: em.upgradeLv || 1 };
  });

  // สถานะแอนิเมชั่นและแท็บปรับแต่ง
  const [pose, setPose] = useState('idle');
  const [facingLeft, setFacingLeft] = useState(false);
  const [activeTab, setActiveTab] = useState('head'); // 'head' | 'outfit' | 'weapon' | 'mask'
  const [weaponPoolTab, setWeaponPoolTab] = useState('captain'); // 'captain' | 'arrancar' | 'modular'
  const [maskRarityFilter, setMaskRarityFilter] = useState('All');

  const canvasRef = useRef(null);
  const imgCacheRef = useRef(new Map());

  // คำนวณออบเจ็กต์อาวุธพร้อมระดับปลดปล่อยสำหรับพรีวิว
  const previewWeapon = useMemo(() => {
    if (!selectedWeapon) return null;
    if (selectedWeapon.isModularBlade) return selectedWeapon;
    const isArrancar = selectedWeapon.signatureOwnerFaction === 'arrancar';
    const maxStage = isArrancar ? 2 : 3;
    return {
      ...selectedWeapon,
      stage: Math.min(maxStage, weaponStagePreview),
    };
  }, [selectedWeapon, weaponStagePreview]);

  // โหลดรูปภาพอาวุธ/จิตวิญญาณ/หน้ากากลงแคชสำหรับ Canvas
  const loadCachedImg = (src) => {
    if (!src) return null;
    const cache = imgCacheRef.current;
    if (cache.has(src)) {
      const entry = cache.get(src);
      return entry.loaded ? entry.img : null;
    }
    const img = new Image();
    const record = { img, loaded: false };
    img.onload = () => {
      record.loaded = true;
    };
    img.src = src;
    cache.set(src, record);
    return null;
  };

  // ลูปเรนเดอร์ 60fps บนเวที Modular 2D
  useEffect(() => {
    let rafId = 0;
    const startMs = performance.now();

    const renderFrame = (nowMs) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const timeSec = (nowMs - startMs) / 1000;

        ctx.clearRect(0, 0, W, H);

        // เงาพื้นและวงแหวนเวที
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
        ctx.beginPath();
        ctx.ellipse(W / 2, H * 0.85, W * 0.24, H * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();

        const ringColor = previewWeapon?.effectColor || config.auraColor || '#a855f7';
        if (config.auraEnabled || pose === 'release' || (previewWeapon?.stage || 1) >= 2) {
          ctx.strokeStyle = ringColor;
          ctx.globalAlpha = 0.42 + 0.2 * Math.sin(timeSec * 3.5);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(W / 2, H * 0.85, W * 0.28, H * 0.068, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        const resolvedW = previewWeapon ? resolveWeaponDisplay(previewWeapon, undefined, { isModular: true }) : null;
        const wImg = resolvedW?.handImage ? loadCachedImg(resolvedW.handImage) : null;
        const sImg = resolvedW?.spiritImage ? loadCachedImg(resolvedW.spiritImage) : null;
        const mImg = selectedMask?.image ? loadCachedImg(selectedMask.image) : null;

        const charSize = 192;
        const charX = (W - charSize) / 2;
        const charY = H * 0.88 - charSize * 0.92;

        drawModularCharacterToCanvas(ctx, config, {
          x: charX,
          y: charY,
          size: charSize,
          pose,
          timeSec,
          facingLeft,
          weapon: previewWeapon,
          mask: selectedMask,
          weaponImg: wImg,
          spiritImg: sImg,
          maskImg: mImg,
          includeEquipment: true,
        });
      }
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [config, pose, facingLeft, previewWeapon, selectedMask]);

  const updateConfig = (patch) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const applyPreset = (preset) => {
    setConfig({ ...DEFAULT_MODULAR_CONFIG, ...preset.config });
    setUnitName(preset.name);
    setUnitSquad(preset.squad);
    setUnitRarity(preset.rarity);
    if (preset.recommendedWeaponId) {
      const w = WEAPON_POOL.find((item) => item.id === preset.recommendedWeaponId);
      if (w) {
        setSelectedWeapon({ ...w, templateId: w.id, stage: 1, upgradeLv: 1 });
        setWeaponStagePreview(1);
      }
    }
    if (preset.recommendedMaskId) {
      const m = MASK_POOL.find((item) => item.id === preset.recommendedMaskId);
      setSelectedMask(m ? { ...m, templateId: m.id, upgradeLv: 1 } : null);
    } else {
      setSelectedMask(null);
    }
  };

  const randomizeCharacter = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const randomWeapon = Math.random() > 0.25 ? pick(WEAPON_POOL) : pick(ARRANCAR_WEAPON_POOL);
    const randomMask = Math.random() > 0.35 ? pick(MASK_POOL) : null;
    setConfig((prev) => ({
      ...prev,
      skinTone: pick(SKIN_TONES).id,
      hairStyle: pick(HAIR_STYLES).id,
      hairColor: pick(HAIR_COLORS).id,
      eyeStyle: pick(EYE_STYLES).id,
      eyeColor: pick(EYE_COLORS).id,
      faceMark: pick(FACE_MARKS).id,
      outfitStyle: pick(OUTFIT_STYLES).id,
      outfitColor: pick(OUTFIT_COLORS).id,
      sashColor: pick(SASH_COLORS).id,
      auraColor: pick(AURA_PALETTE),
      customSwordId: null,
      maskOffsetX: 0,
      maskOffsetY: 0,
      maskScale: 1,
    }));
    setSelectedWeapon({ ...randomWeapon, templateId: randomWeapon.id, stage: 1, upgradeLv: 1 });
    setWeaponStagePreview(1);
    setSelectedMask(randomMask ? { ...randomMask, templateId: randomMask.id, upgradeLv: 1 } : null);
  };

  const handleSelectGameWeapon = (tpl) => {
    updateConfig({ customSwordId: null });
    setSelectedWeapon({
      ...tpl,
      templateId: tpl.id,
      stage: 1,
      evolvedBonusAtk: 0,
      upgradeLv: 1,
    });
    setWeaponStagePreview(1);
  };

  const handleSelectModularBlade = (blade) => {
    const built = buildCustomWeaponFromModularSword(blade.id);
    updateConfig({ customSwordId: blade.id });
    setSelectedWeapon(built);
    setWeaponStagePreview(1);
  };

  const handleClearWeapon = () => {
    updateConfig({ customSwordId: null });
    setSelectedWeapon(null);
  };

  const handleSelectMask = (maskTpl) => {
    setSelectedMask({
      ...maskTpl,
      templateId: maskTpl.id,
      upgradeLv: 1,
    });
  };

  const rarityObj = RARITY_OPTIONS.find((r) => r.rarity === unitRarity) || RARITY_OPTIONS[1];
  const weaponAtk = previewWeapon?.bonusAtk || 0;
  const maskAtk = selectedMask?.bonusAtk || 0;
  const totalPreviewAtk = rarityObj.baseAtk + weaponAtk + maskAtk;

  const handleSave = (asNew = true) => {
    const finalConfig = { ...config };
    const bodyDataUrl = renderModularBodyDataURL(finalConfig);
    const stats = applyRarityStatVariation({
      id: editingUnit?.id,
      templateId: editingUnit?.templateId ?? editingUnit?.id,
      name: unitName.trim() || 'นักรบโมดูลาร์ 2D',
      faction: unitFaction,
      rarity: unitRarity,
      baseAtk: rarityObj.baseAtk,
    });
    onSaveUnit({
      overwriteId: !asNew && editingUnit?.id ? editingUnit.id : null,
      name: unitName.trim() || 'นักรบโมดูลาร์ 2D',
      squad: unitSquad.trim() || 'หน่วยพิเศษ Modular',
      rarity: unitRarity,
      faction: unitFaction,
      baseAtk: stats.baseAtk,
      def: stats.def,
      speed: stats.speed,
      crt: stats.crt,
      image: bodyDataUrl,
      modularConfig: finalConfig,
      equippedWeapon: previewWeapon
        ? {
            ...previewWeapon,
            templateId: previewWeapon.templateId ?? previewWeapon.id ?? null,
            id:
              previewWeapon.id && previewWeapon.id !== previewWeapon.templateId
                ? previewWeapon.id
                : Date.now() + Math.random(),
            upgradeLv: previewWeapon.upgradeLv || 1,
          }
        : null,
      equippedMask: selectedMask
        ? {
            ...selectedMask,
            templateId: selectedMask.templateId ?? selectedMask.id,
            id:
              selectedMask.id && selectedMask.id !== selectedMask.templateId
                ? selectedMask.id
                : Date.now() + Math.random(),
            upgradeLv: selectedMask.upgradeLv || 1,
          }
        : null,
    });
  };

  const filteredMasks = useMemo(
    () =>
      MASK_POOL.filter((m) => maskRarityFilter === 'All' || m.rarity === maskRarityFilter).sort(
        (a, b) => (RARITY_RANK_SCORE[b.rarity] || 0) - (RARITY_RANK_SCORE[a.rarity] || 0) || a.id - b.id
      ),
    [maskRarityFilter]
  );

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 md:p-6 shadow-xl">
      {/* Header & Presets Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-slate-100 flex items-center gap-2">
            <User className="w-5 h-5 text-amber-400" />
            สตูดิโอสร้างตัวละคร Modular 2D
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            ปรับแต่งชิ้นส่วนใบหน้า ทรงผม ชุดฮาโอริ เปลี่ยนดาบฟันวิญญาณ และสวมหน้ากากฮอลโลว์ได้อิสระ
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {MODULAR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 border ${
                config.presetId === preset.id
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
            >
              {preset.name}
            </button>
          ))}
          <button
            type="button"
            onClick={randomizeCharacter}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" /> สุ่มลุค
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-start">
        {/* Left: Live 2D Stage + Pose Controls + Save Form */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col items-center">
            {/* Top Stage Stats Line */}
            <div className="w-full flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="truncate font-medium text-slate-300">
                {unitName || 'นักรบโมดูลาร์'} · {unitSquad || 'หน่วยอิสระ'}
              </span>
              <span className="font-mono tabular-nums text-emerald-400 font-bold shrink-0">
                ATK {totalPreviewAtk}
              </span>
            </div>

            {/* Crisp 2D Pixel Art Stage */}
            <div className="relative w-full max-w-[280px] aspect-square flex items-center justify-center rounded-xl bg-[radial-gradient(circle_at_center,rgba(30,41,59,0.55)_0%,rgba(2,6,23,0.95)_75%)]">
              <canvas
                ref={canvasRef}
                width={256}
                height={256}
                className="w-full h-full [image-rendering:pixelated]"
              />
            </div>

            {/* Animation Pose Bar */}
            <div className="w-full flex items-center justify-center gap-1.5 mt-3 flex-wrap">
              {POSES.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPose(p.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                      pose === p.id
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {p.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setFacingLeft((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition whitespace-nowrap shrink-0 border ${
                  facingLeft
                    ? 'bg-sky-600 text-white border-sky-500'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                }`}
                title="กลับทิศทางการหันหน้า"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" /> กลับด้าน
              </button>
            </div>

            {/* Active Modular Equipment Summary */}
            <div className="w-full mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-2 gap-2.5">
              {/* Active Sword Slot */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {previewWeapon ? (
                    <WeaponIcon weapon={previewWeapon} sizeClass="w-9 h-9" />
                  ) : (
                    <div className="w-9 h-9 rounded bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-600 shrink-0">
                      <Sword className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400">ดาบที่ถือ</div>
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {previewWeapon ? resolveWeaponDisplay(previewWeapon).name : 'มือเปล่า'}
                    </div>
                  </div>
                </div>
                {previewWeapon && (
                  <button
                    type="button"
                    onClick={handleClearWeapon}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400 shrink-0"
                    title="ถอดดาบ"
                    aria-label="ถอดดาบ"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Active Mask Slot */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {selectedMask ? (
                    <MaskIcon mask={selectedMask} sizeClass="w-9 h-9" />
                  ) : (
                    <div className="w-9 h-9 rounded bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-600 shrink-0">
                      <VenetianMask className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400">หน้ากาก</div>
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {selectedMask ? selectedMask.name : 'ไม่ใส่หน้ากาก'}
                    </div>
                  </div>
                </div>
                {selectedMask && (
                  <button
                    type="button"
                    onClick={() => setSelectedMask(null)}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400 shrink-0"
                    title="ถอดหน้ากาก"
                    aria-label="ถอดหน้ากาก"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Character Metadata & Save Controls */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">ชื่อตัวละคร</label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  maxLength={28}
                  placeholder="ชื่อนักรบ..."
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-1.5 text-sm text-slate-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">สังกัด / หน่วย</label>
                <input
                  type="text"
                  value={unitSquad}
                  onChange={(e) => setUnitSquad(e.target.value)}
                  maxLength={24}
                  placeholder="หน่วยที่ 11..."
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-1.5 text-sm text-slate-100 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                {RARITY_OPTIONS.map((r) => (
                  <button
                    key={r.rarity}
                    type="button"
                    onClick={() => setUnitRarity(r.rarity)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                      unitRarity === r.rarity
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {r.rarity}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setUnitFaction('captain')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                    unitFaction === 'captain' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  หัวหน้าหน่วย
                </button>
                <button
                  type="button"
                  onClick={() => setUnitFaction('reaper')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                    unitFaction === 'reaper' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ยมทูต
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {editingUnit?.id && (
                <>
                  <button
                    type="button"
                    onClick={() => handleSave(false)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-3 rounded-lg text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Check className="w-4 h-4" /> บันทึกทับ {editingUnit.name}
                  </button>
                  <button
                    type="button"
                    onClick={onClearEditing}
                    className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 px-3 rounded-lg text-xs"
                  >
                    ยกเลิกแก้ไข
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => handleSave(true)}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 px-4 rounded-lg text-sm flex items-center justify-center gap-2 transition shadow"
              >
                <UserPlus className="w-4 h-4" />
                {editingUnit?.id ? 'สร้างเป็นตัวใหม่' : 'นำตัวละครเข้ากองทัพ'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Modular Part Selector Tabs */}
        <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-4">
          {/* 4 Modular Category Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('head')}
              className={`py-2 px-2 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                activeTab === 'head' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <User className="w-3.5 h-3.5" /> หน้า & ทรงผม
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('outfit')}
              className={`py-2 px-2 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                activeTab === 'outfit' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" /> ชุด & ออร่า
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('weapon')}
              className={`py-2 px-2 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                activeTab === 'weapon' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sword className="w-3.5 h-3.5" /> เปลี่ยนดาบ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mask')}
              className={`py-2 px-2 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                activeTab === 'mask' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <VenetianMask className="w-3.5 h-3.5" /> ใส่หน้ากาก
            </button>
          </div>

          {/* TAB 1: Head & Hair */}
          {activeTab === 'head' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">ทรงผม (8 แบบ)</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => updateConfig({ hairStyle: h.id })}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border text-left transition ${
                        config.hairStyle === h.id
                          ? 'bg-slate-800 border-amber-400 text-amber-300 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {h.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">สีผม</div>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc.id}
                      type="button"
                      onClick={() => updateConfig({ hairColor: hc.id })}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs border transition ${
                        config.hairColor === hc.id
                          ? 'bg-slate-800 border-amber-400 text-white font-semibold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: hc.base }}
                      />
                      <span>{hc.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">โทนสีผิว</div>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => updateConfig({ skinTone: s.id })}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition ${
                          config.skinTone === s.id
                            ? 'bg-slate-800 border-amber-400 text-white font-semibold'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: s.base }}
                        />
                        <span>{s.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">สีดวงตา</div>
                  <div className="flex flex-wrap gap-2">
                    {EYE_COLORS.map((ec) => (
                      <button
                        key={ec.id}
                        type="button"
                        onClick={() => updateConfig({ eyeColor: ec.id })}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition ${
                          config.eyeColor === ec.id
                            ? 'bg-slate-800 border-amber-400 text-white font-semibold'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/25"
                          style={{ backgroundColor: ec.hex }}
                        />
                        <span>{ec.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">ทรงดวงตา & ผ้าปิดตา</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {EYE_STYLES.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => updateConfig({ eyeStyle: e.id })}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border text-left transition ${
                          config.eyeStyle === e.id
                            ? 'bg-slate-800 border-amber-400 text-amber-300 font-semibold'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {e.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">รอยแผล & สัญลักษณ์บนใบหน้า</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FACE_MARKS.map((fm) => (
                      <button
                        key={fm.id}
                        type="button"
                        onClick={() => updateConfig({ faceMark: fm.id })}
                        className={`px-2.5 py-1.5 rounded-lg text-xs border text-left transition ${
                          config.faceMark === fm.id
                            ? 'bg-slate-800 border-amber-400 text-amber-300 font-semibold'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {fm.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Outfit & Aura */}
          {activeTab === 'outfit' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">แบบชุดนักรบ / ฮาโอริ (6 แบบ)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OUTFIT_STYLES.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => updateConfig({ outfitStyle: o.id })}
                      className={`px-3 py-2.5 rounded-lg text-xs font-medium border text-left transition ${
                        config.outfitStyle === o.id
                          ? 'bg-slate-800 border-amber-400 text-amber-300 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {o.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80">
                <div className="text-xs font-semibold text-slate-300 mb-2">สีเสื้อคลุมฮาโอริ / เกราะนอก</div>
                <div className="flex flex-wrap gap-2">
                  {OUTFIT_COLORS.map((oc) => (
                    <button
                      key={oc.id}
                      type="button"
                      onClick={() => updateConfig({ outfitColor: oc.id })}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border transition ${
                        config.outfitColor === oc.id
                          ? 'bg-slate-800 border-amber-400 text-white font-semibold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: oc.main }}
                      />
                      <span>{oc.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80">
                <div className="text-xs font-semibold text-slate-300 mb-2">สีผ้าคาดเอว (โอบิ)</div>
                <div className="flex flex-wrap gap-2">
                  {SASH_COLORS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => updateConfig({ sashColor: sc.id })}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border transition ${
                        config.sashColor === sc.id
                          ? 'bg-slate-800 border-amber-400 text-white font-semibold'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: sc.base }}
                      />
                      <span>{sc.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config.auraEnabled)}
                    onChange={(e) => updateConfig({ auraEnabled: e.target.checked })}
                    className="accent-amber-500 w-4 h-4"
                  />
                  เปิดออร่าแรงดันวิญญาณ
                </label>

                <div className="flex items-center gap-2">
                  {AURA_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateConfig({ auraColor: hex, auraEnabled: true })}
                      className={`w-6 h-6 rounded-full border-2 transition ${
                        config.auraColor === hex ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`เลือกสีออร่า ${hex}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Change Sword */}
          {activeTab === 'weapon' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 gap-1">
                  <button
                    type="button"
                    onClick={() => setWeaponPoolTab('captain')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                      weaponPoolTab === 'captain' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    ดาบยมทูต ({WEAPON_POOL.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponPoolTab('arrancar')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                      weaponPoolTab === 'arrancar' ? 'bg-rose-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    อาวุธอารันคาร์ ({ARRANCAR_WEAPON_POOL.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponPoolTab('modular')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                      weaponPoolTab === 'modular' ? 'bg-sky-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    ดาบ Pixel พิเศษ ({MODULAR_SWORD_STYLES.length})
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {selectedWeapon && !selectedWeapon.isModularBlade && (
                    <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-800 gap-1">
                      {[1, 2, ...(selectedWeapon.signatureOwnerFaction === 'arrancar' ? [] : [3])].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setWeaponStagePreview(st)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold transition ${
                            weaponStagePreview === st
                              ? 'bg-purple-600 text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          ขั้น {st}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleClearWeapon}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                      !selectedWeapon
                        ? 'bg-slate-800 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    มือเปล่า
                  </button>
                </div>
              </div>

              {weaponPoolTab === 'modular' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {MODULAR_SWORD_STYLES.map((blade) => {
                    const active = config.customSwordId === blade.id;
                    return (
                      <button
                        key={blade.id}
                        type="button"
                        onClick={() => handleSelectModularBlade(blade)}
                        className={`p-3 rounded-lg border text-left flex items-center justify-between gap-3 transition ${
                          active
                            ? 'bg-slate-800 border-amber-400'
                            : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: blade.effectColor }}
                          />
                          <div>
                            <div className="text-xs font-bold text-slate-100">{blade.name}</div>
                            <div className="text-[11px] text-emerald-400 font-mono">+{blade.bonusAtk} ATK</div>
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[340px] overflow-y-auto pr-1">
                  {[...(weaponPoolTab === 'captain' ? WEAPON_POOL : ARRANCAR_WEAPON_POOL)]
                    .sort((a, b) => (RARITY_RANK_SCORE[b.rarity] || 0) - (RARITY_RANK_SCORE[a.rarity] || 0) || a.id - b.id)
                    .map((w) => {
                    const active = (selectedWeapon?.templateId ?? selectedWeapon?.id) === w.id && !selectedWeapon?.isModularBlade;
                    const display = resolveWeaponDisplay(w, weaponPoolTab === 'arrancar' ? Math.min(2, weaponStagePreview) : weaponStagePreview);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handleSelectGameWeapon(w)}
                        className={`p-2 rounded-lg border text-left flex flex-col items-center gap-1.5 transition ${
                          active
                            ? 'bg-slate-800 border-amber-400'
                            : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>#{String(w.signatureOwnerId || w.id).padStart(2, '0')}</span>
                          <span className="text-emerald-400 font-bold">+{w.bonusAtk}</span>
                        </div>
                        <WeaponIcon
                          weapon={w}
                          sizeClass="w-12 h-12"
                          forceStage={weaponPoolTab === 'arrancar' ? Math.min(2, weaponStagePreview) : weaponStagePreview}
                        />
                        <div className="w-full text-center">
                          <div className="text-[11px] font-semibold text-slate-100 truncate">{display.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{w.rarity} · {w.signatureOwnerName}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Hollow Masks */}
          {activeTab === 'mask' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 flex-wrap">
                  {['All', 'UR', 'SS', 'S', 'A', 'B', 'C'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMaskRarityFilter(r)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                        maskRarityFilter === r
                          ? 'bg-purple-500 text-white font-bold'
                          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {r === 'All' ? `ทั้งหมด (${MASK_POOL.length})` : r}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedMask(null)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                    !selectedMask
                      ? 'bg-slate-800 border-purple-400 text-purple-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ไม่ใส่หน้ากาก
                </button>
              </div>

              {/* Alignment Fine-Tune Sliders */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>ตำแหน่ง X</span>
                    <span className="font-mono tabular-nums">{(config.maskOffsetX * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-0.08}
                    max={0.08}
                    step={0.005}
                    value={config.maskOffsetX}
                    onChange={(e) => updateConfig({ maskOffsetX: parseFloat(e.target.value) })}
                    className="w-full accent-purple-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>ตำแหน่ง Y</span>
                    <span className="font-mono tabular-nums">{(config.maskOffsetY * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-0.08}
                    max={0.08}
                    step={0.005}
                    value={config.maskOffsetY}
                    onChange={(e) => updateConfig({ maskOffsetY: parseFloat(e.target.value) })}
                    className="w-full accent-purple-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>ขนาดหน้ากาก</span>
                    <button
                      type="button"
                      onClick={() => updateConfig({ maskOffsetX: 0, maskOffsetY: 0, maskScale: 1 })}
                      className="text-purple-300 hover:text-purple-200 inline-flex items-center gap-0.5"
                    >
                      <RotateCcw className="w-3 h-3" /> รีเซ็ต
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={config.maskScale}
                    onChange={(e) => updateConfig({ maskScale: parseFloat(e.target.value) })}
                    className="w-full accent-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[280px] overflow-y-auto pr-1">
                {filteredMasks.map((m) => {
                  const active = (selectedMask?.templateId ?? selectedMask?.id) === m.id;
                  const rarityStyle = MASK_RARITY_WEIGHTS.find((r) => r.rarity === m.rarity)?.color || 'text-slate-300';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectMask(m)}
                      className={`p-2 rounded-lg border text-center flex flex-col items-center gap-1 transition ${
                        active
                          ? 'bg-slate-800 border-purple-400'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between text-[10px]">
                        <span className="text-slate-500 font-mono">#{String(m.id).padStart(2, '0')}</span>
                        <span className={`font-bold ${rarityStyle}`}>{m.rarity}</span>
                      </div>
                      <MaskIcon mask={m} sizeClass="w-11 h-11" />
                      <div className="text-[10px] font-bold text-amber-300 truncate w-full text-center">👤 {m.ownerName}</div>
                      <div className="text-[11px] font-semibold text-slate-100 truncate w-full">{m.name}</div>
                      <div className="text-[10px] text-emerald-400 font-mono">+{m.bonusAtk} ATK</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
