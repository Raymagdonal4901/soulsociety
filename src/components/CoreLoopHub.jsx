import React from 'react';
import {
  Compass,
  Skull,
  Flame,
  Store,
  Users,
  ShieldCheck,
  Sparkles,
  Play,
  Square,
  Gift,
  AlertTriangle,
  Swords,
} from 'lucide-react';
import { WORLD_ZONES } from '../data/worldMap';
import {
  GUARD_DIVISIONS,
  HIGH_RISK_DUNGEON_CONFIG,
  RAID_BOSS_TEMPLATES,
  enrichUnitStats,
} from '../data/economySchema';
import {
  calculateTeamSynergy,
  computeEffectiveCombatPower,
} from '../utils/gameEconomy';
import { getRarityVisual } from '../data/rarityEffects';
import { CharacterAvatar } from './CharacterAvatar';
import { SeireiteiNavigationBar } from './SeireiteiNavigationBar';
import { MarketplacePanel } from './MarketplacePanel';

const SUB_TABS = [
  { id: 'patrol', label: '1. Auto-Patrol (โซน 1–10)', icon: Compass },
  { id: 'raid', label: '2. Raid Boss บอสบุกเมือง', icon: Skull },
  { id: 'dungeon', label: '3. ประตูมิตินรก (High-Risk)', icon: Flame },
  { id: 'market', label: 'ตลาดกลาง P2P ($SOUL)', icon: Store },
  { id: 'guild', label: 'หน่วยพิทักษ์ & บอสกิลด์', icon: Users },
];

export function CoreLoopHub({
  activeSection,
  onSelectSection,
  tokens,
  burnedTotalSoul: _burnedTotalSoul,
  resources,
  allUnits,
  weapons,
  masks,
  getTotalPower,
  squadIds,
  onToggleSquadMember,
  patrolZoneStage,
  onSelectPatrolZone,
  patrolRunning,
  onTogglePatrolRunning,
  pendingPatrol,
  onClaimPatrol,
  raidState,
  onSelectRaidBoss,
  onAttackRaidBoss,
  onClaimRaidRewards,
  onRunHighRiskDungeon,
  market,
  onBuyMarketListing,
  onListMarketItem,
  onCancelMarketListing,
  onUpdateMarketPrice,
  onInstantSellMarketItem,
  guildState,
  onSelectDivision,
  onAttackGuildBoss,
  onClaimGuildDividend,
  onOpenBuilding,
  onStartTurnBasedCombat,
}) {
  const safePatrol = pendingPatrol || { exp: 0, soulShard: 0, reishiOre: 0, hollowCore: 0 };

  const enrichedUnits = allUnits.map(enrichUnitStats);

  const squadUnits = enrichedUnits.filter((u) => squadIds.includes(u.instanceId || u.id) && !u.isStaked);
  const synergy = calculateTeamSynergy(squadUnits);
  const squadTotalPower = squadUnits.reduce((sum, u) => sum + computeEffectiveCombatPower(u, getTotalPower), 0);
  const injuredInSquad = squadUnits.filter((u) => u.injured).length;

  const activeBossTemplate = RAID_BOSS_TEMPLATES.find((b) => b.id === raidState.bossId) || RAID_BOSS_TEMPLATES[0];
  const totalRaidDamage = Math.max(1, raidState.playerDamage + raidState.npcTotalDamage);
  const playerSharePct = Math.min(100, Math.round((raidState.playerDamage / totalRaidDamage) * 100));

  return (
    <div className="space-y-4">
      {/* Quick Bar อาคารทั้ง 5 บนเซเรเทย์ + สรุปทรัพยากร */}
      <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 p-4 shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base md:text-lg font-black text-amber-300 flex items-center gap-2">
              <Swords className="w-5 h-5 text-rose-400" />
              ระบบเศรษฐกิจ $SOUL & สมรภูมิ 3 ระดับ (Core Loop & Token Sinks)
            </h2>
            <p className="text-xs text-slate-400">
              จัดทีม 3–5 ตัวรับบัฟ Synergy (ยมทูต + อารันคาร์) ลุย 3 โหมดหา $SOUL และคราฟต์/ตีบวกที่อาคารเซเรเทย์
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-300">
              💎 {resources.soulShard} เศษวิญญาณ
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-400/40 text-orange-300">
              🪨 {resources.reishiOre} แร่เรชิ
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-300">
              💀 {resources.hollowCore} แกนฮอลโลว์
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-400/40 text-purple-300">
              🎫 {resources.hellTicket} บัตรนรก • 📜 {resources.protectionScroll} กันแตก
            </span>
          </div>
        </div>

        {/* แถบเมนู 13 หน่วยพิทักษ์เซเรเทย์ (Seireitei Buildings Bar) */}
        <div className="pt-2.5 border-t border-slate-800/80">
          <SeireiteiNavigationBar onSelectDivision={onOpenBuilding} />
        </div>
      </div>

      {/* Team Formation + Synergy Bar (ใช้ร่วมกันทั้ง 3 โหมด) */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              จัดทีมปฏิบัติการ ({squadUnits.length}/5 ตัว • เลือกได้อิสระ)
            </h3>
            <div className="text-xs mt-0.5 flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded border font-bold ${
                  synergy.active
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {synergy.active
                  ? `✨ Synergy ทำงาน: ${synergy.title} (+${Math.round((synergy.expMultiplier - 1) * 100)}% EXP • +${Math.round((synergy.dropMultiplier - 1) * 100)}% Drop)`
                  : synergy.title}
              </span>
              {injuredInSquad > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenBuilding(4)}
                  className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/60 text-rose-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <AlertTriangle className="w-3 h-3" /> มี {injuredInSquad} ตัวบาดเจ็บ! คลิกไปหน่วย 4 พยาบาล
                </button>
              )}
            </div>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-[11px] text-slate-400">พลังทีมสุทธิ</div>
            <div className="text-base font-black text-amber-300">{squadTotalPower} ATK</div>
          </div>
        </div>

        {/* Squad Picker */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {enrichedUnits
            .filter((u) => !u.isStaked)
            .map((u, idx) => {
              const uKey = u.instanceId || `unit_${u.id}_${idx}`;
              const inSquad = squadIds.includes(u.instanceId || u.id);
              const vis = getRarityVisual(u.rarity);
              return (
                <button
                  key={uKey}
                  type="button"
                  onClick={() => onToggleSquadMember(u.instanceId || u.id)}
                  className={`shrink-0 w-28 p-2 rounded-xl border text-left transition cursor-pointer ${
                    inSquad
                      ? 'bg-amber-950/40 border-amber-400 ring-1 ring-amber-400/70'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between text-[9px] mb-1">
                    <span className={`px-1 rounded border font-bold ${vis.badgeClass}`}>{u.rarity}</span>
                    <span className={u.injured ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                      ⚡{u.stamina}%
                    </span>
                  </div>
                  <div className="flex justify-center">
                    <CharacterAvatar char={u} sizeClass="w-10 h-10" />
                  </div>
                  <div className="text-[11px] font-bold text-white truncate mt-1 text-center">{u.name}</div>
                  <div className="text-[9px] text-center text-slate-400">
                    {inSquad ? 'ถอดออกจากทีม' : 'เพิ่มเข้าทีม'}
                  </div>
                </button>
              );
            })}
          {enrichedUnits.filter((u) => !u.isStaked).length === 0 && (
            <div className="text-xs text-slate-500 py-4 px-2">
              ยังไม่มีตัวละครที่พร้อมลงทีม กรุณาสุ่มตัวละครที่แท็บสงครามเทพมรณะหรือถอนตัวละครจากหอคอย
            </div>
          )}
        </div>
      </div>

      {/* Sub-Navigation for 3-Tier Loop + Market + Guild */}
      <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectSection(tab.id)}
              className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TIER 1: AUTO-PATROL (Zones 1–10) */}
      {activeSection === 'patrol' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-3">
            <h3 className="text-sm font-black text-sky-300 flex items-center gap-2">
              <Compass className="w-4 h-4" /> เลือกโซนลาดตระเวนรอบกำแพงเซเรเทย์ (โซน 1–10)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
              {WORLD_ZONES.map((z) => {
                const selected = patrolZoneStage === z.stage;
                return (
                  <button
                    key={z.stage}
                    type="button"
                    onClick={() => onSelectPatrolZone(z.stage)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      selected
                        ? 'bg-sky-950/50 border-sky-400 ring-1 ring-sky-400/60'
                        : 'bg-slate-950/75 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-amber-300">โซน {z.stage}: {z.name}</span>
                      <span className="text-[10px] text-slate-400">บอส Lv.{z.bossLevel}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      ดรอป: EXP • เศษวิญญาณ • แร่เรชิ {z.stage >= 4 ? '• แกนฮอลโลว์' : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-emerald-300">สถานะลาดตระเวนอัตโนมัติ (Idle)</h3>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-black ${
                    patrolRunning ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {patrolRunning ? '● กำลังลาดตระเวน' : 'หยุดพัก'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">EXP สะสม</div>
                  <div className="text-base font-black text-amber-300">+{safePatrol.exp}</div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">เศษวิญญาณสะสม</div>
                  <div className="text-base font-black text-cyan-300">+{safePatrol.soulShard}</div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">แร่เรชิ (คราฟต์)</div>
                  <div className="text-base font-black text-orange-300">+{safePatrol.reishiOre}</div>
                </div>
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
                  <div className="text-[10px] text-slate-400">แกนฮอลโลว์</div>
                  <div className="text-base font-black text-rose-300">+{safePatrol.hollowCore}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={squadUnits.length === 0}
                onClick={onTogglePatrolRunning}
                className={`py-2.5 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                  patrolRunning
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {patrolRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {patrolRunning ? 'หยุดลาดตระเวน' : 'เริ่มลาดตระเวน'}
              </button>

              <button
                type="button"
                disabled={safePatrol.exp + safePatrol.soulShard + safePatrol.reishiOre === 0}
                onClick={onClaimPatrol}
                className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <Gift className="w-3.5 h-3.5" /> รับรางวัล Idle
              </button>
            </div>

            {onStartTurnBasedCombat && (
              <button
                type="button"
                disabled={squadUnits.length === 0}
                onClick={() => onStartTurnBasedCombat('zone', patrolZoneStage)}
                className="w-full py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              >
                <Swords className="w-3.5 h-3.5" /> ท้าสู้บอสโซน {patrolZoneStage} (Turn-Based เชิงกลยุทธ์)
              </button>
            )}
          </div>
        </div>
      )}

      {/* TIER 2: RAID BOSS */}
      {activeSection === 'raid' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl border border-rose-500/40 bg-slate-900/95 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
                <Skull className="w-4 h-4" /> บอสฮอลโลว์บุกเมือง (Damage Contribution Pool)
              </h3>
              <div className="flex gap-1.5">
                {RAID_BOSS_TEMPLATES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectRaidBoss(b.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      raidState.bossId === b.id
                        ? 'bg-rose-600 text-white border-rose-300'
                        : 'bg-slate-950 text-slate-300 border-slate-700'
                    }`}
                  >
                    Lv.{b.level}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-base font-black text-white">
                    {activeBossTemplate.name} <span className="text-rose-400">Lv.{activeBossTemplate.level}</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    กองกลางรางวัล: <strong className="text-amber-300">{activeBossTemplate.rewardPoolSoul} $SOUL</strong> + สุ่มกล่องอาวุธ/หน้ากาก
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/50 text-xs font-bold text-rose-200 tabular-nums">
                  {raidState.hp <= 0 ? 'ถูกปราบแล้ว!' : `HP ${raidState.hp.toLocaleString()} / ${activeBossTemplate.maxHp.toLocaleString()}`}
                </span>
              </div>

              <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${Math.max(0, Math.min(100, (raidState.hp / activeBossTemplate.maxHp) * 100))}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-xs text-slate-300 tabular-nums">
                  ดาเมจของคุณ: <strong className="text-amber-300">{raidState.playerDamage.toLocaleString()}</strong> ({playerSharePct}% ของทั้งหมด)
                </div>

                <div className="flex flex-wrap gap-2">
                  {onStartTurnBasedCombat && (
                    <button
                      type="button"
                      disabled={squadUnits.length === 0 || raidState.hp <= 0}
                      onClick={() => onStartTurnBasedCombat('raid', patrolZoneStage)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
                    >
                      <Swords className="w-3.5 h-3.5" /> สู้ Raid Boss Turn-Based (-12 Stamina)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={squadUnits.length === 0 || raidState.hp <= 0}
                    onClick={onAttackRaidBoss}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-rose-500/40 disabled:opacity-50 text-rose-200 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    โจมตีด่วน
                  </button>
                  <button
                    type="button"
                    disabled={raidState.playerDamage <= 0}
                    onClick={onClaimRaidRewards}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-black cursor-pointer disabled:cursor-not-allowed"
                  >
                    รับส่วนแบ่งรางวัล & รีเซ็ตบอส
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-2.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
              ตารางสัดส่วนดาเมจ (Damage Contribution)
            </h4>
            {[
              { name: 'ทีมของคุณ (Player)', dmg: raidState.playerDamage, you: true },
              { name: 'Kurosaki_Ichigo.sol', dmg: Math.round(raidState.npcTotalDamage * 0.44) },
              { name: 'Zaraki_Kenpachi.sol', dmg: Math.round(raidState.npcTotalDamage * 0.32) },
              { name: 'Hitsugaya_Toshiro.sol', dmg: Math.round(raidState.npcTotalDamage * 0.24) },
            ]
              .sort((a, b) => b.dmg - a.dmg)
              .map((row, i) => (
                <div
                  key={row.name}
                  className={`p-2.5 rounded-xl border flex items-center justify-between text-xs tabular-nums ${
                    row.you ? 'bg-amber-950/35 border-amber-400/60 text-amber-200 font-bold' : 'bg-slate-950/75 border-slate-800 text-slate-300'
                  }`}
                >
                  <span>#{i + 1} {row.name}</span>
                  <span>{row.dmg.toLocaleString()} DMG</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TIER 3: HIGH-RISK DUNGEON */}
      {activeSection === 'dungeon' && (
        <div className="rounded-2xl border border-fuchsia-500/45 bg-gradient-to-br from-slate-900 via-fuchsia-950/20 to-slate-950 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-[10px] font-black text-rose-300">
                HIGH-RISK EXPEDITION
              </span>
              <h3 className="text-lg font-black text-white mt-1">{HIGH_RISK_DUNGEON_CONFIG.name}</h3>
              <p className="text-xs text-slate-300">
                ต้องใช้ <strong>บัตรผ่านประตูนรก {HIGH_RISK_DUNGEON_CONFIG.ticketCost} ใบ</strong> (คราฟต์ได้ที่โรงตีดาบหน่วย 12) และหัก{' '}
                <strong className="text-rose-300">Stamina -{HIGH_RISK_DUNGEON_CONFIG.staminaCostPerUnit} ต่อตัว</strong> เพื่อแลกกับ $SOUL มหาศาลและพิมพ์เขียวระดับสูง!
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xs text-slate-400">บัตรผ่านคงเหลือ</div>
              <div className="text-xl font-black text-purple-300">{resources.hellTicket} ใบ</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
              <div className="text-slate-400">เงื่อนไขทีม</div>
              <div className="font-bold text-white mt-0.5">อย่างน้อย {HIGH_RISK_DUNGEON_CONFIG.minSquadSize} ตัว • พลังแนะนำ {HIGH_RISK_DUNGEON_CONFIG.recommendedPower}+ ATK</div>
            </div>
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
              <div className="text-slate-400">รางวัล $SOUL</div>
              <div className="font-bold text-amber-300 mt-0.5">
                {HIGH_RISK_DUNGEON_CONFIG.rewardSoulMin}–{HIGH_RISK_DUNGEON_CONFIG.rewardSoulMax} $SOUL / รอบ
              </div>
            </div>
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
              <div className="text-slate-400">ของรางวัลพิเศษ</div>
              <div className="font-bold text-fuchsia-300 mt-0.5">พิมพ์เขียวดาบ/หน้ากาก S–UR + ยันต์กันแตก + แกนฮอลโลว์</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenBuilding(12)}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-orange-400/50 text-orange-300 text-xs font-bold cursor-pointer"
            >
              ไปคราฟต์บัตรผ่านประตูนรก (หน่วย 12)
            </button>

            <div className="flex flex-wrap gap-2">
              {onStartTurnBasedCombat && (
                <button
                  type="button"
                  disabled={resources.hellTicket < 1 || squadUnits.length < HIGH_RISK_DUNGEON_CONFIG.minSquadSize}
                  onClick={() => onStartTurnBasedCombat('dungeon', patrolZoneStage)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 via-rose-600 to-amber-500 hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white text-xs md:text-sm font-black shadow-lg cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <Swords className="w-4 h-4" /> ท้าทาย Turn-Based ประตูนรก (-1 บัตร, -35 Stamina)
                </button>
              )}
              <button
                type="button"
                disabled={resources.hellTicket < 1 || squadUnits.length < HIGH_RISK_DUNGEON_CONFIG.minSquadSize}
                onClick={onRunHighRiskDungeon}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-fuchsia-500/45 disabled:opacity-45 text-fuchsia-200 text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
              >
                เคลียร์ด่วน (Auto)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* P2P MARKETPLACE */}
      {activeSection === 'market' && (
        <div className="rounded-2xl border border-amber-500/40 bg-slate-900/95 p-4">
          <MarketplacePanel
            tokens={tokens}
            allUnits={allUnits}
            weapons={weapons}
            masks={masks}
            resources={resources}
            market={market}
            onBuyListing={onBuyMarketListing}
            onListItem={onListMarketItem}
            onCancelListing={onCancelMarketListing}
            onUpdatePrice={onUpdateMarketPrice}
            onInstantSell={onInstantSellMarketItem}
          />
        </div>
      )}

      {/* GUARD DIVISION / GUILD */}
      {activeSection === 'guild' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-2xl border border-indigo-500/40 bg-slate-900/95 p-4 space-y-3">
            <h3 className="text-sm font-black text-indigo-300 flex items-center gap-2">
              <Users className="w-4 h-4" /> เลือกสังกัดหน่วยพิทักษ์เซเรเทย์ (Clan / Guild)
            </h3>
            <div className="space-y-2">
              {GUARD_DIVISIONS.map((div) => {
                const joined = guildState.divisionId === div.id;
                return (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => onSelectDivision(div.id)}
                    className={`w-full p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                      joined
                        ? 'bg-indigo-950/55 border-indigo-400 ring-1 ring-indigo-400/60'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black text-white">{div.name}</div>
                      <div className="text-[11px] text-emerald-300">{div.bonusLabel}</div>
                    </div>
                    <span className="text-[11px] font-bold text-amber-300">
                      {joined ? '✓ สังกัดอยู่' : 'เข้าร่วม'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-amber-500/40 bg-slate-900/95 p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> บอสกิลด์ประจำสัปดาห์ • อายอน อสูรยักษ์
                </h3>
                <span className="text-xs font-bold text-emerald-300 tabular-nums">
                  ส่วนแบ่งภาษีกิลด์: {guildState.dividendReadySoul} $SOUL
                </span>
              </div>

              <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-rose-500 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (guildState.weeklyBossHp / 150000) * 100))}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-slate-300 tabular-nums">
                <span>HP บอสกิลด์: {guildState.weeklyBossHp.toLocaleString()} / 150,000</span>
                <span>ดาเมจรวมของคุณ: <strong className="text-amber-300">{guildState.myGuildDamage.toLocaleString()}</strong></span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                disabled={squadUnits.length === 0}
                onClick={onAttackGuildBoss}
                className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black cursor-pointer disabled:cursor-not-allowed"
              >
                ตีบอสกิลด์ร่วมกับหน่วย
              </button>
              <button
                type="button"
                disabled={guildState.dividendReadySoul <= 0}
                onClick={onClaimGuildDividend}
                className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-black cursor-pointer disabled:cursor-not-allowed"
              >
                รับส่วนแบ่งภาษีโซน (+{guildState.dividendReadySoul} $SOUL)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
