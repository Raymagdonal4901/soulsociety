import React, { useCallback, useEffect, useState } from 'react';
import { MainLobbyScreen } from './components/MainLobbyScreen';
import { CoreLoopHub } from './components/CoreLoopHub';
import { TacticalCombatArena } from './components/TacticalCombatArena';
import { BloodWarGacha } from './components/BloodWarGacha';
import { SeireiteiBuildingModal } from './components/SeireiteiBuildingModal';
import { SenkaimonModal } from './components/SenkaimonModal';
import { CodexModal } from './components/CodexModal';
import { REAPER_POOL } from './data/reapers';
import { CHARACTER_POOL } from './data/characters';
import { ARRANCAR_POOL } from './data/arrancars';
import { WEAPON_POOL, resolveWeaponDisplay } from './data/weapons';
import { MASK_POOL } from './data/masks';
import { rollUnifiedSummonBatch } from './data/rarityEffects';
import { INITIAL_RESOURCES } from './data/economySchema';
import { calculateTeamSynergy, computeEffectiveCombatPower } from './utils/gameEconomy';
import { initCombatSession } from './utils/turnBasedEngine';
import { useRealtimeMarket } from './hooks/useRealtimeMarket';
import { createDefaultKidoScrollInstance } from './utils/kidoScrolls';
import { KidoScrollInventoryModal } from './components/KidoScrollInventoryModal';

export default function App() {
  const [tokens, setTokens] = useState(1250);
  const [burnedTotalSoul, setBurnedTotalSoul] = useState(0);
  const [resources, setResources] = useState({ ...INITIAL_RESOURCES });
  const [showKidoModal, setShowKidoModal] = useState(false);

  const [kidoInventory] = useState(() => [
    createDefaultKidoScrollInstance('hado_31', 1),
    createDefaultKidoScrollInstance('bakudo_01', 1),
    createDefaultKidoScrollInstance('sealing_03', 1),
  ]);



  // เริ่มต้นใหม่ด้วยทีมยมทูตฝึกหัดระดับ C จำนวน 3 ตัวละคร (จัดทีม 3/5 เพื่อเปิดช่องให้สุ่มเพิ่มได้อีก)
  const [allUnits, setAllUnits] = useState(() => {
    const starterIds = [1, 8, 10]; // Asuka Jin (HADO), Suzukaze Rin (BAKUDO), Mizunose Ren (KAIDO)
    return starterIds
      .map((id) => REAPER_POOL.find((r) => r.id === id))
      .filter(Boolean)
      .map((r) => ({
        ...r,
        faction: 'reaper',
        templateId: r.id,
        instanceId: `u_reaper_${r.id}`,
        level: 1,
        exp: 0,
        equippedWeaponId: null,
        equippedMaskId: null,
        equippedWeapon: null,
        equippedMask: null,
        isStaked: false,
        injured: false,
        kidoLevel: 1,
        meridianLevel: 0,
      }));
  });

  const [weapons, setWeapons] = useState([
    { ...WEAPON_POOL[0], instanceId: 'w_1', level: 1, upgradeLv: 1, bonusAtk: 28, baseBonusAtk: 24, refinementPity: 0, rarity: 'Common', equippedTo: null },
    { ...WEAPON_POOL[0], instanceId: 'w_2', level: 0, upgradeLv: 0, bonusAtk: 24, baseBonusAtk: 24, refinementPity: 0, rarity: 'Common', equippedTo: null },
  ]);

  // เพิ่มครบทั้ง 50 หน้ากากเข้าไปในคลังเพื่อใช้เทสระบบสวมใส่หน้ากากประจำตัว (ยังไม่สวมให้ใครตอนเริ่มต้น)
  const [masks, setMasks] = useState(() =>
    MASK_POOL.map((m, idx) => ({
      ...m,
      instanceId: `m_init_${m.id || idx + 1}`,
      level: 1,
      maskLevel: 1,
      maskExp: 0,
      upgradeLv: 0,
      baseBonusAtk: m.bonusAtk || 18,
      jewels: [null, null, null],
      refinementPity: 0,
      durability: 100,
      equippedTo: null,
    }))
  );

  const [teamState, setTeamState] = useState(() => {
    const ids = allUnits.map((u) => u.instanceId);
    return {
      squadIds: ids,
      squadSlotIds: [null, ids[1] || null, ids[0] || null, ids[2] || null, null],
    };
  });
  const { squadIds, squadSlotIds } = teamState;

  const setSquadIds = useCallback((updater) => {
    setTeamState((prev) => {
      const nextIds = typeof updater === 'function' ? updater(prev.squadIds) : updater;
      const squadSet = new Set(nextIds);
      const nextSlots = prev.squadSlotIds.map((id) => (id && squadSet.has(id) ? id : null));
      const placed = new Set(nextSlots.filter(Boolean));
      const preferredOrder = [2, 1, 3, 0, 4];
      for (const id of nextIds) {
        if (placed.has(id)) continue;
        const emptyIdx = preferredOrder.find((slotIdx) => nextSlots[slotIdx] === null);
        if (emptyIdx !== undefined) {
          nextSlots[emptyIdx] = id;
          placed.add(id);
        }
      }
      return {
        squadIds: nextIds,
        squadSlotIds: nextSlots,
      };
    });
  }, []);

  const setSquadSlotIds = useCallback((updater) => {
    setTeamState((prev) => {
      const nextSlots = typeof updater === 'function' ? updater(prev.squadSlotIds) : updater;
      return {
        ...prev,
        squadSlotIds: nextSlots,
      };
    });
  }, []);
  const [currentView, setCurrentView] = useState('hub'); // 'hub', 'combat', 'gacha', 'patrol'
  
  // Patrol state
  const [patrolZoneStage, setPatrolZoneStage] = useState(1);
  const [patrolRunning, setPatrolRunning] = useState(false);
  const pendingPatrol = null;

  // Raid & Dungeon & Market & Guild states
  const [raidState, setRaidState] = useState({
    bossId: 'raid_27',
    playerDamage: 0,
    npcTotalDamage: 450,
    isDefeated: false,
    claimed: false,
  });

  const [guildState, setGuildState] = useState({
    divisionId: 'div_6',
    bossHp: 15000,
    maxHp: 15000,
    myContribution: 320,
    dividendClaimed: false,
  });

  const [activeBuildingId, setActiveBuildingId] = useState(null);
  const [combatInitialState, setCombatInitialState] = useState(null);
  const [lastSummonBatch, setLastSummonBatch] = useState(null);
  const [pityState, setPityState] = useState({ pitySS: 0, pityUR: 0 });
  const [senkaimonSession, setSenkaimonSession] = useState(null);
  const [codexInitialTab, setCodexInitialTab] = useState(null);
  const [marketToast, setMarketToast] = useState(null);

  const handleReceiveMarketPayout = useCallback((amount) => {
    if (!amount || amount <= 0) return;
    setTokens((prev) => prev + amount);
    setMarketToast(`ขายสินค้าบนตลาด P2P สำเร็จ! ได้รับเงินสุทธิ +${amount.toLocaleString()} $SOUL`);
  }, []);

  const handleSyncBurnedTotal = useCallback((total) => {
    if (typeof total === 'number') {
      setBurnedTotalSoul(total);
    }
  }, []);

  const market = useRealtimeMarket({
    onReceivePayout: handleReceiveMarketPayout,
    onSyncBurnedTotal: handleSyncBurnedTotal,
  });

  useEffect(() => {
    if (!marketToast) return undefined;
    const timer = setTimeout(() => setMarketToast(null), 5000);
    return () => clearTimeout(timer);
  }, [marketToast]);

  const restoreListingToInventory = useCallback((listing) => {
    if (!listing) return;
    const payload = listing.payload || {};
    if (listing.itemType === 'unit') {
      const unitPools = [...REAPER_POOL, ...CHARACTER_POOL, ...ARRANCAR_POOL];
      const tpl = unitPools.find((u) => Number(u.id) === Number(payload.templateId ?? payload.id)) || {};
      const unitObj = {
        ...tpl,
        ...payload,
        instanceId: `u_mkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        level: payload.level || 1,
        exp: payload.exp || 0,
        equippedWeaponId: null,
        equippedMaskId: null,
        equippedWeapon: null,
        equippedMask: null,
        isStaked: false,
        injured: false,
        kidoLevel: payload.kidoLevel || 1,
        meridianLevel: payload.meridianLevel || 0,
      };
      setAllUnits((prev) => [...prev, unitObj]);
    } else if (listing.itemType === 'weapon') {
      const tpl = WEAPON_POOL.find((w) => Number(w.id) === Number(payload.templateId ?? payload.id)) || WEAPON_POOL[0];
      const weaponObj = {
        ...tpl,
        ...payload,
        instanceId: `w_mkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        level: payload.level || 1,
        upgradeLv: payload.upgradeLv || 1,
        bonusAtk: payload.bonusAtk || tpl.bonusAtk || 25,
        rarity: payload.rarity || listing.rarity || tpl.rarity || 'Rare',
        equippedTo: null,
        isStaked: false,
      };
      setWeapons((prev) => [...prev, weaponObj]);
    } else if (listing.itemType === 'mask') {
      const tpl = MASK_POOL.find((m) => Number(m.id) === Number(payload.templateId ?? payload.id)) || MASK_POOL[0];
      const maskObj = {
        ...tpl,
        ...payload,
        instanceId: `m_mkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        durability: payload.durability ?? 100,
        maxDurability: payload.maxDurability ?? 100,
        rarity: payload.rarity || listing.rarity || tpl.rarity || 'B',
        equippedTo: null,
      };
      setMasks((prev) => [...prev, maskObj]);
    } else if (listing.itemType === 'resource') {
      const key = payload.resourceKey;
      const amt = Math.max(1, Number(listing.amount || payload.amount || 1));
      if (key) {
        setResources((prev) => ({ ...prev, [key]: (prev[key] || 0) + amt }));
      }
    }
  }, []);

  const removeInventoryItemAfterSell = useCallback((category, item, amount = 1) => {
    if (category === 'unit') {
      const unitId = item.instanceId || item.id;
      setAllUnits((prev) => prev.filter((u) => (u.instanceId || u.id) !== unitId));
      setSquadIds((prev) => prev.filter((id) => id !== unitId));
      setWeapons((prev) => prev.map((w) => (w.equippedTo === unitId ? { ...w, equippedTo: null } : w)));
      setMasks((prev) => prev.map((m) => (m.equippedTo === unitId ? { ...m, equippedTo: null } : m)));
    } else if (category === 'weapon') {
      const wId = item.instanceId || item.id;
      setWeapons((prev) => prev.filter((w) => (w.instanceId || w.id) !== wId));
      setAllUnits((prev) =>
        prev.map((u) =>
          u.equippedWeaponId === wId || u.equippedWeapon?.instanceId === wId
            ? { ...u, equippedWeaponId: null, equippedWeapon: null }
            : u
        )
      );
    } else if (category === 'mask') {
      const mId = item.instanceId || item.id;
      setMasks((prev) => prev.filter((m) => (m.instanceId || m.id) !== mId));
      setAllUnits((prev) =>
        prev.map((u) =>
          u.equippedMaskId === mId || u.equippedMask?.instanceId === mId
            ? { ...u, equippedMaskId: null, equippedMask: null }
            : u
        )
      );
    } else if (category === 'resource') {
      const qty = Math.max(1, Number(amount) || 1);
      setResources((prev) => ({
        ...prev,
        [item.key]: Math.max(0, (prev[item.key] || 0) - qty),
      }));
    }
  }, [setSquadIds]);

  const buildMarketMetadata = useCallback((category, item, amount = 1) => {
    if (category === 'unit') {
      return {
        itemType: 'unit',
        itemName: `${item.name} Lv.${item.level || 1}`,
        subtitle: `${item.squad || 'นักรบเซเรเทย์'} · ATK ${item.baseAtk || 25} · SPD ${item.speed || 100}`,
        rarity: item.rarity || 'C',
        image: item.image || '',
        payload: {
          ...item,
          templateId: item.templateId ?? item.id,
          equippedWeaponId: null,
          equippedMaskId: null,
          equippedWeapon: null,
          equippedMask: null,
          isStaked: false,
        },
      };
    }
    if (category === 'weapon') {
      const disp = resolveWeaponDisplay(item);
      return {
        itemType: 'weapon',
        itemName: `${disp.name} +${item.upgradeLv || 1}`,
        subtitle: `${getElementMeta(item.element).label} · +${item.bonusAtk || 20} ATK`,
        rarity: item.rarity || 'Common',
        image: disp.image || item.image || '',
        payload: {
          ...item,
          templateId: item.templateId ?? item.id,
          equippedTo: null,
          isStaked: false,
        },
      };
    }
    if (category === 'mask') {
      return {
        itemType: 'mask',
        itemName: item.name,
        subtitle: `ของ: ${item.ownerName || 'ยมทูต'} · ทนทาน ${item.durability ?? 100}/100`,
        rarity: item.rarity || 'B',
        image: item.image || '',
        payload: {
          ...item,
          templateId: item.templateId ?? item.id,
          equippedTo: null,
        },
      };
    }
    const qty = Math.max(1, Number(amount) || 1);
    return {
      itemType: 'resource',
      itemName: `${item.name} x${qty}`,
      subtitle: item.subtitle || 'วัตถุดิบเสริมแกร่ง',
      rarity: item.rarity || 'B',
      image: `resource:${item.key}`,
      amount: qty,
      payload: {
        resourceKey: item.key,
        amount: qty,
        label: item.name,
      },
    };
  }, []);

  const handleMarketBuy = useCallback(
    async (listing) => {
      if (!listing) return { ok: false, error: 'ไม่พบข้อมูลสินค้า' };
      if (tokens < listing.price) {
        return { ok: false, error: `ต้องการ ${listing.price} $SOUL` };
      }
      const res = await market.buyItem(listing.id);
      setTokens((prev) => Math.max(0, prev - listing.price));
      restoreListingToInventory(res.listing || listing);
      return res;
    },
    [market, restoreListingToInventory, tokens]
  );

  const handleMarketList = useCallback(
    async ({ category, item, amount, price }) => {
      if (category === 'unit' && allUnits.length <= 1) {
        return { ok: false, error: 'ต้องมีตัวละครอย่างน้อย 1 ตัวไว้ในทีม' };
      }
      if (category === 'resource' && (resources[item.key] || 0) < amount) {
        return { ok: false, error: 'จำนวนวัตถุดิบในคลังไม่เพียงพอ' };
      }
      const meta = buildMarketMetadata(category, item, amount);
      const res = await market.listItem({ ...meta, price });
      removeInventoryItemAfterSell(category, item, amount);
      return res;
    },
    [allUnits.length, buildMarketMetadata, market, removeInventoryItemAfterSell, resources]
  );

  const handleMarketCancel = useCallback(
    async (listing) => {
      const res = await market.cancelListing(listing.id);
      restoreListingToInventory(res.listing || listing);
      return res;
    },
    [market, restoreListingToInventory]
  );

  const handleMarketUpdatePrice = useCallback(
    async (listingId, price) => market.updateListingPrice(listingId, price),
    [market]
  );

  const handleMarketInstantSell = useCallback(
    async ({ category, item, amount, grossPrice }) => {
      if (category === 'unit' && allUnits.length <= 1) {
        return { ok: false, error: 'ต้องมีตัวละครอย่างน้อย 1 ตัวไว้ในทีม' };
      }
      if (category === 'resource' && (resources[item.key] || 0) < amount) {
        return { ok: false, error: 'จำนวนวัตถุดิบในคลังไม่เพียงพอ' };
      }
      const meta = buildMarketMetadata(category, item, amount);
      const res = await market.instantSellItem({
        itemType: meta.itemType,
        itemName: meta.itemName,
        rarity: meta.rarity,
        price: grossPrice,
      });
      removeInventoryItemAfterSell(category, item, amount);
      setTokens((prev) => prev + (res.sellerNet || 0));
      return res;
    },
    [allUnits.length, buildMarketMetadata, market, removeInventoryItemAfterSell, resources]
  );

  const getTotalPower = (unit) => {
    return computeEffectiveCombatPower(
      unit,
      (u) => {
        const maskBonus =
          u.equippedMask && (u.equippedMask.durability ?? 100) > 0
            ? u.equippedMask.bonusAtk || 0
            : 0;
        return (u.baseAtk || 25) + (u.equippedWeapon?.bonusAtk || 0) + maskBonus;
      }
    );
  };

  const handleToggleSquadMember = (instanceId) => {
    if (squadIds.includes(instanceId)) {
      if (squadIds.length <= 1) return; // Keep at least 1
      setSquadIds(squadIds.filter(id => id !== instanceId));
    } else {
      if (squadIds.length >= 5) return; // Max 5
      setSquadIds([...squadIds, instanceId]);
    }
  };

  const applyCombatLootToInventory = (loot) => {
    if (!loot) return;
    if ((loot.soul || 0) > 0) {
      setTokens((t) => t + loot.soul);
    }
    const extraResourceKeys = [
      'soulShard',
      'windSpiritPowder',
      'hollowWhiteShard',
      'tatteredScripture',
      'reishiOre',
      'highReishiOre',
      'highWindPowder',
      'hollowCore',
      'swordFragment',
      'soulInk',
      'highSoulInk',
      'bossSoulCore',
      'kingSoulCore',
      'hellTicket',
      'protectionScroll',
    ];
    if (extraResourceKeys.some((key) => (loot[key] || 0) > 0)) {
      setResources((r) => {
        const next = { ...r };
        for (const key of extraResourceKeys) {
          if ((loot[key] || 0) > 0) {
            next[key] = (next[key] || 0) + loot[key];
          }
        }
        return next;
      });
    }
    if (loot.weapons?.length > 0) {
      setWeapons((prev) => [...prev, ...loot.weapons]);
    }
    if (loot.masks?.length > 0) {
      setMasks((prev) => [...prev, ...loot.masks]);
    }
    if ((loot.exp || 0) > 0) {
      const squadSet = new Set(squadIds);
      setAllUnits((prev) =>
        prev.map((u) => {
          if (!squadSet.has(u.instanceId)) return u;
          const totalExp = (u.exp || 0) + loot.exp;
          const lvGain = Math.floor(totalExp / 100);
          return {
            ...u,
            level: (u.level || 1) + lvGain,
            exp: totalExp % 100,
          };
        })
      );
    }
  };

  const handleStartTurnBasedCombat = (zoneOrType = 1, maybeStage = null, subStage = 1) => {
    setActiveBuildingId(null);
    const activeSquadUnits = allUnits.filter(u => squadIds.includes(u.instanceId) && !u.isStaked);
    const selectedAllies = activeSquadUnits.length > 0 ? activeSquadUnits : allUnits.slice(0, 5);

    const isTypeCall = typeof zoneOrType === 'string';
    const encounterType = isTypeCall ? zoneOrType : 'zone';
    const zoneStage = isTypeCall ? (Number(maybeStage) || patrolZoneStage || 1) : (Number(zoneOrType) || 1);

    const combatState = initCombatSession({
      teamUnits: selectedAllies,
      encounterType,
      zoneStage,
      subStage,
      getTotalPower,
      synergy: calculateTeamSynergy(selectedAllies),
    });

    setCombatInitialState(combatState);
    setCurrentView('combat');
  };

  const handleSummon = (countOrType, maybeCount) => {
    const count = typeof countOrType === 'number' ? countOrType : (Number(maybeCount) || 1);
    const cost = count * 40;
    if (tokens < cost) {
      return;
    }
    setTokens((prev) => prev - cost);

    const pools = [...REAPER_POOL, ...CHARACTER_POOL, ...ARRANCAR_POOL];
    const { units: newUnits, nextPityState } = rollUnifiedSummonBatch(count, pityState, pools);

    setPityState(nextPityState);
    setAllUnits((prev) => [...prev, ...newUnits]);
    setLastSummonBatch({ units: newUnits });
    setSenkaimonSession({
      id: `senkai_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      units: newUnits,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      {/* Top Header Bar for non-hub views */}
      {currentView !== 'hub' && (
        <header className="pixel-frame-dark px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 pixel-slot-active flex items-center justify-center shrink-0">
              <span className="text-amber-300 font-bold text-lg">卍</span>
            </div>
            <div>
              <h1 className="font-bold text-sm sm:text-base text-amber-200 tracking-wide">
                BLEACH: SOUL REAPER &amp; ARRANCAR
              </h1>
              <p className="text-xs text-slate-300">ระบบต่อสู้เทิร์นเบส 2.5D และวิถีมาร</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="pixel-slot px-3 py-1.5 flex items-center gap-2 text-xs font-bold text-amber-300">
              <span>{tokens.toLocaleString()} $SOUL</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setCurrentView('hub')}
                className="pixel-btn px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
              >
                หน้าหลักล็อบบี้
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('patrol')}
                className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  currentView === 'patrol' ? 'pixel-btn-gold' : 'pixel-btn text-slate-200'
                }`}
              >
                ศูนย์ลาดตระเวน
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('gacha')}
                className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  currentView === 'gacha' ? 'pixel-btn-crimson' : 'pixel-btn text-slate-200'
                }`}
              >
                ประตูนรก / อัญเชิญ
              </button>
              <button
                type="button"
                onClick={() => setActiveBuildingId(1)}
                className="pixel-btn-gold px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                13 หน่วยพิทักษ์
              </button>
              <button
                type="button"
                onClick={() => setCodexInitialTab('all')}
                className="pixel-btn px-3 py-1.5 text-xs font-bold text-amber-200 cursor-pointer whitespace-nowrap"
              >
                สารานุกรม
              </button>
              <button
                type="button"
                onClick={() => handleStartTurnBasedCombat(1)}
                className="pixel-btn-crimson px-3.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                เข้าสู่ฉากต่อสู้
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Body */}
      <main className="flex-1 flex flex-col">
        {currentView === 'hub' && (
          <MainLobbyScreen
            tokens={tokens}
            setTokens={setTokens}
            resources={resources}
            setResources={setResources}
            allUnits={allUnits}
            setAllUnits={setAllUnits}
            weapons={weapons}
            setWeapons={setWeapons}
            masks={masks}
            setMasks={setMasks}
            squadIds={squadIds}
            setSquadIds={setSquadIds}
            squadSlotIds={squadSlotIds}
            setSquadSlotIds={setSquadSlotIds}
            kidoInventory={kidoInventory}
            onOpenKidoModal={() => setShowKidoModal(true)}
            onOpenDivisionModal={(divId) => setActiveBuildingId(divId)}
            onStartTurnBasedCombat={handleStartTurnBasedCombat}
            onOpenCodex={(tab = 'all') => setCodexInitialTab(tab)}
          />
        )}

        {currentView === 'patrol' && (
          <CoreLoopHub
            activeSection="patrol"
            onSelectSection={() => {}}
            tokens={tokens}
            burnedTotalSoul={burnedTotalSoul}
            resources={resources}
            allUnits={allUnits}
            weapons={weapons}
            masks={masks}
            getTotalPower={getTotalPower}
            squadIds={squadIds}
            onToggleSquadMember={handleToggleSquadMember}
            patrolZoneStage={patrolZoneStage}
            onSelectPatrolZone={setPatrolZoneStage}
            patrolRunning={patrolRunning}
            onTogglePatrolRunning={() => setPatrolRunning(!patrolRunning)}
            pendingPatrol={pendingPatrol}
            onClaimPatrol={() => {}}
            raidState={raidState}
            onSelectRaidBoss={() => {}}
            onAttackRaidBoss={() => {}}
            onClaimRaidRewards={() => {}}
            onRunHighRiskDungeon={() => {}}
            market={market}
            onBuyMarketListing={handleMarketBuy}
            onListMarketItem={handleMarketList}
            onCancelMarketListing={handleMarketCancel}
            onUpdateMarketPrice={handleMarketUpdatePrice}
            onInstantSellMarketItem={handleMarketInstantSell}
            guildState={guildState}
            onSelectDivision={() => {}}
            onAttackGuildBoss={() => {}}
            onClaimGuildDividend={() => {}}
            onOpenBuilding={(bId) => {
              setActiveBuildingId(bId);
            }}
            onStartTurnBasedCombat={handleStartTurnBasedCombat}
          />
        )}

        {currentView === 'combat' && combatInitialState && (
          <TacticalCombatArena
            key={combatInitialState.sessionId || combatInitialState.zoneStage || 1}
            initialState={combatInitialState}
            onExitWithoutClaim={() => setCurrentView('hub')}
            onAdvanceNextStage={(clearedCombat, options = {}) => {
              const clearedStage = clearedCombat?.zoneStage || 1;
              const clearedSub = clearedCombat?.subStage || 1;
              const hasBoss = Boolean(
                (clearedCombat?.enemies || []).some((e) => e.isBoss) || clearedCombat?.enemy?.isBoss
              );
              const isSubStageContinuing =
                clearedStage >= 1 &&
                clearedStage <= 3 &&
                clearedSub < 10 &&
                !hasBoss &&
                !options?.claimBeforeAdvance;

              if (options?.claimBeforeAdvance) {
                applyCombatLootToInventory(clearedCombat?.totalLoot);
              }

              const nextStage = isSubStageContinuing ? clearedStage : clearedStage + 1;
              const nextSubStage = isSubStageContinuing ? clearedSub + 1 : 1;
              const usedZone1Ids = isSubStageContinuing ? (clearedCombat?.usedZone1Ids || []) : [];
              const carriedLoot = isSubStageContinuing ? clearedCombat?.totalLoot : null;

              const activeSquadUnits = allUnits.filter(u => squadIds.includes(u.instanceId) && !u.isStaked);
              const selectedAllies = activeSquadUnits.length > 0 ? activeSquadUnits : allUnits.slice(0, 5);
              const nextCombatState = initCombatSession({
                teamUnits: selectedAllies,
                encounterType: clearedCombat?.encounterType || 'zone',
                zoneStage: nextStage,
                subStage: nextSubStage,
                usedZone1Ids,
                carriedLoot,
                speedMult: clearedCombat?.speedMult || 1,
                getTotalPower,
                synergy: calculateTeamSynergy(selectedAllies),
              });
              setCombatInitialState(nextCombatState);
            }}
            onCompleteCombat={(finalCombat) => {
              if (!finalCombat?.isDemo && finalCombat?.totalLoot) {
                applyCombatLootToInventory(finalCombat.totalLoot);
              }
              setCurrentView('hub');
            }}
            onRestartDemo={(endedCombat) => {
              if (!endedCombat?.isDemo && endedCombat?.totalLoot) {
                applyCombatLootToInventory(endedCombat.totalLoot);
              }
              handleStartTurnBasedCombat(
                combatInitialState.encounterType || 'zone',
                combatInitialState.zoneStage || 1,
                combatInitialState.subStage || 1
              );
            }}
          />
        )}

        {currentView === 'gacha' && (
          <div className="flex-1 p-6 flex flex-col items-center justify-center">
            <div className="w-full max-w-4xl pixel-frame p-6 relative">
              <button
                type="button"
                onClick={() => setCurrentView('hub')}
                className="pixel-btn absolute top-4 right-4 text-slate-300 hover:text-white text-xs font-bold px-3 py-1.5 cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
              <BloodWarGacha
                tokens={tokens}
                reaperCount={allUnits.filter(u => u.rarity === 'B' || u.rarity === 'C').length}
                captainCount={allUnits.filter(u => u.rarity === 'A' || u.rarity === 'S' || u.rarity === 'SS').length}
                arrancarCount={allUnits.filter(u => u.faction === 'arrancar').length}
                pityState={pityState}
                onSummon={handleSummon}
                lastSummonBatch={lastSummonBatch}
                onOpenCodex={(tab) => setCodexInitialTab(tab || 'captain')}
              />
            </div>
          </div>
        )}

      </main>

      {/* Pop-up Modal 13 หน่วยพิทักษ์เซเรเทย์ */}
      {activeBuildingId !== null && (
        <SeireiteiBuildingModal
          key={typeof activeBuildingId === 'number' ? activeBuildingId : 1}
          initialDivisionId={typeof activeBuildingId === 'number' ? activeBuildingId : 1}
          onClose={() => setActiveBuildingId(null)}
          tokens={tokens}
          setTokens={setTokens}
          burnedTotalSoul={burnedTotalSoul}
          setBurnedTotalSoul={setBurnedTotalSoul}
          resources={resources}
          setResources={setResources}
          allUnits={allUnits}
          setAllUnits={setAllUnits}
          weapons={weapons}
          setWeapons={setWeapons}
          masks={masks}
          setMasks={setMasks}
          squadIds={squadIds}
          kidoInventory={kidoInventory}
          onOpenKidoModal={() => setShowKidoModal(true)}
          patrolZoneStage={patrolZoneStage}
          setPatrolZoneStage={setPatrolZoneStage}
          patrolRunning={patrolRunning}
          setPatrolRunning={setPatrolRunning}
          raidState={raidState}
          setRaidState={setRaidState}
          guildState={guildState}
          setGuildState={setGuildState}
          market={market}
          onMarketBuy={handleMarketBuy}
          onMarketList={handleMarketList}
          onMarketCancel={handleMarketCancel}
          onMarketUpdatePrice={handleMarketUpdatePrice}
          onMarketInstantSell={handleMarketInstantSell}
          onStartTurnBasedCombat={handleStartTurnBasedCombat}
          pityState={pityState}
          setPityState={setPityState}
          onOpenCodex={(tab = 'all') => setCodexInitialTab(tab)}
        />
      )}

      {showKidoModal && (
        <KidoScrollInventoryModal
          isOpen={showKidoModal}
          onClose={() => setShowKidoModal(false)}
          units={allUnits}
          kidoInventory={kidoInventory}
          tokens={tokens}
          resources={resources}
          onEquipScroll={handleEquipKidoScroll}
          onUnequipScroll={handleUnequipKidoScroll}
          onUpgradeScroll={handleUpgradeKidoScroll}
        />
      )}

      {codexInitialTab !== null && (
        <CodexModal
          key={codexInitialTab}
          initialCategory={codexInitialTab}
          allUnits={allUnits}
          weapons={weapons}
          masks={masks}
          onClose={() => setCodexInitialTab(null)}
        />
      )}

      {senkaimonSession && (
        <SenkaimonModal
          key={senkaimonSession.id}
          session={senkaimonSession}
          onClose={() => setSenkaimonSession(null)}
        />
      )}

      {marketToast && (
        <div className="fixed bottom-4 right-4 z-[60] pixel-frame px-4 py-2.5 text-xs sm:text-sm font-black text-emerald-300 flex items-center gap-3">
          <span>{marketToast}</span>
          <button
            type="button"
            onClick={() => setMarketToast(null)}
            className="text-slate-300 hover:text-white cursor-pointer text-xs"
          >
            ปิด
          </button>
        </div>
      )}
    </div>
  );
}
