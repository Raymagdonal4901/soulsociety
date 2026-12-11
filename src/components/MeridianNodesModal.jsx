import React, { useMemo, useState } from 'react';
import { Lock, Sparkles, X } from 'lucide-react';
import { getRarityVisual } from '../data/rarityEffects';
import {
  getDuplicateInkYield,
  getMeridianPathForUnit,
  getUnitDisplayStats,
  getUnitMeridianStats,
  unlockNextMeridianNode,
} from '../utils/gameEconomy';
import { CharacterAvatar } from './CharacterAvatar';
import {
  PixelBoltIcon,
  PixelCoinIcon,
  PixelOreIcon,
  PixelShardIcon,
  PixelSkullIcon,
  PixelSwordIcon,
} from './PixelIcons';

function MeridianMaterialIcon({ resourceKey, className = 'w-6 h-6' }) {
  switch (resourceKey) {
    case 'soulShard':
      return <PixelShardIcon className={className} />;
    case 'highReishiOre':
      return <PixelOreIcon className={className} />;
    case 'tatteredScripture':
      return (
        <img
          src="/assets/aistudio/Gemini_Generated_Image_cgcnx1cgcnx1cgcn_2ce75c6f.jpeg"
          alt="Tattered Scripture"
          className={`${className} object-contain [image-rendering:pixelated]`}
        />
      );
    case 'swordFragment':
      return <PixelSwordIcon className={className} />;
    case 'windSpiritPowder':
    case 'highWindPowder':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="6" y="2" width="4" height="2" fill="#a5f3fc" />
          <rect x="4" y="4" width="8" height="3" fill="#22d3ee" />
          <rect x="3" y="7" width="10" height="5" fill="#0891b2" />
          <rect x="5" y="12" width="6" height="2" fill="#155e75" />
          <rect x="6" y="6" width="2" height="4" fill="#ecfeff" />
        </svg>
      );
    case 'soulInk':
    case 'highSoulInk':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="5" y="1" width="6" height="2" fill="#facc15" />
          <rect x="4" y="3" width="8" height="2" fill="#7e22ce" />
          <rect x="3" y="5" width="10" height="8" fill={resourceKey === 'highSoulInk' ? '#b45309' : '#581c87'} />
          <rect x="4" y="6" width="8" height="6" fill={resourceKey === 'highSoulInk' ? '#f59e0b' : '#a855f7'} />
          <rect x="6" y="7" width="4" height="4" fill="#fef08a" />
          <rect x="4" y="13" width="8" height="2" fill="#1e1b4b" />
        </svg>
      );
    case 'hollowWhiteShard':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="7" y="2" width="2" height="2" fill="#ffffff" />
          <rect x="5" y="4" width="6" height="4" fill="#e2e8f0" />
          <rect x="4" y="8" width="8" height="4" fill="#94a3b8" />
          <rect x="6" y="12" width="4" height="2" fill="#64748b" />
        </svg>
      );
    case 'bossSoulCore':
    case 'kingSoulCore':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className}>
          <rect x="5" y="1" width="6" height="2" fill="#fef08a" />
          <rect x="3" y="3" width="10" height="10" fill="#d97706" />
          <rect x="4" y="4" width="8" height="8" fill="#facc15" />
          <rect x="6" y="5" width="4" height="6" fill={resourceKey === 'kingSoulCore' ? '#fef9c3' : '#f43f5e'} />
          <rect x="5" y="13" width="6" height="2" fill="#92400e" />
        </svg>
      );
    case 'hollowCore':
    default:
      return <PixelSkullIcon className={className} />;
  }
}

const NODE_COORDINATES = [
  { x: 50, y: 84 }, // 1: Root / Bloodline
  { x: 26, y: 69 }, // 2: Shunpo / Left Meridian
  { x: 74, y: 69 }, // 3: Reservoir / Right Meridian
  { x: 30, y: 47 }, // 4: Script / Shikai Left
  { x: 70, y: 47 }, // 5: Binding / Fusion Right
  { x: 50, y: 31 }, // 6: Heart / Instant Release
  { x: 50, y: 12 }, // 7: Crown / True Essence
];

const NODE_SCROLL_IMAGES = [
  '/assets/aistudio/image_5ca05690.png', // 1: Red fire scroll
  '/assets/aistudio/image_4f2c79b1.png', // 2: Gold gem scroll
  '/assets/aistudio/image_664c4e73.png', // 3: Gold chain scroll
  '/assets/aistudio/image_d1d9b196.png', // 4: Blue lightning scroll
  '/assets/aistudio/image_86c14328.png', // 5: Purple eye scroll
  '/assets/aistudio/image_8b82896f.png', // 6: Purple dragon scroll
  '/assets/aistudio/image_8b82896f.png', // 7: Supreme custom scroll
];

export function MeridianNodesModal({
  initialUnitId = null,
  allUnits = [],
  setAllUnits,
  squadIds = [],
  resources = {},
  setResources,
  tokens = 0,
  setTokens,
  setWeapons,
  setMasks,
  onClose,
}) {
  const [selectedUnitId, setSelectedUnitId] = useState(() => {
    if (initialUnitId) return initialUnitId;
    return allUnits[0]?.instanceId || allUnits[0]?.id || null;
  });
  const [inspectedNodeNum, setInspectedNodeNum] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showDismantleDrawer, setShowDismantleDrawer] = useState(false);

  const selectedUnit = useMemo(() => {
    return (
      allUnits.find((u) => (u.instanceId || u.id) === selectedUnitId) ||
      allUnits[0] ||
      null
    );
  }, [allUnits, selectedUnitId]);

  const displayStats = useMemo(
    () => (selectedUnit ? getUnitDisplayStats(selectedUnit) : null),
    [selectedUnit]
  );
  const meridian = displayStats?.meridian || null;

  const focusedNode = useMemo(() => {
    if (!meridian) return null;
    if (inspectedNodeNum) {
      return meridian.nodes.find((n) => n.node === inspectedNodeNum) || meridian.nextNode || meridian.nodes[6];
    }
    return meridian.nextNode || meridian.nodes[6];
  }, [meridian, inspectedNodeNum]);

  const duplicateCandidates = useMemo(() => {
    const squadSet = new Set(squadIds);
    const countsByTpl = new Map();
    for (const u of allUnits) {
      const tplKey = `${u.faction || 'reaper'}_${u.templateId ?? u.id}`;
      countsByTpl.set(tplKey, (countsByTpl.get(tplKey) || 0) + 1);
    }

    return allUnits
      .filter((u) => {
        const uid = u.instanceId || u.id;
        if (!uid || uid === (selectedUnit?.instanceId || selectedUnit?.id)) return false;
        if (squadSet.has(uid) || u.isStaked) return false;
        const tplKey = `${u.faction || 'reaper'}_${u.templateId ?? u.id}`;
        return (countsByTpl.get(tplKey) || 0) > 1 || (u.level || 1) === 1;
      })
      .map((u) => ({
        unit: u,
        isExactDuplicate: (() => {
          const tplKey = `${u.faction || 'reaper'}_${u.templateId ?? u.id}`;
          return (countsByTpl.get(tplKey) || 0) > 1;
        })(),
        yieldInfo: getDuplicateInkYield(u),
      }));
  }, [allUnits, selectedUnit, squadIds]);

  const handleSelectUnit = (uid) => {
    setSelectedUnitId(uid);
    setInspectedNodeNum(null);
    setFeedback(null);
  };

  const handleUnlockNext = () => {
    if (!selectedUnit) return;
    const result = unlockNextMeridianNode(selectedUnit, resources, tokens);
    if (!result.success) {
      setFeedback({ ok: false, text: result.error });
      return;
    }

    const targetUid = selectedUnit.instanceId || selectedUnit.id;
    setAllUnits((prev) =>
      prev.map((u) => ((u.instanceId || u.id) === targetUid ? result.updatedUnit : u))
    );
    setResources((prev) => ({
      ...prev,
      [result.consumedResourceKey]: Math.max(
        0,
        (prev[result.consumedResourceKey] || 0) - result.consumedResourceQty
      ),
    }));
    setTokens(result.remainingSoul);
    setInspectedNodeNum(Math.min(7, result.unlockedNode.node + 1));
    setFeedback({
      ok: true,
      text: `เปิดจุดชีพจรที่ ${result.unlockedNode.node} "${result.unlockedNode.name}" สำเร็จ 100%! (${result.unlockedNode.effectShort})`,
    });
  };

  const handleDismantleDuplicate = (targetUnit) => {
    const uid = targetUnit.instanceId || targetUnit.id;
    if (!uid || allUnits.length <= 1) return;
    const yieldInfo = getDuplicateInkYield(targetUnit);

    setAllUnits((prev) => prev.filter((u) => (u.instanceId || u.id) !== uid));
    if (setWeapons) {
      setWeapons((prev) => prev.map((w) => (w.equippedTo === uid ? { ...w, equippedTo: null } : w)));
    }
    if (setMasks) {
      setMasks((prev) => prev.map((m) => (m.equippedTo === uid ? { ...m, equippedTo: null } : m)));
    }
    setResources((prev) => ({
      ...prev,
      [yieldInfo.resourceKey]: (prev[yieldInfo.resourceKey] || 0) + yieldInfo.amount,
    }));
    setFeedback({
      ok: true,
      text: `ย่อยวิญญาณ ${targetUnit.name} [${targetUnit.rarity}] ได้รับ ${yieldInfo.label} +${yieldInfo.amount} ชิ้น!`,
    });
  };

  if (!selectedUnit || !meridian || !displayStats) {
    return null;
  }

  const rarityVis = getRarityVisual(selectedUnit.rarity);
  const path = getMeridianPathForUnit(selectedUnit);
  const nextNode = meridian.nextNode;
  const focusedHave = focusedNode ? Math.max(0, Math.floor(Number(resources?.[focusedNode.resourceKey]) || 0)) : 0;
  const canUnlockNext = Boolean(
    nextNode &&
      Math.floor(Number(resources?.[nextNode.resourceKey]) || 0) >= nextNode.resourceQty &&
      tokens >= nextNode.soulCost
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] bg-[#141024] border-2 border-[#FACC15] shadow-[0_0_40px_rgba(250,204,21,0.22)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <header className="px-4 py-3 bg-[#1c1633] border-b-2 border-[#FACC15]/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#231D3B] border-2 border-[#FACC15] flex items-center justify-center shrink-0">
              <PixelBoltIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#FACC15] tracking-wide">
                เปิดจุดชีพจรวิญญาณ 7 จุด (7 Reiatsu Meridian Nodes)
              </h2>
              <p className="text-xs text-purple-200/85">
                แยกสายอัปเกรดตามระดับตัวละครอัตโนมัติ · ปลดล็อกสำเร็จ 100% เสมอ ไม่มีโอกาสล้มเหลว
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 bg-[#231D3B] border border-[#FACC15]/70 flex items-center gap-2 text-xs font-black text-[#FACC15] tabular-nums">
              <PixelCoinIcon className="w-4 h-4" />
              <span>{tokens.toLocaleString()} $SOUL</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 bg-[#231D3B] border border-slate-500 hover:border-[#FACC15] text-slate-200 hover:text-white cursor-pointer"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body 3-Column Grid */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* LEFT COLUMN: Unit Roster & Auto-Path Tag */}
          <div className="lg:col-span-3 bg-[#231D3B] border border-[#FACC15]/45 p-3 flex flex-col gap-2.5 max-h-[68vh]">
            <div className="flex items-center justify-between border-b border-purple-500/35 pb-2">
              <span className="text-xs font-black text-[#FACC15]">เลือกตัวละคร ({allUnits.length})</span>
              <span className="text-[11px] text-slate-300 tabular-nums">
                C/B สายมาร · A+ สายบังไค
              </span>
            </div>

            <div className="overflow-y-auto space-y-2 pr-1 flex-1">
              {allUnits.map((u) => {
                const uid = u.instanceId || u.id;
                const isSelected = uid === (selectedUnit.instanceId || selectedUnit.id);
                const uMeridian = getUnitMeridianStats(u);
                const uRarity = getRarityVisual(u.rarity);
                const isPathA = uMeridian.path === 'A';

                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => handleSelectUnit(uid)}
                    className={`w-full p-2 text-left flex items-center gap-2.5 transition cursor-pointer border ${
                      isSelected
                        ? 'bg-[#141024] border-[#FACC15] shadow-[0_0_12px_rgba(250,204,21,0.28)]'
                        : 'bg-[#18132c] border-purple-500/30 hover:border-purple-400/70'
                    }`}
                  >
                    <CharacterAvatar char={u} sizeClass="w-10 h-10" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-white truncate">{u.name}</span>
                        <span className={`px-1.5 py-0.5 text-[10px] font-black border shrink-0 ${uRarity.badgeClass}`}>
                          {u.rarity}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 mt-1 text-[11px] tabular-nums">
                        <span className={isPathA ? 'text-purple-300 font-bold' : 'text-amber-300 font-bold'}>
                          {isPathA ? 'สาย A วิถีมาร' : 'สาย B บังไค'}
                        </span>
                        <span className="text-[#FACC15] font-black">{uMeridian.level}/7</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CENTER COLUMN: Spiritual Meridian Constellation + Cumulative Stats */}
          <div className="lg:col-span-5 bg-[#231D3B] border border-[#FACC15]/55 p-3.5 flex flex-col justify-between gap-3">
            {/* Unit Path Banner */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-purple-500/35">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="bg-[#141024] border border-[#FACC15]/70 p-1 shrink-0">
                  <CharacterAvatar char={selectedUnit} animated={true} sizeClass="w-12 h-12" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white truncate">{selectedUnit.name}</span>
                    <span className={`px-1.5 py-0.5 text-[10px] font-black border ${rarityVis.badgeClass}`}>
                      Rank {selectedUnit.rarity}
                    </span>
                  </div>
                  <div className={`text-xs font-bold mt-0.5 ${path === 'A' ? 'text-purple-300' : 'text-[#FACC15]'}`}>
                    {meridian.pathTitle}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <div className="text-[10px] text-slate-300">จุดที่เปิดแล้ว</div>
                <div className="text-base font-black text-[#FACC15]">{meridian.level} / 7</div>
              </div>
            </div>

            {/* Interactive 7-Node Meridian Diagram */}
            <div className="relative h-[270px] sm:h-[290px] bg-[#141024] border border-purple-500/45 overflow-hidden">
              {/* Subtle Reiatsu Aura Background */}
              <div
                className="absolute inset-0 opacity-45 pointer-events-none"
                style={{
                  background:
                    path === 'A'
                      ? 'radial-gradient(circle at 50% 48%, rgba(168,85,247,0.34), rgba(20,16,36,0.95) 72%)'
                      : 'radial-gradient(circle at 50% 48%, rgba(250,204,21,0.24), rgba(20,16,36,0.95) 72%)',
                }}
              />

              {/* SVG Silhouette + Ley-Lines */}
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
                {/* Spiritual body silhouette */}
                <circle cx="50" cy="14" r="7.5" fill="none" stroke="rgba(250,204,21,0.16)" strokeWidth="0.6" />
                <path
                  d="M50,22 L50,62 M34,36 L66,36 M50,62 L38,88 M50,62 L62,88"
                  stroke="rgba(167,139,250,0.16)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                {/* Connecting Meridian Channels 1->2->3->4->5->6->7 */}
                {[
                  [0, 1],
                  [0, 2],
                  [1, 3],
                  [2, 4],
                  [3, 5],
                  [4, 5],
                  [5, 6],
                ].map(([aIdx, bIdx], idx) => {
                  const p1 = NODE_COORDINATES[aIdx];
                  const p2 = NODE_COORDINATES[bIdx];
                  const activeEdge = meridian.level > Math.max(aIdx, bIdx);
                  return (
                    <line
                      key={idx}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={activeEdge ? '#FACC15' : 'rgba(148,163,184,0.28)'}
                      strokeWidth={activeEdge ? '1.25' : '0.8'}
                      strokeDasharray={activeEdge ? undefined : '2 2'}
                    />
                  );
                })}
              </svg>

              {/* Clickable 7 Meridian Nodes */}
              {meridian.nodes.map((node, idx) => {
                const pos = NODE_COORDINATES[idx];
                const isInspected = focusedNode?.node === node.node;
                const scrollImg = NODE_SCROLL_IMAGES[idx] || NODE_SCROLL_IMAGES[0];
                const isSupreme = node.node === 7;
                return (
                  <button
                    key={node.node}
                    type="button"
                    onClick={() => setInspectedNodeNum(node.node)}
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer group ${
                      isInspected ? 'z-20' : 'z-10'
                    }`}
                  >
                    <div
                      className={`relative flex items-center justify-center border-2 overflow-hidden transition ${
                        isSupreme ? 'w-12 h-12 rounded-lg' : 'w-11 h-11'
                      } ${
                        node.unlocked
                          ? isSupreme
                            ? 'bg-[#231b42] border-[#FACC15] shadow-[0_0_22px_rgba(250,204,21,0.9)] ring-2 ring-amber-300'
                            : 'bg-[#1b1530] border-[#FACC15] shadow-[0_0_16px_rgba(250,204,21,0.7)]'
                          : node.isNext
                            ? 'bg-[#2e1f5e] border-[#FACC15] shadow-[0_0_14px_rgba(168,85,247,0.75)]'
                            : 'bg-[#141024] border-slate-600 opacity-70'
                      } ${isInspected ? 'scale-110 ring-2 ring-white/80' : 'group-hover:scale-105'}`}
                    >
                      <img
                        src={scrollImg}
                        alt={`Node ${node.node}`}
                        className={`absolute inset-0 w-full h-full object-contain [image-rendering:pixelated] ${
                          !node.unlocked && !node.isNext ? 'grayscale brightness-50' : ''
                        }`}
                      />
                      <div className="absolute inset-0 bg-black/10 flex items-center justify-center pointer-events-none">
                        {node.unlocked ? (
                          <div className="absolute bottom-0.5 right-0.5 w-4 h-4 bg-amber-500 border border-amber-200 flex items-center justify-center shadow text-[10px] font-black text-[#141024]">
                            ✓
                          </div>
                        ) : node.isNext ? (
                          <div className="px-1 py-0.5 bg-[#141024]/90 border border-[#FACC15] text-[10px] font-black text-[#FACC15]">
                            {node.node}
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-slate-900/90 border border-slate-600 flex items-center justify-center shadow">
                            <Lock className="w-3 h-3 text-slate-400" />
                          </div>
                        )}
                      </div>
                    </div>
                    <span
                      className={`mt-1 px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap bg-[#141024]/95 border ${
                        node.unlocked
                          ? 'text-[#FACC15] border-[#FACC15]/60'
                          : node.isNext
                            ? 'text-purple-200 border-purple-400/70'
                            : 'text-slate-400 border-slate-700'
                      }`}
                    >
                      {node.node}. {node.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live Cumulative Stat Readout */}
            <div className="grid grid-cols-4 gap-2 text-center text-xs tabular-nums">
              <div className="bg-[#141024] border border-purple-500/35 p-2">
                <div className="text-[10px] text-slate-400">HP / DEF</div>
                <div className="font-black text-emerald-300">
                  +{meridian.hpPct}% / +{meridian.defPct}%
                </div>
              </div>
              <div className="bg-[#141024] border border-purple-500/35 p-2">
                <div className="text-[10px] text-slate-400">ATK / SPD</div>
                <div className="font-black text-rose-300">
                  +{meridian.atkPct}% / +{meridian.spdFlat}
                </div>
              </div>
              <div className="bg-[#141024] border border-purple-500/35 p-2">
                <div className="text-[10px] text-slate-400">MAX SP / REGEN</div>
                <div className="font-black text-sky-300">
                  {displayStats.maxSp} (+{displayStats.spRegen}/T)
                </div>
              </div>
              <div className="bg-[#141024] border border-purple-500/35 p-2">
                <div className="text-[10px] text-slate-400">
                  {path === 'A' ? 'ช่องคัมภีร์' : 'เกจบังไคเริ่ม'}
                </div>
                <div className="font-black text-[#FACC15]">
                  {path === 'A'
                    ? `${meridian.kidoSlots} ช่อง`
                    : `${meridian.startBankaiGauge}% · ${meridian.bankaiDurationTurns}T`}
                </div>
              </div>
            </div>

            {/* Milestone Callouts */}
            {(meridian.rankEqualizedToS || meridian.trueBankaiTier2 || meridian.startBankaiGauge > 0) && (
              <div className="px-3 py-2 bg-[#141024] border border-[#FACC15]/70 text-xs font-bold text-[#FACC15] flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {meridian.rankEqualizedToS
                    ? 'ปลดล็อกแก่นวิถีมารสมบูรณ์: สเตตัสพื้นฐานเทียบเท่า Rank S + ท่า "มหาคำร่ายต้องห้าม (300% ทะลุเกราะ 100%)"'
                    : meridian.trueBankaiTier2
                      ? 'ปลดล็อก True Bankai: คงร่างบังไค 4 เทิร์น + ท่าไม้ตายบังไคขั้นที่ 2!'
                      : 'ปลดล็อกชีพจรปลดปล่อยฉับพลัน: เริ่มต่อสู้พร้อมเกจบังไค 50% ทันที'}
                </span>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Node Upgrade Inspector + Duplicate Dismantler */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            {focusedNode && (
              <div className="bg-[#231D3B] border-2 border-[#FACC15]/70 p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2 border-b border-purple-500/35 pb-2">
                  <div>
                    <div className="text-[11px] font-bold text-purple-300">
                      จุดชีพจรที่ {focusedNode.node} / 7
                    </div>
                    <h3 className="text-base font-black text-[#FACC15]">{focusedNode.name}</h3>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-black border ${
                      focusedNode.unlocked
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#141024] border-[#FACC15]/70 text-[#FACC15]'
                    }`}
                  >
                    {focusedNode.unlocked ? 'ปลดล็อกแล้ว' : 'สำเร็จ 100%'}
                  </span>
                </div>

                {/* Effect */}
                <div className="bg-[#141024] border border-purple-500/40 p-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-slate-400">ผลลัพธ์เมื่อเปิดจุดชีพจร</div>
                  <div className="text-xs sm:text-sm font-bold text-white leading-relaxed">
                    {focusedNode.effectDesc}
                  </div>
                </div>

                {/* Required Material + $SOUL */}
                <div className="space-y-2 tabular-nums">
                  <div className="text-[11px] font-bold text-slate-300">ทรัพยากรที่ต้องใช้</div>
                  <div className="bg-[#141024] border border-purple-500/40 p-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MeridianMaterialIcon resourceKey={focusedNode.resourceKey} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {focusedNode.resourceMeta.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {focusedNode.resourceMeta.fromDismantle
                            ? `ได้จากการย่อยตัวละครซ้ำ (${focusedNode.resourceMeta.fromDismantle})`
                            : 'ดรอปจากสนามรบ & ภารกิจเซเรเทย์'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-black shrink-0 ${
                        focusedHave >= focusedNode.resourceQty ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {focusedHave} / {focusedNode.resourceQty}
                    </span>
                  </div>

                  <div className="bg-[#141024] border border-purple-500/40 p-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PixelCoinIcon className="w-5 h-5" />
                      <span className="text-xs font-bold text-amber-200">ค่าใช้จ่าย $SOUL</span>
                    </div>
                    <span
                      className={`text-sm font-black ${
                        tokens >= focusedNode.soulCost ? 'text-[#FACC15]' : 'text-rose-400'
                      }`}
                    >
                      {focusedNode.soulCost.toLocaleString()} $SOUL
                    </span>
                  </div>
                </div>

                {/* Unlock Action */}
                {meridian.level >= 7 ? (
                  <div className="w-full py-2.5 text-center text-xs font-black bg-emerald-950/60 border border-emerald-400 text-emerald-300">
                    เปิดครบทั้ง 7 จุดชีพจรวิญญาณสมบูรณ์แล้ว!
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleUnlockNext}
                    disabled={!canUnlockNext}
                    className={`w-full py-2.5 px-4 text-sm font-black border-2 transition cursor-pointer flex items-center justify-center gap-2 ${
                      canUnlockNext
                        ? 'bg-gradient-to-b from-[#FACC15] to-amber-500 border-[#fef08a] text-[#141024] hover:brightness-110 shadow-[0_0_20px_rgba(250,204,21,0.4)]'
                        : 'bg-[#141024] border-slate-600 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <PixelBoltIcon className="w-4 h-4" />
                    <span>
                      {nextNode
                        ? `เปิดจุดที่ ${nextNode.node}: ${nextNode.name} (100%)`
                        : 'เปิดจุดชีพจรถัดไป'}
                    </span>
                  </button>
                )}

                {focusedNode.node !== nextNode?.node && !focusedNode.unlocked && nextNode && (
                  <div className="text-[11px] text-amber-300 text-center">
                    ต้องเปิดจุดที่ {nextNode.node} ({nextNode.name}) ตามลำดับก่อน
                  </div>
                )}
              </div>
            )}

            {/* Duplicate Unit -> Soul Ink Dismantler */}
            <div className="bg-[#231D3B] border border-purple-400/50 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-purple-200">
                    ย่อยตัวละครซ้ำเป็นหมึกวิญญาณ
                  </div>
                  <div className="text-[11px] text-slate-300 tabular-nums">
                    หมึกทั่วไป: <span className="text-pink-300 font-bold">{resources.soulInk || 0}</span> ·
                    ระดับสูง: <span className="text-[#FACC15] font-bold">{resources.highSoulInk || 0}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDismantleDrawer((v) => !v)}
                  className="px-2.5 py-1 bg-[#141024] border border-[#FACC15]/70 text-[11px] font-bold text-[#FACC15] hover:bg-[#2c244d] cursor-pointer shrink-0"
                >
                  {showDismantleDrawer ? 'ซ่อนรายการ' : `เลือกตัวซ้ำ (${duplicateCandidates.length})`}
                </button>
              </div>

              {showDismantleDrawer && (
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 border-t border-purple-500/30 pt-2">
                  {duplicateCandidates.length === 0 ? (
                    <div className="text-[11px] text-slate-400 py-2 text-center">
                      ไม่มีตัวละครสำรอง/ซ้ำนอกทีมให้ย่อย (ตัวละครในทีม 5 ตัวได้รับการปกป้อง)
                    </div>
                  ) : (
                    duplicateCandidates.map(({ unit: dup, yieldInfo }) => {
                      const dupUid = dup.instanceId || dup.id;
                      return (
                        <div
                          key={dupUid}
                          className="bg-[#141024] border border-purple-500/35 p-2 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CharacterAvatar char={dup} sizeClass="w-8 h-8" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {dup.name} [{dup.rarity}]
                              </div>
                              <div className="text-[10px] text-amber-300">
                                +{yieldInfo.amount} {yieldInfo.label}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDismantleDuplicate(dup)}
                            className="px-2 py-1 bg-rose-900/80 hover:bg-rose-800 border border-rose-400 text-[11px] font-bold text-white cursor-pointer shrink-0"
                          >
                            ย่อย
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {feedback && (
              <div
                className={`p-2.5 border text-xs font-bold ${
                  feedback.ok
                    ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                    : 'bg-rose-950/70 border-rose-400 text-rose-200'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
