import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Scroll,
  Lock,
} from 'lucide-react';
import { CharacterAvatar } from './CharacterAvatar';
import {
  getUnlockedKidoSlots,
  getScrollEffectiveStats,
  getScrollUpgradeCost,
} from '../utils/kidoScrolls';

export function KidoScrollInventoryModal({
  isOpen,
  onClose,
  units = [],
  kidoInventory = [],
  tokens = 0,
  resources = {},
  onEquipScroll,
  onUnequipScroll,
  onUpgradeScroll,
}) {
  const [selectedUnitId, setSelectedUnitId] = useState(() => units.filter(u => ['C', 'B'].includes(u.rarity || u.rank))[0]?.id || units[0]?.id);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [previewFullChant, setPreviewFullChant] = useState(false);

  if (!isOpen) return null;

  const kidoUnits = units.filter((u) => ['C', 'B'].includes(u.rarity || u.rank));
  const activeUnit = units.find((u) => u.id === selectedUnitId) || kidoUnits[0] || units[0];
  const unitRank = activeUnit?.rarity || activeUnit?.rank || 'C';
  const unlockedNodes = activeUnit?.unlockedNodes ?? activeUnit?.meridianLevel ?? 0;
  const maxSlots = getUnlockedKidoSlots(activeUnit);
  const equippedScrolls = Array.isArray(activeUnit?.equippedScrolls) ? activeUnit.equippedScrolls : [];

  const filteredScrolls = kidoInventory.filter((scroll) => {
    if (selectedCategory === 'ALL') return true;
    return scroll.category === selectedCategory;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 select-none overflow-y-auto">
      <div className="pixel-frame w-full max-w-5xl bg-[#141024] border-2 border-[#FACC15] text-slate-100 p-4 sm:p-6 space-y-5 shadow-[0_0_35px_rgba(250,204,21,0.35)] animate-fade-in relative">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#352a48] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 pixel-slot border-[#FACC15] text-[#FACC15]">
              <Scroll className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#FACC15] tracking-wide">
                คลังคัมภีร์วิถีมาร & ช่องสวมใส่วิญญาณ
              </h2>
              <p className="text-xs font-pixel text-slate-300">
                ระบบจัดการคัมภีร์ Hado, Bakudo และ Sealing สำหรับตัวละครระดับ Rank C และ Rank B
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="pixel-slot px-3 py-1.5 flex items-center gap-2 font-pixel text-xs text-amber-300">
              <Sparkles className="w-4 h-4 text-[#FACC15]" />
              <span>{(tokens ?? 0).toLocaleString()} $SOUL</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Unit Selector Row (Rank C & B only) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {kidoUnits.length === 0 ? (
            <div className="text-xs text-slate-400">ไม่พบตัวละครระดับ Rank C หรือ B ในทีม</div>
          ) : (
            kidoUnits.map((u) => {
              const isSelected = u.id === activeUnit?.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedUnitId(u.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded border transition cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#231D3B] border-[#FACC15] text-[#FACC15] shadow-[0_0_10px_rgba(250,204,21,0.4)]'
                      : 'bg-[#1b1530] border-purple-500/35 text-slate-300 hover:border-purple-400'
                  }`}
                >
                  <CharacterAvatar char={u} sizeClass="w-8 h-8" />
                  <div className="text-left">
                    <div className="text-xs font-bold text-white truncate max-w-[100px]">{u.name}</div>
                    <div className="text-[10px] font-pixel text-amber-300">
                      Rank {u.rarity || u.rank} · จุดชีพจร {(u.unlockedNodes ?? u.meridianLevel ?? 0)}/7
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Panel (5 Cols): Character Portrait, 3 Kido Slots, Full Chant Preview Toggle */}
          {activeUnit ? (
            <div className="lg:col-span-5 pixel-slot p-4 bg-[#231D3B] border-[#352a48] space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Active Unit Card Info */}
                <div className="flex items-center gap-3 p-3 bg-[#141024] rounded-lg border border-purple-500/30">
                  <div className="p-1 pixel-slot border-[#FACC15] shrink-0">
                    <CharacterAvatar char={activeUnit} sizeClass="w-14 h-14" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-sm font-black text-white truncate">{activeUnit.name}</h3>
                      <span className="px-1.5 py-0.5 rounded bg-purple-900 border border-purple-400 text-[10px] font-bold text-purple-200">
                        Rank {unitRank}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      จุดชีพจรวิญญาณ: <span className="text-[#FACC15] font-bold">{unlockedNodes}/7 จุด</span>
                    </p>
                    <p className="text-[10px] text-slate-400">
                      ช่องใส่คัมภีร์สูงสุด: <span className="text-cyan-300 font-bold">{maxSlots} ช่อง</span>
                      {unitRank === 'B' && ' (Rank B จำกัดสูงสุด 2 ช่อง)'}
                    </p>
                  </div>
                </div>

                {/* 3 Kido Equipped Slots */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-[#FACC15] flex items-center justify-between">
                    <span>ช่องสวมใส่คัมภีร์วิถีมาร ({equippedScrolls.length}/{maxSlots})</span>
                    <span className="text-[10px] text-slate-400">ห้ามใส่ชื่อซ้ำกัน</span>
                  </div>

                  {[1, 2, 3].map((slotIdx) => {
                    const isUnlocked =
                      slotIdx === 1
                        ? true
                        : slotIdx === 2
                          ? unlockedNodes >= 4
                          : unitRank === 'C' && unlockedNodes >= 6;
                    const equipped = equippedScrolls[slotIdx - 1];

                    return (
                      <div
                        key={`kido_slot_${slotIdx}`}
                        className={`p-3 rounded-lg border transition ${
                          !isUnlocked
                            ? 'bg-[#141024]/70 border-slate-800 opacity-60'
                            : equipped
                              ? 'bg-[#1b1530] border-purple-400/80 shadow-[0_0_10px_rgba(168,85,247,0.25)]'
                              : 'bg-[#141024] border-dashed border-purple-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 pixel-slot flex items-center justify-center shrink-0">
                              {!isUnlocked ? (
                                <Lock className="w-4 h-4 text-slate-500" />
                              ) : equipped ? (
                                <img
                                  src={equipped.iconImage || '/monsters/monster_01.png'}
                                  alt={equipped.name}
                                  className="w-7 h-7 object-contain [image-rendering:pixelated]"
                                />
                              ) : (
                                <Scroll className="w-4 h-4 text-purple-400/60" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-white truncate">
                                {!isUnlocked
                                  ? `ช่องที่ ${slotIdx} (ล็อก)`
                                  : equipped
                                    ? equipped.name
                                    : `ช่องว่าง #${slotIdx}`}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {!isUnlocked
                                  ? slotIdx === 2
                                    ? 'ปลดล็อกเมื่อเปิดจุดชีพจรที่ 4 (ชีพจรอักขระ)'
                                    : unitRank === 'B'
                                      ? 'ตัวละคร Rank B ใส่ได้สูงสุด 2 ช่อง'
                                      : 'ปลดล็อกเมื่อเปิดจุดชีพจรที่ 6 (ตัดคำร่าย)'
                                  : equipped
                                    ? `เลเวล +${equipped.upgradeLv || 1} · SP ${getScrollEffectiveStats(equipped).spCost}`
                                    : 'คลิกการ์ดทางขวาเพื่อติดตั้งคัมภีร์'}
                              </div>
                            </div>
                          </div>

                          {isUnlocked && equipped && (
                            <button
                              type="button"
                              onClick={() => onUnequipScroll(activeUnit.id, slotIdx - 1)}
                              className="px-2 py-1 rounded bg-rose-950/80 border border-rose-500 text-rose-200 text-[10px] font-bold hover:bg-rose-900 cursor-pointer shrink-0"
                            >
                              ถอด
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Full Chant Preview Toggle Footer */}
              <div className="p-3 bg-[#141024] rounded-lg border border-purple-500/35 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                    พรีวิวโหมดร่ายคำร่ายเต็มบท
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewFullChant((p) => !p)}
                    className={`px-2.5 py-1 rounded text-[10px] font-bold transition cursor-pointer ${
                      previewFullChant
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-[#231D3B] border border-cyan-400/60 text-cyan-200'
                    }`}
                  >
                    {previewFullChant ? 'ปิดพรีวิว' : 'เปิดพรีวิว'}
                  </button>
                </div>
                {previewFullChant && (
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {unlockedNodes >= 7
                      ? `✨ ${activeUnit.name} ปลดล็อกจุดที่ 7 สมบูรณ์! สามารถกด "มหาคำร่ายต้องห้าม" (300% ดาเมจเวท ทะลุกระจก/เกราะ 100%) ในฉากต่อสู้ได้แล้ว`
                      : `🔒 ยังไม่ปลดล็อกจุดที่ 7 (ปัจจุบัน ${unlockedNodes}/7 จุด) — ต้องเปิดจุดที่ 7 เพื่อใช้มหาคำร่ายต้องห้าม`}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="lg:col-span-5 pixel-slot p-6 flex items-center justify-center text-slate-400">
              กรุณาเลือกตัวละคร Rank C หรือ Rank B
            </div>
          )}

          {/* Right Panel (7 Cols): Filter Tabs & Inventory Scroll Cards */}
          <div className="lg:col-span-7 pixel-slot p-4 bg-[#231D3B] border-[#352a48] space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              {/* Category Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b-2 border-[#352a48]">
                {[
                  { id: 'ALL', label: 'ทั้งหมด' },
                  { id: 'HADO', label: 'วิถีทำลาย (Hado)' },
                  { id: 'BAKUDO', label: 'วิถีพันธนาการ (Bakudo)' },
                  { id: 'SEALING', label: 'วิถีผนึก (Sealing)' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`px-3 py-1.5 rounded font-pixel text-xs font-bold cursor-pointer transition ${
                      selectedCategory === tab.id
                        ? 'bg-[#FACC15] text-slate-950 shadow-[0_0_10px_rgba(250,204,21,0.5)]'
                        : 'bg-[#141024] border border-purple-500/40 text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Scroll Inventory Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                {filteredScrolls.length === 0 ? (
                  <div className="col-span-full py-12 text-center text-xs text-slate-400 font-pixel">
                    ไม่พบคัมภีร์วิถีมารในหมวดหมู่นี้
                  </div>
                ) : (
                  filteredScrolls.map((scroll) => {
                    const stats = getScrollEffectiveStats(scroll);
                    const cost = getScrollUpgradeCost(scroll.upgradeLv || 1);
                    const isEquippedOnActive = equippedScrolls.some((e) => e?.instanceId === scroll.instanceId);
                    const isNameAlreadyEquipped = equippedScrolls.some(
                      (e) => e && e.name === scroll.name && e.instanceId !== scroll.instanceId
                    );

                    return (
                      <div
                        key={scroll.instanceId}
                        className={`pixel-slot p-3 bg-[#141024] flex flex-col justify-between space-y-2.5 ${
                          isEquippedOnActive ? 'border-purple-400' : 'border-slate-800'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="w-10 h-10 pixel-slot flex items-center justify-center shrink-0">
                            <img
                              src={scroll.iconImage || '/monsters/monster_01.png'}
                              alt={scroll.name}
                              className="w-8 h-8 object-contain [image-rendering:pixelated]"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <h4 className="text-xs font-black text-white truncate">{scroll.name}</h4>
                              <span className="px-1.5 py-0.5 rounded bg-purple-950 border border-purple-500 text-[9px] font-bold text-purple-300 shrink-0">
                                LV.{scroll.upgradeLv || 1}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[10px] font-pixel tabular-nums text-slate-300">
                              <span className="text-rose-400 font-bold">ดาเมจ {stats.damagePct}%</span>
                              <span className="text-sky-300 font-bold">SP {stats.spCost}</span>
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                          {scroll.description}
                        </p>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                          <button
                            type="button"
                            disabled={(scroll.upgradeLv || 1) >= 10 || tokens < cost.soulCost || (resources.tatteredScripture || 0) < cost.scriptureCost}
                            onClick={() => onUpgradeScroll(scroll.instanceId)}
                            title={`อัปเกรด (ใช้ ${cost.soulCost} $SOUL + ${cost.scriptureCost} คัมภีร์)`}
                            className="px-2.5 py-1 rounded bg-[#231D3B] border border-amber-400/60 text-amber-200 text-[10px] font-bold hover:border-amber-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed tabular-nums"
                          >
                            อัปเกรด ({(scroll.upgradeLv || 1) >= 10 ? 'MAX' : `${cost.soulCost}G`})
                          </button>

                          {isEquippedOnActive ? (
                            <span className="px-2.5 py-1 rounded bg-purple-900/60 border border-purple-400 text-purple-200 text-[10px] font-bold">
                              สวมใส่แล้ว
                            </span>
                          ) : isNameAlreadyEquipped ? (
                            <span className="text-[10px] text-rose-400 font-bold">ชื่อซ้ำ</span>
                          ) : (
                            <button
                              type="button"
                              disabled={equippedScrolls.length >= maxSlots}
                              onClick={() => onEquipScroll(activeUnit.id, scroll)}
                              className="px-3 py-1 rounded bg-[#FACC15] text-slate-950 text-[10px] font-black hover:bg-amber-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              ติดตั้ง
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Bottom summary footer */}
            <div className="flex items-center justify-between text-xs font-pixel text-slate-300 pt-2 border-t border-[#352a48]">
              <span>คัมภีร์ในคลังทั้งหมด: {kidoInventory.length} ม้วน</span>
              <span className="text-cyan-300">เศษคัมภีร์วิญญาณ: {resources.tatteredScripture || 0} ม้วน</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
