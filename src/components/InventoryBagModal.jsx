import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Check, Sparkles, Trash2, UserCheck, X } from 'lucide-react';
import { CharacterAvatar, MaskIcon, WeaponIcon } from './CharacterAvatar';
import {
  PixelCoinIcon,
  PixelHammerIcon,
  PixelMaskIcon,
  PixelOreIcon,
  PixelScrollIcon,
  PixelShardIcon,
  PixelSwordIcon,
  PixelTicketIcon,
} from './PixelIcons';
import { canUnitEquipMask } from '../data/masks';
import { canUnitEquipWeapon } from '../data/weapons';
import { getUnlockedKidoSlots } from '../utils/kidoScrolls';
import {
  INVENTORY_MAX_SLOTS,
  INVENTORY_TABS,
  getDismantleYield,
  getInventoryUsedSlots,
  getRankStyle,
  normalizeInventoryItems,
} from '../utils/inventoryBag';

function BagJewelSvg({ jewelId, className = 'w-10 h-10' }) {
  const palette =
    jewelId === 'crimson'
      ? { light: '#fecdd3', mid: '#e11d48', dark: '#881337' }
      : jewelId === 'emerald'
        ? { light: '#a7f3d0', mid: '#059669', dark: '#064e3b' }
        : { light: '#f3e8ff', mid: '#9333ea', dark: '#4c1d95' };

  return (
    <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <rect x="12" y="4" width="8" height="24" fill="#0f0a1e" />
      <rect x="8" y="8" width="16" height="16" fill="#0f0a1e" />
      <rect x="13" y="5" width="6" height="22" fill={palette.mid} />
      <rect x="9" y="9" width="14" height="14" fill={palette.mid} />
      <rect x="13" y="5" width="6" height="4" fill={palette.light} />
      <rect x="10" y="9" width="5" height="6" fill={palette.light} opacity="0.85" />
      <rect x="17" y="16" width="6" height="6" fill={palette.dark} />
      <rect x="13" y="21" width="6" height="4" fill={palette.dark} />
    </svg>
  );
}

function BagItemIcon({ item, sizeClass = 'w-11 h-11' }) {
  if (!item) return null;

  if (item.itemType === 'weapon') {
    return <WeaponIcon weapon={item.raw} sizeClass={sizeClass} />;
  }

  if (item.itemType === 'mask') {
    return <MaskIcon mask={item.raw} sizeClass={sizeClass} />;
  }

  if (item.itemType === 'kidoScroll') {
    return (
      <img
        src={item.image}
        alt={item.name}
        className={`${sizeClass} object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]`}
      />
    );
  }

  if (item.itemType === 'spiritJewel') {
    return <BagJewelSvg jewelId={item.jewelId} className={sizeClass} />;
  }

  // Materials
  const key = item.resourceKey;
  if (key === 'reishiOre' || key === 'highReishiOre' || key === 'swordFragment') {
    return <PixelOreIcon className={sizeClass} />;
  }
  if (key === 'tatteredScripture' || key === 'protectionScroll' || key === 'soulInk' || key === 'highSoulInk') {
    return <PixelScrollIcon className={sizeClass} />;
  }
  if (key === 'hellTicket') {
    return <PixelTicketIcon className={sizeClass} />;
  }
  if (key === 'hollowCore' || key === 'bossSoulCore' || key === 'kingSoulCore') {
    return (
      <div className={`${sizeClass} rounded-full bg-purple-900/60 border border-purple-300/70 flex items-center justify-center shadow-[0_0_10px_rgba(168,85,247,0.65)]`}>
        <Sparkles className="w-6 h-6 text-purple-200" />
      </div>
    );
  }
  return <PixelShardIcon className={sizeClass} />;
}

function TabIcon({ tabId }) {
  if (tabId === 'weapons') return <PixelSwordIcon className="w-3.5 h-3.5" />;
  if (tabId === 'masks') return <PixelMaskIcon className="w-3.5 h-3.5" />;
  if (tabId === 'kido_jewels') return <PixelScrollIcon className="w-3.5 h-3.5" />;
  if (tabId === 'materials') return <PixelOreIcon className="w-3.5 h-3.5" />;
  return <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />;
}

export function InventoryBagModal({
  isOpen,
  onClose,
  tokens = 0,
  allUnits = [],
  weapons = [],
  masks = [],
  kidoInventory = [],
  resources = {},
  onEquipWeapon,
  onUnequipWeapon,
  onEquipMask,
  onUnequipMask,
  onEquipKidoScroll,
  onUnequipKidoScroll,
  onDismantleItem,
  onUpgradeItem,
}) {
  const [activeTab, setActiveTab] = useState('all');
  const [selectedUid, setSelectedUid] = useState(null);
  const [equipPickerItem, setEquipPickerItem] = useState(null);
  const [bagNotice, setBagNotice] = useState(null);

  const allItems = useMemo(
    () =>
      normalizeInventoryItems({
        weapons,
        masks,
        kidoInventory,
        resources,
        allUnits,
      }),
    [weapons, masks, kidoInventory, resources, allUnits]
  );

  const filteredItems = useMemo(() => {
    if (activeTab === 'all') return allItems;
    return allItems.filter((item) => item.category === activeTab);
  }, [activeTab, allItems]);

  const selectedItem = useMemo(() => {
    if (selectedUid) {
      const found = filteredItems.find((i) => i.uid === selectedUid) || allItems.find((i) => i.uid === selectedUid);
      if (found) return found;
    }
    return filteredItems[0] || allItems[0] || null;
  }, [selectedUid, filteredItems, allItems]);

  if (!isOpen) return null;

  const usedSlots = getInventoryUsedSlots(allItems);

  const flashNotice = (text, isError = false) => {
    setBagNotice({ text, isError });
    setTimeout(() => setBagNotice(null), 2600);
  };

  const handleEquipOrUnequipClick = (item) => {
    if (!item || item.category === 'materials') return;

    if (item.itemType === 'spiritJewel') {
      onUpgradeItem?.(item);
      return;
    }

    if (item.equipped && item.equippedUnitId) {
      const owner = allUnits.find((u) => (u.instanceId || u.id) === item.equippedUnitId);
      if (item.itemType === 'weapon' && owner) {
        onUnequipWeapon?.(owner, item.raw);
        flashNotice(`ถอด ${item.baseName} จาก ${owner.name} แล้ว`);
      } else if (item.itemType === 'mask' && owner) {
        onUnequipMask?.(owner, item.raw);
        flashNotice(`ถอด ${item.baseName} จาก ${owner.name} แล้ว`);
      } else if (item.itemType === 'kidoScroll' && owner) {
        const list = Array.isArray(owner.equippedScrolls) ? owner.equippedScrolls : [];
        const slotIdx = list.findIndex((s) => String(s?.instanceId || s?.templateId) === String(item.rawKey));
        onUnequipKidoScroll?.(owner.id ?? owner.instanceId, slotIdx >= 0 ? slotIdx : item.rawKey);
        flashNotice(`ถอด ${item.baseName} แล้ว`);
      }
      return;
    }

    setEquipPickerItem(item);
  };

  const handleAssignToUnit = (unit) => {
    if (!equipPickerItem || !unit) return;
    const uid = unit.instanceId || unit.id;

    if (equipPickerItem.itemType === 'weapon') {
      if (!canUnitEquipWeapon(unit, equipPickerItem.raw)) {
        flashNotice(
          `อาวุธนี้เป็นอาวุธประจำตัวของ ${equipPickerItem.raw?.signatureOwnerName || 'ตัวละครอื่น'}`,
          true
        );
        return;
      }
      onEquipWeapon?.(unit, equipPickerItem.raw);
      flashNotice(`สวมใส่ ${equipPickerItem.baseName} ให้ ${unit.name} แล้ว`);
      setEquipPickerItem(null);
      return;
    }

    if (equipPickerItem.itemType === 'mask') {
      if (!canUnitEquipMask(unit, equipPickerItem.raw)) {
        flashNotice(`หน้ากากนี้ผูกติดกับ ${equipPickerItem.ownerName || 'ตัวละครอื่น'}`, true);
        return;
      }
      onEquipMask?.(unit, equipPickerItem.raw);
      flashNotice(`สวมใส่ ${equipPickerItem.baseName} ให้ ${unit.name} แล้ว`);
      setEquipPickerItem(null);
      return;
    }

    if (equipPickerItem.itemType === 'kidoScroll') {
      const maxSlots = getUnlockedKidoSlots(unit);
      const currentList = Array.isArray(unit.equippedScrolls) ? unit.equippedScrolls : [];
      if (currentList.length >= maxSlots) {
        flashNotice(`${unit.name} ใส่คัมภีร์ครบ ${maxSlots} ช่องแล้ว`, true);
        return;
      }
      if (currentList.some((s) => s?.name === equipPickerItem.raw?.name)) {
        flashNotice(`${unit.name} ติดตั้งคัมภีร์ชื่อซ้ำกันไม่ได้`, true);
        return;
      }
      onEquipKidoScroll?.(unit.id ?? uid, equipPickerItem.raw);
      flashNotice(`ติดตั้ง ${equipPickerItem.baseName} ให้ ${unit.name} แล้ว`);
      setEquipPickerItem(null);
    }
  };

  const handleDismantleClick = (item) => {
    const yieldRes = getDismantleYield(item);
    if (!yieldRes) {
      flashNotice(
        item?.equipped
          ? 'กรุณาถอดอุปกรณ์ออกจากตัวละครก่อนย่อยสลาย'
          : 'ไม่สามารถย่อยสลายไอเทมประเภทนี้ได้',
        true
      );
      return;
    }

    onDismantleItem?.(item, yieldRes);
    const parts = [];
    if (yieldRes.reishiOre > 0) parts.push(`แร่เรชิ +${yieldRes.reishiOre}`);
    if (yieldRes.soulShard > 0) parts.push(`เศษแร่วิญญาณ +${yieldRes.soulShard}`);
    if (yieldRes.windSpiritPowder > 0) parts.push(`ผงวิญญาณ +${yieldRes.windSpiritPowder}`);
    if (yieldRes.soulInk > 0) parts.push(`หมึกวิญญาณ +${yieldRes.soulInk}`);
    flashNotice(`ย่อยสลาย ${item.name} สำเร็จ! ได้รับ ${parts.join(', ')}`);
  };

  const selectedRankStyle = selectedItem ? getRankStyle(selectedItem.rarity) : null;
  const dismantlePreview = selectedItem ? getDismantleYield(selectedItem) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden rounded-lg bg-[#141024] border-2 border-[#FACC15] shadow-[0_0_40px_rgba(0,0,0,0.95)] text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-1 border border-[#FACC15]/30 rounded-[6px]" />

        {/* Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-gradient-to-r from-[#1c1633] via-[#231D3B] to-[#1c1633] border-b border-[#FACC15]/60 shrink-0">
          <div>
            <h3 className="text-sm sm:text-base font-black text-[#FACC15] tracking-wide flex items-center gap-2">
              <PixelHammerIcon className="w-5 h-5 text-[#FACC15]" />
              <span>คลังเก็บของ (Inventory)</span>
            </h3>
            <div className="text-[11px] text-slate-300">คลังเก็บของ / กระเป๋าอุปกรณ์</div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-2.5 py-1 rounded bg-[#141024] border border-purple-400/50 text-xs font-bold text-slate-200 tabular-nums">
              ความจุ: <span className="text-[#FACC15]">{usedSlots}/{INVENTORY_MAX_SLOTS}</span> ช่อง
            </div>

            <div className="px-2.5 py-1 rounded bg-[#141024] border border-[#FACC15]/70 text-xs font-black text-[#FACC15] flex items-center gap-1.5 tabular-nums">
              <PixelCoinIcon className="w-4 h-4" />
              <span>{tokens.toLocaleString()} $SOUL</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดคลังเก็บของ"
              className="p-1.5 rounded bg-[#141024] border border-[#FACC15]/50 hover:border-[#FACC15] text-slate-300 hover:text-white cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 5 Filter Tabs + Auto-Sort Badge */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2 border-b border-purple-500/25 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {INVENTORY_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                    active
                      ? 'bg-[#231D3B] text-[#FACC15] border-[#FACC15] shadow-[0_0_10px_rgba(250,204,21,0.3)]'
                      : 'bg-[#1a1430] text-slate-300 border-purple-500/35 hover:text-white hover:border-purple-300/60'
                  }`}
                >
                  <TabIcon tabId={tab.id} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1a1430] border border-purple-400/35 text-[10px] font-bold text-slate-300">
            <ArrowUpDown className="w-3 h-3 text-[#FACC15]" />
            <span>เรียงอัตโนมัติ: S → C · อัปเกรดสูงสุด</span>
          </div>
        </div>

        {bagNotice && (
          <div
            className={`relative z-10 mx-4 mt-2 px-3 py-1.5 rounded border text-xs font-bold text-center ${
              bagNotice.isError
                ? 'bg-rose-950/90 border-rose-400/70 text-rose-200'
                : 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200'
            }`}
          >
            {bagNotice.text}
          </div>
        )}

        {/* Main 2-Column Content: Left Grid + Right Inspector */}
        <div className="relative z-10 flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
          {/* Left: Inventory Item Grid */}
          <div className="lg:col-span-7 rounded-lg bg-[#1a1430] border border-[#FACC15]/35 p-2.5 sm:p-3 overflow-y-auto max-h-[430px]">
            {filteredItems.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                <Sparkles className="w-6 h-6 text-purple-400" />
                <span>ไม่มีไอเทมในหมวดหมู่นี้</span>
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {filteredItems.map((item) => {
                  const style = getRankStyle(item.rarity);
                  const isSelected = selectedItem?.uid === item.uid;
                  return (
                    <button
                      key={item.uid}
                      type="button"
                      onClick={() => setSelectedUid(item.uid)}
                      title={item.name}
                      className={`relative aspect-square rounded-md bg-[#231D3B] border-2 flex items-center justify-center p-1.5 transition cursor-pointer ${
                        isSelected
                          ? 'border-[#FACC15] shadow-[0_0_16px_rgba(250,204,21,0.65)] scale-[1.03]'
                          : `${style.border} hover:border-[#FACC15]`
                      }`}
                    >
                      {/* Equipped Tag */}
                      {item.equipped && (
                        <span className="absolute top-0.5 left-0.5 px-1 py-0.5 rounded-[2px] bg-[#FACC15] text-slate-950 text-[8px] font-black leading-none shadow">
                          สวมใส่อยู่
                        </span>
                      )}

                      {/* Rank Badge (Top-Right when equipped, else Top-Left) */}
                      <span
                        className={`absolute top-0.5 ${
                          item.equipped ? 'right-0.5' : 'left-0.5'
                        } px-1 py-0.5 rounded-[2px] border text-[8px] font-black leading-none ${style.badge}`}
                      >
                        {style.rank}
                      </span>

                      <BagItemIcon item={item} sizeClass="w-11 h-11 sm:w-12 sm:h-12" />

                      {/* Bottom-Right Upgrade / Level / Stack Badge */}
                      <span className="absolute bottom-0.5 right-1 text-[10px] font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,1)] tabular-nums">
                        {item.badgeText}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Item Inspector Panel */}
          <aside className="lg:col-span-5 rounded-lg bg-[#231D3B] border border-[#FACC15]/60 p-3.5 flex flex-col justify-between gap-3">
            {selectedItem && selectedRankStyle ? (
              <>
                <div className="space-y-3">
                  {/* Inspector Title */}
                  <div className="flex items-center justify-center gap-2 border-b border-[#FACC15]/30 pb-2 text-xs font-black text-[#FACC15] tracking-wider">
                    <span>◇</span>
                    <span>ข้อมูลไอเทม</span>
                    <span>◇</span>
                  </div>

                  {/* Large Icon Preview + Name + Rank & Category Pills */}
                  <div className="flex flex-col items-center text-center gap-2">
                    <div
                      className={`w-20 h-20 rounded-lg bg-[#141024] border-2 ${selectedRankStyle.border} flex items-center justify-center shadow-[0_0_20px_rgba(250,204,21,0.2)]`}
                    >
                      <BagItemIcon item={selectedItem} sizeClass="w-14 h-14" />
                    </div>

                    <h4 className="text-base font-black text-white leading-snug">
                      {selectedItem.name}
                    </h4>

                    <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-bold">
                      <span className={`px-2 py-0.5 rounded border ${selectedRankStyle.badge}`}>
                        ระดับ {selectedRankStyle.rank}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#141024] border border-purple-400/50 text-slate-200">
                        ประเภท: {selectedItem.typeLabel}
                      </span>
                    </div>
                  </div>

                  {/* Stats & Status Box */}
                  <div className="rounded-md bg-[#141024] border border-purple-400/30 p-2.5 space-y-1.5 text-xs">
                    {selectedItem.stats.map((st, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="text-slate-300">{st.label}:</span>
                        <span className="font-black text-[#FACC15]">{st.value}</span>
                      </div>
                    ))}

                    {selectedItem.itemType === 'mask' && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-purple-500/20">
                        <span className="text-slate-300">เจ้าของ (Character-Bound):</span>
                        <span className="font-bold text-purple-200">{selectedItem.ownerName}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-purple-500/20">
                      <span className="text-slate-300">สถานะ:</span>
                      <span
                        className={`font-bold ${
                          selectedItem.equipped ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {selectedItem.equipped
                          ? selectedItem.equippedUnitName
                            ? `สวมใส่อยู่ (${selectedItem.equippedUnitName})`
                            : 'สวมใส่อยู่'
                          : 'ยังไม่สวมใส่'}
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-[11px] text-slate-300 leading-relaxed bg-[#1a1430] rounded p-2.5 border border-purple-500/20">
                    {selectedItem.description}
                  </p>

                  {dismantlePreview && (
                    <div className="text-[10px] text-amber-200/90 flex items-center justify-between px-1">
                      <span>ย่อยสลายจะได้รับ:</span>
                      <span className="font-bold">
                        {dismantlePreview.reishiOre > 0 ? `แร่เรชิ +${dismantlePreview.reishiOre} ` : ''}
                        {dismantlePreview.soulShard > 0 ? `เศษแร่ +${dismantlePreview.soulShard} ` : ''}
                        {dismantlePreview.windSpiritPowder > 0 ? `ผงวิญญาณ +${dismantlePreview.windSpiritPowder}` : ''}
                      </span>
                    </div>
                  )}
                </div>

                {/* Bottom 3 Action Buttons */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {selectedItem.category !== 'materials' && (
                    <button
                      type="button"
                      onClick={() => handleEquipOrUnequipClick(selectedItem)}
                      className="py-2 px-2 rounded-md bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-amber-200 text-slate-950 text-[11px] font-black leading-tight cursor-pointer hover:brightness-110 transition shadow"
                    >
                      {selectedItem.itemType === 'spiritJewel'
                        ? 'ฝังอัญมณี'
                        : selectedItem.equipped
                          ? 'ถอดออก'
                          : 'สวมใส่ (Equip)'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onUpgradeItem?.(selectedItem)}
                    className={`py-2 px-2 rounded-md bg-gradient-to-b from-purple-700 to-indigo-900 border border-purple-300/80 text-white text-[11px] font-black leading-tight cursor-pointer hover:border-[#FACC15] hover:brightness-110 transition shadow ${
                      selectedItem.category === 'materials' ? 'col-span-2' : ''
                    }`}
                  >
                    อัปเกรด (Upgrade)
                  </button>

                  <button
                    type="button"
                    disabled={!dismantlePreview}
                    onClick={() => handleDismantleClick(selectedItem)}
                    title={
                      selectedItem.equipped
                        ? 'ต้องถอดออกก่อนจึงจะย่อยสลายได้'
                        : selectedItem.category === 'materials'
                          ? 'ไม่สามารถย่อยสลายวัตถุดิบได้'
                          : 'ย่อยสลายอุปกรณ์เพื่อรับวัตถุดิบคืน'
                    }
                    className="py-2 px-2 rounded-md bg-gradient-to-b from-[#7f1d2e] to-[#4c101b] border border-rose-400/75 text-rose-100 text-[11px] font-black leading-tight cursor-pointer hover:brightness-115 disabled:opacity-40 disabled:cursor-not-allowed transition shadow flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3 h-3 shrink-0" />
                    <span>ย่อยสลาย</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                เลือกไอเทมทางซ้ายเพื่อดูรายละเอียด
              </div>
            )}
          </aside>
        </div>

        {/* Inline Character Picker Modal when clicking "สวมใส่ (Equip)" */}
        {equipPickerItem && (
          <div
            className="absolute inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setEquipPickerItem(null)}
          >
            <div
              className="max-w-lg w-full rounded-lg bg-[#141024] border-2 border-[#FACC15] p-4 space-y-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#FACC15]/40 pb-2">
                <div className="text-sm font-black text-[#FACC15] flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>เลือกตัวละครที่จะสวมใส่: {equipPickerItem.baseName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEquipPickerItem(null)}
                  className="p-1 rounded bg-[#231D3B] text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {allUnits.map((u) => {
                  const uid = u.instanceId || u.id;
                  const weaponBoundOk =
                    equipPickerItem.itemType !== 'weapon' || canUnitEquipWeapon(u, equipPickerItem.raw);
                  const maskBoundOk =
                    equipPickerItem.itemType !== 'mask' || canUnitEquipMask(u, equipPickerItem.raw);
                  const scrollSlotLimit =
                    equipPickerItem.itemType === 'kidoScroll' ? getUnlockedKidoSlots(u) : null;
                  const scrollCount = Array.isArray(u.equippedScrolls)
                    ? u.equippedScrolls.length
                    : Array.isArray(u.equippedScrollIds)
                      ? u.equippedScrollIds.length
                      : 0;
                  const isKidoAllowed =
                    equipPickerItem.itemType !== 'kidoScroll' ||
                    (['C', 'B'].includes(String(u.rarity).toUpperCase()) && scrollCount < scrollSlotLimit);
                  const disabled = !weaponBoundOk || !maskBoundOk || !isKidoAllowed;

                  return (
                    <button
                      key={uid}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleAssignToUnit(u)}
                      className="rounded-md bg-[#231D3B] border border-purple-400/45 hover:border-[#FACC15] disabled:opacity-45 disabled:cursor-not-allowed p-2 flex items-center gap-2.5 text-left cursor-pointer transition"
                    >
                      <CharacterAvatar char={u} sizeClass="w-11 h-11" noMargin />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">{u.name}</div>
                        <div className="text-[10px] text-amber-300">
                          ระดับ {u.rarity}
                          {equipPickerItem.itemType === 'kidoScroll' &&
                            ` • คัมภีร์ ${scrollCount}/${scrollSlotLimit}`}
                        </div>
                        {!weaponBoundOk && (
                          <div className="text-[9px] text-rose-300 truncate">
                            ถือได้เฉพาะอาวุธประจำตัวของตัวเอง
                          </div>
                        )}
                        {!maskBoundOk && (
                          <div className="text-[9px] text-rose-300 truncate">
                            หน้ากากผูกติดตัวละครอื่น
                          </div>
                        )}
                      </div>
                      {!disabled && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
