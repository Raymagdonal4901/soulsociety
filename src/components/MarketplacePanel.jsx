import React, { useMemo, useState } from 'react';
import {
  Search,
  Tag,
  History,
  Store,
  Check,
  Edit3,
  Trash2,
  Zap,
  ArrowUpDown,
  Package,
  Users,
} from 'lucide-react';
import { enrichMaskStats, enrichUnitStats, enrichWeaponStats } from '../data/economySchema';
import { resolveWeaponDisplay } from '../data/weapons';
import { getRarityVisual } from '../data/rarityEffects';
import { getThaiCharacterName } from '../data/thaiCharacterNames';
import { calculateMarketplaceTax, getElementMeta } from '../utils/gameEconomy';
import { WeaponIcon, MaskIcon } from './CharacterAvatar';
import {
  PixelCoinIcon,
  PixelShardIcon,
  PixelOreIcon,
  PixelSkullIcon,
  PixelTicketIcon,
  PixelScrollIcon,
  PixelSwordIcon,
  PixelMaskIcon,
  PixelShopIcon,
} from './PixelIcons';

const RESOURCE_CATALOG = [
  {
    key: 'soulShard',
    name: 'เศษวิญญาณ',
    subtitle: 'วัตถุดิบอัปเกรดและคราฟต์ไอเทมวิญญาณ',
    rarity: 'C',
    suggestedUnitPrice: 4,
  },
  {
    key: 'reishiOre',
    name: 'แร่เรชิ',
    subtitle: 'แร่บริสุทธิ์สำหรับตีบวกดาบฟันวิญญาณ',
    rarity: 'B',
    suggestedUnitPrice: 6,
  },
  {
    key: 'hollowCore',
    name: 'แกนฮอลโลว์',
    subtitle: 'แกนพลังงานหายากจากฮอลโลว์ชั้นสูง',
    rarity: 'A',
    suggestedUnitPrice: 28,
  },
  {
    key: 'hellTicket',
    name: 'บัตรผ่านประตูนรก',
    subtitle: 'ใช้เข้าท้าทายดันเจี้ยนเสี่ยงสูง ฮูเอโกมุนโด้',
    rarity: 'S',
    suggestedUnitPrice: 65,
  },
  {
    key: 'protectionScroll',
    name: 'ยันต์กันแตกวิญญาณ',
    subtitle: 'ป้องกันระดับดาบลดลงเมื่อตีบวกล้มเหลว',
    rarity: 'A',
    suggestedUnitPrice: 55,
  },
];

const RARITY_SUGGESTED_BASE = {
  C: 45,
  Common: 45,
  B: 85,
  Rare: 85,
  A: 150,
  Epic: 150,
  S: 260,
  SSR: 290,
  SS: 420,
  UR: 760,
};

const CATEGORY_TABS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'unit', label: 'นักรบ' },
  { id: 'weapon', label: 'ดาบ' },
  { id: 'mask', label: 'หน้ากาก' },
  { id: 'resource', label: 'วัตถุดิบ' },
];

const ITEM_TYPE_LABEL = {
  unit: 'นักรบ',
  weapon: 'ดาบฟันวิญญาณ',
  mask: 'หน้ากาก',
  resource: 'วัตถุดิบ',
};

function renderResourceIcon(resourceKey, className = 'w-9 h-9') {
  switch (resourceKey) {
    case 'soulShard':
      return <PixelShardIcon className={className} />;
    case 'reishiOre':
      return <PixelOreIcon className={className} />;
    case 'hollowCore':
      return <PixelSkullIcon className={className} />;
    case 'hellTicket':
      return <PixelTicketIcon className={className} />;
    case 'protectionScroll':
      return <PixelScrollIcon className={className} />;
    default:
      return <PixelShardIcon className={className} />;
  }
}

function formatTimeAgo(timestamp) {
  if (!timestamp) return 'เมื่อสักครู่';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 10) return 'สดๆ ร้อนๆ';
  if (diffSec < 60) return `${diffSec} วิที่แล้ว`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr} ชม.ที่แล้ว`;
}

function getSuggestedPrice(sellCategory, item, resourceAmount = 1) {
  if (!item) return 80;
  if (sellCategory === 'resource') {
    return Math.max(10, Math.round((item.suggestedUnitPrice || 5) * resourceAmount));
  }
  const base = RARITY_SUGGESTED_BASE[item.rarity] || 90;
  if (sellCategory === 'unit') {
    return Math.max(25, Math.round(base + ((item.level || 1) - 1) * 18));
  }
  if (sellCategory === 'weapon') {
    return Math.max(25, Math.round(base + (item.upgradeLv || 1) * 28));
  }
  if (sellCategory === 'mask') {
    return Math.max(25, Math.round(base + (item.bonusAtk || 20) * 0.6));
  }
  return base;
}

function ListingThumbnail({ listing }) {
  const [imgError, setImgError] = useState(false);

  if (listing.itemType === 'resource' || (typeof listing.image === 'string' && listing.image.startsWith('resource:'))) {
    const resKey =
      listing.payload?.resourceKey ||
      (typeof listing.image === 'string' ? listing.image.replace('resource:', '') : 'soulShard');
    return (
      <div className="w-12 h-12 pixel-slot flex items-center justify-center shrink-0">
        {renderResourceIcon(resKey, 'w-8 h-8')}
      </div>
    );
  }

  if (listing.itemType === 'weapon' && listing.payload && (listing.payload.image || listing.image)) {
    const weaponObj = { ...listing.payload, image: listing.payload.image || listing.image };
    return (
      <div className="w-12 h-12 pixel-slot flex items-center justify-center shrink-0 p-1">
        <WeaponIcon weapon={weaponObj} sizeClass="w-10 h-10" />
      </div>
    );
  }

  if (listing.itemType === 'mask' && listing.payload && (listing.payload.image || listing.image)) {
    const maskObj = { ...listing.payload, image: listing.payload.image || listing.image };
    return (
      <div className="w-12 h-12 pixel-slot flex items-center justify-center shrink-0 p-1">
        <MaskIcon mask={maskObj} sizeClass="w-10 h-10" />
      </div>
    );
  }

  if (listing.image && !imgError) {
    return (
      <div className="w-12 h-12 pixel-slot flex items-center justify-center shrink-0 overflow-hidden p-0.5">
        <img
          src={listing.image}
          alt={getThaiCharacterName(listing.itemName)}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain [image-rendering:pixelated]"
        />
      </div>
    );
  }

  return (
    <div className="w-12 h-12 pixel-slot flex items-center justify-center shrink-0">
      {listing.itemType === 'weapon' ? (
        <PixelSwordIcon className="w-7 h-7" />
      ) : listing.itemType === 'mask' ? (
        <PixelMaskIcon className="w-7 h-7" />
      ) : (
        <PixelShopIcon className="w-7 h-7" />
      )}
    </div>
  );
}

export function MarketplacePanel({
  tokens = 0,
  allUnits = [],
  weapons = [],
  masks = [],
  resources = {},
  market,
  onBuyListing,
  onListItem,
  onCancelListing,
  onUpdatePrice,
  onInstantSell,
  onNotify,
}) {
  const [activeTab, setActiveTab] = useState('browse'); // 'browse' | 'sell' | 'myshop'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'price_asc' | 'price_desc'

  // Editable Seller Profile Name
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(market?.sellerName || 'AchowYz');

  // Inline Price Edit State (for own listings)
  const [editingListingId, setEditingListingId] = useState(null);
  const [editPriceVal, setEditPriceVal] = useState('');

  // Pending Action Lock
  const [busyId, setBusyId] = useState('');
  const [localBanner, setLocalBanner] = useState(null); // { ok: boolean, text: string }

  // Sell Tab State
  const [sellCategory, setSellCategory] = useState('unit'); // 'unit' | 'weapon' | 'mask' | 'resource'
  const [selectedSellKey, setSelectedSellKey] = useState('');
  const [resourceQty, setResourceQty] = useState(5);
  const [customPrice, setCustomPrice] = useState(120);

  const listings = useMemo(() => market?.listings || [], [market?.listings]);
  const tradeHistory = useMemo(() => market?.tradeHistory || [], [market?.tradeHistory]);
  const playerId = market?.playerId || '';
  const sellerName = market?.sellerName || 'AchowYz';
  const onlineCount = market?.onlineCount || 1;
  const connectionMode = market?.connectionMode || 'connecting';

  const emitStatus = (text, ok = true) => {
    setLocalBanner({ text, ok });
    if (onNotify) onNotify(text, ok);
  };

  // Enrich player inventory for Sell tab
  const enrichedUnits = useMemo(() => allUnits.map(enrichUnitStats), [allUnits]);
  const enrichedWeapons = useMemo(() => weapons.map(enrichWeaponStats), [weapons]);
  const enrichedMasks = useMemo(() => masks.map(enrichMaskStats), [masks]);

  const sellableUnits = useMemo(() => enrichedUnits.filter((u) => !u.isStaked), [enrichedUnits]);
  const sellableWeapons = useMemo(() => enrichedWeapons.filter((w) => !w.isStaked), [enrichedWeapons]);
  const sellableMasks = useMemo(() => enrichedMasks, [enrichedMasks]);
  const sellableResources = useMemo(
    () => RESOURCE_CATALOG.filter((r) => (resources?.[r.key] || 0) > 0),
    [resources]
  );

  // Map equippedTo so we can show helpful info on equipped weapons/masks
  const equippedOwnerByGearKey = useMemo(() => {
    const map = {};
    for (const u of enrichedUnits) {
      const wId = u.equippedWeaponId || u.equippedWeapon?.instanceId || u.equippedWeapon?.id;
      const mId = u.equippedMaskId || u.equippedMask?.instanceId || u.equippedMask?.id;
      if (wId) map[`w:${wId}`] = u.name;
      if (mId) map[`m:${mId}`] = u.name;
    }
    return map;
  }, [enrichedUnits]);

  const getInventoryItemKey = (cat, item, idx) => {
    if (!item) return '';
    if (cat === 'resource') return item.key;
    return String(item.instanceId || `${cat}_${item.id}_${idx}`);
  };

  const activeInventoryList = useMemo(() => {
    if (sellCategory === 'unit') return sellableUnits;
    if (sellCategory === 'weapon') return sellableWeapons;
    if (sellCategory === 'mask') return sellableMasks;
    return sellableResources;
  }, [sellCategory, sellableUnits, sellableWeapons, sellableMasks, sellableResources]);

  const selectedSellItem = useMemo(() => {
    if (!activeInventoryList.length) return null;
    const found = activeInventoryList.find(
      (item, idx) => getInventoryItemKey(sellCategory, item, idx) === selectedSellKey
    );
    return found || activeInventoryList[0];
  }, [activeInventoryList, sellCategory, selectedSellKey]);

  const effectiveSelectedKey = useMemo(() => {
    if (!selectedSellItem) return '';
    const idx = activeInventoryList.indexOf(selectedSellItem);
    return getInventoryItemKey(sellCategory, selectedSellItem, idx >= 0 ? idx : 0);
  }, [activeInventoryList, sellCategory, selectedSellItem]);

  const maxResourceAvail =
    sellCategory === 'resource' && selectedSellItem ? Math.max(1, resources?.[selectedSellItem.key] || 1) : 1;
  const clampedResourceQty =
    sellCategory === 'resource' ? Math.max(1, Math.min(maxResourceAvail, Number(resourceQty) || 1)) : 1;

  const suggestedPrice = getSuggestedPrice(sellCategory, selectedSellItem, clampedResourceQty);
  const safePrice = Math.max(10, Math.min(99999, Math.round(Number(customPrice) || suggestedPrice || 50)));
  const taxBreakdown = calculateMarketplaceTax(safePrice, 0.08);
  const instantGrossPrice = Math.max(10, Math.round(suggestedPrice * 0.85));
  const instantTaxBreakdown = calculateMarketplaceTax(instantGrossPrice, 0.08);

  const canSellCurrentUnit = !(sellCategory === 'unit' && allUnits.length <= 1);

  const handleSelectSellCategory = (nextCat) => {
    setSellCategory(nextCat);
    setSelectedSellKey('');
    const list =
      nextCat === 'unit'
        ? sellableUnits
        : nextCat === 'weapon'
          ? sellableWeapons
          : nextCat === 'mask'
            ? sellableMasks
            : sellableResources;
    if (list.length > 0) {
      const first = list[0];
      const nextQty = nextCat === 'resource' ? Math.min(5, resources?.[first.key] || 1) : 1;
      setResourceQty(nextQty);
      setCustomPrice(getSuggestedPrice(nextCat, first, nextQty));
    }
  };

  const handleSelectInventoryItem = (item, idx) => {
    const key = getInventoryItemKey(sellCategory, item, idx);
    setSelectedSellKey(key);
    const nextQty = sellCategory === 'resource' ? Math.min(5, resources?.[item.key] || 1) : 1;
    setResourceQty(nextQty);
    setCustomPrice(getSuggestedPrice(sellCategory, item, nextQty));
  };

  // Filtered & sorted marketplace listings
  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (categoryFilter !== 'all' && item.itemType !== categoryFilter) return false;
      if (q) {
        const hay = `${item.itemName || ''} ${item.payload?.nameEn || ''} ${getThaiCharacterName(item.itemName || '')} ${item.subtitle || ''} ${item.sellerName || ''} ${item.rarity || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => (b.price || 0) - (a.price || 0));
    } else {
      sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
    return sorted;
  }, [listings, categoryFilter, searchQuery, sortBy]);

  const myListings = useMemo(
    () => listings.filter((item) => item.sellerId === playerId),
    [listings, playerId]
  );

  // Action wrappers
  const runBuy = async (listing) => {
    if (!onBuyListing || busyId) return;
    setBusyId(`buy_${listing.id}`);
    try {
      const result = await onBuyListing(listing);
      if (result?.ok === false) {
        emitStatus(result.error || 'ซื้อสินค้าไม่สำเร็จ', false);
      } else {
        emitStatus(`ซื้อ ${getThaiCharacterName(listing.itemName)} สำเร็จ! ส่งเข้าคลังของคุณแล้ว`, true);
      }
    } catch (err) {
      emitStatus(err?.message || 'ซื้อสินค้าไม่สำเร็จ', false);
    } finally {
      setBusyId('');
    }
  };

  const runListForSale = async () => {
    if (!onListItem || !selectedSellItem || busyId || !canSellCurrentUnit) return;
    setBusyId('listing_submit');
    try {
      const result = await onListItem({
        category: sellCategory,
        item: selectedSellItem,
        amount: clampedResourceQty,
        price: safePrice,
      });
      if (result?.ok === false) {
        emitStatus(result.error || 'ตั้งขายไม่สำเร็จ', false);
      } else {
        emitStatus(`ลงขาย ${getThaiCharacterName(result?.listing?.itemName || selectedSellItem.name)} บนตลาดสดแล้ว`, true);
        setSelectedSellKey('');
      }
    } catch (err) {
      emitStatus(err?.message || 'ตั้งขายไม่สำเร็จ', false);
    } finally {
      setBusyId('');
    }
  };

  const runInstantSell = async () => {
    if (!onInstantSell || !selectedSellItem || busyId || !canSellCurrentUnit) return;
    setBusyId('instant_submit');
    try {
      const result = await onInstantSell({
        category: sellCategory,
        item: selectedSellItem,
        amount: clampedResourceQty,
        grossPrice: instantGrossPrice,
      });
      if (result?.ok === false) {
        emitStatus(result.error || 'ขายด่วนไม่สำเร็จ', false);
      } else {
        emitStatus(`ขายด่วนสำเร็จ! รับสุทธิ +${result?.sellerNet ?? instantTaxBreakdown.sellerNet} $SOUL`, true);
        setSelectedSellKey('');
      }
    } catch (err) {
      emitStatus(err?.message || 'ขายด่วนไม่สำเร็จ', false);
    } finally {
      setBusyId('');
    }
  };

  const runCancel = async (listing) => {
    if (!onCancelListing || busyId) return;
    setBusyId(`cancel_${listing.id}`);
    try {
      const result = await onCancelListing(listing);
      if (result?.ok === false) {
        emitStatus(result.error || 'ถอนรายการไม่สำเร็จ', false);
      } else {
        emitStatus(`ถอน ${getThaiCharacterName(listing.itemName)} กลับเข้าคลังเรียบร้อยแล้ว`, true);
      }
    } catch (err) {
      emitStatus(err?.message || 'ถอนรายการไม่สำเร็จ', false);
    } finally {
      setBusyId('');
    }
  };

  const runUpdatePrice = async (listing) => {
    if (!onUpdatePrice || busyId) return;
    const nextPrice = Math.max(10, Math.min(99999, Math.round(Number(editPriceVal) || listing.price)));
    setBusyId(`edit_${listing.id}`);
    try {
      const result = await onUpdatePrice(listing.id, nextPrice);
      if (result?.ok === false) {
        emitStatus(result.error || 'แก้ไขราคาไม่สำเร็จ', false);
      } else {
        emitStatus(`ปรับราคา ${getThaiCharacterName(listing.itemName)} เป็น ${nextPrice.toLocaleString()} $SOUL แล้ว`, true);
        setEditingListingId(null);
      }
    } catch (err) {
      emitStatus(err?.message || 'แก้ไขราคาไม่สำเร็จ', false);
    } finally {
      setBusyId('');
    }
  };

  const latestTrade = tradeHistory[0] || null;
  const connStatus =
    connectionMode === 'ws'
      ? { dot: 'bg-emerald-400 animate-pulse', text: 'LIVE WS', textCls: 'text-emerald-300' }
      : connectionMode === 'sse'
        ? { dot: 'bg-cyan-400 animate-pulse', text: 'LIVE SSE', textCls: 'text-cyan-300' }
        : { dot: 'bg-amber-400', text: 'SYNC', textCls: 'text-amber-300' };

  return (
    <div className="space-y-3.5 text-slate-100">
      {/* Compact Header & Live Telemetry */}
      <div className="pixel-slot p-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 pixel-slot-active flex items-center justify-center shrink-0">
              <PixelShopIcon className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-amber-300">
                  ตลาดซื้อขายเสรีเซเรเทย์
                </h3>
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${connStatus.textCls}`}>
                  <span className={`w-2 h-2 rounded-full ${connStatus.dot}`} />
                  {connStatus.text}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Users className="w-3 h-3 text-cyan-400" /> ออนไลน์ {onlineCount} คน
                </span>
                <span aria-hidden="true">·</span>
                <span>ภาษีตลาด 8%</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Editable Trader Name */}
            {editingName ? (
              <div className="flex items-center gap-1.5 pixel-slot px-2 py-1">
                <input
                  type="text"
                  value={draftName}
                  maxLength={24}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && market?.setSellerName) {
                      market.setSellerName(draftName);
                      setEditingName(false);
                    }
                  }}
                  placeholder="ชื่อร้านของคุณ"
                  className="bg-transparent text-xs text-white font-bold w-28 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (market?.setSellerName) market.setSellerName(draftName);
                    setEditingName(false);
                  }}
                  className="pixel-btn-emerald px-2 py-0.5 text-[10px] font-black cursor-pointer"
                >
                  บันทึก
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraftName(sellerName);
                  setEditingName(true);
                }}
                title="คลิกเพื่อแก้ไขชื่อผู้ขาย"
                className="pixel-slot px-2.5 py-1.5 text-xs flex items-center gap-1.5 text-slate-200 hover:border-amber-400 transition cursor-pointer"
              >
                <span className="text-slate-400 text-[11px]">ผู้ขาย:</span>
                <span className="font-bold text-cyan-300 max-w-[110px] truncate">{sellerName}</span>
                <Edit3 className="w-3 h-3 text-slate-400" />
              </button>
            )}

            {/* Wallet Balance */}
            <div className="pixel-slot-active px-3 py-1.5 flex items-center gap-1.5 text-xs font-black text-amber-300 tabular-nums">
              <PixelCoinIcon className="w-4 h-4 shrink-0" />
              <span>{tokens.toLocaleString()} $SOUL</span>
            </div>
          </div>
        </div>

        {/* Real-time Last Sale Ticker */}
        <div className="border-t border-[#2d2342] pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
          {latestTrade ? (
            <div className="flex flex-wrap items-center gap-1.5 text-slate-300 min-w-0">
              <span className="text-emerald-400 font-black shrink-0">ซื้อขายล่าสุด:</span>
              <span className="text-white font-bold truncate max-w-[180px]">{getThaiCharacterName(latestTrade.itemName)}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 font-black">{Number(latestTrade.price || 0).toLocaleString()} $SOUL</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400 truncate">
                {latestTrade.sellerName} → {latestTrade.buyerName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500">{formatTimeAgo(latestTrade.timestamp)}</span>
            </div>
          ) : (
            <div className="text-slate-400">
              เปิด 2 แท็บเบราว์เซอร์เพื่อทดสอบตั้งขายและซื้อขาย P2P แบบเรียลไทม์ระหว่างผู้เล่นได้ทันที
            </div>
          )}
        </div>
      </div>

      {/* Inline Feedback Notice */}
      {localBanner && (
        <div
          className={`px-3.5 py-2 border-2 rounded text-xs font-bold flex items-center justify-between gap-2 ${
            localBanner.ok
              ? 'bg-emerald-950/75 border-emerald-500 text-emerald-200'
              : 'bg-rose-950/75 border-rose-500 text-rose-200'
          }`}
        >
          <span>{localBanner.text}</span>
          <button
            type="button"
            onClick={() => setLocalBanner(null)}
            className="text-xs text-slate-300 hover:text-white cursor-pointer px-1"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Primary Segmented Navigation */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('browse')}
          className={`py-2.5 px-3 text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'browse' ? 'pixel-btn-gold' : 'pixel-btn text-slate-200'
          }`}
        >
          <Store className="w-4 h-4 shrink-0" />
          <span>ตลาดซื้อขาย ({listings.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sell')}
          className={`py-2.5 px-3 text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'sell' ? 'pixel-btn-emerald' : 'pixel-btn text-slate-200'
          }`}
        >
          <Tag className="w-4 h-4 shrink-0" />
          <span>ลงขายไอเทม</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('myshop')}
          className={`py-2.5 px-3 text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'myshop' ? 'pixel-btn-violet' : 'pixel-btn text-slate-200'
          }`}
        >
          <History className="w-4 h-4 shrink-0" />
          <span>ร้านของฉัน ({myListings.length})</span>
        </button>
      </div>

      {/* ==================== TAB 1: BROWSE MARKET ==================== */}
      {activeTab === 'browse' && (
        <div className="space-y-3">
          {/* Filter / Search / Sort Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_TABS.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap transition ${
                      active ? 'pixel-btn-gold' : 'pixel-btn text-slate-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end min-w-[240px]">
              <div className="pixel-slot px-2.5 py-1.5 flex items-center gap-2 flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อไอเทม / ผู้ขาย..."
                  className="bg-transparent text-xs text-white w-full focus:outline-none placeholder:text-slate-500"
                />
              </div>

              <div className="pixel-slot px-2 py-1.5 flex items-center gap-1 shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="เรียงลำดับ"
                  className="bg-[#0d0a17] text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
                >
                  <option value="newest">มาใหม่ล่าสุด</option>
                  <option value="price_asc">ราคาต่ำ → สูง</option>
                  <option value="price_desc">ราคาสูง → ต่ำ</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2-Column Listing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {filteredListings.map((item) => {
              const isMine = item.sellerId === playerId;
              const vis = getRarityVisual(item.rarity);
              const isBuying = busyId === `buy_${item.id}`;
              const isCancelling = busyId === `cancel_${item.id}`;
              const isEditingThis = editingListingId === item.id;
              const canAfford = tokens >= (item.price || 0);

              return (
                <div
                  key={item.id}
                  className={`p-3 flex flex-col justify-between gap-2.5 transition ${
                    isMine ? 'pixel-slot-active' : 'pixel-slot hover:border-[#715ca1]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <ListingThumbnail listing={item} />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`px-1.5 py-0.5 text-[10px] border rounded shrink-0 font-black ${vis.badgeClass}`}>
                          {item.rarity}
                        </span>
                        <h4 className="text-xs sm:text-sm font-black text-white truncate">
                          {getThaiCharacterName(item.itemName)}
                        </h4>
                      </div>

                      {item.subtitle && (
                        <p className="text-[11px] text-slate-300 truncate mt-0.5">{item.subtitle}</p>
                      )}

                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-1.5 mt-1">
                        <span>{ITEM_TYPE_LABEL[item.itemType] || 'ไอเทม'}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isMine ? 'text-amber-300 font-bold' : 'text-sky-300'}>
                          ผู้ขาย: {isMine ? `${item.sellerName} (คุณ)` : item.sellerName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimeAgo(item.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Price + Action */}
                  <div className="pt-2 border-t border-[#2a213d] flex items-center justify-between gap-2">
                    {isEditingThis ? (
                      <div className="flex items-center gap-1.5 w-full">
                        <input
                          type="number"
                          min={10}
                          max={99999}
                          value={editPriceVal}
                          onChange={(e) => setEditPriceVal(e.target.value)}
                          className="pixel-slot px-2 py-1 text-xs font-bold text-amber-300 w-24 tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => runUpdatePrice(item)}
                          className="pixel-btn-emerald px-2.5 py-1 text-xs font-black cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> บันทึก
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingListingId(null)}
                          className="pixel-btn px-2.5 py-1 text-xs font-bold text-slate-300 cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 text-sm font-black text-amber-300 tabular-nums">
                          <PixelCoinIcon className="w-4 h-4 shrink-0" />
                          <span>{Number(item.price || 0).toLocaleString()}</span>
                          <span className="text-[11px] text-amber-200/80">$SOUL</span>
                        </div>

                        {isMine ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingListingId(item.id);
                                setEditPriceVal(String(item.price || 50));
                              }}
                              className="pixel-btn px-2.5 py-1.5 text-xs font-bold text-cyan-200 cursor-pointer flex items-center gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> แก้ราคา
                            </button>
                            <button
                              type="button"
                              disabled={isCancelling || Boolean(busyId)}
                              onClick={() => runCancel(item)}
                              className="pixel-btn-crimson px-2.5 py-1.5 text-xs font-black cursor-pointer flex items-center gap-1 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> {isCancelling ? 'กำลังถอน...' : 'ถอนขาย'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford || isBuying || Boolean(busyId)}
                            onClick={() => runBuy(item)}
                            className={`px-3.5 py-1.5 text-xs font-black shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                              canAfford ? 'pixel-btn-gold' : 'pixel-btn text-slate-400'
                            }`}
                          >
                            {isBuying ? 'กำลังซื้อ...' : canAfford ? 'ซื้อเลย' : 'เหรียญไม่พอ'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredListings.length === 0 && (
              <div className="md:col-span-2 pixel-slot p-8 text-center space-y-2">
                <div className="text-sm font-bold text-slate-300">ไม่พบสินค้าที่ตรงกับเงื่อนไข</div>
                <div className="text-xs text-slate-400">
                  ลองเปลี่ยนหมวดหมู่ ค้นหาคำอื่น หรือสลับไปแท็บ "ลงขายไอเทม" เพื่อเปิดตลาดได้เลย
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: SELL ITEM ==================== */}
      {activeTab === 'sell' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Player Inventory Picker */}
          <div className="lg:col-span-7 pixel-slot p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs sm:text-sm font-black text-emerald-300 flex items-center gap-1.5">
                <Package className="w-4 h-4" /> เลือกไอเทมจากคลังของคุณ
              </h4>
              <span className="text-[11px] text-slate-400">
                เลือกไอเทมแล้วตั้งราคาขาย P2P หรือขายด่วนรับเหรียญทันที
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { id: 'unit', label: `ตัวละคร (${sellableUnits.length})` },
                { id: 'weapon', label: `ดาบ (${sellableWeapons.length})` },
                { id: 'mask', label: `หน้ากาก (${sellableMasks.length})` },
                { id: 'resource', label: `วัตถุดิบ (${sellableResources.length})` },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectSellCategory(cat.id)}
                  className={`py-2 px-2 text-xs font-black cursor-pointer whitespace-nowrap ${
                    sellCategory === cat.id ? 'pixel-btn-emerald' : 'pixel-btn text-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
              {activeInventoryList.map((item, idx) => {
                const key = getInventoryItemKey(sellCategory, item, idx);
                const selected = key === effectiveSelectedKey;
                const vis = getRarityVisual(item.rarity);

                if (sellCategory === 'unit') {
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectInventoryItem(item, idx)}
                      className={`p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition ${
                        selected ? 'pixel-slot-active' : 'pixel-slot hover:border-[#715ca1]'
                      }`}
                    >
                      <div className="w-11 h-11 pixel-slot flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-1 text-[9px] border rounded font-black ${vis.badgeClass}`}>
                            {item.rarity}
                          </span>
                          <span className="text-xs font-black text-white truncate">{item.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                          Lv.{item.level || 1} · ATK {item.baseAtk || 25} · SPD {item.speed || 100}
                        </div>
                      </div>
                    </button>
                  );
                }

                if (sellCategory === 'weapon') {
                  const disp = resolveWeaponDisplay(item);
                  const wOwner = equippedOwnerByGearKey[`w:${item.instanceId || item.id}`];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectInventoryItem(item, idx)}
                      className={`p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition ${
                        selected ? 'pixel-slot-active' : 'pixel-slot hover:border-[#715ca1]'
                      }`}
                    >
                      <div className="w-11 h-11 pixel-slot flex items-center justify-center shrink-0 p-1">
                        <WeaponIcon weapon={item} sizeClass="w-9 h-9" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-1 text-[9px] border rounded font-black ${vis.badgeClass}`}>
                            {item.rarity}
                          </span>
                          <span className="text-xs font-black text-white truncate">
                            {disp.name} +{item.upgradeLv || 1}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5 tabular-nums">
                          {getElementMeta(item.element).label} · +{item.bonusAtk || 20} ATK
                          {wOwner ? ` · ใส่อยู่ (${wOwner})` : ''}
                        </div>
                      </div>
                    </button>
                  );
                }

                if (sellCategory === 'mask') {
                  const mOwner = equippedOwnerByGearKey[`m:${item.instanceId || item.id}`];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectInventoryItem(item, idx)}
                      className={`p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition ${
                        selected ? 'pixel-slot-active' : 'pixel-slot hover:border-[#715ca1]'
                      }`}
                    >
                      <div className="pixel-slot flex flex-col items-center justify-center shrink-0 p-1 min-w-[50px]">
                        <MaskIcon mask={item} sizeClass="w-9 h-9" />
                        <span className="text-[9px] font-black text-amber-300 truncate max-w-[56px] text-center mt-0.5">
                          {item.ownerName}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-1 text-[9px] border rounded font-black ${vis.badgeClass}`}>
                            {item.rarity}
                          </span>
                          <span className="text-xs font-black text-white truncate">{item.name}</span>
                        </div>
                        <div className="text-[11px] text-amber-300 font-bold truncate mt-0.5">
                          👤 ของ: {item.ownerName} ({item.ownerSquad})
                        </div>
                        <div className="text-[10px] text-slate-400 truncate tabular-nums">
                          +{item.bonusAtk || 18} ATK · ทนทาน {item.durability ?? 100}/100
                          {mOwner ? ` · ใส่อยู่ (${mOwner})` : ''}
                        </div>
                      </div>
                    </button>
                  );
                }

                // resource
                const qty = resources?.[item.key] || 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectInventoryItem(item, idx)}
                    className={`p-2.5 text-left flex items-center gap-2.5 cursor-pointer transition ${
                      selected ? 'pixel-slot-active' : 'pixel-slot hover:border-[#715ca1]'
                    }`}
                  >
                    <div className="w-11 h-11 pixel-slot flex items-center justify-center shrink-0">
                      {renderResourceIcon(item.key, 'w-7 h-7')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-black text-white truncate">{item.name}</span>
                        <span className="text-xs font-black text-amber-300 tabular-nums shrink-0">
                          x{qty}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        ราคากลาง ~{item.suggestedUnitPrice} $SOUL/ชิ้น
                      </div>
                    </div>
                  </button>
                );
              })}

              {activeInventoryList.length === 0 && (
                <div className="sm:col-span-2 pixel-slot p-6 text-center text-xs text-slate-400">
                  ไม่มีไอเทมหมวดนี้ที่พร้อมขายในคลังของคุณ
                </div>
              )}
            </div>
          </div>

          {/* Right: Pricing & Real-Time Sell Checkout */}
          <div className="lg:col-span-5 pixel-slot-active p-3.5 space-y-3">
            <h4 className="text-xs sm:text-sm font-black text-amber-300">
              ตั้งราคาและยืนยันการขาย
            </h4>

            {selectedSellItem ? (
              <>
                {/* Selected Item Card */}
                <div className="pixel-slot p-3 flex items-center gap-3">
                  {sellCategory === 'unit' && (
                    <img
                      src={selectedSellItem.image}
                      alt={getThaiCharacterName(selectedSellItem.name)}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-contain [image-rendering:pixelated] shrink-0"
                    />
                  )}
                  {sellCategory === 'weapon' && <WeaponIcon weapon={selectedSellItem} sizeClass="w-12 h-12" />}
                  {sellCategory === 'mask' && <MaskIcon mask={selectedSellItem} sizeClass="w-12 h-12" />}
                  {sellCategory === 'resource' && renderResourceIcon(selectedSellItem.key, 'w-10 h-10 shrink-0')}

                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-black text-white truncate">
                      {sellCategory === 'weapon'
                        ? `${resolveWeaponDisplay(selectedSellItem).name} +${selectedSellItem.upgradeLv || 1}`
                        : sellCategory === 'resource'
                          ? `${getThaiCharacterName(selectedSellItem.name)} x${clampedResourceQty}`
                          : getThaiCharacterName(selectedSellItem.name)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      ระดับ {selectedSellItem.rarity} · ราคากลางแนะนำ {suggestedPrice.toLocaleString()} $SOUL
                    </div>
                  </div>
                </div>

                {/* Resource Quantity Picker */}
                {sellCategory === 'resource' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
                      <span>จำนวนที่จะขาย (มีทั้งหมด {maxResourceAvail})</span>
                      <span className="font-bold text-amber-300">x{clampedResourceQty}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[1, 5, 10, maxResourceAvail].map((presetQty, i) => {
                        const validQty = Math.min(maxResourceAvail, presetQty);
                        const label = i === 3 ? 'ทั้งหมด' : `x${validQty}`;
                        return (
                          <button
                            key={`${label}_${i}`}
                            type="button"
                            onClick={() => {
                              setResourceQty(validQty);
                              setCustomPrice(getSuggestedPrice('resource', selectedSellItem, validQty));
                            }}
                            className={`px-2.5 py-1 text-xs font-bold cursor-pointer tabular-nums ${
                              clampedResourceQty === validQty ? 'pixel-btn-gold' : 'pixel-btn text-slate-200'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                      <input
                        type="number"
                        min={1}
                        max={maxResourceAvail}
                        value={clampedResourceQty}
                        onChange={(e) => {
                          const nextQ = Math.max(1, Math.min(maxResourceAvail, Number(e.target.value) || 1));
                          setResourceQty(nextQ);
                          setCustomPrice(getSuggestedPrice('resource', selectedSellItem, nextQ));
                        }}
                        className="pixel-slot px-2 py-1 text-xs font-bold text-white w-16 tabular-nums ml-auto"
                      />
                    </div>
                  </div>
                )}

                {/* Price Controls & Presets */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="market-sell-price" className="text-slate-300 font-bold">
                      ราคาตั้งขาย P2P ($SOUL)
                    </label>
                    <div className="flex items-center gap-1">
                      {[
                        { label: '-15%', mult: 0.85 },
                        { label: 'กลาง', mult: 1.0 },
                        { label: '+20%', mult: 1.2 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setCustomPrice(Math.max(10, Math.round(suggestedPrice * preset.mult)))}
                          className="pixel-btn px-2 py-0.5 text-[10px] font-bold text-slate-200 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pixel-slot px-3 py-2 flex items-center gap-2">
                    <PixelCoinIcon className="w-4 h-4 shrink-0" />
                    <input
                      id="market-sell-price"
                      type="number"
                      min={10}
                      max={99999}
                      value={customPrice}
                      onChange={(e) => setCustomPrice(e.target.value)}
                      className="bg-transparent text-sm font-black text-amber-300 w-full focus:outline-none tabular-nums"
                    />
                    <span className="text-xs font-bold text-slate-400">$SOUL</span>
                  </div>
                </div>

                {/* Tax & Net Payout Summary */}
                <div className="pixel-slot p-3 text-xs space-y-1.5 tabular-nums">
                  <div className="flex justify-between text-slate-300">
                    <span>ราคาหน้าตลาด</span>
                    <span>{taxBreakdown.gross.toLocaleString()} $SOUL</span>
                  </div>
                  <div className="flex justify-between text-rose-400">
                    <span>ภาษีเผาเหรียญ ({taxBreakdown.taxPct}%)</span>
                    <span>-{taxBreakdown.taxBurned.toLocaleString()} $SOUL</span>
                  </div>
                  <div className="flex justify-between text-emerald-300 font-black pt-1.5 border-t border-[#2d2342]">
                    <span>รับสุทธิเมื่อมีผู้ซื้อ</span>
                    <span>+{taxBreakdown.sellerNet.toLocaleString()} $SOUL</span>
                  </div>
                </div>

                {!canSellCurrentUnit && (
                  <div className="text-xs font-bold text-rose-300 bg-rose-950/60 border border-rose-500/60 px-3 py-2 rounded">
                    ต้องเหลือตัวละครไว้อย่างน้อย 1 ตัวสำหรับออกรบ จึงไม่สามารถขายตัวสุดท้ายได้
                  </div>
                )}

                {/* Dual Real-Time Sell Actions */}
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={!canSellCurrentUnit || Boolean(busyId)}
                    onClick={runListForSale}
                    className="pixel-btn-gold w-full py-2.5 px-4 text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Store className="w-4 h-4 shrink-0" />
                    <span>
                      {busyId === 'listing_submit'
                        ? 'กำลังลงขายเรียลไทม์...'
                        : `ตั้งขาย P2P (${taxBreakdown.gross.toLocaleString()} $SOUL)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!canSellCurrentUnit || Boolean(busyId)}
                    onClick={runInstantSell}
                    className="pixel-btn-emerald w-full py-2 px-4 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {busyId === 'instant_submit'
                        ? 'กำลังขายด่วน...'
                        : `ขายทันทีเข้ากองคลังกลาง (+${instantTaxBreakdown.sellerNet.toLocaleString()} $SOUL)`}
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <div className="pixel-slot p-6 text-center text-xs text-slate-400">
                เลือกไอเทมจากรายการฝั่งซ้ายเพื่อตั้งราคาขาย
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: MY SHOP & LIVE FEED ==================== */}
      {activeTab === 'myshop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* My Active P2P Listings */}
          <div className="lg:col-span-6 pixel-slot p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs sm:text-sm font-black text-amber-300">
                รายการที่คุณตั้งขายอยู่ ({myListings.length})
              </h4>
              <button
                type="button"
                onClick={() => setActiveTab('sell')}
                className="pixel-btn px-2.5 py-1 text-[11px] font-bold text-emerald-300 cursor-pointer"
              >
                + เพิ่มสินค้า
              </button>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {myListings.map((item) => {
                const isEditing = editingListingId === item.id;
                const isCancelling = busyId === `cancel_${item.id}`;
                return (
                  <div key={item.id} className="pixel-slot p-2.5 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <ListingThumbnail listing={item} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-white truncate">{getThaiCharacterName(item.itemName)}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          ระดับ {item.rarity} · ตั้งเมื่อ {formatTimeAgo(item.createdAt)}
                        </div>
                      </div>
                      <div className="text-xs font-black text-amber-300 tabular-nums shrink-0">
                        {Number(item.price || 0).toLocaleString()} $SOUL
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5 pt-1 border-t border-[#2d2342]">
                        <input
                          type="number"
                          min={10}
                          max={99999}
                          value={editPriceVal}
                          onChange={(e) => setEditPriceVal(e.target.value)}
                          className="pixel-slot px-2 py-1 text-xs font-bold text-amber-300 w-24 tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => runUpdatePrice(item)}
                          className="pixel-btn-emerald px-2.5 py-1 text-xs font-black cursor-pointer"
                        >
                          บันทึก
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingListingId(null)}
                          className="pixel-btn px-2.5 py-1 text-xs font-bold text-slate-300 cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-[#2d2342]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingListingId(item.id);
                            setEditPriceVal(String(item.price || 50));
                          }}
                          className="pixel-btn px-2.5 py-1 text-[11px] font-bold text-cyan-200 cursor-pointer flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> แก้ไขราคา
                        </button>
                        <button
                          type="button"
                          disabled={isCancelling || Boolean(busyId)}
                          onClick={() => runCancel(item)}
                          className="pixel-btn-crimson px-2.5 py-1 text-[11px] font-black cursor-pointer flex items-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" /> {isCancelling ? 'กำลังถอน...' : 'ถอนขายคืนกระเป๋า'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {myListings.length === 0 && (
                <div className="pixel-slot p-6 text-center text-xs text-slate-400">
                  คุณยังไม่มีสินค้าที่ตั้งขายอยู่ กด "+ เพิ่มสินค้า" เพื่อลงขาย P2P ได้เลย
                </div>
              )}
            </div>
          </div>

          {/* Live Trade History */}
          <div className="lg:col-span-6 pixel-slot p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs sm:text-sm font-black text-cyan-300 flex items-center gap-1.5">
                <History className="w-4 h-4" /> ประวัติการซื้อขายเรียลไทม์ ({tradeHistory.length})
              </h4>
              <span className="text-[11px] text-slate-400">อัปเดตสด</span>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {tradeHistory.map((tr) => (
                <div key={tr.id} className="pixel-slot p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${
                          tr.mode === 'instant'
                            ? 'border-emerald-500/60 text-emerald-300 bg-emerald-950/50'
                            : 'border-amber-500/60 text-amber-300 bg-amber-950/50'
                        }`}
                      >
                        {tr.mode === 'instant' ? 'ขายด่วน' : 'P2P'}
                      </span>
                      <span className="font-black text-white truncate">{getThaiCharacterName(tr.itemName)}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {tr.sellerName} → {tr.buyerName} · {formatTimeAgo(tr.timestamp)}
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-black text-amber-300">
                      {Number(tr.price || 0).toLocaleString()} $SOUL
                    </div>
                    <div className="text-[10px] text-rose-400">
                      เผา -{Number(tr.taxBurned || 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}

              {tradeHistory.length === 0 && (
                <div className="pixel-slot p-6 text-center text-xs text-slate-400">
                  ยังไม่มีประวัติการซื้อขายในรอบเซิร์ฟเวอร์นี้
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
