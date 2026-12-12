import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import { CharacterAvatar, MaskIcon, WeaponIcon } from './CharacterAvatar';
import {
  PixelCoinIcon,
  PixelMaskIcon,
  PixelOreIcon,
  PixelScrollIcon,
  PixelShardIcon,
  PixelShopIcon,
  PixelSwordIcon,
  PixelTicketIcon,
} from './PixelIcons';
import { resolveWeaponDisplay } from '../data/weapons';
import { getMaskEvolutionStats } from '../utils/gameEconomy';
import { getRankStyle, getRaritySortScore } from '../utils/inventoryBag';

const MARKET_FEE_RATE = 0.05; // ค่าธรรมเนียมตลาด 5%

const MARKET_TABS = [
  { id: 'unit', label: 'ยมทูต', sub: '(Characters)' },
  { id: 'weapon', label: 'ดาบฟันวิญญาณ', sub: '(Weapons)' },
  { id: 'mask', label: 'หน้ากากฮอลโลว์', sub: '(Masks)' },
  { id: 'kidoScroll', label: 'คัมภีร์วิถีมาร', sub: '(Scrolls)' },
  { id: 'official', label: 'ร้านค้าทางการ', sub: '(Official Shop)' },
];

const LIST_FILTER_TABS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'weapon', label: 'ดาบฟันวิญญาณ' },
  { id: 'mask', label: 'หน้ากาก' },
  { id: 'unit', label: 'ยมทูต' },
  { id: 'kidoScroll', label: 'คัมภีร์' },
];

const SORT_OPTIONS = [
  { id: 'price_asc', label: 'ราคา: ต่ำ → สูง' },
  { id: 'price_desc', label: 'ราคา: สูง → ต่ำ' },
  { id: 'rank_desc', label: 'Rank: สูง → ต่ำ' },
  { id: 'rank_asc', label: 'Rank: ต่ำ → สูง' },
];

const OFFICIAL_SHOP_ITEMS = [
  {
    id: 'shop_soul_potion',
    category: 'official',
    itemType: 'official_energy',
    name: 'โพชั่นวิญญาณ (Soul Potion)',
    rank: 'B',
    statLine: 'เติมพลังงาน +5 Energy ทันที',
    sellerWallet: 'ร้านค้าทางการ (Official)',
    price: 30,
    reward: { energy: 5 },
  },
  {
    id: 'shop_reishi_ore',
    category: 'official',
    itemType: 'official_resource',
    name: 'แท่งเหล็กวิญญาณ x10',
    rank: 'C',
    statLine: 'วัตถุดิบตีบวกดาบฟันวิญญาณ +0 ถึง +5',
    sellerWallet: 'ร้านค้าทางการ (Official)',
    price: 50,
    resourceKey: 'reishiOre',
    amount: 10,
  },
  {
    id: 'shop_hollow_core',
    category: 'official',
    itemType: 'official_resource',
    name: 'แกนวิญญาณฮอลโลว์ x2',
    rank: 'A',
    statLine: 'เพิ่ม EXP หน้ากาก +200 ต่อชิ้น (สำเร็จ 100%)',
    sellerWallet: 'ร้านค้าทางการ (Official)',
    price: 80,
    resourceKey: 'hollowCore',
    amount: 2,
  },
  {
    id: 'shop_scripture',
    category: 'official',
    itemType: 'official_resource',
    name: 'คัมภีร์ขาดวิ่น x5',
    rank: 'B',
    statLine: 'ใช้อัปเกรดคัมภีร์วิถีมาร Lv.1–10',
    sellerWallet: 'ร้านค้าทางการ (Official)',
    price: 60,
    resourceKey: 'tatteredScripture',
    amount: 5,
  },
  {
    id: 'shop_hell_ticket',
    category: 'official',
    itemType: 'official_resource',
    name: 'บัตรผ่านประตูนรก x1',
    rank: 'S',
    statLine: 'เข้าท้าทายดันเจี้ยนเสี่ยงสูง ฮูเอโกมุนโด้',
    sellerWallet: 'ร้านค้าทางการ (Official)',
    price: 90,
    resourceKey: 'hellTicket',
    amount: 1,
  },
  {
    id: 'shop_kido_scroll_63',
    category: 'official',
    itemType: 'official_scroll',
    templateId: 'hado_63',
    name: 'คัมภีร์วิถีทำลายที่ 63 (A-Rank)',
    rank: 'A',
    statLine: 'ไรโกะโฮ Lv.1 • ดาเมจสายฟ้า 240%',
    sellerWallet: 'ร้านค้าทางการ (Official)',
    price: 220,
  },
];

function formatShortWallet(raw, fallbackSeed = '0x3B...81C') {
  if (!raw) return fallbackSeed;
  const s = String(raw).trim();
  if (s.startsWith('0x') && s.length > 10) {
    return `${s.slice(0, 4)}...${s.slice(-3).toUpperCase()}`;
  }
  if (s.startsWith('0x')) return s;
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  const hex = hash.toString(16).toUpperCase().padStart(6, 'A');
  return `0x${hex.slice(0, 2)}...${hex.slice(-3)}`;
}

function PixelSoulPotionSvg({ className = 'w-12 h-12' }) {
  return (
    <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <rect x="12" y="3" width="8" height="3" fill="#fde047" />
      <rect x="11" y="6" width="10" height="3" fill="#f5f3ff" />
      <rect x="9" y="10" width="14" height="3" fill="#8b5cf6" />
      <rect x="7" y="13" width="18" height="13" fill="#5b21b6" />
      <rect x="8" y="15" width="16" height="10" fill="#9333ea" />
      <rect x="10" y="17" width="12" height="6" fill="#c084fc" />
      <rect x="11" y="18" width="4" height="4" fill="#f3e8ff" />
      <rect x="10" y="26" width="12" height="3" fill="#3b0764" />
    </svg>
  );
}

function MarketListingThumb({ listing }) {
  const payload = listing.payload || {};
  if (listing.itemType === 'unit') {
    const unitChar = {
      ...payload,
      name: listing.name,
      rarity: listing.rank,
      image: listing.image || payload.image,
    };
    return <CharacterAvatar char={unitChar} sizeClass="w-12 h-12" noMargin />;
  }
  if (listing.itemType === 'weapon') {
    return <WeaponIcon weapon={{ ...payload, image: listing.image || payload.image }} sizeClass="w-12 h-12" />;
  }
  if (listing.itemType === 'mask') {
    return <MaskIcon mask={{ ...payload, image: listing.image || payload.image }} sizeClass="w-12 h-12" />;
  }
  if (listing.itemType === 'official_energy') {
    return <PixelSoulPotionSvg className="w-12 h-12" />;
  }
  if (listing.itemType === 'official_scroll' || listing.itemType === 'kidoScroll') {
    return <PixelScrollIcon className="w-11 h-11" />;
  }
  if (listing.resourceKey === 'reishiOre') return <PixelOreIcon className="w-11 h-11" />;
  if (listing.resourceKey === 'hellTicket') return <PixelTicketIcon className="w-11 h-11" />;
  if (listing.resourceKey === 'tatteredScripture') return <PixelScrollIcon className="w-11 h-11" />;
  return <PixelShardIcon className="w-11 h-11" />;
}

export function NftMarketplaceModal({
  isOpen,
  onClose,
  tokens = 0,
  walletAddress = '0x7A4C...9F2B',
  allUnits = [],
  squadIds = [],
  weapons = [],
  masks = [],
  kidoInventory = [],
  marketListings = [],
  myPlayerId = '',
  onBuyListing,
  onListItem,
  onCancelListing,
  onBuyOfficialItem,
}) {
  const [activeTab, setActiveTab] = useState('unit');
  const [sortBy, setSortBy] = useState('price_asc');
  const [confirmItem, setConfirmItem] = useState(null);
  const [showListModal, setShowListModal] = useState(false);
  const [listCategory, setListCategory] = useState('all');
  const [selectedSellKey, setSelectedSellKey] = useState('');
  const [sellPrice, setSellPrice] = useState(250);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const normalizedP2pListings = useMemo(() => {
    return (marketListings || [])
      .filter((item) => ['unit', 'weapon', 'mask', 'kidoScroll'].includes(item.itemType))
      .map((item, idx) => {
        const payload = item.payload || {};
        const rank = item.rarity || payload.rarity || 'A';
        let statLine = item.subtitle || '';
        if (item.itemType === 'unit') {
          const mLv = payload.meridianLevel ?? payload.meridianNodes ?? 0;
          statLine = `ชีพจร: ${mLv}/7 จุด • LV.${payload.level || 1}`;
        } else if (item.itemType === 'weapon') {
          const atk = payload.bonusAtk || 35;
          const crit = payload.substats?.find((s) => s.type === 'critRate')?.value;
          statLine = `ATK: +${atk}${crit ? ` | CRIT: +${crit}%` : ''}`;
        } else if (item.itemType === 'mask') {
          const evo = getMaskEvolutionStats(payload);
          statLine = `HP: +${evo.hpBonus} | DEF: +${evo.defBonus}`;
        } else if (item.itemType === 'kidoScroll') {
          statLine = `Lv.${payload.level || 1} • ${payload.category || 'Kido'}`;
        }

        const isMine = Boolean(myPlayerId && item.sellerId === myPlayerId);
        return {
          id: item.id,
          category: item.itemType,
          itemType: item.itemType,
          name: item.itemName || item.title || 'ไอเทม NFT',
          rank,
          statLine,
          sellerWallet: isMine
            ? `${formatShortWallet(walletAddress)} (คุณ)`
            : formatShortWallet(item.sellerWallet || item.sellerName || `seller_${idx}`, '0x3B...81C'),
          isMine,
          price: Number(item.price ?? item.priceSoul ?? 100),
          image: item.image,
          payload,
          raw: item,
        };
      });
  }, [marketListings, myPlayerId, walletAddress]);

  const displayedListings = useMemo(() => {
    const source =
      activeTab === 'official'
        ? OFFICIAL_SHOP_ITEMS
        : normalizedP2pListings.filter((item) => item.category === activeTab);

    return [...source].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'rank_desc') return getRaritySortScore(b.rank) - getRaritySortScore(a.rank);
      return getRaritySortScore(a.rank) - getRaritySortScore(b.rank);
    });
  }, [activeTab, normalizedP2pListings, sortBy]);

  // Unequipped & non-bound items from Inventory (no general materials)
  const sellableItems = useMemo(() => {
    const squadSet = new Set(squadIds);
    const equippedScrollKeys = new Set();
    for (const u of allUnits) {
      if (!Array.isArray(u.equippedScrolls)) continue;
      for (const s of u.equippedScrolls) {
        equippedScrollKeys.add(String(s.instanceId || s.templateId || s.name));
      }
    }

    const weaponCards = weapons
      .filter((w) => {
        const isEquipped = Boolean(w.equippedTo || w.isStaked);
        const isBound = Boolean(w.isBound || w.soulbound);
        return !isEquipped && !isBound;
      })
      .map((w) => {
        const disp = resolveWeaponDisplay(w);
        const lv = w.upgradeLv || 0;
        const critVal = w.substats?.find((s) => s.type === 'critRate')?.value;
        return {
          key: `weapon_${w.instanceId || w.id}`,
          category: 'weapon',
          typeLabel: 'ดาบฟันวิญญาณ',
          name: `${disp.name}${lv > 0 ? ` +${lv}` : ''}`,
          badgeText: `+${lv}`,
          rarity: w.rarity || 'Common',
          levelLabel: `ตีบวก +${lv}`,
          stats: [
            `พลังโจมตี (ATK): +${w.bonusAtk || 24}`,
            critVal ? `คริติคอล: +${critVal}%` : `ความทนทาน: ${w.durability ?? 100}/100`,
          ],
          suggestedPrice: Math.max(60, getRaritySortScore(w.rarity) * 90 + lv * 60),
          thumbType: 'weapon',
          thumbData: w,
          raw: w,
        };
      });

    const maskCards = masks
      .filter((m) => {
        const isEquipped = Boolean(m.equippedTo);
        const isBound = Boolean(m.isBound || m.soulbound || m.characterBound);
        return !isEquipped && !isBound;
      })
      .map((m) => {
        const evo = getMaskEvolutionStats(m);
        return {
          key: `mask_${m.instanceId || m.id}`,
          category: 'mask',
          typeLabel: 'หน้ากากฮอลโลว์',
          name: `${m.name}`,
          badgeText: `Lv.${evo.level}`,
          rarity: m.rarity || 'A',
          levelLabel: `Lv.${evo.level}/20`,
          stats: [
            `โบนัส HP: +${evo.hpBonus}`,
            `โบนัส ATK: +${evo.bonusAtk} · DEF: +${evo.defBonus}`,
          ],
          suggestedPrice: Math.max(80, getRaritySortScore(m.rarity) * 85 + evo.level * 15),
          thumbType: 'mask',
          thumbData: m,
          raw: m,
        };
      });

    const unitCards = allUnits
      .filter((u) => {
        const uid = u.instanceId || u.id;
        const isEquipped = Boolean(u.isStaked || squadSet.has(uid));
        const isBound = Boolean(u.isBound || u.soulbound);
        return !isEquipped && !isBound && allUnits.length > 1;
      })
      .map((u) => {
        const mLv = u.meridianLevel ?? 0;
        return {
          key: `unit_${u.instanceId || u.id}`,
          category: 'unit',
          typeLabel: 'ยมทูต',
          name: `${u.name}`,
          badgeText: `Lv.${u.level || 1}`,
          rarity: u.rarity || 'C',
          levelLabel: `Lv.${u.level || 1} · ชีพจร ${mLv}/7 จุด`,
          stats: [
            `พลังโจมตี (ATK): ${u.baseAtk || 25} · ความเร็ว (SPD): ${u.speed || 100}`,
            `ชีพจรวิญญาณ: ${mLv}/7 จุด`,
          ],
          suggestedPrice: Math.max(80, getRaritySortScore(u.rarity) * 140),
          thumbType: 'unit',
          thumbData: u,
          raw: u,
        };
      });

    const scrollCards = (kidoInventory || [])
      .filter((s) => {
        const skey = String(s.instanceId || s.templateId || s.name);
        const isEquipped = equippedScrollKeys.has(skey);
        const isBound = Boolean(s.isBound || s.soulbound);
        return !isEquipped && !isBound;
      })
      .map((s) => ({
        key: `scroll_${s.instanceId || s.templateId}`,
        category: 'kidoScroll',
        typeLabel: 'คัมภีร์วิถีมาร',
        name: s.name,
        badgeText: `Lv.${s.level || 1}`,
        rarity: s.rarity || 'B',
        levelLabel: `Lv.${s.level || 1}/10`,
        stats: [
          `สายวิถีมาร: ${s.category || 'HADO'}`,
          `ความเสียหาย/ผลลัพธ์: ${s.powerScale ? `${Math.round(s.powerScale * 100)}%` : 'Lv.' + (s.level || 1)}`,
        ],
        suggestedPrice: Math.max(50, getRaritySortScore(s.rarity) * 65 + (s.level || 1) * 20),
        thumbType: 'kidoScroll',
        thumbData: s,
        raw: s,
      }));

    const combined = [...weaponCards, ...maskCards, ...unitCards, ...scrollCards];
    if (listCategory === 'all') return combined;
    return combined.filter((item) => item.category === listCategory);
  }, [allUnits, kidoInventory, listCategory, masks, squadIds, weapons]);

  const activeSellItem = useMemo(() => {
    if (!sellableItems.length) return null;
    return sellableItems.find((i) => i.key === selectedSellKey) || sellableItems[0];
  }, [selectedSellKey, sellableItems]);

  if (!isOpen) return null;

  const flashNotice = (text, isError = false) => {
    setNotice({ text, isError });
    setTimeout(() => setNotice(null), 2800);
  };

  const handleConfirmPurchase = async () => {
    if (!confirmItem || busy) return;
    if (tokens < confirmItem.price) {
      flashNotice(`เหรียญ $SOUL ไม่เพียงพอ (ต้องการ ${confirmItem.price.toLocaleString()} $SOUL)`, true);
      return;
    }
    setBusy(true);
    try {
      if (confirmItem.category === 'official') {
        const ok = await onBuyOfficialItem?.(confirmItem);
        if (ok !== false) {
          flashNotice(`ซื้อ "${confirmItem.name}" สำเร็จ!`);
          setConfirmItem(null);
        }
      } else {
        const res = await onBuyListing?.(confirmItem.raw);
        if (res?.ok === false) {
          flashNotice(res.error || 'ไม่สามารถซื้อรายการนี้ได้', true);
        } else {
          flashNotice(`ซื้อ "${confirmItem.name}" เข้าคลังสำเร็จ!`);
          setConfirmItem(null);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitListItem = async () => {
    if (!activeSellItem || busy) return;
    const cleanPrice = Math.max(10, Math.round(Number(sellPrice) || 0));
    setBusy(true);
    try {
      const res = await onListItem?.({
        category: activeSellItem.category,
        item: activeSellItem.raw,
        amount: 1,
        price: cleanPrice,
      });
      if (res?.ok === false) {
        flashNotice(res.error || 'ลงขายไม่สำเร็จ', true);
      } else {
        flashNotice(`ลงขาย "${activeSellItem.name}" ราคา ${cleanPrice.toLocaleString()} $SOUL แล้ว`);
        setShowListModal(false);
        setActiveTab(activeSellItem.category);
      }
    } finally {
      setBusy(false);
    }
  };

  const parsedPrice = Math.max(0, Math.round(Number(sellPrice) || 0));
  const marketFee = parsedPrice > 0 ? Math.max(1, Math.round(parsedPrice * MARKET_FEE_RATE)) : 0;
  const netProceeds = Math.max(0, parsedPrice - marketFee);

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
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-[#1b1533] via-[#251d42] to-[#1b1533] border-b border-[#FACC15]/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-[#141024] border border-[#FACC15]/80 flex items-center justify-center shadow">
              <PixelShopIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-[#FACC15] tracking-wide">
                ตลาดซื้อขาย NFT &amp; ร้านค้าวิญญาณ
              </h3>
              <div className="text-[10px] font-bold text-slate-300 tracking-wider uppercase">
                NFT MARKETPLACE &amp; SOUL SHOP • ค่าธรรมเนียมตลาด 5%
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-md bg-[#141024] border border-[#FACC15]/70 text-xs font-black text-[#FACC15] flex items-center gap-1.5 tabular-nums">
              <PixelCoinIcon className="w-4 h-4" />
              <span>{tokens.toLocaleString()} $SOUL</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowListModal(true);
                setSelectedSellKey('');
              }}
              className="px-3 py-1.5 rounded-md bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-amber-200 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer hover:brightness-110 transition shadow"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={3} />
              <span>ลงขายไอเทม (List Item)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดตลาด NFT"
              className="p-1.5 rounded bg-[#141024] border border-[#FACC15]/50 hover:border-[#FACC15] text-slate-300 hover:text-white cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs + Sort Dropdown */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2 border-b border-purple-500/25 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {MARKET_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                    active
                      ? 'bg-[#231D3B] text-[#FACC15] border-[#FACC15] shadow-[0_0_10px_rgba(250,204,21,0.3)]'
                      : 'bg-[#1a1430] text-slate-300 border-purple-500/35 hover:text-white'
                  }`}
                >
                  {tab.id === 'unit' && <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                  {tab.id === 'weapon' && <PixelSwordIcon className="w-3.5 h-3.5" />}
                  {tab.id === 'mask' && <PixelMaskIcon className="w-3.5 h-3.5" />}
                  {tab.id === 'kidoScroll' && <PixelScrollIcon className="w-3.5 h-3.5" />}
                  {tab.id === 'official' && <PixelShopIcon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                  <span className="hidden sm:inline text-[10px] text-slate-400">{tab.sub}</span>
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#231D3B] border border-purple-400/45 text-xs text-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#FACC15]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-100 focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#141024] text-slate-100">
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {notice && (
          <div
            className={`relative z-10 mx-4 mt-2 px-3 py-1.5 rounded border text-xs font-bold text-center ${
              notice.isError
                ? 'bg-rose-950/90 border-rose-400/70 text-rose-200'
                : 'bg-emerald-950/90 border-emerald-400/70 text-emerald-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Listing Cards Grid */}
        <div className="relative z-10 flex-1 overflow-y-auto p-3 sm:p-4">
          {displayedListings.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <Tag className="w-6 h-6 text-purple-400" />
              <span>ยังไม่มีรายการวางขายในหมวดนี้</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {displayedListings.map((item) => {
                const rankStyle = getRankStyle(item.rank);
                return (
                  <div
                    key={item.id}
                    className={`rounded-lg bg-[#231D3B] border-2 ${rankStyle.border} p-3 flex flex-col justify-between gap-3 shadow-[0_4px_16px_rgba(0,0,0,0.45)]`}
                  >
                    {/* Top: Icon + Title + Stats + Seller */}
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-16 h-16 shrink-0 rounded-md bg-[#141024] border ${rankStyle.border} flex items-center justify-center`}
                      >
                        <MarketListingThumb listing={item} />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <h4 className="text-xs sm:text-sm font-black text-white leading-snug line-clamp-2">
                            {item.name}
                          </h4>
                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] border text-[9px] font-black shrink-0 ${rankStyle.badge}`}
                          >
                            {rankStyle.rank}
                          </span>
                        </div>

                        <div className="text-[11px] font-bold text-amber-200 truncate">
                          {item.statLine}
                        </div>

                        <div className="text-[10px] text-slate-300 flex items-center gap-1 truncate">
                          <Wallet className="w-3 h-3 text-purple-300 shrink-0" />
                          <span>ผู้ขาย: {item.sellerWallet}</span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom: Price + Buy / Cancel */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <div className="flex items-center gap-1.5 text-sm font-black text-[#FACC15] tabular-nums">
                        <PixelCoinIcon className="w-4 h-4 shrink-0" />
                        <span>{item.price.toLocaleString()} $SOUL</span>
                      </div>

                      {item.isMine ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            await onCancelListing?.(item.raw);
                            flashNotice(`ยกเลิกการขาย "${item.name}" แล้ว`);
                          }}
                          className="px-3 py-1.5 rounded-md bg-rose-900/90 hover:bg-rose-800 border border-rose-400 text-xs font-black text-white cursor-pointer transition"
                        >
                          ยกเลิกขาย
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmItem(item)}
                          className="px-3.5 py-1.5 rounded-md bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-amber-200 text-slate-950 text-xs font-black hover:brightness-110 cursor-pointer transition shadow"
                        >
                          ซื้อเลย (Buy)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Transaction Confirmation Modal */}
        {confirmItem && (
          <div
            className="absolute inset-0 z-30 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setConfirmItem(null)}
          >
            <div
              className="max-w-md w-full rounded-lg bg-[#141024] border-2 border-[#FACC15] p-4 space-y-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#FACC15]/40 pb-2">
                <div className="text-sm font-black text-[#FACC15] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>ยืนยันการทำธุรกรรม ($SOUL)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmItem(null)}
                  className="p-1 rounded bg-[#231D3B] text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 rounded-md bg-[#231D3B] border border-purple-400/40 p-3">
                <div className="w-14 h-14 rounded bg-[#141024] border border-[#FACC15]/60 flex items-center justify-center shrink-0">
                  <MarketListingThumb listing={confirmItem} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate">{confirmItem.name}</div>
                  <div className="text-xs text-amber-200">{confirmItem.statLine}</div>
                  <div className="text-[11px] text-slate-300">ผู้ขาย: {confirmItem.sellerWallet}</div>
                </div>
              </div>

              <div className="rounded-md bg-[#231D3B] border border-purple-400/30 p-3 space-y-1.5 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">ราคาสินค้า:</span>
                  <span className="font-black text-[#FACC15]">
                    {confirmItem.price.toLocaleString()} $SOUL
                  </span>
                </div>
                {confirmItem.category !== 'official' && (
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>ค่าธรรมเนียมตลาด (5% รวมในราคา):</span>
                    <span>{Math.max(1, Math.round(confirmItem.price * MARKET_FEE_RATE))} $SOUL</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-slate-300">ยอดคงเหลือหลังซื้อ:</span>
                  <span
                    className={`font-black ${
                      tokens >= confirmItem.price ? 'text-emerald-300' : 'text-rose-400'
                    }`}
                  >
                    {(tokens - confirmItem.price).toLocaleString()} $SOUL
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmItem(null)}
                  className="py-2 rounded-md bg-[#231D3B] border border-slate-500 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  disabled={busy || tokens < confirmItem.price}
                  onClick={handleConfirmPurchase}
                  className="py-2 rounded-md bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border border-amber-200 text-slate-950 text-xs font-black flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4" />
                  <span>{busy ? 'กำลังทำรายการ...' : 'ยืนยันซื้อเลย'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* List Item Modal (+ ลงขายไอเทมในตลาด NFT) */}
        {showListModal && (
          <div
            className="absolute inset-0 z-30 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
            onClick={() => setShowListModal(false)}
          >
            <div
              className="max-w-4xl w-full max-h-[88vh] rounded-xl bg-[#141024] border-2 border-[#FACC15] shadow-[0_0_36px_rgba(250,204,21,0.2)] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Modal Banner */}
              <div className="px-4 py-2.5 bg-gradient-to-r from-[#231D3B] via-[#342759] to-[#231D3B] border-b border-[#FACC15]/60 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[#FACC15]" />
                  <h4 className="text-sm sm:text-base font-black text-[#FACC15]">
                    ลงขายไอเทมในตลาด NFT (List Item)
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowListModal(false)}
                  aria-label="ปิดหน้าต่างลงขาย"
                  className="p-1.5 rounded bg-[#141024] border border-[#FACC15]/50 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Sub-bar */}
              <div className="px-4 py-2 bg-[#1a1430] border-b border-purple-500/25 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                <span className="font-bold text-slate-200">
                  เลือกไอเทมที่จะลงขาย (เฉพาะชิ้นที่ไม่ได้สวมใส่ &amp; ไม่ผูกมัด)
                </span>
                <span className="font-black text-[#FACC15] tabular-nums">
                  ยอดคงเหลือ: {tokens.toLocaleString()} $SOUL
                </span>
              </div>

              {/* Body: Left Grid + Right Pricing Panel */}
              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 md:grid-cols-[1.18fr_1fr] gap-3 sm:gap-4">
                {/* LEFT GRID: Selectable NFTs */}
                <div className="rounded-xl bg-[#231D3B] border border-[#FACC15]/40 p-3 flex flex-col gap-2.5 min-h-[280px]">
                  <div className="flex items-center justify-between gap-2 flex-wrap border-b border-white/10 pb-2">
                    <span className="text-xs font-black text-[#FACC15]">
                      คลังไอเทมที่ขายได้ (Selectable NFTs · {sellableItems.length})
                    </span>
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {LIST_FILTER_TABS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setListCategory(cat.id);
                          setSelectedSellKey('');
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-bold border cursor-pointer transition ${
                          listCategory === cat.id
                            ? 'bg-[#FACC15] text-[#141024] border-[#FACC15]'
                            : 'bg-[#141024] text-slate-300 border-purple-500/35 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* 3-Column Item Grid */}
                  <div className="flex-1 overflow-y-auto pr-1 max-h-[340px]">
                    {sellableItems.length === 0 ? (
                      <div className="h-44 rounded-lg bg-[#141024] border border-purple-500/25 flex flex-col items-center justify-center p-4 text-center text-xs text-slate-400 gap-1">
                        <Tag className="w-5 h-5 text-purple-400" />
                        <span>ไม่มีไอเทมที่ถอดออกแล้วและไม่ผูกมัดในหมวดนี้</span>
                        <span className="text-[10px] text-slate-500">
                          (ต้องถอดอุปกรณ์ออกก่อนลงขาย · ไม่รวมวัตถุดิบทั่วไป)
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {sellableItems.map((it) => {
                          const selected = activeSellItem?.key === it.key;
                          const rankStyle = getRankStyle(it.rarity);
                          return (
                            <button
                              key={it.key}
                              type="button"
                              onClick={() => {
                                setSelectedSellKey(it.key);
                                setSellPrice(it.suggestedPrice);
                              }}
                              className={`relative rounded-lg p-2 bg-[#141024] border-2 flex flex-col items-center text-center gap-1.5 cursor-pointer transition ${
                                selected
                                  ? 'border-[#FACC15] shadow-[0_0_14px_rgba(250,204,21,0.4)] bg-[#1f183a]'
                                  : `${rankStyle.border} opacity-90 hover:opacity-100`
                              }`}
                            >
                              <div className="relative w-14 h-14 rounded-md bg-[#231D3B] border border-white/10 flex items-center justify-center">
                                <MarketListingThumb
                                  listing={{
                                    itemType: it.thumbType,
                                    name: it.name,
                                    rank: it.rarity,
                                    payload: it.thumbData,
                                  }}
                                />
                                <span className="absolute -bottom-1 -right-1 px-1 py-0.5 rounded bg-[#141024] border border-[#FACC15]/70 text-[9px] font-black text-[#FACC15]">
                                  {it.badgeText}
                                </span>
                              </div>
                              <div className="w-full min-w-0">
                                <div className="text-[11px] font-black text-white truncate">
                                  {it.name}
                                </div>
                                <div className="text-[10px] font-bold text-amber-200">
                                  ระดับ {rankStyle.rank} ({rankStyle.rank}-Rank)
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT PANEL: Pricing, Details & Real-Time 5% Fee */}
                <div className="rounded-xl bg-[#231D3B] border border-[#FACC15]/45 p-3.5 flex flex-col justify-between gap-3">
                  <div className="space-y-3">
                    <div className="text-xs font-black text-[#FACC15] border-b border-white/10 pb-2">
                      ตั้งราคาขาย (Set Price &amp; Details)
                    </div>

                    {activeSellItem ? (
                      <div className="rounded-lg bg-[#141024] border border-purple-400/40 p-3 flex items-start gap-3">
                        <div className="w-16 h-16 rounded-lg bg-[#231D3B] border border-[#FACC15]/60 flex items-center justify-center shrink-0">
                          <MarketListingThumb
                            listing={{
                              itemType: activeSellItem.thumbType,
                              name: activeSellItem.name,
                              rank: activeSellItem.rarity,
                              payload: activeSellItem.thumbData,
                            }}
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-sm font-black text-white truncate">
                            {activeSellItem.name}
                          </div>
                          <div className="text-[11px] font-bold text-purple-300">
                            ระดับ {getRankStyle(activeSellItem.rarity).rank} • {activeSellItem.typeLabel} ·{' '}
                            <span className="text-[#FACC15]">{activeSellItem.levelLabel}</span>
                          </div>
                          <div className="space-y-0.5 pt-1 text-[11px] text-slate-200">
                            {activeSellItem.stats.map((st) => (
                              <div key={st}>{st}</div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg bg-[#141024] border border-slate-700 p-4 text-center text-xs text-slate-400">
                        กรุณาเลือกไอเทมทางซ้ายเพื่อตั้งราคาขาย
                      </div>
                    )}

                    {/* Price Input */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="list-price-input" className="font-bold text-slate-200">
                          ตั้งราคาขาย ($SOUL):
                        </label>
                        {activeSellItem && (
                          <button
                            type="button"
                            onClick={() => setSellPrice(activeSellItem.suggestedPrice)}
                            className="text-[10px] font-bold text-[#FACC15] hover:underline cursor-pointer"
                          >
                            ราคาแนะนำ ({activeSellItem.suggestedPrice} $SOUL)
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2 rounded-lg bg-[#141024] border-2 border-[#FACC15]/70 px-3 py-2">
                        <input
                          id="list-price-input"
                          type="number"
                          min={10}
                          max={99999}
                          value={sellPrice}
                          onChange={(e) => setSellPrice(Number(e.target.value))}
                          className="flex-1 bg-transparent text-base font-black text-white focus:outline-none tabular-nums"
                        />
                        <div className="flex items-center gap-1 text-xs font-black text-[#FACC15] shrink-0">
                          <PixelCoinIcon className="w-4 h-4" />
                          <span>$SOUL</span>
                        </div>
                      </div>
                    </div>

                    {/* Real-Time Fee Calculation Breakdown */}
                    <div className="rounded-lg bg-[#141024] border border-purple-400/35 p-3 space-y-1.5 text-xs tabular-nums">
                      <div className="flex items-center justify-between text-slate-300">
                        <span>ราคาตั้งขาย:</span>
                        <span className="font-bold text-white">{parsedPrice.toLocaleString()} $SOUL</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-300">
                        <span>ค่าธรรมเนียมตลาด (5% Burn):</span>
                        <span className="font-bold text-rose-400">-{marketFee.toLocaleString()} $SOUL</span>
                      </div>
                      <div className="flex items-center justify-between text-sm font-black text-emerald-400 border-t border-white/10 pt-2">
                        <span>ยอดสุทธิที่จะได้รับ (95%):</span>
                        <span>{netProceeds.toLocaleString()} $SOUL</span>
                      </div>
                    </div>
                  </div>

                  {/* Confirm Button */}
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={!activeSellItem || busy || parsedPrice < 10}
                      onClick={handleSubmitListItem}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#FACC15] to-[#ca8a04] border-2 border-amber-200 text-[#141024] shadow-[0_0_18px_rgba(250,204,21,0.3)] hover:brightness-110 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex flex-col items-center justify-center"
                    >
                      <span className="text-sm font-black">
                        {busy ? 'กำลังลงขาย...' : 'ยืนยันลงขาย (Confirm Listing)'}
                      </span>
                      <span className="text-[10px] font-bold opacity-85">
                        ค่าธรรมเนียมการลงขาย: ฟรี (เสียเฉพาะเมื่อขายออก)
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
