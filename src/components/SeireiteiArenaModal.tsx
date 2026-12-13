import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Flame,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import seireiteiArenaHall from '../assets/images/seireitei_arena_hall_1797091525524.jpg';
import { enrichUnitStats } from '../data/economySchema';
import { computeEffectiveCombatPower } from '../utils/gameEconomy';
import {
  ARENA_CONFIG,
  ArenaBattleLog,
  ArenaOpponent,
  ArenaPlayer,
  ArenaSquadSeat,
  SeasonPoolState,
  buildFullRankedLeaderboard,
  buildRankedOpponents,
  calculateEloChange,
  distributeWeeklySeasonRewards,
  processArenaEntry,
  resolveRevengeBounty,
} from '../utils/seireiteiArena';
import { CharacterAvatar } from './CharacterAvatar';
import { DivisionEmblemIcon } from './DivisionEmblemIcon';
import { PixelCoinIcon, PixelTicketIcon } from './PixelIcons';

type ArenaTab = 'ranked' | 'squads' | 'revenge';

interface DuelEncounter {
  kind: 'ranked' | 'squad' | 'revenge';
  opponentName: string;
  opponentTitle: string;
  opponentElo: number;
  opponentPower: number;
  opponentTeam: Record<string, any>[];
  targetSeatNumber?: number;
  revengeLogId?: string;
  revengeBounty?: number;
  usedBuff: boolean;
  entryCost: number;
  toPool: number;
  burnedAmount: number;
  playerWon: boolean;
  newPlayerElo: number;
  eloDelta: number;
  bonusPayout?: number;
  netBountyDelta?: number;
  rounds: Array<{
    round: number;
    actor: string;
    detail: string;
    allyHpPct: number;
    enemyHpPct: number;
  }>;
}

interface SeireiteiArenaModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokens: number;
  setTokens: React.Dispatch<React.SetStateAction<number>>;
  setBurnedTotalSoul: React.Dispatch<React.SetStateAction<number>>;
  allUnits: Record<string, any>[];
  squadIds: string[];
  arenaPlayer: ArenaPlayer;
  setArenaPlayer: React.Dispatch<React.SetStateAction<ArenaPlayer>>;
  seasonPool: SeasonPoolState;
  setSeasonPool: React.Dispatch<React.SetStateAction<SeasonPoolState>>;
  squadSeats: ArenaSquadSeat[];
  setSquadSeats: React.Dispatch<React.SetStateAction<ArenaSquadSeat[]>>;
  battleLogs: ArenaBattleLog[];
  setBattleLogs: React.Dispatch<React.SetStateAction<ArenaBattleLog[]>>;
}

function playArenaSfx(kind: 'clash' | 'victory' | 'defeat') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'clash') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'victory') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.09);
      osc.frequency.setValueAtTime(784, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.38);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.31);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore audio context restrictions
  }
}

function DragonThroneBackdrop({ variant }: { variant: 'dragon' | 'captain' | 'vacant' }) {
  if (variant === 'dragon') {
    return (
      <svg viewBox="0 0 180 120" className="w-full h-24 drop-shadow-[0_4px_12px_rgba(250,204,21,0.45)]" aria-hidden="true">
        {/* Left & Right Golden Dragon Wings */}
        <path d="M22 92 C10 56, 26 22, 54 18 C46 38, 48 58, 56 76 Z" fill="#ca8a04" stroke="#fef08a" strokeWidth="2" />
        <path d="M158 92 C170 56, 154 22, 126 18 C134 38, 132 58, 124 76 Z" fill="#ca8a04" stroke="#fef08a" strokeWidth="2" />
        <path d="M36 32 L18 18 L34 46 Z" fill="#facc15" />
        <path d="M144 32 L162 18 L146 46 Z" fill="#facc15" />
        {/* Throne Backrest */}
        <rect x="48" y="14" width="84" height="86" rx="8" fill="#581c87" stroke="#facc15" strokeWidth="3.5" />
        <rect x="56" y="22" width="68" height="72" rx="4" fill="#3b0764" stroke="#fde047" strokeWidth="1.5" />
        {/* Crown Crest */}
        <path d="M72 14 L80 3 L90 11 L100 3 L108 14 Z" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
        {/* Armrests & Base */}
        <rect x="38" y="88" width="104" height="18" rx="4" fill="#a16207" stroke="#fef08a" strokeWidth="2" />
      </svg>
    );
  }
  if (variant === 'vacant') {
    return (
      <svg viewBox="0 0 140 110" className="w-24 h-20 opacity-85" aria-hidden="true">
        <rect x="34" y="16" width="72" height="72" rx="8" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
        <rect x="42" y="24" width="56" height="58" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
        <rect x="26" y="78" width="88" height="16" rx="4" fill="#334155" stroke="#64748b" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 140 110" className="w-24 h-20 drop-shadow-[0_3px_8px_rgba(250,204,21,0.3)]" aria-hidden="true">
      <rect x="32" y="16" width="76" height="74" rx="8" fill="#4c1d95" stroke="#eab308" strokeWidth="3" />
      <rect x="40" y="24" width="60" height="58" rx="4" fill="#2e1065" stroke="#fde047" strokeWidth="1.2" />
      <rect x="24" y="80" width="92" height="16" rx="4" fill="#92400e" stroke="#facc15" strokeWidth="2" />
    </svg>
  );
}

export function SeireiteiArenaModal({
  isOpen,
  onClose,
  tokens,
  setTokens,
  setBurnedTotalSoul,
  allUnits,
  squadIds,
  arenaPlayer,
  setArenaPlayer,
  seasonPool,
  setSeasonPool,
  squadSeats,
  setSquadSeats,
  battleLogs,
  setBattleLogs,
}: SeireiteiArenaModalProps) {
  const [activeTab, setActiveTab] = useState<ArenaTab>('squads');
  const [usePreBattleBuff, setUsePreBattleBuff] = useState(false);
  const [defenseUnitIds, setDefenseUnitIds] = useState<string[]>(() => {
    const active = allUnits.filter((u) => squadIds.includes(u.instanceId || u.id));
    const seed = (active.length > 0 ? active : allUnits).slice(0, 3);
    return seed.map((u) => String(u.instanceId || u.id));
  });
  const [swapsUsedToday, setSwapsUsedToday] = useState(0);
  const [showDefensePicker, setShowDefensePicker] = useState(false);
  const [selectedBounties, setSelectedBounties] = useState<Record<string, number>>({});
  const [rankedSeed, setRankedSeed] = useState(0);
  const [activeDuel, setActiveDuel] = useState<DuelEncounter | null>(null);
  const [duelStep, setDuelStep] = useState(0); // 0..3 animating, 4 finished
  const [seasonPayoutModal, setSeasonPayoutModal] = useState<{
    totalDistributed: number;
    playerReward: number;
    playerRank: number;
    rows: { playerId: string; rank: number; tier: string; soulReward: number }[];
  } | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const duelTimerRef = useRef<number | null>(null);

  const enrichedUnits = useMemo(() => allUnits.map(enrichUnitStats), [allUnits]);

  const defenseUnits = useMemo(() => {
    const map = new Map(enrichedUnits.map((u) => [String(u.instanceId || u.id), u]));
    const resolved = defenseUnitIds.map((id) => map.get(id)).filter(Boolean) as Record<string, any>[];
    if (resolved.length > 0) return resolved.slice(0, 3);
    return enrichedUnits.slice(0, 3);
  }, [defenseUnitIds, enrichedUnits]);

  const baseDefensePower = useMemo(() => {
    const sum = defenseUnits.reduce((acc, u) => {
      const unitPower = computeEffectiveCombatPower(u, (item) => {
        const maskBonus =
          item.equippedMask && (item.equippedMask.durability ?? 100) > 0
            ? item.equippedMask.bonusAtk || 0
            : 0;
        return (item.baseAtk || 28) + (item.equippedWeapon?.bonusAtk || 0) + maskBonus;
      });
      return acc + unitPower;
    }, 0);
    // Scale to match Seireitei Arena team power range cleanly
    return Math.max(4800, sum * 12);
  }, [defenseUnits]);

  const effectivePower = usePreBattleBuff ? Math.round(baseDefensePower * 1.1) : baseDefensePower;

  const fullLeaderboard = useMemo(
    () => buildFullRankedLeaderboard(arenaPlayer, squadSeats),
    [arenaPlayer, squadSeats]
  );

  const playerRank = useMemo(() => {
    const idx = fullLeaderboard.findIndex((p) => p.playerId === arenaPlayer.playerId);
    return idx >= 0 ? idx + 1 : 18;
  }, [arenaPlayer.playerId, fullLeaderboard]);

  const rankedOpponents = useMemo(() => {
    const baseList = buildRankedOpponents(arenaPlayer.elo);
    if (rankedSeed === 0) return baseList;
    return baseList.map((opp, idx) => ({
      ...opp,
      elo: Math.max(850, opp.elo + ((rankedSeed * 23 + idx * 17) % 45) - 20),
      power: opp.power + ((rankedSeed * 410 + idx * 190) % 1400) - 500,
    }));
  }, [arenaPlayer.elo, rankedSeed]);

  useEffect(() => {
    if (!feedbackBanner) return undefined;
    const t = window.setTimeout(() => setFeedbackBanner(null), 3800);
    return () => window.clearTimeout(t);
  }, [feedbackBanner]);

  useEffect(() => {
    return () => {
      if (duelTimerRef.current) {
        window.clearInterval(duelTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const freeTicketsRemaining = Math.max(
    0,
    ARENA_CONFIG.FREE_DAILY_TICKETS - arenaPlayer.freeTicketsUsed
  );

  const runAnimatedDuel = (encounter: DuelEncounter) => {
    if (duelTimerRef.current) {
      window.clearInterval(duelTimerRef.current);
    }
    setActiveDuel(encounter);
    setDuelStep(1);
    playArenaSfx('clash');

    let step = 1;
    duelTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step <= 3) {
        setDuelStep(step);
        playArenaSfx('clash');
      } else {
        if (duelTimerRef.current) {
          window.clearInterval(duelTimerRef.current);
          duelTimerRef.current = null;
        }
        setDuelStep(4);
        playArenaSfx(encounter.playerWon ? 'victory' : 'defeat');
      }
    }, 620);
  };

  const simulateFightOutcome = (opponentPower: number, opponentElo: number) => {
    const playerScore = effectivePower * (0.94 + Math.random() * 0.16) + (arenaPlayer.elo - 1000) * 1.4;
    const enemyScore = opponentPower * (0.92 + Math.random() * 0.15) + (opponentElo - 1000) * 1.2;
    return playerScore >= enemyScore;
  };

  const buildDuelRounds = (opponentName: string, playerWon: boolean, buffActive: boolean) => {
    const leadName = defenseUnits[0]?.name || 'หัวหน้าหน่วยของคุณ';
    const secondName = defenseUnits[1]?.name || 'นักรบแนวหน้า';
    const d1Ally = playerWon ? 82 : 68;
    const d1Enemy = playerWon ? 61 : 80;
    const d2Ally = playerWon ? 66 : 39;
    const d2Enemy = playerWon ? 28 : 54;

    return [
      {
        round: 1,
        actor: `${leadName}${buffActive ? ' [ยาโด๊ป +10%]' : ''}`,
        detail: `เปิดฉากฟันวิญญาณปะทะ ${opponentName} ด้วยความเร็วชุนโป!`,
        allyHpPct: d1Ally,
        enemyHpPct: d1Enemy,
      },
      {
        round: 2,
        actor: secondName,
        detail: playerWon
          ? `ร่ายวิถีทำลายฮาโดทะลวงเกราะศัตรูอย่างรุนแรง!`
          : `${opponentName} สวนกลับด้วยปลดปล่อยบังไค!`,
        allyHpPct: d2Ally,
        enemyHpPct: d2Enemy,
      },
      {
        round: 3,
        actor: playerWon ? leadName : opponentName,
        detail: playerWon
          ? `ปิดฉากท่าไม้ตายพิชิต ${opponentName} ได้สำเร็จ!`
          : `ฝ่าย ${opponentName} เฉือนชนะในการปะทะจังหวะสุดท้าย`,
        allyHpPct: playerWon ? 52 : 0,
        enemyHpPct: playerWon ? 0 : 34,
      },
    ];
  };

  const handleChallengeRankedOrSquad = (opts: {
    kind: 'ranked' | 'squad';
    opponentId: string;
    opponentName: string;
    opponentTitle: string;
    opponentElo: number;
    opponentPower: number;
    opponentTeam: Record<string, any>[];
    targetSeatNumber?: number;
  }) => {
    const playerCopy: ArenaPlayer = { ...arenaPlayer, soulBalance: tokens };
    const poolCopy: SeasonPoolState = { ...seasonPool };
    const entryRes = processArenaEntry(playerCopy, poolCopy, usePreBattleBuff);

    if (!entryRes.success) {
      setFeedbackBanner({ ok: false, text: entryRes.error });
      return;
    }

    const won =
      opts.kind === 'squad' &&
      squadSeats.find((s) => s.seatNumber === opts.targetSeatNumber)?.isVacant
        ? true
        : simulateFightOutcome(opts.opponentPower, opts.opponentElo);

    const eloRes = calculateEloChange(playerCopy.elo, opts.opponentElo, won);
    playerCopy.elo = eloRes.newAttackerElo;

    if (opts.kind === 'squad' && won && opts.targetSeatNumber) {
      const targetSeat = opts.targetSeatNumber;
      const previousSeat = playerCopy.squadSeat;
      playerCopy.squadSeat = targetSeat;

      setSquadSeats((prev) =>
        prev.map((seat) => {
          if (seat.seatNumber === targetSeat) {
            return {
              ...seat,
              holderId: playerCopy.playerId,
              holderName: playerCopy.name,
              captainName: playerCopy.name,
              elo: playerCopy.elo,
              power: effectivePower,
              isVacant: false,
              unit: defenseUnits[0] || seat.unit,
              teamUnits: defenseUnits.length > 0 ? defenseUnits : seat.teamUnits,
            };
          }
          if (previousSeat && seat.seatNumber === previousSeat) {
            return {
              ...seat,
              holderId: `vacant_${previousSeat}`,
              holderName: 'ว่าง (Vacant)',
              captainName: 'ตำแหน่งว่าง',
              isVacant: true,
              power: 16000,
            };
          }
          return seat;
        })
      );
    }

    setTokens(playerCopy.soulBalance);
    setArenaPlayer(playerCopy);
    setSeasonPool(poolCopy);
    if (entryRes.burnedAmount > 0) {
      setBurnedTotalSoul((prev) => prev + entryRes.burnedAmount);
    }

    setBattleLogs((prev) => [
      {
        id: `log_${Date.now()}`,
        type: won ? 'attack_win' : 'attack_loss',
        opponentId: opts.opponentId,
        opponentName: opts.opponentName,
        opponentElo: opts.opponentElo,
        opponentPower: opts.opponentPower,
        opponentTeam: opts.opponentTeam,
        eloDelta: eloRes.delta,
        timestampLabel: 'เมื่อสักครู่',
        canRevenge: false,
        revengeResolved: false,
        bountyNote:
          opts.kind === 'squad' && won
            ? `ชิงเก้าอี้หน่วยที่ ${opts.targetSeatNumber} สำเร็จ`
            : undefined,
      },
      ...prev.slice(0, 14),
    ]);

    runAnimatedDuel({
      kind: opts.kind,
      opponentName: opts.opponentName,
      opponentTitle: opts.opponentTitle,
      opponentElo: opts.opponentElo,
      opponentPower: opts.opponentPower,
      opponentTeam: opts.opponentTeam,
      targetSeatNumber: opts.targetSeatNumber,
      usedBuff: usePreBattleBuff,
      entryCost: entryRes.totalCost,
      toPool: entryRes.toRewardPool,
      burnedAmount: entryRes.burnedAmount,
      playerWon: won,
      newPlayerElo: playerCopy.elo,
      eloDelta: eloRes.delta,
      rounds: buildDuelRounds(opts.opponentName, won, usePreBattleBuff),
    });
  };

  const handleMatchmaking = () => {
    const candidate: ArenaOpponent =
      rankedOpponents[Math.floor(Math.random() * Math.min(3, rankedOpponents.length))] ||
      rankedOpponents[0];
    handleChallengeRankedOrSquad({
      kind: 'ranked',
      opponentId: candidate.playerId,
      opponentName: candidate.name,
      opponentTitle: candidate.title,
      opponentElo: candidate.elo,
      opponentPower: candidate.power,
      opponentTeam: candidate.teamUnits,
    });
  };

  const handleRevengeDuel = (log: ArenaBattleLog) => {
    const bounty = selectedBounties[log.id] || 100;
    const challengerCopy: ArenaPlayer = { ...arenaPlayer, soulBalance: tokens };
    const targetPlayer: ArenaPlayer = {
      playerId: log.opponentId,
      name: log.opponentName,
      elo: log.opponentElo,
      freeTicketsUsed: 0,
      paidEntriesToday: 0,
      soulBalance: 500,
      squadSeat: null,
    };
    const poolCopy: SeasonPoolState = { ...seasonPool };

    const won = simulateFightOutcome(log.opponentPower, log.opponentElo);
    const revRes = resolveRevengeBounty(challengerCopy, targetPlayer, bounty, won, poolCopy);
    if (!revRes.success) {
      setFeedbackBanner({ ok: false, text: revRes.error });
      return;
    }

    const eloRes = calculateEloChange(challengerCopy.elo, targetPlayer.elo, won);
    challengerCopy.elo = eloRes.newAttackerElo;

    setTokens(challengerCopy.soulBalance);
    setArenaPlayer(challengerCopy);
    setSeasonPool(poolCopy);
    setBurnedTotalSoul((prev) => prev + revRes.burned);

    setBattleLogs((prev) =>
      prev.map((item) =>
        item.id === log.id
          ? {
              ...item,
              revengeResolved: true,
              bountyNote: won
                ? `ล้างแค้นสำเร็จ! เดิมพัน ${bounty} → รับคืน +${revRes.payout} $SOUL`
                : `แพ้ล้างแค้น · เดิมพัน ${bounty} $SOUL (เผา ${revRes.burned})`,
            }
          : item
      )
    );

    runAnimatedDuel({
      kind: 'revenge',
      opponentName: log.opponentName,
      opponentTitle: 'ศึกล้างแค้นเดิมพัน',
      opponentElo: log.opponentElo,
      opponentPower: log.opponentPower,
      opponentTeam: log.opponentTeam,
      revengeLogId: log.id,
      revengeBounty: bounty,
      usedBuff: usePreBattleBuff,
      entryCost: bounty,
      toPool: won ? -(revRes.bonusFromPool || 0) : revRes.toPool || 0,
      burnedAmount: revRes.burned,
      playerWon: won,
      newPlayerElo: challengerCopy.elo,
      eloDelta: eloRes.delta,
      bonusPayout: revRes.payout,
      netBountyDelta: won ? revRes.netGain : -(revRes.netLoss || bounty),
      rounds: buildDuelRounds(log.opponentName, won, usePreBattleBuff),
    });
  };

  const handleToggleDefenseUnit = (unitId: string) => {
    const isSelected = defenseUnitIds.includes(unitId);
    if (isSelected) {
      if (defenseUnitIds.length <= 1) {
        setFeedbackBanner({ ok: false, text: 'ต้องมีตัวละครป้องกันอย่างน้อย 1 ตัว' });
        return;
      }
      setDefenseUnitIds((prev) => prev.filter((id) => id !== unitId));
      return;
    }
    if (defenseUnitIds.length >= 3) {
      setFeedbackBanner({ ok: false, text: 'ทีมป้องกันใส่ได้สูงสุด 3 ตัวละคร (ถอดตัวเดิมออกก่อน)' });
      return;
    }
    if (swapsUsedToday >= 1) {
      if (tokens < ARENA_CONFIG.DEFENSE_SWAP_SOUL) {
        setFeedbackBanner({
          ok: false,
          text: `สลับทีมรับเกินโควตาฟรี ต้องการ ${ARENA_CONFIG.DEFENSE_SWAP_SOUL} $SOUL`,
        });
        return;
      }
      const swapFee = ARENA_CONFIG.DEFENSE_SWAP_SOUL;
      const toPool = Math.floor(swapFee * ARENA_CONFIG.POOL_SPLIT_RATIO);
      const burned = swapFee - toPool;
      setTokens((prev) => prev - swapFee);
      setSeasonPool((prev) => ({
        ...prev,
        rewardPoolSoul: prev.rewardPoolSoul + toPool,
        totalBurnedSoul: prev.totalBurnedSoul + burned,
      }));
      setBurnedTotalSoul((prev) => prev + burned);
      setFeedbackBanner({
        ok: true,
        text: `สลับทีมป้องกัน (-${swapFee} $SOUL · กองกลาง +${toPool} · เผา ${burned})`,
      });
    }
    setSwapsUsedToday((c) => c + 1);
    setDefenseUnitIds((prev) => [...prev, unitId]);
  };

  const handleSimulateWeeklyDistribution = () => {
    const poolCopy: SeasonPoolState = { ...seasonPool };
    const dist = distributeWeeklySeasonRewards(fullLeaderboard, poolCopy);
    const myDist = dist.find((d) => d.playerId === arenaPlayer.playerId);
    const totalDistributed = dist.reduce((acc, d) => acc + d.soulReward, 0);

    if (myDist && myDist.soulReward > 0) {
      setTokens((prev) => prev + myDist.soulReward);
      setArenaPlayer((prev) => ({ ...prev, soulBalance: prev.soulBalance + myDist.soulReward }));
    }
    // Reset season pool (and seed next season pool starting base or 0 per distribution)
    setSeasonPool(poolCopy);
    setSeasonPayoutModal({
      totalDistributed,
      playerReward: myDist?.soulReward || 0,
      playerRank: myDist?.rank || playerRank,
      rows: dist.slice(0, 15),
    });
  };

  const seat1 = squadSeats.find((s) => s.seatNumber === 1) || squadSeats[0];
  const seat2 = squadSeats.find((s) => s.seatNumber === 2) || squadSeats[1];
  const seat3 = squadSeats.find((s) => s.seatNumber === 3) || squadSeats[2];
  const remainingSeats = squadSeats.filter((s) => s.seatNumber >= 4);

  const renderSquadCard = (seat: ArenaSquadSeat, isHeadCaptain = false) => {
    const isMe = seat.holderId === arenaPlayer.playerId;
    const challengeFeeLabel =
      freeTicketsRemaining > 0
        ? 'ท้าชิง (ฟรี)'
        : `ท้าชิง (${ARENA_CONFIG.ENTRY_FEE_SOUL} $SOUL)`;

    return (
      <div
        key={seat.seatNumber}
        className={`relative rounded-xl border transition flex flex-col items-center justify-between p-2.5 backdrop-blur-sm ${
          isHeadCaptain
            ? 'bg-gradient-to-b from-[#2e1e48]/95 via-[#1a112d]/95 to-[#120c20]/95 border-[#FACC15] shadow-[0_0_24px_rgba(250,204,21,0.35)] min-h-[214px]'
            : seat.isVacant
              ? 'bg-[#12101e]/88 border-slate-500/60 min-h-[196px]'
              : 'bg-gradient-to-b from-[#23193a]/92 to-[#140e24]/95 border-[#FACC15]/60 hover:border-[#FACC15] min-h-[196px]'
        }`}
      >
        {/* Top Seat Badge + Division Emblem */}
        <div className="w-full flex items-center justify-between gap-1.5">
          <DivisionEmblemIcon divisionId={seat.seatNumber} className="w-7 h-7 shrink-0" />
          <span className="text-[11px] font-black text-[#FACC15] truncate">
            {isHeadCaptain ? 'หัวหน้าใหญ่ · หน่วยที่ 1' : `หน่วยที่ ${seat.seatNumber}`}
          </span>
        </div>

        {/* Throne + Character Sprite */}
        <div className="relative flex flex-col items-center justify-center my-1 w-full">
          <DragonThroneBackdrop
            variant={isHeadCaptain ? 'dragon' : seat.isVacant ? 'vacant' : 'captain'}
          />
          {!seat.isVacant && (
            <div className="absolute -top-1 flex flex-col items-center">
              <CharacterAvatar
                char={seat.unit}
                animated={true}
                sizeClass={isHeadCaptain ? 'w-16 h-16' : 'w-14 h-14'}
                noMargin
              />
            </div>
          )}
          {seat.isVacant && (
            <span className="absolute text-xs font-black text-slate-300 tracking-wide">
              ว่าง (Vacant)
            </span>
          )}
        </div>

        {/* Captain Name & Combat Power */}
        <div className="w-full text-center space-y-0.5 mb-1.5">
          <div className="text-xs font-black text-white truncate">
            {seat.isVacant ? 'ตำแหน่งว่าง' : seat.holderName}
          </div>
          <div className="text-[11px] font-bold text-amber-200/90 tabular-nums">
            พลังรบ: {seat.power.toLocaleString()} · {seat.elo.toLocaleString()} ELO
          </div>
        </div>

        {/* Challenge CTA */}
        {isMe ? (
          <div className="w-full py-1.5 px-2 rounded-lg bg-emerald-900/70 border border-emerald-400/70 text-center text-[11px] font-black text-emerald-200">
            บัลลังก์ของคุณ
          </div>
        ) : (
          <button
            type="button"
            onClick={() =>
              handleChallengeRankedOrSquad({
                kind: 'squad',
                opponentId: seat.holderId,
                opponentName: seat.isVacant ? `ผู้พิทักษ์หน่วยที่ ${seat.seatNumber}` : seat.holderName,
                opponentTitle: isHeadCaptain
                  ? 'บัลลังก์มังกรทอง (หน่วยที่ 1)'
                  : `หัวหน้าหน่วยที่ ${seat.seatNumber}`,
                opponentElo: seat.elo,
                opponentPower: seat.power,
                opponentTeam: seat.teamUnits,
                targetSeatNumber: seat.seatNumber,
              })
            }
            className={`w-full py-1.5 px-2 rounded-lg text-[11px] font-black cursor-pointer transition whitespace-nowrap ${
              seat.isVacant
                ? 'bg-gradient-to-b from-cyan-400 to-cyan-600 text-slate-950 hover:brightness-110'
                : 'pixel-btn-gold'
            }`}
          >
            {seat.isVacant ? 'เข้ายึดตำแหน่ง' : challengeFeeLabel}
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#09070f] text-slate-100 flex flex-col overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="ลานประลองเซเรเทย์"
    >
      {/* Inline Notice Banner */}
      {feedbackBanner && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-xl border-2 text-xs font-black shadow-2xl ${
            feedbackBanner.ok
              ? 'bg-[#1a142d] border-[#FACC15] text-amber-200'
              : 'bg-rose-950 border-rose-400 text-rose-100'
          }`}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* ================================================================= */}
      {/* TOP HEADER BAR (Title Banner + Real-Time Season Pool Tracker)     */}
      {/* ================================================================= */}
      <header className="shrink-0 bg-gradient-to-r from-[#141024] via-[#1c1532] to-[#141024] border-b-2 border-[#FACC15]/80 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
        {/* Left Ornate Banner */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-[#332254] to-[#1b122f] border-2 border-[#FACC15] shadow-[0_0_20px_rgba(250,204,21,0.28)] flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-purple-400 shrink-0" />
            <div className="leading-tight">
              <h2 className="text-base sm:text-xl font-black text-white tracking-wide">
                ลานประลองเซเรเทย์
              </h2>
              <div className="text-[11px] font-bold text-[#FACC15]">
                Seireitei Arena &amp; ศึกชิงเก้าอี้ 13 หน่วย
              </div>
            </div>
            <Flame className="w-5 h-5 text-amber-400 shrink-0" />
          </div>
        </div>

        {/* Right: Season Pool Tracker + Burn Counter + Player Rank */}
        <div className="flex items-center gap-3 flex-wrap justify-end">
          <div className="rounded-xl bg-[#110d1e] border border-[#FACC15]/75 px-3.5 py-2 flex flex-col items-end gap-0.5 shadow-inner">
            <div className="flex items-center gap-4 flex-wrap justify-end">
              <div className="flex items-center gap-1.5 text-sm sm:text-base font-black text-[#FACC15] tabular-nums">
                <PixelCoinIcon className="w-4 h-4 shrink-0" />
                <span>กองกลางรางวัลซีซั่น: {seasonPool.rewardPoolSoul.toLocaleString()} $SOUL</span>
              </div>
              <div className="flex items-center gap-1 text-xs sm:text-sm font-black text-orange-400 tabular-nums">
                <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                <span>เผาแล้ว: {seasonPool.totalBurnedSoul.toLocaleString()} $SOUL</span>
              </div>
            </div>
            <div className="text-[11px] sm:text-xs font-bold text-slate-300 flex items-center gap-2 flex-wrap tabular-nums">
              <span>อันดับของคุณ: #{playerRank}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">{arenaPlayer.elo.toLocaleString()} ELO</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-300">
                ตั๋วฟรี: {freeTicketsRemaining}/{ARENA_CONFIG.FREE_DAILY_TICKETS}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-300">คงเหลือ: {tokens.toLocaleString()} $SOUL</span>
              {arenaPlayer.squadSeat && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#FACC15]">
                    ครองตำแหน่ง: หน่วยที่ {arenaPlayer.squadSeat}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#231D3B] hover:bg-rose-900/70 border border-[#FACC15]/60 hover:border-rose-400 flex items-center justify-center text-slate-200 hover:text-white cursor-pointer transition shrink-0"
            aria-label="ปิดหน้าต่างลานประลอง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ================================================================= */}
      {/* 3 MODE TABS BAR                                                   */}
      {/* ================================================================= */}
      <div className="shrink-0 bg-[#120e1f] border-b border-[#FACC15]/30 px-3 sm:px-6 py-2 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('ranked')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black border transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'ranked'
                ? 'bg-gradient-to-b from-[#FACC15] to-[#ca8a04] text-[#141024] border-[#fef08a] shadow-[0_0_16px_rgba(250,204,21,0.35)]'
                : 'bg-[#231D3B] text-slate-200 border-purple-400/40 hover:border-[#FACC15]/70'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>จัดอันดับทั่วไป (Ranked)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('squads')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black border transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'squads'
                ? 'bg-gradient-to-b from-[#FACC15] to-[#ca8a04] text-[#141024] border-[#fef08a] shadow-[0_0_16px_rgba(250,204,21,0.35)]'
                : 'bg-[#231D3B] text-slate-200 border-purple-400/40 hover:border-[#FACC15]/70'
            }`}
          >
            <Crown className="w-4 h-4 shrink-0" />
            <span>เก้าอี้หัวหน้าหน่วย 1–13 (13 Squads)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('revenge')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-black border transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'revenge'
                ? 'bg-gradient-to-b from-[#FACC15] to-[#ca8a04] text-[#141024] border-[#fef08a] shadow-[0_0_16px_rgba(250,204,21,0.35)]'
                : 'bg-[#231D3B] text-slate-200 border-purple-400/40 hover:border-[#FACC15]/70'
            }`}
          >
            <Swords className="w-4 h-4 shrink-0" />
            <span>บันทึกศึก / ล้างแค้น (Revenge)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleSimulateWeeklyDistribution}
          className="px-3 py-1.5 rounded-lg bg-[#231D3B] hover:bg-[#312654] border border-amber-400/60 text-xs font-bold text-amber-200 cursor-pointer transition whitespace-nowrap"
          title="ดูการแบ่งรางวัลกองกลาง Top 200 ประจำสัปดาห์ (จันทร์ 07:00 น.)"
        >
          แจกรางวัลสิ้นซีซั่น (จันทร์ 07:00)
        </button>
      </div>

      {/* ================================================================= */}
      {/* MAIN 2-COLUMN WORKSPACE                                           */}
      {/* ================================================================= */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 overflow-y-auto lg:overflow-hidden">
        {/* LEFT CHAMBER (Modes Content) */}
        <section className="lg:col-span-8 xl:col-span-9 flex flex-col min-h-0 rounded-2xl border-2 border-[#FACC15]/70 bg-[#141024] overflow-hidden relative shadow-2xl">
          {/* TAB 2: 13 SQUADS THRONE CHAMBER */}
          {activeTab === 'squads' && (
            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
              <img
                src={seireiteiArenaHall}
                alt="โถงบัลลังก์หัวหน้าหน่วย 13 แห่งเซเรเทย์"
                className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0d0919]/75 via-[#120d22]/55 to-[#0d0919]/90 pointer-events-none" />

              <div className="relative z-10 px-4 py-2.5 border-b border-[#FACC15]/40 bg-[#141024]/85 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#FACC15]" />
                  <h3 className="text-sm sm:text-base font-black text-white">
                    เก้าอี้หัวหน้าหน่วย 13 หน่วย
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-amber-200">
                  ชนะท้าชิงเพื่อขึ้นครองบัลลังก์และรับส่วนแบ่งกองกลาง Top 13
                </span>
              </div>

              <div className="relative z-10 flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
                {/* Top Stepped Honor Dais: #2 (Left) — #1 Head Captain Golden Dragon Throne (Center) — #3 (Right) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end max-w-4xl mx-auto">
                  <div className="order-2 md:order-1">{renderSquadCard(seat2, false)}</div>
                  <div className="order-1 md:order-2 md:-translate-y-1.5">
                    {renderSquadCard(seat1, true)}
                  </div>
                  <div className="order-3">{renderSquadCard(seat3, false)}</div>
                </div>

                {/* Remaining Squad Seats: #4 through #13 */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                  {remainingSeats.map((seat) => renderSquadCard(seat, false))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: RANKED MATCHMAKING & LEADERBOARD */}
          {activeTab === 'ranked' && (
            <div className="flex-1 min-h-0 flex flex-col overflow-y-auto p-4 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap border-b border-purple-400/25 pb-2.5">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    จัดอันดับทั่วไป (Ranked Matchmaking)
                  </h3>
                  <p className="text-xs text-slate-300">
                    จับคู่สู้ตามคะแนน ELO มาตรฐาน (K-Factor {ARENA_CONFIG.K_FACTOR}) · 65% เข้ากองกลาง / 35% เผาถาวร
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRankedSeed((s) => s + 1)}
                  className="pixel-btn px-3 py-1.5 text-xs font-bold text-amber-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>สุ่มคู่ต่อสู้ใหม่</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rankedOpponents.map((opp) => {
                  const winPreview = calculateEloChange(arenaPlayer.elo, opp.elo, true).delta;
                  const losePreview = calculateEloChange(arenaPlayer.elo, opp.elo, false).delta;
                  return (
                    <div
                      key={opp.playerId}
                      className="rounded-xl bg-[#1b1530] border border-[#FACC15]/45 hover:border-[#FACC15] p-3.5 flex items-center justify-between gap-3 transition"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black text-white truncate">{opp.name}</span>
                          <span className="text-xs font-bold text-amber-300 tabular-nums">
                            {opp.elo.toLocaleString()} ELO
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300">
                          {opp.title} · พลังรบ {opp.power.toLocaleString()}
                        </div>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          {opp.teamUnits.map((u, idx) => (
                            <div
                              key={`${opp.playerId}_${idx}`}
                              className="w-10 h-10 rounded-lg bg-[#110d1e] border border-purple-400/40 flex items-center justify-center overflow-hidden"
                            >
                              <CharacterAvatar char={u} sizeClass="w-9 h-9" noMargin />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className="text-[11px] font-bold tabular-nums text-right">
                          <span className="text-emerald-300">+{winPreview}</span>
                          <span className="text-slate-500 mx-1">/</span>
                          <span className="text-rose-300">{losePreview}</span>
                          <span className="text-slate-400 ml-1">ELO</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleChallengeRankedOrSquad({
                              kind: 'ranked',
                              opponentId: opp.playerId,
                              opponentName: opp.name,
                              opponentTitle: opp.title,
                              opponentElo: opp.elo,
                              opponentPower: opp.power,
                              opponentTeam: opp.teamUnits,
                            })
                          }
                          className="pixel-btn-gold px-4 py-2 text-xs font-black cursor-pointer whitespace-nowrap"
                        >
                          {freeTicketsRemaining > 0
                            ? 'ท้าดวล (ฟรี)'
                            : `ท้าดวล (${ARENA_CONFIG.ENTRY_FEE_SOUL} $SOUL)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Weekly Season Distribution Tiers + Top Ranked */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl bg-[#18122b] border border-purple-400/35 p-3.5 space-y-2">
                  <div className="text-xs font-black text-[#FACC15] flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" />
                    <span>สัดส่วนแบ่งรางวัลกองกลางสิ้นซีซั่น (รีเซ็ตจันทร์ 07:00 น.)</span>
                  </div>
                  <div className="space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between py-1 border-b border-white/10">
                      <span className="text-amber-200 font-bold">Top 3 · หัวหน้าใหญ่แห่งหน่วยพิทักษ์</span>
                      <span className="font-black text-[#FACC15]">
                        35% ({Math.floor((seasonPool.rewardPoolSoul * 0.35) / 3).toLocaleString()} $SOUL/คน)
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/10">
                      <span className="text-slate-200 font-bold">#4–#13 · หัวหน้าหน่วย (Captain)</span>
                      <span className="font-bold text-amber-300">
                        30% ({Math.floor((seasonPool.rewardPoolSoul * 0.3) / 10).toLocaleString()} $SOUL/คน)
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-white/10">
                      <span className="text-slate-300"> #14–#50 · รองหัวหน้าหน่วย (Lieutenant)</span>
                      <span className="font-bold text-cyan-300">
                        20% ({Math.floor((seasonPool.rewardPoolSoul * 0.2) / 37).toLocaleString()} $SOUL/คน)
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-400">#51–#200 · นักสู้ลำดับขั้น (Seated Officer)</span>
                      <span className="font-bold text-emerald-300">
                        15% ({Math.floor((seasonPool.rewardPoolSoul * 0.15) / 150).toLocaleString()} $SOUL/คน)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#18122b] border border-purple-400/35 p-3.5 space-y-2">
                  <div className="text-xs font-black text-white flex items-center justify-between">
                    <span>ทำเนียบอันดับเซเรเทย์ (Top 5)</span>
                    <span className="text-[11px] text-amber-300 tabular-nums">
                      คุณอยู่อันดับ #{playerRank}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs tabular-nums">
                    {fullLeaderboard.slice(0, 5).map((entry, idx) => (
                      <div
                        key={entry.playerId}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg ${
                          entry.playerId === arenaPlayer.playerId
                            ? 'bg-amber-500/20 border border-[#FACC15]/60 text-amber-200'
                            : 'bg-[#120d22] text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold truncate">
                          <span className="text-[#FACC15] w-6">#{idx + 1}</span>
                          <span className="truncate">{entry.name}</span>
                          {entry.squadSeat && (
                            <span className="text-[10px] text-amber-300">· หน่วย {entry.squadSeat}</span>
                          )}
                        </div>
                        <span className="font-black text-cyan-300">{entry.elo.toLocaleString()} ELO</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BATTLE LOG & REVENGE BOUNTY DUEL */}
          {activeTab === 'revenge' && (
            <div className="flex-1 min-h-0 flex flex-col overflow-y-auto p-4 space-y-3">
              <div className="border-b border-purple-400/25 pb-2.5 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    บันทึกศึก &amp; ล้างแค้นเดิมพัน (Revenge Bounty Duel)
                  </h3>
                  <p className="text-xs text-slate-300">
                    วางเดิมพัน 50–200 $SOUL (เผา 30% ทันที) · ชนะได้รับเงินคืนพร้อมโบนัสกองกลาง +40% · แพ้ 70% เข้ากองกลาง
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {battleLogs.map((log) => {
                  const stake = selectedBounties[log.id] || 100;
                  const burnPreview = Math.floor(stake * 0.3);
                  const bonusPreview = Math.floor(stake * 0.4);
                  const isLoss =
                    log.type === 'defense_loss' ||
                    log.type === 'attack_loss' ||
                    log.type === 'revenge_loss';

                  return (
                    <div
                      key={log.id}
                      className="rounded-xl bg-[#1b1530] border border-purple-400/35 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex items-center -space-x-2 shrink-0">
                          {log.opponentTeam.slice(0, 3).map((u, idx) => (
                            <div
                              key={`${log.id}_u_${idx}`}
                              className="w-10 h-10 rounded-lg bg-[#110d1e] border border-[#FACC15]/45 flex items-center justify-center overflow-hidden"
                            >
                              <CharacterAvatar char={u} sizeClass="w-9 h-9" noMargin />
                            </div>
                          ))}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-xs font-black ${
                                isLoss ? 'text-rose-300' : 'text-emerald-300'
                              }`}
                            >
                              {log.type === 'defense_loss'
                                ? 'ถูกโจมตีพ่ายแพ้'
                                : log.type === 'defense_win'
                                  ? 'ป้องกันสำเร็จ'
                                  : log.type === 'revenge_win'
                                    ? 'ล้างแค้นสำเร็จ'
                                    : isLoss
                                      ? 'ท้าสู้พ่ายแพ้'
                                      : 'ท้าสู้ชนะ'}
                            </span>
                            <span className="text-sm font-black text-white truncate">
                              {log.opponentName}
                            </span>
                            <span className="text-xs font-bold text-amber-300 tabular-nums">
                              {log.opponentElo.toLocaleString()} ELO
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 tabular-nums">
                            พลังรบ {log.opponentPower.toLocaleString()} · ELO{' '}
                            <span className={log.eloDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                              {log.eloDelta >= 0 ? `+${log.eloDelta}` : log.eloDelta}
                            </span>{' '}
                            · {log.timestampLabel}
                          </div>
                          {log.bountyNote && (
                            <div className="text-[11px] font-bold text-amber-200">{log.bountyNote}</div>
                          )}
                        </div>
                      </div>

                      {log.canRevenge && !log.revengeResolved ? (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1">
                              {[50, 100, 150, 200].map((amt) => (
                                <button
                                  key={amt}
                                  type="button"
                                  onClick={() =>
                                    setSelectedBounties((prev) => ({ ...prev, [log.id]: amt }))
                                  }
                                  className={`px-2 py-1 rounded text-[11px] font-black cursor-pointer tabular-nums border ${
                                    stake === amt
                                      ? 'bg-[#FACC15] text-[#141024] border-[#fef08a]'
                                      : 'bg-[#120e1f] text-slate-300 border-purple-400/35 hover:border-[#FACC15]/60'
                                  }`}
                                >
                                  {amt}
                                </button>
                              ))}
                            </div>
                            <div className="text-[10px] text-slate-300 tabular-nums">
                              เผา {burnPreview} · โบนัสชนะ +{bonusPreview} $SOUL
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRevengeDuel(log)}
                            className="pixel-btn-crimson px-4 py-2 text-xs font-black cursor-pointer whitespace-nowrap"
                          >
                            ล้างแค้นเดิมพัน ({stake} $SOUL)
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs font-bold text-slate-400 shrink-0">
                          {log.revengeResolved ? 'ชำระแค้นแล้ว' : 'บันทึกศึก'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* RIGHT PANEL: DEFENSE & PRE-BATTLE BUFFS                           */}
        {/* ================================================================= */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-2xl border-2 border-[#FACC15]/75 bg-gradient-to-b from-[#1e1736] to-[#120e1f] p-3.5 sm:p-4 flex flex-col justify-between gap-3 shadow-2xl overflow-y-auto">
          <div className="space-y-3">
            <div className="text-center border-b border-[#FACC15]/30 pb-2">
              <h3 className="text-sm sm:text-base font-black text-white flex items-center justify-center gap-1.5">
                <Shield className="w-4 h-4 text-[#FACC15]" />
                <span>ทีมป้องกัน &amp; เตรียมรบ</span>
              </h3>
              <div className="text-[11px] text-slate-300">(My Defense &amp; Pre-Battle)</div>
            </div>

            {/* Circular Arena Pedestal showcasing 3 Primary Defense Units */}
            <div className="relative rounded-xl bg-[#110d1f] border border-purple-400/35 p-3 flex flex-col items-center">
              <div className="relative w-full h-36 flex items-end justify-center">
                {/* Stone Dais Base */}
                <div className="absolute bottom-1 w-56 h-12 rounded-[100%] bg-gradient-to-b from-slate-600 to-slate-800 border-2 border-slate-400/60 shadow-[0_6px_18px_rgba(0,0,0,0.85)]" />
                <div className="relative z-10 flex items-end justify-center gap-1 sm:gap-2 pb-4">
                  {defenseUnits.map((unit, idx) => (
                    <div
                      key={unit.instanceId || unit.id || idx}
                      className={`flex flex-col items-center transition-transform ${
                        idx === 1 ? 'scale-110 -translate-y-2 z-20' : 'z-10'
                      }`}
                    >
                      <CharacterAvatar
                        char={unit}
                        animated={true}
                        sizeClass="w-16 h-16 sm:w-[70px] sm:h-[70px]"
                        noMargin
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="text-xs font-bold text-slate-300 tabular-nums">
                  ทีมรับ {defenseUnits.length}/3 ตัว
                </div>
                <button
                  type="button"
                  onClick={() => setShowDefensePicker((v) => !v)}
                  className="text-[11px] font-black text-amber-300 hover:text-amber-200 underline cursor-pointer flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    {showDefensePicker
                      ? 'ปิดตัวเลือกทีม'
                      : swapsUsedToday === 0
                        ? 'สลับทีมรับ (ฟรี)'
                        : `สลับทีม (${ARENA_CONFIG.DEFENSE_SWAP_SOUL} $SOUL)`}
                  </span>
                </button>
              </div>

              {showDefensePicker && (
                <div className="mt-2.5 w-full max-h-40 overflow-y-auto grid grid-cols-2 gap-1.5 pt-2 border-t border-purple-400/25">
                  {enrichedUnits.map((u) => {
                    const uid = String(u.instanceId || u.id);
                    const picked = defenseUnitIds.includes(uid);
                    return (
                      <button
                        key={uid}
                        type="button"
                        onClick={() => handleToggleDefenseUnit(uid)}
                        className={`p-1.5 rounded-lg border text-left flex items-center gap-1.5 cursor-pointer transition ${
                          picked
                            ? 'bg-amber-500/20 border-[#FACC15] text-white'
                            : 'bg-[#1a142d] border-purple-400/30 text-slate-300 hover:border-[#FACC15]/60'
                        }`}
                      >
                        <CharacterAvatar char={u} sizeClass="w-7 h-7" noMargin />
                        <span className="text-[10px] font-bold truncate">{u.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Total Combat Power */}
            <div className="text-center py-1">
              <div className="text-lg sm:text-xl font-black text-white tabular-nums">
                พลังรบทีม:{' '}
                <span className={usePreBattleBuff ? 'text-[#FACC15]' : 'text-white'}>
                  {effectivePower.toLocaleString()}
                </span>
              </div>
              {usePreBattleBuff && (
                <div className="text-[11px] font-bold text-emerald-300">
                  รวมบัฟแรงดันวิญญาณ +10% แล้ว
                </div>
              )}
            </div>

            {/* Pre-Battle Buff Toggle */}
            <label className="rounded-xl bg-[#130f24] border border-[#FACC15]/45 hover:border-[#FACC15] p-3 flex items-start gap-2.5 cursor-pointer transition">
              <input
                type="checkbox"
                checked={usePreBattleBuff}
                onChange={(e) => setUsePreBattleBuff(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-amber-400 cursor-pointer shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-black text-amber-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                  <span>ยาโด๊ปแรงดันวิญญาณ (+{ARENA_CONFIG.PRE_BATTLE_BUFF_SOUL} $SOUL)</span>
                </div>
                <div className="text-[11px] font-bold text-emerald-300">[เพิ่มดาเมจ +10%]</div>
              </div>
            </label>
          </div>

          {/* Bottom Ticket Counter + Matchmaking CTA */}
          <div className="space-y-3 pt-1">
            <div className="rounded-xl bg-[#110d1f] border border-purple-400/30 p-2.5 flex items-center justify-center gap-2.5">
              <PixelTicketIcon className="w-6 h-6 shrink-0" />
              <div className="text-left leading-tight tabular-nums">
                <div className="text-xs sm:text-sm font-black text-amber-200">
                  ตั๋วท้าดวล: {freeTicketsRemaining}/{ARENA_CONFIG.FREE_DAILY_TICKETS}
                </div>
                <div className="text-[11px] text-slate-300">
                  {freeTicketsRemaining > 0
                    ? `ครั้งที่ 4 เป็นต้นไป ${ARENA_CONFIG.ENTRY_FEE_SOUL} $SOUL · จ่ายเพิ่ม ${arenaPlayer.paidEntriesToday}/${ARENA_CONFIG.MAX_PAID_ENTRIES}`
                    : `ใช้ ${ARENA_CONFIG.ENTRY_FEE_SOUL} $SOUL/ครั้ง · วันนี้ ${arenaPlayer.paidEntriesToday}/${ARENA_CONFIG.MAX_PAID_ENTRIES}`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleMatchmaking}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-b from-[#e11d48] via-[#b91c1c] to-[#7f1d1d] border-2 border-[#FACC15] shadow-[0_0_24px_rgba(245,158,11,0.45)] hover:brightness-110 active:translate-y-0.5 flex items-center justify-center gap-2.5 cursor-pointer transition"
            >
              <Swords className="w-5 h-5 text-[#FEF08A] shrink-0" />
              <div className="text-left leading-tight">
                <div className="text-sm sm:text-base font-black text-white">ค้นหาคู่ต่อสู้</div>
                <div className="text-[10px] font-black tracking-[0.16em] text-[#FEF08A] text-center">
                  (MATCHMAKING)
                </div>
              </div>
            </button>
          </div>
        </aside>
      </div>

      {/* ================================================================= */}
      {/* OVERLAY: ANIMATED ARENA CLASH RESULT                              */}
      {/* ================================================================= */}
      {activeDuel && (
        <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border-2 border-[#FACC15] bg-[#141024] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#FACC15]/40 pb-2.5">
              <div>
                <h4 className="text-base font-black text-[#FACC15]">
                  {duelStep < 4
                    ? 'กำลังปะทะในลานประลอง...'
                    : activeDuel.playerWon
                      ? 'ชัยชนะแห่งเซเรเทย์!'
                      : 'พ่ายแพ้ในการประลอง'}
                </h4>
                <div className="text-xs text-slate-300">
                  vs {activeDuel.opponentName} ({activeDuel.opponentTitle})
                </div>
              </div>
              {duelStep >= 4 && (
                <button
                  type="button"
                  onClick={() => setActiveDuel(null)}
                  className="p-1.5 rounded-lg bg-[#231D3B] text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* HP Clash Bars */}
            {(() => {
              const curRound =
                activeDuel.rounds[Math.min(activeDuel.rounds.length - 1, Math.max(0, duelStep - 1))];
              const allyHp = duelStep < 4 ? curRound.allyHpPct : activeDuel.playerWon ? 52 : 0;
              const enemyHp = duelStep < 4 ? curRound.enemyHpPct : activeDuel.playerWon ? 0 : 34;
              return (
                <div className="grid grid-cols-2 gap-3 bg-[#0e0a1a] rounded-xl p-3 border border-purple-400/30">
                  <div className="space-y-1.5">
                    <div className="text-xs font-black text-cyan-300 flex justify-between tabular-nums">
                      <span>{arenaPlayer.name}</span>
                      <span>{allyHp}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
                        style={{ width: `${allyHp}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-1 pt-1">
                      {defenseUnits.slice(0, 3).map((u, idx) => (
                        <CharacterAvatar
                          key={`duel_ally_${idx}`}
                          char={u}
                          animated={duelStep < 4}
                          sizeClass="w-10 h-10"
                          noMargin
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-black text-rose-300 flex justify-between tabular-nums">
                      <span className="truncate">{activeDuel.opponentName}</span>
                      <span>{enemyHp}%</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-300"
                        style={{ width: `${enemyHp}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-end gap-1 pt-1">
                      {activeDuel.opponentTeam.slice(0, 3).map((u, idx) => (
                        <CharacterAvatar
                          key={`duel_enemy_${idx}`}
                          char={u}
                          animated={duelStep < 4}
                          sizeClass="w-10 h-10"
                          noMargin
                        />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Round Log */}
            <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
              {activeDuel.rounds.slice(0, Math.min(3, duelStep)).map((r) => (
                <div
                  key={r.round}
                  className="rounded-lg bg-[#1b1530] border border-purple-400/25 px-3 py-1.5 text-slate-200"
                >
                  <span className="text-[#FACC15] font-black mr-1.5">เทิร์น {r.round}:</span>
                  <span className="font-bold text-white mr-1">{r.actor}</span>
                  <span>{r.detail}</span>
                </div>
              ))}
            </div>

            {duelStep >= 4 && (
              <div className="rounded-xl bg-[#1b1530] border border-[#FACC15]/50 p-3 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-300">แต้ม ELO ใหม่:</span>
                  <span className="font-black text-white">
                    {activeDuel.newPlayerElo.toLocaleString()}{' '}
                    <span
                      className={activeDuel.eloDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}
                    >
                      ({activeDuel.eloDelta >= 0 ? `+${activeDuel.eloDelta}` : activeDuel.eloDelta})
                    </span>
                  </span>
                </div>
                {activeDuel.kind === 'squad' && activeDuel.playerWon && activeDuel.targetSeatNumber && (
                  <div className="flex justify-between text-[#FACC15] font-black">
                    <span>ตำแหน่งเกียรติยศ:</span>
                    <span>ขึ้นครองหน่วยที่ {activeDuel.targetSeatNumber} สำเร็จ!</span>
                  </div>
                )}
                {activeDuel.kind === 'revenge' ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-300">ผลเดิมพันล้างแค้น:</span>
                      <span
                        className={
                          (activeDuel.netBountyDelta || 0) >= 0
                            ? 'font-black text-emerald-300'
                            : 'font-black text-rose-300'
                        }
                      >
                        {activeDuel.playerWon
                          ? `รับคืน +${activeDuel.bonusPayout} $SOUL (สุทธิ +${activeDuel.netBountyDelta})`
                          : `เสียเดิมพัน ${activeDuel.entryCost} $SOUL`}
                      </span>
                    </div>
                    <div className="flex justify-between text-orange-300">
                      <span>เผาเหรียญถาวร (30%):</span>
                      <span className="font-black">{activeDuel.burnedAmount} $SOUL</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-slate-300">
                    <span>ค่าเข้าประลอง ({activeDuel.entryCost} $SOUL):</span>
                    <span className="font-bold text-amber-200">
                      กองกลาง +{activeDuel.toPool} · เผาทิ้ง {activeDuel.burnedAmount} $SOUL
                    </span>
                  </div>
                )}
              </div>
            )}

            {duelStep >= 4 && (
              <button
                type="button"
                onClick={() => setActiveDuel(null)}
                className="pixel-btn-gold w-full py-2.5 text-xs font-black cursor-pointer"
              >
                ยืนยันและกลับสู่ลานประลอง
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* OVERLAY: WEEKLY SEASON DISTRIBUTION SUMMARY                       */}
      {/* ================================================================= */}
      {seasonPayoutModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSeasonPayoutModal(null)}
        >
          <div
            className="max-w-xl w-full rounded-2xl border-2 border-[#FACC15] bg-[#141024] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#FACC15]/40 pb-2.5">
              <h4 className="text-base font-black text-[#FACC15] flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                <span>สรุปการแจกเงินกองกลางสิ้นซีซั่น (Top 200)</span>
              </h4>
              <button
                type="button"
                onClick={() => setSeasonPayoutModal(null)}
                className="p-1.5 rounded-lg bg-[#231D3B] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#1b1530] border border-[#FACC15]/50 p-3 text-xs space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-300">ยอดเงินกองกลางที่แจกจ่ายทั้งหมด:</span>
                <span className="font-black text-[#FACC15]">
                  {seasonPayoutModal.totalDistributed.toLocaleString()} $SOUL
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">ส่วนแบ่งของคุณ (อันดับ #{seasonPayoutModal.playerRank}):</span>
                <span className="font-black text-emerald-300">
                  +{seasonPayoutModal.playerReward.toLocaleString()} $SOUL
                </span>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1 text-xs tabular-nums">
              {seasonPayoutModal.rows.map((row) => (
                <div
                  key={row.playerId}
                  className={`flex items-center justify-between px-3 py-1.5 rounded-lg ${
                    row.playerId === arenaPlayer.playerId
                      ? 'bg-emerald-950/60 border border-emerald-400/60 text-emerald-200'
                      : 'bg-[#110d1f] text-slate-200'
                  }`}
                >
                  <span className="truncate">
                    <strong className="text-[#FACC15] mr-2">#{row.rank}</strong>
                    {row.tier}
                  </span>
                  <span className="font-black text-amber-300 shrink-0">
                    +{row.soulReward.toLocaleString()} $SOUL
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSeasonPayoutModal(null)}
              className="pixel-btn-gold w-full py-2.5 text-xs font-black cursor-pointer"
            >
              รับทราบและเริ่มซีซั่นใหม่
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
