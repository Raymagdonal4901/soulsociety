import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { ARRANCAR_WEAPON_POOL, REAPER_WEAPON_POOL, WEAPON_POOL, canUnitEquipWeapon, resolveWeaponDisplay } from './data/weapons';
import { MASK_POOL } from './data/masks';
import { rollUnifiedSummonBatch } from './data/rarityEffects';
import { INITIAL_RESOURCES } from './data/economySchema';
import { calculateTeamSynergy, computeEffectiveCombatPower } from './utils/gameEconomy';
import { initCombatSession } from './utils/turnBasedEngine';
import {
  MAX_TEAM_COST,
  calculateTeamCost,
  createShowcaseRelaySession,
} from './utils/relayBattleEngine';
import { useRealtimeMarket } from './hooks/useRealtimeMarket';
import { createDefaultKidoScrollInstance, getScrollUpgradeCost } from './utils/kidoScrolls';
import { KidoScrollInventoryModal } from './components/KidoScrollInventoryModal';
import { InventoryBagModal } from './components/InventoryBagModal';
import { NftMarketplaceModal } from './components/NftMarketplaceModal';
import { SeireiteiArenaModal } from './components/SeireiteiArenaModal';
import { SquadWarModal } from './components/SquadWarModal';
import { SpriteCombatSandboxModal } from './components/SpriteCombatSandboxModal';
import {
  INITIAL_SEASON_POOL,
  buildInitialBattleLogs,
  buildInitialSquadSeats,
} from './utils/seireiteiArena';
import { buildInitialSquadWarState } from './utils/squadWar';
import { getOrCreateEnergyPlayerId, getEnergyRarities, postEnergyRequest } from './utils/energy';
import {
  ENERGY_CONFIG,
  calculateDefeatEnergyRefund,
  getDailyKeyUtcPlus7,
  getNextDailyResetUtcPlus7,
  getRefillCostSoul,
  getStageEnergyCost,
  resolveNftEnergyTier,
  syncUserEnergyState,
} from './gameConfig';

export default function App() {
  const [tokens, setTokens] = useState(1250);
  const [burnedTotalSoul, setBurnedTotalSoul] = useState(0);
  const [resources, setResources] = useState({ ...INITIAL_RESOURCES });
  const [showKidoModal, setShowKidoModal] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [showMarketplaceModal, setShowMarketplaceModal] = useState(false);
  const [showArenaModal, setShowArenaModal] = useState(false);
  const [showSquadModal, setShowSquadModal] = useState(false);
  const [showSpriteCombatSandbox, setShowSpriteCombatSandbox] = useState(false);
  const [arenaPlayer, setArenaPlayer] = useState(() => ({
    playerId: 'player_main',
    name: 'หัวหน้าหน่วย (คุณ)',
    elo: 2340,
    freeTicketsUsed: 1,
    paidEntriesToday: 0,
    soulBalance: 1250,
    squadSeat: null,
  }));
  const [seasonPool, setSeasonPool] = useState(() => ({ ...INITIAL_SEASON_POOL }));
  const [squadSeats, setSquadSeats] = useState(() => buildInitialSquadSeats());
  const [battleLogs, setBattleLogs] = useState(() => buildInitialBattleLogs(2340));
  const [squadWarState, setSquadWarState] = useState(() => buildInitialSquadWarState());
  const [walletConnected, setWalletConnected] = useState(true);
  const [walletAddress] = useState('0x7A4C8E21D9B03F9F2B');
  const [energyPlayerId] = useState(() => getOrCreateEnergyPlayerId());
  const [energyError, setEnergyError] = useState(null);
  const [energyActionLoading, setEnergyActionLoading] = useState(false);
  const activeEnergyBattleRef = useRef(null);
  const settledCombatSessionsRef = useRef(new Set());
  const [zoneStars, setZoneStars] = useState(() => {
    try {
      const raw = localStorage.getItem('soul_reaper_zone_stars');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [zoneSubProgress, setZoneSubProgress] = useState(() => {
    try {
      const raw = localStorage.getItem('soul_reaper_zone_sub_progress');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [kidoInventory, setKidoInventory] = useState(() => [
    createDefaultKidoScrollInstance('hado_31', 1),
    createDefaultKidoScrollInstance('bakudo_01', 1),
    createDefaultKidoScrollInstance('sealing_03', 1),
  ]);



  // เริ่มต้นด้วยทีมยมทูตฝึกหัดระดับ C จำนวน 3 ตัว + หัวหน้าหน่วยครบทั้ง 15 ตัวเพื่อทดสอบระบบต่อสู้
  const [allUnits, setAllUnits] = useState(() => {
    const starterIds = [1, 8, 10]; // Asuka Jin (HADO), Suzukaze Rin (BAKUDO), Mizunose Ren (KAIDO)
    const starterReapers = starterIds
      .map((id) => REAPER_POOL.find((r) => r.id === id))
      .filter(Boolean)
      .map((r) => {
        const rawMask = MASK_POOL.find(
          (m) => m.ownerFaction !== 'captain' && Number(m.ownerId) === Number(r.id)
        );
        return {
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
          hasHollowMask: Boolean(rawMask),
          isStaked: false,
          injured: false,
          kidoLevel: 1,
          meridianLevel: 0,
        };
      });

    const allCaptains = CHARACTER_POOL.map((c) => {
      const rawCapMask = MASK_POOL.find(
        (m) => m.ownerFaction === 'captain' && Number(m.ownerId) === Number(c.id)
      );
      return {
        ...c,
        faction: 'captain',
        templateId: c.id,
        instanceId: `u_captain_${c.id}`,
        level: 1,
        exp: 0,
        equippedWeaponId: null,
        equippedMaskId: null,
        equippedWeapon: null,
        equippedMask: null,
        hasHollowMask: Boolean(rawCapMask) || true,
        isStaked: false,
        injured: false,
        kidoLevel: 1,
        meridianLevel: 0,
      };
    });

    return [...allCaptains, ...starterReapers];
  });

  const [energyState, setEnergyState] = useState(() => {
    const now = Date.now();
    const tier = resolveNftEnergyTier(allUnits.map((u) => u.rarity || 'C'));
    const maxEnergy = ENERGY_CONFIG.tiers[tier].maxEnergy;
    return {
      energy: maxEnergy,
      maxEnergy,
      tier,
      regenIntervalMs: ENERGY_CONFIG.tiers[tier].regenIntervalMs,
      lastRegenAt: now,
      nextRegenAt: null,
      serverNow: now,
      receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
      dailyKey: getDailyKeyUtcPlus7(now),
      refillsUsed: 0,
      nextRefillCost: 30,
      dailyResetAt: getNextDailyResetUtcPlus7(now),
      dailyBossBountyClaimed: false,
      dailyBossBountyAvailable: false,
      highestClearedZone: 0,
    };
  });

  // เพิ่มอาวุธประจำตัวทั้งหมด (50 ดาบยมทูต + 15 ดาบหัวหน้าหน่วย + 50 อาวุธอารันคาร์) และหน้ากากทั้งหมด (65 ชิ้น) เพื่อเทสระบบต่อสู้
  const [weapons, setWeapons] = useState(() =>
    [...REAPER_WEAPON_POOL, ...WEAPON_POOL, ...ARRANCAR_WEAPON_POOL].map((w, idx) => ({
      ...w,
      instanceId: `w_init_${w.id || idx + 1}`,
      level: 1,
      upgradeLv: 1,
      bonusAtk: w.bonusAtk || 24,
      baseBonusAtk: w.bonusAtk || 24,
      refinementPity: 0,
      rarity: w.rarity || 'Common',
      equippedTo: null,
    }))
  );

  // เพิ่มครบทั้ง 50 หน้ากากยมทูต + 15 หน้ากากหัวหน้าหน่วยเข้าไปในคลังเพื่อใช้เทสระบบสวมใส่หน้ากากประจำตัว (ยังไม่สวมให้ใครตอนเริ่มต้น)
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
      maxDurability: 100,
      equippedTo: null,
    }))
  );

  const [teamState, setTeamState] = useState(() => {
    const captainIds = allUnits
      .filter((u) => u.faction === 'captain')
      .map((u) => u.instanceId);
    // ตั้งหัวหน้าหน่วยระดับ A ตัวที่ 2 (u_captain_2) เป็นตัวยืนหลักหน้า Lobby และตัวแรกลงสนาม
    const cap2 = captainIds.find((id) => id === 'u_captain_2');
    const restCaptains = captainIds.filter((id) => id !== 'u_captain_2');
    const orderedIds = cap2 ? [cap2, ...restCaptains] : captainIds;
    const starterSquad = (orderedIds.length >= 3 ? orderedIds : allUnits.map((u) => u.instanceId)).slice(0, 3);
    return {
      squadIds: starterSquad,
      squadSlotIds: [null, starterSquad[1] || null, starterSquad[0] || null, starterSquad[2] || null, null],
      battleLineupIds: starterSquad,
    };
  });
  const { squadIds, squadSlotIds, battleLineupIds } = teamState;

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
      const cleanNextIds = Array.from(new Set((nextIds || []).filter(Boolean))).slice(0, 5);
      const prevLineup = (prev.battleLineupIds || []).filter((id) => squadSet.has(id));
      const lineupMatchesMembers =
        cleanNextIds.length === prevLineup.length &&
        cleanNextIds.every((id) => prevLineup.includes(id));
      const nextLineup = lineupMatchesMembers
        ? cleanNextIds
        : [
            ...prevLineup,
            ...cleanNextIds.filter((id) => !new Set(prevLineup).has(id)),
          ].slice(0, 5);
      return {
        squadIds: cleanNextIds,
        squadSlotIds: nextSlots,
        battleLineupIds: nextLineup,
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

  const setBattleLineupIds = useCallback((updater) => {
    setTeamState((prev) => {
      const rawNext = typeof updater === 'function' ? updater(prev.battleLineupIds || prev.squadIds) : updater;
      const cleanLineup = Array.from(new Set((rawNext || []).filter(Boolean))).slice(0, 5);
      const lineupSet = new Set(cleanLineup);
      const nextSlots = [...prev.squadSlotIds].map((id) => (id && lineupSet.has(id) ? id : null));
      const placed = new Set(nextSlots.filter(Boolean));
      const preferredOrder = [2, 1, 3, 0, 4];
      for (const id of cleanLineup) {
        if (placed.has(id)) continue;
        const emptyIdx = preferredOrder.find((slotIdx) => nextSlots[slotIdx] === null);
        if (emptyIdx !== undefined) {
          nextSlots[emptyIdx] = id;
          placed.add(id);
        }
      }
      return {
        squadIds: cleanLineup,
        squadSlotIds: nextSlots,
        battleLineupIds: cleanLineup,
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
      const tpl =
        [...REAPER_WEAPON_POOL, ...WEAPON_POOL, ...ARRANCAR_WEAPON_POOL].find(
          (w) => Number(w.id) === Number(payload.templateId ?? payload.id)
        ) || WEAPON_POOL[0];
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
    } else if (listing.itemType === 'kidoScroll') {
      const tplId = payload.templateId || 'hado_31';
      const baseScroll = createDefaultKidoScrollInstance(tplId, payload.level || 1);
      const scrollObj = {
        ...baseScroll,
        ...payload,
        instanceId: `k_mkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      };
      setKidoInventory((prev) => [...prev, scrollObj]);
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
    } else if (category === 'kidoScroll') {
      const sId = item.instanceId || item.id || item.templateId;
      setKidoInventory((prev) =>
        prev.filter((s) => String(s.instanceId || s.id || s.templateId) !== String(sId))
      );
    } else if (category === 'resource') {
      if (category === 'kidoScroll') {
      return {
        itemType: 'kidoScroll',
        itemName: `${item.name} Lv.${item.level || 1}`,
        subtitle: `สาย ${item.category || 'HADO'} · คัมภีร์วิถีมาร Lv.${item.level || 1}`,
        rarity: item.rarity || 'B',
        image: 'kido_scroll',
        payload: {
          ...item,
          templateId: item.templateId || 'hado_31',
        },
      };
    }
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
    if (category === 'kidoScroll') {
      return {
        itemType: 'kidoScroll',
        itemName: `${item.name} Lv.${item.level || 1}`,
        subtitle: `สาย ${item.category || 'HADO'} · คัมภีร์วิถีมาร Lv.${item.level || 1}`,
        rarity: item.rarity || 'B',
        image: 'kido_scroll',
        payload: {
          ...item,
          templateId: item.templateId || 'hado_31',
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

  useEffect(() => {
    let cancelled = false;
    const rarities = getEnergyRarities(allUnits);
    postEnergyRequest('/api/energy/state', {
      playerId: energyPlayerId,
      unitRarities: rarities,
    })
      .then((res) => {
        if (cancelled || !res?.state) return;
        setEnergyState({
          ...res.state,
          receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
        });
        setEnergyError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setEnergyState((prev) => {
          const synced = syncUserEnergyState(
            {
              tier: prev.tier,
              currentEnergy: prev.energy,
              maxEnergy: prev.maxEnergy,
              regenIntervalMs: prev.regenIntervalMs,
              lastRegenAt: prev.lastRegenAt,
              nextRegenAt: prev.nextRegenAt,
              dailyKey: prev.dailyKey || getDailyKeyUtcPlus7(Date.now()),
              refillsUsed: prev.refillsUsed || 0,
              dailyMaxRefills: ENERGY_CONFIG.dailyMaxRefills,
              nextRefillCostSoul: prev.nextRefillCost ?? 30,
              dailyResetAt: prev.dailyResetAt || getNextDailyResetUtcPlus7(Date.now()),
              dailyBossBountyClaimed: Boolean(prev.dailyBossBountyClaimed),
              highestClearedZone: prev.highestClearedZone || 0,
            },
            rarities,
            Date.now()
          );
          return {
            ...prev,
            energy: synced.currentEnergy,
            maxEnergy: synced.maxEnergy,
            tier: synced.tier,
            regenIntervalMs: synced.regenIntervalMs,
            lastRegenAt: synced.lastRegenAt,
            nextRegenAt: synced.nextRegenAt,
            serverNow: Date.now(),
            receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
            refillsUsed: synced.refillsUsed,
            nextRefillCost: synced.nextRefillCostSoul,
            dailyResetAt: synced.dailyResetAt,
          };
        });
      });
    return () => {
      cancelled = true;
    };
  }, [allUnits, energyPlayerId]);

  const handleRefillEnergy = useCallback(async () => {
    if (energyActionLoading) return false;
    const cost = getRefillCostSoul(energyState.refillsUsed || 0) ?? 60;
    if (tokens < cost) {
      setEnergyError(`ต้องการ ${cost} $SOUL สำหรับเติมพลังงาน`);
      return false;
    }
    setEnergyActionLoading(true);
    setEnergyError(null);
    try {
      const res = await postEnergyRequest('/api/energy/refill', {
        playerId: energyPlayerId,
        unitRarities: getEnergyRarities(allUnits),
        soulBalance: tokens,
      });
      setTokens((prev) => Math.max(0, prev - (res.chargedSoul ?? cost)));
      if (res.state) {
        setEnergyState({
          ...res.state,
          receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
        });
      }
      return true;
    } catch {
      // Offline/local fallback
      const now = Date.now();
      setTokens((prev) => Math.max(0, prev - cost));
      setEnergyState((prev) => {
        const nextUsed = (prev.refillsUsed || 0) + 1;
        const nextEnergy = (prev.energy || 0) + ENERGY_CONFIG.refillEnergyAmount;
        return {
          ...prev,
          energy: nextEnergy,
          refillsUsed: nextUsed,
          nextRefillCost: getRefillCostSoul(nextUsed),
          lastRegenAt: nextEnergy >= prev.maxEnergy ? now : prev.lastRegenAt,
          nextRegenAt: nextEnergy >= prev.maxEnergy ? null : prev.nextRegenAt,
          serverNow: now,
          receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
        };
      });
      return true;
    } finally {
      setEnergyActionLoading(false);
    }
  }, [allUnits, energyActionLoading, energyPlayerId, energyState.refillsUsed, tokens]);

  const handleGrantPotionEnergy = useCallback((amount = 5) => {
    const now = Date.now();
    setEnergyState((prev) => {
      const nextEnergy = (prev.energy || 0) + amount;
      return {
        ...prev,
        energy: nextEnergy,
        lastRegenAt: nextEnergy >= prev.maxEnergy ? now : prev.lastRegenAt,
        nextRegenAt: nextEnergy >= prev.maxEnergy ? null : prev.nextRegenAt,
        serverNow: now,
        receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
      };
    });
  }, []);

  const handleToggleWallet = useCallback(() => {
    setWalletConnected((prev) => {
      const next = !prev;
      setMarketToast(next ? `เชื่อมต่อกระเป๋า ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)} แล้ว` : 'ตัดการเชื่อมต่อกระเป๋า Wallet แล้ว');
      return next;
    });
  }, [walletAddress]);

  const handleToggleWeaponOnUnit = useCallback((unit, weapon) => {
    if (!unit) return;
    if (weapon && !canUnitEquipWeapon(unit, weapon)) return;
    const uid = unit.instanceId || unit.id;
    const wid = weapon ? (weapon.instanceId || weapon.id) : null;
    const isAlreadyEquipped =
      wid &&
      (unit.equippedWeaponId === wid ||
        unit.equippedWeapon?.instanceId === wid ||
        unit.equippedWeapon?.id === wid);

    setAllUnits((prev) =>
      prev.map((u) => {
        const curId = u.instanceId || u.id;
        if (curId === uid) {
          return isAlreadyEquipped || !weapon
            ? { ...u, equippedWeaponId: null, equippedWeapon: null }
            : { ...u, equippedWeaponId: wid, equippedWeapon: weapon };
        }
        if (
          wid &&
          (u.equippedWeaponId === wid ||
            u.equippedWeapon?.instanceId === wid ||
            u.equippedWeapon?.id === wid)
        ) {
          return { ...u, equippedWeaponId: null, equippedWeapon: null };
        }
        return u;
      })
    );

    setWeapons((prev) =>
      prev.map((w) => {
        const wKey = w.instanceId || w.id;
        if (wid && wKey === wid) {
          return { ...w, equippedTo: isAlreadyEquipped ? null : uid };
        }
        if (w.equippedTo === uid) {
          return { ...w, equippedTo: null };
        }
        return w;
      })
    );
  }, []);

  const handleToggleMaskOnUnit = useCallback((unit, mask) => {
    if (!unit) return;
    const uid = unit.instanceId || unit.id;
    const mid = mask ? (mask.instanceId || mask.id) : null;
    const isAlreadyEquipped =
      mid &&
      (unit.equippedMaskId === mid ||
        unit.equippedMask?.instanceId === mid ||
        unit.equippedMask?.id === mid);
    // Disable equipping Hollow Mask from lobby/inventory (only unequipping is allowed; masks activate in combat)
    if (mask && !isAlreadyEquipped) return;

    setAllUnits((prev) =>
      prev.map((u) => {
        const curId = u.instanceId || u.id;
        if (curId === uid) {
          return isAlreadyEquipped || !mask
            ? { ...u, equippedMaskId: null, equippedMask: null }
            : { ...u, equippedMaskId: mid, equippedMask: mask };
        }
        if (
          mid &&
          (u.equippedMaskId === mid ||
            u.equippedMask?.instanceId === mid ||
            u.equippedMask?.id === mid)
        ) {
          return { ...u, equippedMaskId: null, equippedMask: null };
        }
        return u;
      })
    );

    setMasks((prev) =>
      prev.map((m) => {
        const mKey = m.instanceId || m.id;
        if (mid && mKey === mid) {
          return { ...m, equippedTo: isAlreadyEquipped ? null : uid };
        }
        if (m.equippedTo === uid) {
          return { ...m, equippedTo: null };
        }
        return m;
      })
    );
  }, []);

  const handleEquipKidoScroll = useCallback((unitIdOrInstanceId, scroll) => {
    if (!scroll) return;
    setAllUnits((prev) =>
      prev.map((u) => {
        const curId = u.id ?? u.instanceId;
        if (curId !== unitIdOrInstanceId && u.instanceId !== unitIdOrInstanceId) return u;
        const current = Array.isArray(u.equippedScrolls) ? u.equippedScrolls : [];
        if (current.some((s) => s.instanceId === scroll.instanceId || s.name === scroll.name)) {
          return u;
        }
        return { ...u, equippedScrolls: [...current, scroll] };
      })
    );
  }, []);

  const handleUnequipKidoScroll = useCallback((unitIdOrInstanceId, slotIdxOrKey) => {
    setAllUnits((prev) =>
      prev.map((u) => {
        const curId = u.id ?? u.instanceId;
        if (curId !== unitIdOrInstanceId && u.instanceId !== unitIdOrInstanceId) return u;
        const current = Array.isArray(u.equippedScrolls) ? u.equippedScrolls : [];
        const nextScrolls =
          typeof slotIdxOrKey === 'number'
            ? current.filter((_, idx) => idx !== slotIdxOrKey)
            : current.filter((s) => String(s.instanceId || s.templateId) !== String(slotIdxOrKey));
        return { ...u, equippedScrolls: nextScrolls };
      })
    );
  }, []);

  const handleUpgradeKidoScroll = useCallback(
    (scrollInstanceId) => {
      const target = kidoInventory.find((s) => s.instanceId === scrollInstanceId);
      if (!target || (target.upgradeLv || 1) >= 10) return;
      const cost = getScrollUpgradeCost(target.upgradeLv || 1);
      if (tokens < cost.soulCost || (resources.tatteredScripture || 0) < cost.scriptureCost) return;

      const nextLv = Math.min(10, (target.upgradeLv || 1) + 1);
      setTokens((prev) => Math.max(0, prev - cost.soulCost));
      setResources((prev) => ({
        ...prev,
        tatteredScripture: Math.max(0, (prev.tatteredScripture || 0) - cost.scriptureCost),
      }));
      setKidoInventory((prev) =>
        prev.map((s) => (s.instanceId === scrollInstanceId ? { ...s, upgradeLv: nextLv } : s))
      );
      setAllUnits((prev) =>
        prev.map((u) => {
          if (!Array.isArray(u.equippedScrolls)) return u;
          return {
            ...u,
            equippedScrolls: u.equippedScrolls.map((s) =>
              s.instanceId === scrollInstanceId ? { ...s, upgradeLv: nextLv } : s
            ),
          };
        })
      );
    },
    [kidoInventory, resources.tatteredScripture, tokens]
  );

  const resolveActiveEnergyBattle = useCallback(
    async (outcome, combatResult = null) => {
      const activeBattle = activeEnergyBattleRef.current;
      if (!activeBattle) return;
      activeEnergyBattleRef.current = null;

      const bossesDefeated = combatResult?.totalLoot?.bossesDefeated || 0;
      const subStage = combatResult?.subStage || activeBattle.subStage || 1;
      const clearedZoneBoss =
        outcome === 'victory' &&
        (activeBattle.zoneStage >= 4 || subStage >= 10) &&
        bossesDefeated > 0;

      if (outcome === 'victory') {
        const allies = combatResult?.allies || [];
        const deadAllies = allies.filter((a) => (a.hp ?? 0) <= 0).length;
        const earnedStars = deadAllies === 0 ? 3 : deadAllies === 1 ? 2 : 1;
        setZoneStars((prev) => {
          const next = {
            ...prev,
            [activeBattle.zoneStage]: Math.max(prev[activeBattle.zoneStage] || 0, earnedStars),
          };
          try {
            localStorage.setItem('soul_reaper_zone_stars', JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });

        setZoneSubProgress((prev) => {
          const z = activeBattle.zoneStage;
          const prevCleared = prev[z] || 0;
          const nextCleared = Math.max(prevCleared, Math.min(10, subStage));
          if (nextCleared === prevCleared) return prev;
          const next = { ...prev, [z]: nextCleared };
          try {
            localStorage.setItem('soul_reaper_zone_sub_progress', JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }

      if (!activeBattle.isLocal) {
        try {
          const res = await postEnergyRequest('/api/energy/resolve', {
            playerId: energyPlayerId,
            battleId: activeBattle.battleId,
            outcome,
            bossesDefeated,
            subStage,
            unitRarities: getEnergyRarities(allUnits),
          });
          if (res?.state) {
            setEnergyState({
              ...res.state,
              receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
            });
          }
          if ((res?.bountyRewardFragments || 0) > 0) {
            setResources((prev) => ({
              ...prev,
              hollowWhiteShard: (prev.hollowWhiteShard || 0) + res.bountyRewardFragments,
            }));
          }
        } catch {
          // fallback below if network drops mid-battle
          setEnergyState((prev) => {
            const refund =
              outcome === 'defeat' ? calculateDefeatEnergyRefund(activeBattle.energyCost) : 0;
            const nextHighest = clearedZoneBoss
              ? Math.max(prev.highestClearedZone || 0, activeBattle.zoneStage)
              : prev.highestClearedZone || 0;
            const bountyClaimed =
              Boolean(prev.dailyBossBountyClaimed) ||
              (outcome === 'victory' && activeBattle.dailyBossBounty && bossesDefeated > 0);
            return {
              ...prev,
              energy: Math.max(0, (prev.energy || 0) + refund),
              highestClearedZone: nextHighest,
              dailyBossBountyClaimed: bountyClaimed,
              dailyBossBountyAvailable: nextHighest > 0 && !bountyClaimed,
              serverNow: Date.now(),
              receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
            };
          });
        }
      } else {
        setEnergyState((prev) => {
          const refund =
            outcome === 'defeat' ? calculateDefeatEnergyRefund(activeBattle.energyCost) : 0;
          const nextHighest = clearedZoneBoss
            ? Math.max(prev.highestClearedZone || 0, activeBattle.zoneStage)
            : prev.highestClearedZone || 0;
          const bountyClaimed =
            Boolean(prev.dailyBossBountyClaimed) ||
            (outcome === 'victory' && activeBattle.dailyBossBounty && bossesDefeated > 0);
          return {
            ...prev,
            energy: Math.max(0, (prev.energy || 0) + refund),
            highestClearedZone: nextHighest,
            dailyBossBountyClaimed: bountyClaimed,
            dailyBossBountyAvailable: nextHighest > 0 && !bountyClaimed,
            serverNow: Date.now(),
            receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
          };
        });
      }

      if (outcome === 'defeat') {
        const refund = calculateDefeatEnergyRefund(activeBattle.energyCost);
        setMarketToast(`พ่ายแพ้ในด่าน — คืนพลังงาน +${refund} Energy (หักสุทธิ 1 Energy)`);
      } else if (clearedZoneBoss && activeBattle.zoneStage < 10) {
        setMarketToast(
          `ปราบบอสโซน ${activeBattle.zoneStage} สำเร็จ! ปลดล็อกโซน ${activeBattle.zoneStage + 1} แล้ว`
        );
      } else if (outcome === 'victory' && activeBattle.dailyBossBounty && bossesDefeated > 0) {
        setMarketToast('ปราบบอสประจำวันสำเร็จ! ได้รับกล่องสุ่มหน้ากากฮอลโลว์เข้าคลังแล้ว');
      }
    },
    [allUnits, energyPlayerId]
  );

  const handleEnterZoneBattle = async ({
    zoneStage = 1,
    subStage = 1,
    dailyBossBounty = false,
    lineupIds = null,
  }) => {
    const normalizedZone = Math.max(1, Math.min(10, Math.floor(Number(zoneStage) || 1)));
    const normalizedSub = normalizedZone <= 3
      ? Math.max(1, Math.min(10, Math.floor(Number(subStage) || 1)))
      : 1;
    const unlockedMax = Math.min(10, (energyState?.highestClearedZone || 0) + 1);
    if (normalizedZone > unlockedMax) {
      return { ok: false, error: `ต้องผ่านด่านบอสของโซน ${normalizedZone - 1} ก่อน` };
    }
    if (normalizedZone <= 3 && !dailyBossBounty && normalizedZone > (energyState?.highestClearedZone || 0)) {
      const unlockedMaxSub = Math.min(10, (zoneSubProgress[normalizedZone] || 0) + 1);
      if (normalizedSub > unlockedMaxSub) {
        return { ok: false, error: `ต้องผ่านด่าน ${normalizedZone}-${normalizedSub - 1} ก่อนจึงจะปลดล็อกด่านนี้ได้` };
      }
    }

    const previewPreferredIds = Array.isArray(lineupIds) && lineupIds.length > 0
      ? lineupIds
      : (battleLineupIds && battleLineupIds.length > 0 ? battleLineupIds : squadIds);
    const previewOrdered = previewPreferredIds
      .map((id) =>
        allUnits.find((u) => ((u.instanceId && u.instanceId === id) || u.id === id) && !u.isStaked)
      )
      .filter(Boolean);
    const previewAllies = previewOrdered.length > 0
      ? previewOrdered
      : allUnits.filter((u) => !u.isStaked).slice(0, 5);
    const previewCost = calculateTeamCost(previewAllies);
    if (previewCost > MAX_TEAM_COST) {
      return {
        ok: false,
        error: `ค่า Cost ทีมเกินกำหนด (${previewCost}/${MAX_TEAM_COST}) กรุณาปรับทีมให้ไม่เกิน ${MAX_TEAM_COST}`,
      };
    }

    const energyCost = getStageEnergyCost(normalizedZone, dailyBossBounty);
    const rarities = getEnergyRarities(allUnits);
    const now = Date.now();
    const syncedNow = syncUserEnergyState(
      {
        tier: energyState.tier || resolveNftEnergyTier(rarities),
        currentEnergy: energyState.energy ?? 0,
        maxEnergy: energyState.maxEnergy ?? 20,
        regenIntervalMs: energyState.regenIntervalMs || ENERGY_CONFIG.tiers.standard.regenIntervalMs,
        lastRegenAt: energyState.lastRegenAt || now,
        nextRegenAt: energyState.nextRegenAt || null,
        dailyKey: energyState.dailyKey || getDailyKeyUtcPlus7(now),
        refillsUsed: energyState.refillsUsed || 0,
        dailyMaxRefills: ENERGY_CONFIG.dailyMaxRefills,
        nextRefillCostSoul: energyState.nextRefillCost ?? 30,
        dailyResetAt: energyState.dailyResetAt || getNextDailyResetUtcPlus7(now),
        dailyBossBountyClaimed: Boolean(energyState.dailyBossBountyClaimed),
        highestClearedZone: energyState.highestClearedZone || 0,
      },
      rarities,
      now
    );

    if (syncedNow.currentEnergy < energyCost) {
      const msg = `พลังงานไม่พอ ต้องการ ${energyCost} Energy (คงเหลือ ${syncedNow.currentEnergy}/${syncedNow.maxEnergy})`;
      setEnergyError(msg);
      return { ok: false, error: msg };
    }

    try {
      const res = await postEnergyRequest('/api/energy/enter', {
        playerId: energyPlayerId,
        unitRarities: rarities,
        zoneStage: normalizedZone,
        subStage: normalizedSub,
        dailyBossBounty,
      });
      if (res?.state) {
        setEnergyState({
          ...res.state,
          receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
        });
      }
      setEnergyError(null);
      activeEnergyBattleRef.current = {
        battleId: res.battleId,
        zoneStage: normalizedZone,
        subStage: normalizedSub,
        energyCost: res.energyCost ?? energyCost,
        dailyBossBounty,
        isLocal: false,
      };
    } catch (err) {
      if (err?.energyState) {
        setEnergyState({
          ...err.energyState,
          receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
        });
      }
      // If server returned explicit rejection (not network offline), stop and report
      if (err?.energyState || (err?.message && !String(err.message).includes('Failed to fetch'))) {
        const msg = err.message || 'ไม่สามารถเข้าสู่ด่านได้';
        setEnergyError(msg);
        return { ok: false, error: msg };
      }

      // Offline / serverless fallback deduction
      setEnergyState((prev) => ({
        ...prev,
        energy: Math.max(0, syncedNow.currentEnergy - energyCost),
        lastRegenAt: syncedNow.currentEnergy >= syncedNow.maxEnergy ? now : syncedNow.lastRegenAt,
        nextRegenAt:
          syncedNow.currentEnergy - energyCost < syncedNow.maxEnergy
            ? (syncedNow.currentEnergy >= syncedNow.maxEnergy ? now : syncedNow.lastRegenAt) +
              syncedNow.regenIntervalMs
            : null,
        serverNow: now,
        receivedAtPerformance: typeof performance !== 'undefined' ? performance.now() : 0,
      }));
      activeEnergyBattleRef.current = {
        battleId: `local_battle_${now}`,
        zoneStage: normalizedZone,
        subStage: normalizedSub,
        energyCost,
        dailyBossBounty,
        isLocal: true,
      };
    }

    setActiveBuildingId(null);
    const preferredIds = Array.isArray(lineupIds) && lineupIds.length > 0
      ? lineupIds
      : (battleLineupIds && battleLineupIds.length > 0 ? battleLineupIds : squadIds);
    const orderedUnits = preferredIds
      .map((id) =>
        allUnits.find((u) => ((u.instanceId && u.instanceId === id) || u.id === id) && !u.isStaked)
      )
      .filter(Boolean);
    const selectedAllies = orderedUnits.length > 0
      ? orderedUnits
      : allUnits.filter((u) => !u.isStaked).slice(0, 5);

    if (Array.isArray(lineupIds) && lineupIds.length > 0) {
      setBattleLineupIds(lineupIds);
    }
    const combatState = initCombatSession({
      teamUnits: selectedAllies,
      encounterType: 'zone',
      zoneStage: normalizedZone,
      subStage: normalizedSub,
      isDailyBossBounty: dailyBossBounty,
      getTotalPower,
      synergy: calculateTeamSynergy(selectedAllies),
    });

    setCombatInitialState(combatState);
    setCurrentView('combat');
    return { ok: true };
  };

  const handleStartTurnBasedCombat = (zoneOrType = 1, maybeStage = null, subStage = 1) => {
    setActiveBuildingId(null);
    const preferredIds = battleLineupIds && battleLineupIds.length > 0 ? battleLineupIds : squadIds;
    const orderedUnits = preferredIds
      .map((id) =>
        allUnits.find((u) => ((u.instanceId && u.instanceId === id) || u.id === id) && !u.isStaked)
      )
      .filter(Boolean);
    const selectedAllies = orderedUnits.length > 0
      ? orderedUnits
      : allUnits.filter((u) => !u.isStaked).slice(0, 5);

    const isTypeCall = typeof zoneOrType === 'string';
    const encounterType = isTypeCall ? zoneOrType : 'zone';
    const zoneStage = isTypeCall ? (Number(maybeStage) || patrolZoneStage || 1) : (Number(zoneOrType) || 1);

    if (Array.isArray(lineupIds) && lineupIds.length > 0) {
      setBattleLineupIds(lineupIds);
    }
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

  const handleStartDailyBossBounty = (zoneOverride = null) => {
    const targetZone = Math.max(
      1,
      Math.min(10, Number(zoneOverride) || energyState?.highestClearedZone || 1)
    );
    return handleEnterZoneBattle({
      zoneStage: targetZone,
      subStage: 10,
      dailyBossBounty: true,
    });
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
      {/* Top Header Bar for non-hub/non-combat views */}
      {currentView !== 'hub' && currentView !== 'combat' && (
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
                onClick={() => setShowInventoryModal(true)}
                className="pixel-btn px-3 py-1.5 text-xs font-bold text-[#FACC15] border-[#FACC15]/70 cursor-pointer whitespace-nowrap"
              >
                กระเป๋า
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
            battleLineupIds={battleLineupIds}
            setBattleLineupIds={setBattleLineupIds}
            kidoInventory={kidoInventory}
            setKidoInventory={setKidoInventory}
            onEquipKidoScroll={handleEquipKidoScroll}
            onUnequipKidoScroll={handleUnequipKidoScroll}
            onOpenKidoModal={() => setShowKidoModal(true)}
            onOpenInventoryModal={() => setShowInventoryModal(true)}
            onOpenMarketplaceModal={() => setShowMarketplaceModal(true)}
            onOpenArenaModal={() => setShowArenaModal(true)}
            energyState={energyState}
            energyError={energyError}
            energyActionLoading={energyActionLoading}
            onRefillEnergy={handleRefillEnergy}
            onStartDailyBossBounty={handleStartDailyBossBounty}
            zoneStars={zoneStars}
            zoneSubProgress={zoneSubProgress}
            getTotalPower={getTotalPower}
            onEnterZoneBattle={handleEnterZoneBattle}
            walletConnected={walletConnected}
            walletAddress={walletAddress}
            onToggleWallet={handleToggleWallet}
            onOpenDivisionModal={(divId) => {
              if (divId === 9) {
                setShowArenaModal(true);
              } else if (divId === 6) {
                setShowSquadModal(true);
              } else {
                setActiveBuildingId(divId);
              }
            }}
            onStartTurnBasedCombat={handleStartTurnBasedCombat}
            onOpenSpriteSandbox={() => setShowSpriteCombatSandbox(true)}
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
          <div className="w-full min-h-screen bg-[#06040c] flex items-center justify-center p-0 sm:p-2">
            <div className="w-full max-w-[1440px] aspect-video max-h-[98vh] min-h-[580px] shadow-[0_0_50px_rgba(0,0,0,0.95)] sm:rounded-xl overflow-hidden">
              <TacticalCombatArena
                key={combatInitialState.sessionId || combatInitialState.zoneStage || 1}
                initialState={combatInitialState}
                energyCost={
                  combatInitialState.isDemo
                    ? 0
                    : getStageEnergyCost(
                        combatInitialState.zoneStage || 1,
                        Boolean(combatInitialState.isDailyBossBounty)
                      )
                }
                currentEnergy={energyState?.energy ?? 0}
                maxEnergy={energyState?.maxEnergy ?? 20}
                onRefillEnergy={handleRefillEnergy}
                onSettleBattleRewards={(settledCombat) => {
                  const sid = settledCombat?.sessionId;
                  if (sid && settledCombatSessionsRef.current.has(sid)) return;
                  if (sid) settledCombatSessionsRef.current.add(sid);
                  const outcome = settledCombat?.phase === 'DEFEAT' ? 'defeat' : 'victory';
                  if (!settledCombat?.isDemo && settledCombat?.totalLoot) {
                    applyCombatLootToInventory(settledCombat.totalLoot);
                  }
                  resolveActiveEnergyBattle(outcome, settledCombat);
                }}
                onExitWithoutClaim={() => {
                  resolveActiveEnergyBattle('abandon', combatInitialState);
                  setCurrentView('hub');
                }}
                onAdvanceNextStage={async (clearedCombat, options = {}) => {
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

                  if (options?.claimBeforeAdvance && !clearedCombat?.alreadySettled) {
                    const sid = clearedCombat?.sessionId;
                    if (!sid || !settledCombatSessionsRef.current.has(sid)) {
                      if (sid) settledCombatSessionsRef.current.add(sid);
                      applyCombatLootToInventory(clearedCombat?.totalLoot);
                    }
                  }

                  const nextStage = isSubStageContinuing ? clearedStage : Math.min(10, clearedStage + 1);
                  const nextSubStage = isSubStageContinuing ? clearedSub + 1 : 1;

                  const result = await handleEnterZoneBattle({
                    zoneStage: nextStage,
                    subStage: nextSubStage,
                    dailyBossBounty: false,
                  });
                  if (result && result.ok === false) {
                    setMarketToast(result.error || 'ไม่สามารถเข้าสู่ด่านถัดไปได้');
                    setCurrentView('hub');
                  }
                }}
                onCompleteCombat={(finalCombat) => {
                  const sid = finalCombat?.sessionId;
                  const alreadyDone =
                    Boolean(finalCombat?.alreadySettled) ||
                    Boolean(sid && settledCombatSessionsRef.current.has(sid));
                  if (!alreadyDone) {
                    if (sid) settledCombatSessionsRef.current.add(sid);
                    const outcome = finalCombat?.phase === 'DEFEAT' ? 'defeat' : 'victory';
                    if (!finalCombat?.isDemo && finalCombat?.totalLoot) {
                      applyCombatLootToInventory(finalCombat.totalLoot);
                    }
                    resolveActiveEnergyBattle(outcome, finalCombat);
                  }
                  setCurrentView('hub');
                }}
                onRestartDemo={async (endedCombat) => {
                  const sid = endedCombat?.sessionId;
                  const alreadyDone =
                    Boolean(endedCombat?.alreadySettled) ||
                    Boolean(sid && settledCombatSessionsRef.current.has(sid));
                  if (!alreadyDone) {
                    if (sid) settledCombatSessionsRef.current.add(sid);
                    const outcome = endedCombat?.phase === 'DEFEAT' ? 'defeat' : 'victory';
                    if (!endedCombat?.isDemo && endedCombat?.totalLoot) {
                      applyCombatLootToInventory(endedCombat.totalLoot);
                    }
                    await resolveActiveEnergyBattle(outcome, endedCombat);
                  }

                  if (endedCombat?.isDemo) {
                    setCombatInitialState(createShowcaseRelaySession());
                    return { ok: true };
                  }

                  const targetZone = endedCombat?.zoneStage || combatInitialState.zoneStage || 1;
                  const targetSub =
                    endedCombat?.subStage || combatInitialState.subStage || (targetZone <= 3 ? 10 : 1);
                  const keepBounty = Boolean(
                    endedCombat?.isDailyBossBounty && endedCombat?.phase !== 'VICTORY'
                  );
                  return handleEnterZoneBattle({
                    zoneStage: targetZone,
                    subStage: targetSub,
                    dailyBossBounty: keepBounty,
                  });
                }}
              />
            </div>
          </div>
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
          onOpenArenaModal={() => {
            setActiveBuildingId(null);
            setShowArenaModal(true);
          }}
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

      <NftMarketplaceModal
        isOpen={showMarketplaceModal}
        onClose={() => setShowMarketplaceModal(false)}
        tokens={tokens}
        walletAddress={walletConnected ? walletAddress : 'ไม่ได้เชื่อมต่อ'}
        allUnits={allUnits}
        squadIds={squadIds}
        weapons={weapons}
        masks={masks}
        kidoInventory={kidoInventory}
        marketListings={market.listings}
        myPlayerId={market.playerId}
        onBuyListing={handleMarketBuy}
        onListItem={handleMarketList}
        onCancelListing={handleMarketCancel}
        onBuyOfficialItem={(shopItem) => {
          if (!shopItem || tokens < shopItem.price) return false;
          setTokens((prev) => Math.max(0, prev - shopItem.price));
          if (shopItem.itemType === 'official_energy') {
            handleGrantPotionEnergy(shopItem.reward?.energy || 5);
          } else if (shopItem.itemType === 'official_resource' && shopItem.resourceKey) {
            setResources((prev) => ({
              ...prev,
              [shopItem.resourceKey]: (prev[shopItem.resourceKey] || 0) + (shopItem.amount || 1),
            }));
          } else if (shopItem.itemType === 'official_scroll' && shopItem.templateId) {
            setKidoInventory((prev) => [
              ...prev,
              createDefaultKidoScrollInstance(shopItem.templateId, 1),
            ]);
          }
          return true;
        }}
      />

      <InventoryBagModal
        isOpen={showInventoryModal}
        onClose={() => setShowInventoryModal(false)}
        tokens={tokens}
        allUnits={allUnits}
        weapons={weapons}
        masks={masks}
        kidoInventory={kidoInventory}
        resources={resources}
        onEquipWeapon={handleToggleWeaponOnUnit}
        onUnequipWeapon={handleToggleWeaponOnUnit}
        onEquipMask={handleToggleMaskOnUnit}
        onUnequipMask={handleToggleMaskOnUnit}
        onEquipKidoScroll={handleEquipKidoScroll}
        onUnequipKidoScroll={handleUnequipKidoScroll}
        onDismantleItem={(item, yieldRes) => {
          if (!item || !yieldRes) return;
          if (item.itemType === 'weapon') {
            setWeapons((prev) =>
              prev.filter((w) => String(w.instanceId || w.id) !== String(item.rawKey))
            );
          } else if (item.itemType === 'mask') {
            setMasks((prev) =>
              prev.filter((m) => String(m.instanceId || m.id) !== String(item.rawKey))
            );
          } else if (item.itemType === 'kidoScroll') {
            setKidoInventory((prev) =>
              prev.filter((s) => String(s.instanceId || s.templateId) !== String(item.rawKey))
            );
          }
          setResources((prev) => ({
            ...prev,
            reishiOre: (prev.reishiOre || 0) + (yieldRes.reishiOre || 0),
            soulShard: (prev.soulShard || 0) + (yieldRes.soulShard || 0),
            windSpiritPowder: (prev.windSpiritPowder || 0) + (yieldRes.windSpiritPowder || 0),
            soulInk: (prev.soulInk || 0) + (yieldRes.soulInk || 0),
          }));
        }}
        onUpgradeItem={(item) => {
          setShowInventoryModal(false);
          if (item?.itemType === 'kidoScroll') {
            setShowKidoModal(true);
          } else {
            setActiveBuildingId(12);
          }
        }}
      />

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

      <SeireiteiArenaModal
        isOpen={showArenaModal}
        onClose={() => setShowArenaModal(false)}
        tokens={tokens}
        setTokens={setTokens}
        setBurnedTotalSoul={setBurnedTotalSoul}
        allUnits={allUnits}
        squadIds={squadIds}
        arenaPlayer={arenaPlayer}
        setArenaPlayer={setArenaPlayer}
        seasonPool={seasonPool}
        setSeasonPool={setSeasonPool}
        squadSeats={squadSeats}
        setSquadSeats={setSquadSeats}
        battleLogs={battleLogs}
        setBattleLogs={setBattleLogs}
      />

      <SquadWarModal
        isOpen={showSquadModal}
        onClose={() => setShowSquadModal(false)}
        tokens={tokens}
        setTokens={setTokens}
        burnedTotalSoul={burnedTotalSoul}
        setBurnedTotalSoul={setBurnedTotalSoul}
        setResources={setResources}
        allUnits={allUnits}
        squadIds={squadIds}
        walletConnected={walletConnected}
        walletAddress={walletAddress}
        squadWarState={squadWarState}
        setSquadWarState={setSquadWarState}
        seasonPool={seasonPool}
      />

      <SpriteCombatSandboxModal
        isOpen={showSpriteCombatSandbox}
        onClose={() => setShowSpriteCombatSandbox(false)}
      />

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
