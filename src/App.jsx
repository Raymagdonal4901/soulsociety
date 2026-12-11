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
import { applyRarityStatFloors, rollUnifiedSummonBatch } from './data/rarityEffects';
import { getThaiCharacterName, localizeCharacter } from './data/thaiCharacterNames';
import { calculateTeamSynergy, computeEffectiveCombatPower, getElementMeta } from './utils/gameEconomy';
import { initCombatSession } from './utils/turnBasedEngine';
import { getEnergyRarities, getOrCreateEnergyPlayerId, postEnergyRequest } from './utils/energy';
import { useRealtimeMarket } from './hooks/useRealtimeMarket';

const MASK_LOADOUT_STORAGE_KEY = 'soul-reaper-sol.mask-loadouts.v1';

function stampEnergySnapshot(snapshot) {
  return snapshot
    ? { ...snapshot, receivedAtPerformance: performance.now() }
    : null;
}

export default function App() {
  const [tokens, setTokens] = useState(650);
  const [burnedTotalSoul, setBurnedTotalSoul] = useState(0);
  const [resources, setResources] = useState({
    soulShard: 80,
    reishiOre: 45,
    hollowCore: 8,
    hellTicket: 3,
    protectionScroll: 3,
    hollowMaskFragments: 0,
  });
  const [allUnits, setAllUnits] = useState([]);
  const [energyPlayerId] = useState(() => getOrCreateEnergyPlayerId());
  const [energyState, setEnergyState] = useState(null);
  const [energyError, setEnergyError] = useState(null);
  const [energyActionLoading, setEnergyActionLoading] = useState(false);
  const energyRarityKey = getEnergyRarities(allUnits).sort().join(',');

  const [weapons, setWeapons] = useState([
    { ...WEAPON_POOL[0], instanceId: 'w_1', level: 1, upgradeLv: 1, bonusAtk: 24, rarity: 'B', equippedTo: null },
    { ...WEAPON_POOL[1], instanceId: 'w_2', level: 1, upgradeLv: 2, bonusAtk: 45, rarity: 'A', equippedTo: null },
  ]);

  // โหลดหน้ากากเฉพาะเจ้าของสำหรับยมทูตและหัวหน้าหน่วยทั้งหมด
  const [masks, setMasks] = useState(() => {
    const equippedMaskOwners = new Map(
      allUnits
        .filter((unit) => unit.equippedMaskId)
        .map((unit) => [String(unit.equippedMaskId), String(unit.instanceId || unit.id)])
    );
    return MASK_POOL.map((m, idx) => {
      const instanceId = `m_init_${m.id || idx + 1}`;
      return {
        ...m,
        instanceId,
        level: 1,
        durability: 100,
        equippedTo: equippedMaskOwners.get(instanceId) || null,
      };
    });
  });

  useEffect(() => {
    if (typeof window === 'undefined' || allUnits.length === 0) return;
    const loadouts = Object.fromEntries(
      allUnits.map((unit) => {
        const unitId = String(unit.instanceId || unit.id);
        const maskId = unit.equippedMaskId ?? unit.equippedMask?.instanceId ?? unit.equippedMask?.id ?? null;
        return [unitId, maskId === null ? null : String(maskId)];
      })
    );
    try {
      window.localStorage.setItem(MASK_LOADOUT_STORAGE_KEY, JSON.stringify(loadouts));
    } catch (error) {
      console.error('Unable to save mask loadouts.', error);
    }
  }, [allUnits]);

  const [squadIds, setSquadIds] = useState(() =>
    allUnits.slice(0, 5).map((unit) => unit.instanceId || unit.id)
  );
  const [squadSlotIds, setSquadSlotIds] = useState(() => [
    ...squadIds.slice(0, 5),
    ...Array(Math.max(0, 5 - squadIds.length)).fill(null),
  ]);
  const updateSquadIds = (nextIdsOrUpdater) => {
    const nextIds = typeof nextIdsOrUpdater === 'function'
      ? nextIdsOrUpdater(squadIds)
      : nextIdsOrUpdater;
    const availableIds = [...new Set(
      nextIds.filter((id) =>
        allUnits.some((unit) => (unit.instanceId || unit.id) === id && !unit.isStaked)
      )
    )].slice(0, 5);

    setSquadIds(nextIds);
    setSquadSlotIds((currentSlots) => {
      const nextSlots = Array.from({ length: 5 }, (_, index) => {
        const id = currentSlots[index];
        return availableIds.includes(id) ? id : null;
      });
      availableIds.forEach((id) => {
        if (nextSlots.includes(id)) return;
        const emptyIndex = nextSlots.indexOf(null);
        if (emptyIndex !== -1) nextSlots[emptyIndex] = id;
      });
      return nextSlots;
    });
  };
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
  const [combatNotice, setCombatNotice] = useState(null);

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

  const refreshEnergyState = useCallback(async () => {
    try {
      const result = await postEnergyRequest('/api/energy/state', {
        playerId: energyPlayerId,
        unitRarities: energyRarityKey ? energyRarityKey.split(',') : [],
      });
      setEnergyState(stampEnergySnapshot(result.state));
      setEnergyError(null);
      return true;
    } catch (error) {
      if (error.energyState) setEnergyState(stampEnergySnapshot(error.energyState));
      setEnergyError(error.message);
      return false;
    }
  }, [energyPlayerId, energyRarityKey]);

  useEffect(() => {
    const loadInitialState = () => {
      void refreshEnergyState();
    };
    const timer = setTimeout(loadInitialState, 0);
    const refreshTimer = setInterval(refreshEnergyState, 30000);
    return () => {
      clearTimeout(timer);
      clearInterval(refreshTimer);
    };
  }, [refreshEnergyState]);

  const handleEnergyRefill = async () => {
    if (energyActionLoading || !energyState?.nextRefillCost) return false;
    const expectedCost = energyState.nextRefillCost;
    if (tokens < expectedCost) {
      setEnergyError('มี $SOUL ไม่เพียงพอสำหรับเติมพลังงาน');
      return false;
    }

    setEnergyActionLoading(true);
    setEnergyError(null);
    try {
      const result = await postEnergyRequest('/api/energy/refill', {
        playerId: energyPlayerId,
        unitRarities: energyRarityKey ? energyRarityKey.split(',') : [],
        soulBalance: tokens,
      });
      setTokens((current) => current - result.chargedSoul);
      setEnergyState(stampEnergySnapshot(result.state));
      setEnergyError(null);
      setCombatNotice(`เติมพลังงาน +5 สำเร็จ ใช้ ${result.chargedSoul} $SOUL`);
      return true;
    } catch (error) {
      if (error.energyState) setEnergyState(stampEnergySnapshot(error.energyState));
      setEnergyError(error.message);
      return false;
    } finally {
      setEnergyActionLoading(false);
    }
  };

  const enterEnergyBattle = async (zoneStage, subStage, dailyBossBounty = false) => {
    const result = await postEnergyRequest('/api/energy/enter', {
      playerId: energyPlayerId,
      unitRarities: energyRarityKey ? energyRarityKey.split(',') : [],
      zoneStage,
      subStage,
      dailyBossBounty,
    });
    setEnergyState(stampEnergySnapshot(result.state));
    setEnergyError(null);
    return result;
  };

  const resolveEnergyBattle = async (combat, outcome) => {
    if (!combat?.energyBattleId) return null;
    const result = await postEnergyRequest('/api/energy/resolve', {
      playerId: energyPlayerId,
      unitRarities: energyRarityKey ? energyRarityKey.split(',') : [],
      battleId: combat.energyBattleId,
      outcome,
      bossesDefeated: combat.totalLoot?.bossesDefeated || 0,
    });
    setEnergyState(stampEnergySnapshot(result.state));
    setEnergyError(null);
    if (result.bountyRewardFragments > 0) {
      setResources((current) => ({
        ...current,
        hollowMaskFragments: (current.hollowMaskFragments || 0) + result.bountyRewardFragments,
      }));
      setCombatNotice(`รับกล่องบอสรายวัน: ชิ้นส่วนหน้ากากฮอลโลว์ x${result.bountyRewardFragments}`);
    }
    return result;
  };

  useEffect(() => {
    if (!marketToast) return undefined;
    const timer = setTimeout(() => setMarketToast(null), 5000);
    return () => clearTimeout(timer);
  }, [marketToast]);

  useEffect(() => {
    if (!combatNotice) return undefined;
    const timer = setTimeout(() => setCombatNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [combatNotice]);

  const restoreListingToInventory = useCallback((listing) => {
    if (!listing) return;
    const payload = listing.payload || {};
    if (listing.itemType === 'unit') {
      const unitPools = [...REAPER_POOL, ...CHARACTER_POOL, ...ARRANCAR_POOL];
      const tpl = unitPools.find((u) => Number(u.id) === Number(payload.templateId ?? payload.id)) || {};
      const unitObj = localizeCharacter(applyRarityStatFloors({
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
      }));
      setAllUnits((prev) => [...prev, unitObj]);
    } else if (listing.itemType === 'weapon') {
      const tpl = WEAPON_POOL.find((w) => Number(w.id) === Number(payload.templateId ?? payload.id)) || WEAPON_POOL[0];
      const signatureOwnerNameEn =
        payload.signatureOwnerNameEn ||
        payload.signatureOwnerName ||
        tpl.signatureOwnerNameEn ||
        tpl.signatureOwnerName;
      const weaponObj = {
        ...tpl,
        ...payload,
        signatureOwnerNameEn,
        signatureOwnerName: getThaiCharacterName(signatureOwnerNameEn),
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
      const ownerNameEn = payload.ownerNameEn || payload.ownerName || tpl.ownerNameEn || tpl.ownerName;
      const maskObj = {
        ...tpl,
        ...payload,
        ownerNameEn,
        ownerName: getThaiCharacterName(ownerNameEn),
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
      setSquadSlotIds((prev) => prev.map((id) => (id === unitId ? null : id)));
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
  }, []);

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
      (u) => (u.baseAtk || 25) + (u.equippedWeapon?.bonusAtk || 0)
    );
  };

  const handleToggleSquadMember = (instanceId) => {
    const unit = allUnits.find((entry) => (entry.instanceId || entry.id) === instanceId);
    if (!unit || unit.isStaked) return;

    updateSquadIds((currentIds) => {
      const availableIds = currentIds.filter((id) =>
        allUnits.some((entry) => (entry.instanceId || entry.id) === id && !entry.isStaked)
      );
      if (availableIds.includes(instanceId)) return availableIds.filter((id) => id !== instanceId);
      if (availableIds.length >= 5) return availableIds;
      return [...availableIds, instanceId];
    });
    setCombatNotice(null);
  };

  const applyCombatLootToInventory = (loot) => {
    if (!loot) return;
    if ((loot.soul || 0) > 0) {
      setTokens((t) => t + loot.soul);
    }
    if (
      (loot.soulShard || 0) > 0 ||
      (loot.reishiOre || 0) > 0 ||
      (loot.hollowCore || 0) > 0 ||
      (loot.hellTicket || 0) > 0 ||
      (loot.protectionScroll || 0) > 0
    ) {
      setResources((r) => ({
        ...r,
        soulShard: (r.soulShard || 0) + (loot.soulShard || 0),
        reishiOre: (r.reishiOre || 0) + (loot.reishiOre || 0),
        hollowCore: (r.hollowCore || 0) + (loot.hollowCore || 0),
        hellTicket: (r.hellTicket || 0) + (loot.hellTicket || 0),
        protectionScroll: (r.protectionScroll || 0) + (loot.protectionScroll || 0),
      }));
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

  const handleStartTurnBasedCombat = async (
    zoneOrType = 1,
    maybeStage = null,
    subStage = 1,
    options = {}
  ) => {
    const selectedAllies = allUnits.filter(
      (unit) => squadIds.includes(unit.instanceId || unit.id) && !unit.isStaked
    );
    if (selectedAllies.length === 0) {
      setCombatNotice('เลือกตัวละครอย่างน้อย 1 ตัวก่อนเริ่มต่อสู้');
      return;
    }

    setCombatNotice(null);
    setActiveBuildingId(null);

    const isTypeCall = typeof zoneOrType === 'string';
    const encounterType = isTypeCall ? zoneOrType : 'zone';
    const zoneStage = isTypeCall ? (Number(maybeStage) || patrolZoneStage || 1) : (Number(zoneOrType) || 1);
    const dailyBossBounty = Boolean(options.dailyBossBounty);
    const combatSubStage = dailyBossBounty && zoneStage <= 3 ? 10 : subStage;
    let energyBattle = null;

    if (encounterType === 'zone') {
      try {
        energyBattle = await enterEnergyBattle(zoneStage, combatSubStage, dailyBossBounty);
      } catch (error) {
        if (error.energyState) setEnergyState(stampEnergySnapshot(error.energyState));
        setEnergyError(error.message);
        setCombatNotice(error.message);
        return;
      }
    }

    const combatState = initCombatSession({
      teamUnits: selectedAllies,
      encounterType,
      zoneStage,
      subStage: combatSubStage,
      getTotalPower,
      synergy: calculateTeamSynergy(selectedAllies),
      isDailyBossBounty: dailyBossBounty,
    });

    setCombatInitialState({
      ...combatState,
      energyBattleId: energyBattle?.battleId || null,
      energyCost: energyBattle?.energyCost || 0,
    });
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
            setSquadIds={updateSquadIds}
            squadSlotIds={squadSlotIds}
            setSquadSlotIds={setSquadSlotIds}
            energyState={energyState}
            energyError={energyError}
            energyActionLoading={energyActionLoading}
            onRefillEnergy={handleEnergyRefill}
            onStartDailyBossBounty={(zoneStage) =>
              handleStartTurnBasedCombat(zoneStage, null, 10, { dailyBossBounty: true })
            }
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
            onExitWithoutClaim={async () => {
              try {
                await resolveEnergyBattle(combatInitialState, 'abandon');
              } catch (error) {
                setEnergyError(error.message);
                setCombatNotice(error.message);
              }
              setCurrentView('hub');
            }}
            onAdvanceNextStage={async (clearedCombat, options = {}) => {
              try {
                await resolveEnergyBattle(clearedCombat, 'victory');
              } catch (error) {
                setEnergyError(error.message);
                setCombatNotice(error.message);
                applyCombatLootToInventory(clearedCombat?.totalLoot);
                setCombatInitialState(null);
                setCurrentView('hub');
                return;
              }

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
              const carriedHpRatios = Object.fromEntries(
                (clearedCombat?.allies || []).map((ally) => [
                  ally.sourceId,
                  ally.maxHp > 0 ? ally.hp / ally.maxHp : 0,
                ])
              );

              const selectedAllies = allUnits.filter(
                (unit) => squadIds.includes(unit.instanceId || unit.id) && !unit.isStaked
              );
              if (selectedAllies.length === 0) {
                setCombatInitialState(null);
                setCurrentView('hub');
                setCombatNotice('เลือกตัวละครอย่างน้อย 1 ตัวก่อนเริ่มต่อสู้');
                return;
              }

              let energyBattle = null;
              if ((clearedCombat?.encounterType || 'zone') === 'zone') {
                try {
                  energyBattle = await enterEnergyBattle(nextStage, nextSubStage);
                } catch (error) {
                  if (error.energyState) setEnergyState(stampEnergySnapshot(error.energyState));
                  setEnergyError(error.message);
                  setCombatNotice(error.message);
                  if (!options?.claimBeforeAdvance) {
                    applyCombatLootToInventory(clearedCombat?.totalLoot);
                  }
                  setCombatInitialState(null);
                  setCurrentView('hub');
                  return;
                }
              }

              const nextCombatState = initCombatSession({
                teamUnits: selectedAllies,
                encounterType: clearedCombat?.encounterType || 'zone',
                zoneStage: nextStage,
                subStage: nextSubStage,
                usedZone1Ids,
                carriedHpRatios,
                carriedLoot,
                speedMult: clearedCombat?.speedMult || 1,
                getTotalPower,
                synergy: calculateTeamSynergy(selectedAllies),
              });
              setCombatInitialState({
                ...nextCombatState,
                energyBattleId: energyBattle?.battleId || null,
                energyCost: energyBattle?.energyCost || 0,
              });
            }}
            onCompleteCombat={async (finalCombat) => {
              try {
                await resolveEnergyBattle(
                  finalCombat,
                  finalCombat?.phase === 'DEFEAT' ? 'defeat' : 'victory'
                );
              } catch (error) {
                setEnergyError(error.message);
                setCombatNotice(error.message);
              }
              if (!finalCombat?.isDemo && finalCombat?.totalLoot) {
                applyCombatLootToInventory(finalCombat.totalLoot);
              }
              setCurrentView('hub');
            }}
            onRestartDemo={async (endedCombat) => {
              try {
                await resolveEnergyBattle(
                  endedCombat,
                  endedCombat?.phase === 'DEFEAT' ? 'defeat' : 'victory'
                );
              } catch (error) {
                setEnergyError(error.message);
                setCombatNotice(error.message);
                setCurrentView('hub');
                return;
              }
              if (!endedCombat?.isDemo && endedCombat?.totalLoot) {
                applyCombatLootToInventory(endedCombat.totalLoot);
              }
              await handleStartTurnBasedCombat(
                endedCombat?.encounterType || 'zone',
                endedCombat?.zoneStage || 1,
                endedCombat?.subStage || 1,
                { dailyBossBounty: Boolean(endedCombat?.isDailyBossBounty) }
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
      {combatNotice && (
        <div className="fixed bottom-4 left-4 z-[60] pixel-frame px-4 py-2.5 text-xs sm:text-sm font-black text-rose-300">
          {combatNotice}
        </div>
      )}
    </div>
  );
}
