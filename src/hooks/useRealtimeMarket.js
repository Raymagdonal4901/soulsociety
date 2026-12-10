import { useCallback, useEffect, useRef, useState } from 'react';
import { INITIAL_MARKET_LISTINGS } from '../data/economySchema';

const PLAYER_ID_KEY = 'bleach_market_tab_player_id';
const PLAYER_NAME_KEY = 'bleach_market_player_name';

function getOrCreateTabPlayerId() {
  try {
    let id = sessionStorage.getItem(PLAYER_ID_KEY);
    if (!id) {
      id = `plr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      sessionStorage.setItem(PLAYER_ID_KEY, id);
    }
    return id;
  } catch {
    return `plr_${Math.random().toString(36).slice(2, 9)}`;
  }
}

function getSavedPlayerName() {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || 'AchowYz';
  } catch {
    return 'AchowYz';
  }
}

export function useRealtimeMarket({ onReceivePayout, onSyncBurnedTotal } = {}) {
  const [playerId] = useState(() => getOrCreateTabPlayerId());
  const [sellerName, setSellerNameState] = useState(() => getSavedPlayerName());
  const [listings, setListings] = useState(() =>
    INITIAL_MARKET_LISTINGS.map((item) => ({
      id: item.id,
      sellerId: 'npc_seed',
      sellerName: item.sellerName,
      itemType: item.itemType,
      itemName: item.title,
      subtitle: item.subtitle,
      rarity: item.rarity,
      price: item.priceSoul,
      image: item.image,
      createdAt: Date.now(),
      payload: item.payload,
    }))
  );
  const [tradeHistory, setTradeHistory] = useState([]);
  const [burnedTotalSoul, setBurnedTotalSoul] = useState(0);
  const [onlineCount, setOnlineCount] = useState(1);
  const [connectionMode, setConnectionMode] = useState('connecting'); // 'ws' | 'sse' | 'offline'

  const payoutCallbackRef = useRef(onReceivePayout);
  const burnedCallbackRef = useRef(onSyncBurnedTotal);
  const claimingRef = useRef(false);

  useEffect(() => {
    payoutCallbackRef.current = onReceivePayout;
    burnedCallbackRef.current = onSyncBurnedTotal;
  }, [onReceivePayout, onSyncBurnedTotal]);

  const setSellerName = useCallback((nextName) => {
    const clean = String(nextName || '').trim().slice(0, 24) || 'AchowYz';
    setSellerNameState(clean);
    try {
      localStorage.setItem(PLAYER_NAME_KEY, clean);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const claimPendingPayout = useCallback(async () => {
    if (claimingRef.current) return 0;
    claimingRef.current = true;
    try {
      const res = await fetch('/api/market/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId: playerId }),
      });
      if (!res.ok) return 0;
      const data = await res.json();
      if (data.claimedAmount > 0 && payoutCallbackRef.current) {
        payoutCallbackRef.current(data.claimedAmount);
      }
      return data.claimedAmount || 0;
    } catch {
      return 0;
    } finally {
      claimingRef.current = false;
    }
  }, [playerId]);

  const applyServerSnapshot = useCallback(
    (data) => {
      if (!data || typeof data !== 'object') return;
      if (Array.isArray(data.listings)) setListings(data.listings);
      if (Array.isArray(data.tradeHistory)) setTradeHistory(data.tradeHistory);
      if (typeof data.burnedTotalSoul === 'number') {
        setBurnedTotalSoul(data.burnedTotalSoul);
        if (burnedCallbackRef.current) {
          burnedCallbackRef.current(data.burnedTotalSoul);
        }
      }
      if (typeof data.onlineCount === 'number') {
        setOnlineCount(data.onlineCount);
      }
      const myPending =
        typeof data.pendingPayout === 'number'
          ? data.pendingPayout
          : data.pendingPayouts && typeof data.pendingPayouts[playerId] === 'number'
            ? data.pendingPayouts[playerId]
            : 0;
      if (myPending > 0) {
        void claimPendingPayout();
      }
    },
    [claimPendingPayout, playerId]
  );

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch(`/api/market/state?sellerId=${encodeURIComponent(playerId)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.ok) applyServerSnapshot(data);
    } catch {
      // Keep current snapshot if offline
    }
  }, [applyServerSnapshot, playerId]);

  useEffect(() => {
    let closed = false;
    let ws = null;
    let eventSource = null;
    let reconnectTimer = null;

    const connectSseFallback = () => {
      if (closed || eventSource) return;
      try {
        eventSource = new EventSource(`/api/market/stream?sellerId=${encodeURIComponent(playerId)}`);
        eventSource.onopen = () => {
          if (!closed) setConnectionMode('sse');
        };
        eventSource.onmessage = (ev) => {
          if (closed) return;
          try {
            const payload = JSON.parse(ev.data);
            applyServerSnapshot(payload);
          } catch {
            // Ignore malformed SSE event
          }
        };
        eventSource.onerror = () => {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          if (!closed) {
            setConnectionMode('offline');
            reconnectTimer = setTimeout(connectRealtime, 4000);
          }
        };
      } catch {
        setConnectionMode('offline');
      }
    };

    const connectRealtime = () => {
      if (closed) return;
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${proto}//${window.location.host}/ws/market`);
        let openedOnce = false;

        ws.onopen = () => {
          openedOnce = true;
          if (!closed) {
            setConnectionMode('ws');
            void refreshState();
          }
        };

        ws.onmessage = (ev) => {
          if (closed) return;
          try {
            const payload = JSON.parse(ev.data);
            applyServerSnapshot(payload);
          } catch {
            // Ignore invalid message
          }
        };

        ws.onerror = () => {
          if (!openedOnce && !closed) {
            ws?.close();
          }
        };

        ws.onclose = () => {
          if (closed) return;
          if (!openedOnce) {
            connectSseFallback();
          } else {
            setConnectionMode('connecting');
            reconnectTimer = setTimeout(connectRealtime, 3000);
          }
        };
      } catch {
        connectSseFallback();
      }
    };

    fetch(`/api/market/state?sellerId=${encodeURIComponent(playerId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!closed && data?.ok) applyServerSnapshot(data);
      })
      .catch(() => {
        // Ignore offline initial fetch error
      });
    connectRealtime();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
      if (eventSource) eventSource.close();
    };
  }, [applyServerSnapshot, playerId, refreshState]);

  const listItem = useCallback(
    async ({ itemType, itemName, subtitle, rarity, price, image, amount, payload }) => {
      const res = await fetch('/api/market/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: playerId,
          sellerName,
          itemType,
          itemName,
          subtitle,
          rarity,
          price,
          image,
          amount,
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'ลงขายไม่สำเร็จ');
      }
      applyServerSnapshot(data);
      return data;
    },
    [applyServerSnapshot, playerId, sellerName]
  );

  const buyItem = useCallback(
    async (listingId) => {
      const res = await fetch('/api/market/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId,
          buyerId: playerId,
          buyerName: sellerName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'ซื้อสินค้าไม่สำเร็จ');
      }
      applyServerSnapshot(data);
      return data;
    },
    [applyServerSnapshot, playerId, sellerName]
  );

  const cancelListing = useCallback(
    async (listingId) => {
      const res = await fetch('/api/market/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId,
          sellerId: playerId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'ยกเลิกรายการไม่สำเร็จ');
      }
      applyServerSnapshot(data);
      return data;
    },
    [applyServerSnapshot, playerId]
  );

  const updateListingPrice = useCallback(
    async (listingId, price) => {
      const res = await fetch('/api/market/update-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId,
          sellerId: playerId,
          price,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'ปรับราคาไม่สำเร็จ');
      }
      applyServerSnapshot(data);
      return data;
    },
    [applyServerSnapshot, playerId]
  );

  const instantSellItem = useCallback(
    async ({ itemType, itemName, rarity, price }) => {
      const res = await fetch('/api/market/instant-sell', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: playerId,
          sellerName,
          itemType,
          itemName,
          rarity,
          price,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'ขายด่วนไม่สำเร็จ');
      }
      applyServerSnapshot(data);
      return data;
    },
    [applyServerSnapshot, playerId, sellerName]
  );

  return {
    playerId,
    sellerName,
    setSellerName,
    listings,
    tradeHistory,
    burnedTotalSoul,
    onlineCount,
    connectionMode,
    refreshState,
    listItem,
    buyItem,
    cancelListing,
    updateListingPrice,
    instantSellItem,
  };
}
