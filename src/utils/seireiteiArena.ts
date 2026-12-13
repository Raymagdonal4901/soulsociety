import { ARRANCAR_POOL } from '../data/arrancars';
import { CHARACTER_POOL } from '../data/characters';
import { REAPER_POOL } from '../data/reapers';
import { SEIREITEI_DIVISIONS } from '../data/seireiteiDivisions';

export interface ArenaPlayer {
  playerId: string;
  name: string;
  elo: number; // แต้มเริ่มต้น 1,000
  freeTicketsUsed: number; // สูงสุด 3 ครั้ง/วัน
  paidEntriesToday: number; // สูงสุด 10 ครั้ง/วัน
  soulBalance: number;
  squadSeat: number | null; // 1 - 13 หรือ null
}

export interface SeasonPoolState {
  seasonId: number;
  rewardPoolSoul: number; // เหรียญกองกลางรอแจกสิ้นซีซั่น
  totalBurnedSoul: number; // เหรียญที่ถูกเผาทิ้งถาวร (Zero Mint)
}

export const ARENA_CONFIG = {
  FREE_DAILY_TICKETS: 3,
  MAX_PAID_ENTRIES: 10,
  ENTRY_FEE_SOUL: 20, // ค่าตั๋วครั้งที่ 4 เป็นต้นไป
  PRE_BATTLE_BUFF_SOUL: 15, // ค่ายาโด๊ปแรงดันวิญญาณ
  DEFENSE_SWAP_SOUL: 10, // ค่าสลับทีมรับเกินโควตา
  K_FACTOR: 32, // ค่าความผันผวนของแต้ม ELO
  POOL_SPLIT_RATIO: 0.65, // 65% เข้ากองกลางรางวัล / 35% เผาทิ้งถาวร
};

// 1. คำนวณค่าธรรมเนียมเข้าเล่น + หักเผาเหรียญและแบ่งเข้ากองกลาง
export function processArenaEntry(
  player: ArenaPlayer,
  pool: SeasonPoolState,
  usePreBattleBuff: boolean
) {
  let ticketCost = 0;

  if (player.freeTicketsUsed < ARENA_CONFIG.FREE_DAILY_TICKETS) {
    player.freeTicketsUsed += 1;
  } else {
    if (player.paidEntriesToday >= ARENA_CONFIG.MAX_PAID_ENTRIES) {
      return { success: false as const, error: 'ใช้โควตาลงประลองครบสูงสุดของวันนี้แล้ว' };
    }
    ticketCost = ARENA_CONFIG.ENTRY_FEE_SOUL;
    player.paidEntriesToday += 1;
  }

  const buffCost = usePreBattleBuff ? ARENA_CONFIG.PRE_BATTLE_BUFF_SOUL : 0;
  const totalCost = ticketCost + buffCost;

  if (player.soulBalance < totalCost) {
    return { success: false as const, error: 'เหรียญ $SOUL ไม่เพียงพอ' };
  }

  // หักเหรียญผู้เล่น และแบ่งสัดส่วน "กองกลาง" vs "เผาทิ้ง"
  player.soulBalance -= totalCost;
  const toRewardPool = Math.floor(totalCost * ARENA_CONFIG.POOL_SPLIT_RATIO);
  const burnedAmount = totalCost - toRewardPool;

  pool.rewardPoolSoul += toRewardPool;
  pool.totalBurnedSoul += burnedAmount;

  return {
    success: true as const,
    totalCost,
    toRewardPool,
    burnedAmount,
    remainingSoul: player.soulBalance,
  };
}

// 2. คำนวณแต้ม ELO หลังจบแมตช์ (Standard Chess ELO Formula)
export function calculateEloChange(
  attackerElo: number,
  defenderElo: number,
  attackerWon: boolean
): { newAttackerElo: number; newDefenderElo: number; delta: number } {
  const expectedScore = 1 / (1 + Math.pow(10, (defenderElo - attackerElo) / 400));
  const actualScore = attackerWon ? 1 : 0;

  const delta = Math.round(ARENA_CONFIG.K_FACTOR * (actualScore - expectedScore));

  return {
    newAttackerElo: Math.max(800, attackerElo + delta),
    newDefenderElo: Math.max(800, defenderElo - delta),
    delta,
  };
}

// 3. ระบบล้างแค้น / ท้าชิงเดิมพัน (Revenge Bounty Duel)
export function resolveRevengeBounty(
  challenger: ArenaPlayer,
  target: ArenaPlayer,
  bountyAmount: number, // 50 - 200 $SOUL
  challengerWon: boolean,
  pool: SeasonPoolState
) {
  if (challenger.soulBalance < bountyAmount) {
    return { success: false as const, error: 'เหรียญ $SOUL ไม่พอวางเงินเดิมพันล้างแค้น' };
  }

  challenger.soulBalance -= bountyAmount;

  // เผาเหรียญ 30% ทันทีจากเงินเดิมพัน
  const burnCut = Math.floor(bountyAmount * 0.3);
  const prizePool = bountyAmount - burnCut;
  pool.totalBurnedSoul += burnCut;

  if (challengerWon) {
    // ชนะล้างแค้น: ได้เงินเดิมพันคืน + โบนัสจากกองกลางอีก 40% ของยอดวางเดิมพัน
    const bonusFromPool = Math.min(pool.rewardPoolSoul, Math.floor(bountyAmount * 0.4));
    pool.rewardPoolSoul -= bonusFromPool;
    challenger.soulBalance += prizePool + bonusFromPool;

    return {
      success: true as const,
      result: 'WIN' as const,
      netGain: prizePool + bonusFromPool - bountyAmount,
      burned: burnCut,
      bonusFromPool,
      payout: prizePool + bonusFromPool,
      targetId: target.playerId,
    };
  } else {
    // แพ้ล้างแค้น: เงินเดิมพัน 70% ไหลเข้ากองกลางซีซั่น
    pool.rewardPoolSoul += prizePool;
    return {
      success: true as const,
      result: 'LOSE' as const,
      netLoss: bountyAmount,
      burned: burnCut,
      toPool: prizePool,
      targetId: target.playerId,
    };
  }
}

// 4. แจกส่วนแบ่งกองกลางประจำสัปดาห์ (รีเซ็ตทุกวันจันทร์ 07:00 น.)
export function distributeWeeklySeasonRewards(
  rankedLeaderboard: ArenaPlayer[],
  pool: SeasonPoolState
) {
  const totalPool = pool.rewardPoolSoul;
  const distributions: { playerId: string; rank: number; tier: string; soulReward: number }[] = [];

  rankedLeaderboard.slice(0, 200).forEach((player, index) => {
    const rank = index + 1;
    let tier = '';
    let share = 0;

    if (rank <= 3) {
      tier = 'หัวหน้าใหญ่แห่งหน่วยพิทักษ์ (Top 3)';
      share = (totalPool * 0.35) / 3;
    } else if (rank <= 13) {
      tier = 'หัวหน้าหน่วย (Captain #4-#13)';
      share = (totalPool * 0.3) / 10;
    } else if (rank <= 50) {
      tier = 'รองหัวหน้าหน่วย (Lieutenant #14-#50)';
      share = (totalPool * 0.2) / 37;
    } else if (rank <= 200) {
      tier = 'นักสู้ลำดับขั้น (Seated Officer #51-#200)';
      share = (totalPool * 0.15) / 150;
    }

    const soulReward = Math.floor(share);
    if (soulReward > 0) {
      distributions.push({ playerId: player.playerId, rank, tier, soulReward });
    }
  });

  // รีเซ็ตยอดกองกลางสำหรับซีซั่นใหม่
  pool.rewardPoolSoul = 0;
  return distributions;
}

// --- Additional UI & Matchmaking Helpers ---

export interface ArenaSquadSeat {
  seatNumber: number; // 1..13
  divisionTitle: string;
  titleLabel: string;
  captainName: string;
  holderId: string;
  holderName: string;
  elo: number;
  power: number;
  isVacant: boolean;
  unit: Record<string, any>;
  teamUnits: Record<string, any>[];
}

export interface ArenaOpponent {
  playerId: string;
  name: string;
  title: string;
  elo: number;
  power: number;
  squadSeat: number | null;
  teamUnits: Record<string, any>[];
}

export interface ArenaBattleLog {
  id: string;
  type: 'defense_loss' | 'defense_win' | 'attack_win' | 'attack_loss' | 'revenge_win' | 'revenge_loss';
  opponentId: string;
  opponentName: string;
  opponentElo: number;
  opponentPower: number;
  opponentTeam: Record<string, any>[];
  eloDelta: number;
  timestampLabel: string;
  canRevenge: boolean;
  revengeResolved: boolean;
  bountyNote?: string;
}

export const INITIAL_SEASON_POOL: SeasonPoolState = {
  seasonId: 1,
  rewardPoolSoul: 48500,
  totalBurnedSoul: 21000,
};

function findUnitByPool(pool: Record<string, any>[], id: number, fallbackIdx = 0) {
  return pool.find((u) => Number(u.id) === id) || pool[fallbackIdx] || pool[0];
}

export function buildInitialSquadSeats(): ArenaSquadSeat[] {
  const capList = CHARACTER_POOL;
  const arrList = ARRANCAR_POOL;
  const reapList = REAPER_POOL;

  const seatConfigs: Array<{
    seat: number;
    titleLabel: string;
    captainName: string;
    holderName: string;
    elo: number;
    power: number;
    isVacant?: boolean;
    unit: Record<string, any>;
    mates: Record<string, any>[];
  }> = [
    {
      seat: 1,
      titleLabel: 'หัวหน้าใหญ่',
      captainName: 'ยามาโมโตะ เก็นริวไซ',
      holderName: 'ยามาโมโตะ เก็นริวไซ',
      elo: 2980,
      power: 28400,
      unit: findUnitByPool(capList, 11, 10),
      mates: [findUnitByPool(capList, 12, 11), findUnitByPool(capList, 13, 12)],
    },
    {
      seat: 2,
      titleLabel: 'หน่วยพิทักษ์ที่ 2',
      captainName: 'ซุยฟง (ลอบเร้น)',
      holderName: 'ซุยฟง · เงาพริบตา',
      elo: 2740,
      power: 25900,
      unit: findUnitByPool(capList, 9, 8),
      mates: [findUnitByPool(reapList, 3, 2), findUnitByPool(reapList, 5, 4)],
    },
    {
      seat: 3,
      titleLabel: 'หน่วยพิทักษ์ที่ 3',
      captainName: 'ฮายาเตะ ชิออน',
      holderName: 'ฮายาเตะ ชิออน',
      elo: 2685,
      power: 25100,
      unit: findUnitByPool(capList, 7, 6),
      mates: [findUnitByPool(reapList, 2, 1), findUnitByPool(capList, 8, 7)],
    },
    {
      seat: 4,
      titleLabel: 'หน่วยพิทักษ์ที่ 4',
      captainName: 'สึคิคาเงะ ชิโอริ',
      holderName: 'สึคิคาเงะ ชิโอริ',
      elo: 2610,
      power: 24300,
      unit: findUnitByPool(capList, 2, 1),
      mates: [findUnitByPool(reapList, 10, 9), findUnitByPool(capList, 6, 5)],
    },
    {
      seat: 5,
      titleLabel: 'หน่วยพิทักษ์ที่ 5',
      captainName: 'คุโรคาเสะ ชิน',
      holderName: 'คุโรคาเสะ ชิน',
      elo: 2575,
      power: 24150,
      unit: findUnitByPool(capList, 6, 5),
      mates: [findUnitByPool(arrList, 1, 0), findUnitByPool(reapList, 4, 3)],
    },
    {
      seat: 6,
      titleLabel: 'หน่วยพิทักษ์ที่ 6',
      captainName: 'คุจิกิ เบียคุยะ',
      holderName: 'คุจิกิ เซ็นคาเงะ',
      elo: 2540,
      power: 24800,
      unit: findUnitByPool(capList, 3, 2),
      mates: [findUnitByPool(capList, 14, 13), findUnitByPool(reapList, 6, 5)],
    },
    {
      seat: 7,
      titleLabel: 'หน่วยพิทักษ์ที่ 7',
      captainName: 'โอวกอน มิโดริ',
      holderName: 'โอวกอน มิโดริ',
      elo: 2495,
      power: 23600,
      unit: findUnitByPool(capList, 15, 14),
      mates: [findUnitByPool(reapList, 9, 8), findUnitByPool(capList, 4, 3)],
    },
    {
      seat: 8,
      titleLabel: 'หน่วยพิทักษ์ที่ 8',
      captainName: 'คาเซมารุ ริว',
      holderName: 'คาเซมารุ ริว',
      elo: 2460,
      power: 23100,
      unit: findUnitByPool(capList, 10, 9),
      mates: [findUnitByPool(reapList, 7, 6), findUnitByPool(capList, 1, 0)],
    },
    {
      seat: 9,
      titleLabel: 'หน่วยพิทักษ์ที่ 9',
      captainName: 'โคการาชิ มิโดริ',
      holderName: 'โคการาชิ มิโดริ',
      elo: 2420,
      power: 22400,
      unit: findUnitByPool(capList, 8, 7),
      mates: [findUnitByPool(reapList, 8, 7), findUnitByPool(capList, 5, 4)],
    },
    {
      seat: 10,
      titleLabel: 'หน่วยพิทักษ์ที่ 10',
      captainName: 'โทชิโร่ ฮิตสึกายะ',
      holderName: 'โทชิโร่ · เหมันต์',
      elo: 2510,
      power: 24500,
      unit: findUnitByPool(capList, 5, 4),
      mates: [findUnitByPool(reapList, 10, 9), findUnitByPool(capList, 2, 1)],
    },
    {
      seat: 11,
      titleLabel: 'หน่วยพิทักษ์ที่ 11',
      captainName: 'เคมปาจิ ซาราคิ',
      holderName: 'เคมปาจิ · ไรงะ',
      elo: 2630,
      power: 24950,
      unit: findUnitByPool(capList, 1, 0),
      mates: [findUnitByPool(reapList, 7, 6), findUnitByPool(arrList, 7, 6)],
    },
    {
      seat: 12,
      titleLabel: 'หน่วยพิทักษ์ที่ 12',
      captainName: 'คุโรซึจิ มายูริ',
      holderName: 'คาราคุริ · นีโอ',
      elo: 2390,
      power: 22100,
      unit: findUnitByPool(capList, 12, 11),
      mates: [findUnitByPool(reapList, 11, 10), findUnitByPool(arrList, 4, 3)],
    },
    {
      seat: 13,
      titleLabel: 'หน่วยพิทักษ์ที่ 13',
      captainName: 'ตำแหน่งว่าง',
      holderName: 'ว่าง (Vacant)',
      elo: 1850,
      power: 16200,
      isVacant: true,
      unit: findUnitByPool(capList, 4, 3),
      mates: [findUnitByPool(reapList, 1, 0), findUnitByPool(reapList, 2, 1)],
    },
  ];

  return seatConfigs.map((cfg) => {
    const divMeta = SEIREITEI_DIVISIONS.find((d) => d.id === cfg.seat);
    return {
      seatNumber: cfg.seat,
      divisionTitle: divMeta?.name || `หน่วยที่ ${cfg.seat}`,
      titleLabel: cfg.titleLabel,
      captainName: cfg.captainName,
      holderId: `npc_seat_${cfg.seat}`,
      holderName: cfg.holderName,
      elo: cfg.elo,
      power: cfg.power,
      isVacant: Boolean(cfg.isVacant),
      unit: cfg.unit,
      teamUnits: [cfg.unit, ...cfg.mates],
    };
  });
}

export function buildRankedOpponents(playerElo: number): ArenaOpponent[] {
  const capList = CHARACTER_POOL;
  const arrList = ARRANCAR_POOL;
  const reapList = REAPER_POOL;

  const base = [
    {
      playerId: 'rival_1',
      name: 'Kenji_Zero',
      title: 'รองหัวหน้าหน่วย 11',
      eloOffset: -65,
      power: 16900,
      squadSeat: null,
      teamUnits: [
        findUnitByPool(reapList, 7, 6),
        findUnitByPool(capList, 1, 0),
        findUnitByPool(reapList, 2, 1),
      ],
    },
    {
      playerId: 'rival_2',
      name: 'Vesper_Sama',
      title: 'นักรบฮูเอโกมุนโด้',
      eloOffset: +15,
      power: 18400,
      squadSeat: null,
      teamUnits: [
        findUnitByPool(arrList, 1, 0),
        findUnitByPool(arrList, 3, 2),
        findUnitByPool(reapList, 4, 3),
      ],
    },
    {
      playerId: 'rival_3',
      name: 'SakuraBlade',
      title: 'หัวหน้าหน่วย 6 (สำรอง)',
      eloOffset: +85,
      power: 20200,
      squadSeat: 6,
      teamUnits: [
        findUnitByPool(capList, 3, 2),
        findUnitByPool(capList, 5, 4),
        findUnitByPool(capList, 2, 1),
      ],
    },
    {
      playerId: 'rival_4',
      name: 'AzurePantera',
      title: 'จอมทัพอารันคาร์',
      eloOffset: +155,
      power: 22600,
      squadSeat: null,
      teamUnits: [
        findUnitByPool(arrList, 7, 6),
        findUnitByPool(arrList, 5, 4),
        findUnitByPool(capList, 6, 5),
      ],
    },
  ];

  return base.map((item) => ({
    playerId: item.playerId,
    name: item.name,
    title: item.title,
    elo: Math.max(850, playerElo + item.eloOffset),
    power: item.power,
    squadSeat: item.squadSeat,
    teamUnits: item.teamUnits,
  }));
}

export function buildInitialBattleLogs(playerElo: number): ArenaBattleLog[] {
  const capList = CHARACTER_POOL;
  const arrList = ARRANCAR_POOL;
  const reapList = REAPER_POOL;

  return [
    {
      id: 'log_init_1',
      type: 'defense_loss',
      opponentId: 'rev_attacker_1',
      opponentName: 'Grimm_Espada06',
      opponentElo: Math.max(950, playerElo + 25),
      opponentPower: 18850,
      opponentTeam: [
        findUnitByPool(arrList, 7, 6),
        findUnitByPool(reapList, 5, 4),
        findUnitByPool(capList, 4, 3),
      ],
      eloDelta: -14,
      timestampLabel: '18 นาทีที่แล้ว',
      canRevenge: true,
      revengeResolved: false,
    },
    {
      id: 'log_init_2',
      type: 'defense_loss',
      opponentId: 'rev_attacker_2',
      opponentName: 'Byakuya_Senbon',
      opponentElo: Math.max(920, playerElo - 15),
      opponentPower: 17420,
      opponentTeam: [
        findUnitByPool(capList, 3, 2),
        findUnitByPool(reapList, 8, 7),
        findUnitByPool(reapList, 1, 0),
      ],
      eloDelta: -17,
      timestampLabel: '1 ชั่วโมงที่แล้ว',
      canRevenge: true,
      revengeResolved: false,
    },
    {
      id: 'log_init_3',
      type: 'defense_win',
      opponentId: 'rev_attacker_3',
      opponentName: 'HollowHunter_99',
      opponentElo: Math.max(880, playerElo - 85),
      opponentPower: 14900,
      opponentTeam: [
        findUnitByPool(reapList, 2, 1),
        findUnitByPool(reapList, 6, 5),
        findUnitByPool(reapList, 10, 9),
      ],
      eloDelta: +11,
      timestampLabel: '3 ชั่วโมงที่แล้ว',
      canRevenge: false,
      revengeResolved: false,
    },
  ];
}

export function buildFullRankedLeaderboard(
  player: ArenaPlayer,
  seats: ArenaSquadSeat[]
): ArenaPlayer[] {
  const list: ArenaPlayer[] = seats
    .filter((s) => !s.isVacant && s.holderId !== player.playerId)
    .map((s) => ({
      playerId: s.holderId,
      name: s.holderName,
      elo: s.elo,
      freeTicketsUsed: 3,
      paidEntriesToday: 2,
      soulBalance: 1500,
      squadSeat: s.seatNumber,
    }));

  list.push({ ...player });

  for (let i = list.length; i < 200; i += 1) {
    list.push({
      playerId: `ladder_npc_${i + 1}`,
      name: `Shinigami_${String(i + 1).padStart(3, '0')}`,
      elo: Math.max(850, 2320 - i * 7),
      freeTicketsUsed: 2,
      paidEntriesToday: 0,
      soulBalance: 400,
      squadSeat: null,
    });
  }

  return list.sort((a, b) => b.elo - a.elo);
}
