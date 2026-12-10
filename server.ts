import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import type { Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, '.data');
const STATE_FILE = path.join(DATA_DIR, 'market-state.json');

interface MarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  itemType: 'unit' | 'weapon' | 'mask' | 'resource';
  itemName: string;
  subtitle: string;
  rarity: string;
  price: number;
  image: string;
  amount?: number;
  createdAt: number;
  payload: Record<string, unknown>;
}

interface TradeRecord {
  id: string;
  mode: 'p2p' | 'instant';
  itemType: string;
  itemName: string;
  rarity: string;
  price: number;
  taxBurned: number;
  sellerNet: number;
  sellerName: string;
  buyerName: string;
  timestamp: number;
}

interface MarketState {
  listings: MarketListing[];
  tradeHistory: TradeRecord[];
  burnedTotalSoul: number;
  pendingPayouts: Record<string, number>;
}

const SEED_LISTINGS: MarketListing[] = [
  {
    id: 'mkt_seed_1',
    sellerId: 'npc_byakuya',
    sellerName: 'คุจิกิ เบียคุยะ',
    itemType: 'unit',
    itemName: 'Coyote Starrk',
    subtitle: 'เอสปาด้า #1 • ATK 105 · SPD 138',
    rarity: 'SS',
    price: 380,
    image: '/arrancars/arrancar_30.png',
    createdAt: Date.now() - 1000 * 60 * 18,
    payload: {
      faction: 'arrancar',
      templateId: 30,
      id: 30,
      name: 'Coyote Starrk',
      squad: 'เอสปาด้า #1',
      rarity: 'SS',
      level: 1,
      baseAtk: 105,
      def: 35,
      speed: 138,
      crt: 18,
      releaseStage: 1,
      release2Image: '/arrancars/arrancar_30_r2.png',
      resurreccionName: 'ลอส โลบอส พริมร่า • เซกุนด้า เอตาป้า',
      auraColor: '#f59e0b',
      release2Bonus: 105,
      image: '/arrancars/arrancar_30.png',
    },
  },
  {
    id: 'mkt_seed_2',
    sellerId: 'npc_urahara',
    sellerName: 'อุราฮาร่า คิสึเกะ',
    itemType: 'weapon',
    itemName: 'เรียวจิน จักกะ +4',
    subtitle: 'เพลิง · +115 ATK · ดาเมจบอส +24%',
    rarity: 'SSR',
    price: 220,
    image: '/weapons/weapon_11_v2.png',
    createdAt: Date.now() - 1000 * 60 * 12,
    payload: {
      id: 11,
      templateId: 11,
      name: 'เรียวจิน จักกะ',
      evolvedName: 'บังไค • เพลิงสุริยันเรียวจิน',
      rarity: 'SSR',
      upgradeLv: 4,
      bonusAtk: 115,
      element: 'fire',
      image: '/weapons/weapon_11.png',
      evolvedImage: '/weapons/weapon_11_v2.png',
      stage3Image: '/weapons/weapon_11_v3.png',
      substats: [
        { type: 'bossDmg', label: 'ดาเมจบอส +%', value: 24 },
        { type: 'soulDrop', label: 'ดรอป $SOUL +%', value: 16 },
      ],
    },
  },
  {
    id: 'mkt_seed_3',
    sellerId: 'npc_shinji',
    sellerName: 'ฮิราโกะ ชินจิ',
    itemType: 'mask',
    itemName: 'หน้ากากมงกุฎปีกมังกร',
    subtitle: 'โหมดบังไคคลั่ง · ความทนทาน 100/100',
    rarity: 'SS',
    price: 240,
    image: '/masks/mask_22.png',
    createdAt: Date.now() - 1000 * 60 * 9,
    payload: {
      id: 22,
      templateId: 22,
      name: 'หน้ากากมงกุฎปีกมังกร',
      style: 'หน้ากากปีกมังกร',
      rarity: 'SS',
      bonusAtk: 142,
      durability: 100,
      maxDurability: 100,
      image: '/masks/mask_22.png',
    },
  },
  {
    id: 'mkt_seed_4',
    sellerId: 'npc_kyoraku',
    sellerName: 'เคียวราคุ ชุนซุย',
    itemType: 'weapon',
    itemName: 'เซ็มบงซากุระ +2',
    subtitle: 'ความมืด · +68 ATK · คริติคอล +12%',
    rarity: 'Epic',
    price: 160,
    image: '/weapons/weapon_06.png',
    createdAt: Date.now() - 1000 * 60 * 5,
    payload: {
      id: 6,
      templateId: 6,
      name: 'เซ็มบงซากุระ',
      evolvedName: 'บังไค • เซ็มบงซากุระ คาเงโยชิ',
      rarity: 'Epic',
      upgradeLv: 2,
      bonusAtk: 68,
      element: 'shadow',
      image: '/weapons/weapon_06.png',
      evolvedImage: '/weapons/weapon_06_v2.png',
      substats: [{ type: 'critRate', label: 'คริติคอล +%', value: 12 }],
    },
  },
  {
    id: 'mkt_seed_5',
    sellerId: 'npc_mayuri',
    sellerName: 'คุโรซึจิ มายูริ',
    itemType: 'resource',
    itemName: 'แร่เรชิบริสุทธิ์ x20',
    subtitle: 'วัตถุดิบตีบวกดาบฟันวิญญาณ',
    rarity: 'B',
    price: 95,
    amount: 20,
    image: 'resource:reishiOre',
    createdAt: Date.now() - 1000 * 60 * 3,
    payload: {
      resourceKey: 'reishiOre',
      amount: 20,
      label: 'แร่เรชิ',
    },
  },
  {
    id: 'mkt_seed_6',
    sellerId: 'npc_ukitake',
    sellerName: 'อุคิทาเกะ จูชิโร่',
    itemType: 'resource',
    itemName: 'บัตรผ่านประตูนรก x2',
    subtitle: 'บัตรเข้าท้าทายดันเจี้ยนมิตินรก',
    rarity: 'A',
    price: 130,
    amount: 2,
    image: 'resource:hellTicket',
    createdAt: Date.now() - 1000 * 60 * 1,
    payload: {
      resourceKey: 'hellTicket',
      amount: 2,
      label: 'บัตรนรก',
    },
  },
];

function loadMarketState(): MarketState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<MarketState>;
      return {
        listings: Array.isArray(parsed.listings) ? parsed.listings : [...SEED_LISTINGS],
        tradeHistory: Array.isArray(parsed.tradeHistory) ? parsed.tradeHistory : [],
        burnedTotalSoul: typeof parsed.burnedTotalSoul === 'number' ? parsed.burnedTotalSoul : 0,
        pendingPayouts: parsed.pendingPayouts && typeof parsed.pendingPayouts === 'object' ? parsed.pendingPayouts : {},
      };
    }
  } catch {
    // Fall back to clean seed state if state file cannot be parsed
  }
  return {
    listings: [...SEED_LISTINGS],
    tradeHistory: [],
    burnedTotalSoul: 0,
    pendingPayouts: {},
  };
}

let state: MarketState = loadMarketState();

function persistState() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

const sseClients = new Set<Response>();
let wss: WebSocketServer | null = null;

function getOnlineCount(): number {
  const wsCount = wss ? wss.clients.size : 0;
  return Math.max(1, wsCount + sseClients.size);
}

function buildPublicSnapshot(sellerId?: string) {
  return {
    listings: state.listings,
    tradeHistory: state.tradeHistory.slice(0, 30),
    burnedTotalSoul: state.burnedTotalSoul,
    onlineCount: getOnlineCount(),
    pendingPayout: sellerId ? state.pendingPayouts[sellerId] || 0 : 0,
  };
}

function broadcastEvent(eventType: string, extra: Record<string, unknown> = {}) {
  const basePayload = {
    type: eventType,
    listings: state.listings,
    tradeHistory: state.tradeHistory.slice(0, 30),
    burnedTotalSoul: state.burnedTotalSoul,
    onlineCount: getOnlineCount(),
    pendingPayouts: state.pendingPayouts,
    ...extra,
  };
  const serialized = JSON.stringify(basePayload);

  if (wss) {
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  for (const res of sseClients) {
    try {
      res.write(`data: ${serialized}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

function clampPrice(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 50;
  return Math.max(10, Math.min(99999, Math.round(num)));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // SSE stream fallback
  app.get('/api/market/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    sseClients.add(res);
    const sellerId = typeof req.query.sellerId === 'string' ? req.query.sellerId : undefined;
    res.write(
      `data: ${JSON.stringify({
        type: 'market:init',
        ...buildPublicSnapshot(sellerId),
        pendingPayouts: state.pendingPayouts,
      })}\n\n`
    );

    broadcastEvent('market:presence');

    req.on('close', () => {
      sseClients.delete(res);
      broadcastEvent('market:presence');
    });
  });

  // Get live market snapshot
  app.get('/api/market/state', (req: Request, res: Response) => {
    const sellerId = typeof req.query.sellerId === 'string' ? req.query.sellerId : undefined;
    res.json({ ok: true, ...buildPublicSnapshot(sellerId) });
  });

  // List an item onto the real-time P2P market
  app.post('/api/market/list', (req: Request, res: Response) => {
    const body = req.body || {};
    const sellerId = String(body.sellerId || '').trim();
    const sellerName = String(body.sellerName || 'นักรบวิญญาณ').trim().slice(0, 32) || 'นักรบวิญญาณ';
    const itemType = body.itemType;
    const itemName = String(body.itemName || '').trim().slice(0, 64);
    const subtitle = String(body.subtitle || '').trim().slice(0, 96);
    const rarity = String(body.rarity || 'B').trim().slice(0, 10);
    const price = clampPrice(body.price);
    const image = String(body.image || '').trim();
    const amount = body.amount ? Math.max(1, Math.round(Number(body.amount))) : undefined;
    const payload = body.payload && typeof body.payload === 'object' ? body.payload : {};

    if (!sellerId || !['unit', 'weapon', 'mask', 'resource'].includes(itemType) || !itemName) {
      res.status(400).json({ ok: false, error: 'ข้อมูลสินค้าสำหรับลงขายไม่ครบถ้วน' });
      return;
    }

    const listing: MarketListing = {
      id: `mkt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sellerId,
      sellerName,
      itemType,
      itemName,
      subtitle,
      rarity,
      price,
      image,
      amount,
      createdAt: Date.now(),
      payload,
    };

    state.listings = [listing, ...state.listings];
    persistState();
    broadcastEvent('market:listed', { listing });

    res.json({
      ok: true,
      listing,
      ...buildPublicSnapshot(sellerId),
    });
  });

  // Buy a P2P listing atomically
  app.post('/api/market/buy', (req: Request, res: Response) => {
    const body = req.body || {};
    const listingId = String(body.listingId || '').trim();
    const buyerId = String(body.buyerId || '').trim();
    const buyerName = String(body.buyerName || 'นักรบนิรนาม').trim().slice(0, 32) || 'นักรบนิรนาม';

    const idx = state.listings.findIndex((item) => item.id === listingId);
    if (idx === -1) {
      res.status(409).json({ ok: false, error: 'สินค้ารายการนี้ถูกซื้อไปแล้วหรือถูกยกเลิก' });
      return;
    }

    const listing = state.listings[idx];
    if (buyerId && listing.sellerId === buyerId) {
      res.status(400).json({ ok: false, error: 'ไม่สามารถซื้อสินค้าที่คุณตั้งขายเองได้ (กดยกเลิกเพื่อรับคืน)' });
      return;
    }

    state.listings.splice(idx, 1);

    const taxBurned = Math.max(1, Math.round(listing.price * 0.08));
    const sellerNet = Math.max(1, listing.price - taxBurned);
    state.burnedTotalSoul += taxBurned;
    state.pendingPayouts[listing.sellerId] = (state.pendingPayouts[listing.sellerId] || 0) + sellerNet;

    const trade: TradeRecord = {
      id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mode: 'p2p',
      itemType: listing.itemType,
      itemName: listing.itemName,
      rarity: listing.rarity,
      price: listing.price,
      taxBurned,
      sellerNet,
      sellerName: listing.sellerName,
      buyerName,
      timestamp: Date.now(),
    };

    state.tradeHistory = [trade, ...state.tradeHistory].slice(0, 30);
    persistState();
    broadcastEvent('market:sold', {
      trade,
      soldListingId: listing.id,
      sellerId: listing.sellerId,
      sellerNet,
    });

    res.json({
      ok: true,
      listing,
      trade,
      ...buildPublicSnapshot(buyerId),
    });
  });

  // Update listing price
  app.post('/api/market/update-price', (req: Request, res: Response) => {
    const body = req.body || {};
    const listingId = String(body.listingId || '').trim();
    const sellerId = String(body.sellerId || '').trim();
    const nextPrice = clampPrice(body.price);

    const target = state.listings.find((item) => item.id === listingId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'ไม่พบรายการขายนี้แล้ว' });
      return;
    }
    if (target.sellerId !== sellerId) {
      res.status(403).json({ ok: false, error: 'คุณไม่ใช่เจ้าของรายการนี้' });
      return;
    }

    target.price = nextPrice;
    persistState();
    broadcastEvent('market:updated', { listing: target });

    res.json({
      ok: true,
      listing: target,
      ...buildPublicSnapshot(sellerId),
    });
  });

  // Cancel own listing & return item
  app.post('/api/market/cancel', (req: Request, res: Response) => {
    const body = req.body || {};
    const listingId = String(body.listingId || '').trim();
    const sellerId = String(body.sellerId || '').trim();

    const idx = state.listings.findIndex((item) => item.id === listingId);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'รายการนี้ถูกขายไปแล้วหรือไม่พบ' });
      return;
    }

    const listing = state.listings[idx];
    if (listing.sellerId !== sellerId) {
      res.status(403).json({ ok: false, error: 'ไม่สามารถยกเลิกรายการของผู้เล่นอื่นได้' });
      return;
    }

    state.listings.splice(idx, 1);
    persistState();
    broadcastEvent('market:cancelled', { listingId: listing.id });

    res.json({
      ok: true,
      listing,
      ...buildPublicSnapshot(sellerId),
    });
  });

  // Instant live sell to central market liquidity pool (immediate $SOUL payout + real-time trade broadcast)
  app.post('/api/market/instant-sell', (req: Request, res: Response) => {
    const body = req.body || {};
    const sellerId = String(body.sellerId || '').trim();
    const sellerName = String(body.sellerName || 'นักรบวิญญาณ').trim().slice(0, 32) || 'นักรบวิญญาณ';
    const itemType = String(body.itemType || 'weapon');
    const itemName = String(body.itemName || '').trim().slice(0, 64);
    const rarity = String(body.rarity || 'B').trim().slice(0, 10);
    const price = clampPrice(body.price);

    if (!sellerId || !itemName) {
      res.status(400).json({ ok: false, error: 'ข้อมูลสินค้าไม่ครบถ้วน' });
      return;
    }

    const taxBurned = Math.max(1, Math.round(price * 0.08));
    const sellerNet = Math.max(1, price - taxBurned);
    state.burnedTotalSoul += taxBurned;

    const trade: TradeRecord = {
      id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      mode: 'instant',
      itemType,
      itemName,
      rarity,
      price,
      taxBurned,
      sellerNet,
      sellerName,
      buyerName: 'กองคลังกลางเซเรเทย์',
      timestamp: Date.now(),
    };

    state.tradeHistory = [trade, ...state.tradeHistory].slice(0, 30);
    persistState();
    broadcastEvent('market:trade', { trade });

    res.json({
      ok: true,
      trade,
      sellerNet,
      taxBurned,
      ...buildPublicSnapshot(sellerId),
    });
  });

  // Claim earned $SOUL from P2P sales
  app.post('/api/market/claim', (req: Request, res: Response) => {
    const body = req.body || {};
    const sellerId = String(body.sellerId || '').trim();
    if (!sellerId) {
      res.status(400).json({ ok: false, error: 'missing sellerId' });
      return;
    }

    const amount = state.pendingPayouts[sellerId] || 0;
    if (amount > 0) {
      delete state.pendingPayouts[sellerId];
      persistState();
    }

    res.json({
      ok: true,
      claimedAmount: amount,
      ...buildPublicSnapshot(sellerId),
    });
  });

  const distDir = path.join(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  wss = new WebSocketServer({ server, path: '/ws/market' });

  wss.on('connection', (socket: WebSocket) => {
    socket.send(
      JSON.stringify({
        type: 'market:init',
        ...buildPublicSnapshot(),
        pendingPayouts: state.pendingPayouts,
      })
    );
    broadcastEvent('market:presence');

    socket.on('close', () => {
      broadcastEvent('market:presence');
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
