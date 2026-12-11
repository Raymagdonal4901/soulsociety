import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { enrichWeaponStats } from '../data/economySchema';
import { resolveWeaponDisplay } from '../data/weapons';
import {
  UPGRADE_RULES,
  calculateCurrentAtk,
  getZanpakutoBaseBonusAtk,
  getZanpakutoRefinementConfig,
  upgradeZanpakuto,
} from '../utils/gameEconomy';
import { WeaponIcon } from './CharacterAvatar';
import { HollowMaskEvolutionPanel } from './HollowMaskEvolutionPanel';
import {
  PixelCoinIcon,
  PixelHammerIcon,
  PixelMaskIcon,
  PixelOreIcon,
  PixelSkullIcon,
  PixelSwordIcon,
} from './PixelIcons';

const getWeaponKey = (weapon) => weapon?.instanceId || (weapon?.id != null ? String(weapon.id) : null);
const getMaskKey = (mask) => mask?.instanceId || (mask?.id != null ? String(mask.id) : null);

function getWeaponName(weapon) {
  return resolveWeaponDisplay(weapon)?.name || weapon?.name || 'ดาบฟันวิญญาณ';
}

function PixelSoulAnvilArtwork({ status = 'idle' }) {
  const isRolling = status === 'rolling';
  const isSuccess = status === 'success';
  const uid = isSuccess ? 'ok' : isRolling ? 'roll' : 'idle';

  const outerColor = isSuccess ? '#10b981' : '#8b5cf6';
  const midColor = isSuccess ? '#34d399' : '#c084fc';
  const brightColor = isSuccess ? '#a7f3d0' : '#f0abfc';
  const coreColor = isSuccess ? '#ecfdf5' : '#fdf4ff';
  const pipeFlowClass = isRolling ? 'soul-pipe-flow-fast' : 'soul-pipe-flow';

  return (
    <div className="relative flex items-center justify-center w-full lg:w-[calc(100%+16px)] lg:-mx-2 select-none">
      <svg
        viewBox="0 0 360 176"
        role="img"
        aria-label="แท่นหลอมวิญญาณ"
        className={`w-full max-w-[360px] h-auto overflow-visible transition-transform duration-200 ${
          isRolling ? 'scale-[1.04]' : ''
        }`}
      >
        <defs>
          <radialGradient id={`anvilAura_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={midColor} stopOpacity="0.46" />
            <stop offset="55%" stopColor={outerColor} stopOpacity="0.16" />
            <stop offset="100%" stopColor="#12091f" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`flameOuterGrad_${uid}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={midColor} />
            <stop offset="65%" stopColor={outerColor} />
            <stop offset="100%" stopColor={outerColor} stopOpacity="0.82" />
          </linearGradient>

          <linearGradient id={`flameMidGrad_${uid}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={coreColor} />
            <stop offset="45%" stopColor={brightColor} />
            <stop offset="100%" stopColor={midColor} />
          </linearGradient>

          <linearGradient id={`anvilTopSheen_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>

          <linearGradient id={`anvilBodyGrad_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="55%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        {/* Ambient radial violet backlight behind anvil */}
        <circle cx="180" cy="86" r="82" fill={`url(#anvilAura_${uid})`} />

        {/* ==================== LEFT S-PIPE CONDUIT (GOLD RIM) ==================== */}
        <g className="hidden lg:inline">
          <path
            d="M -6 44 L 30 44 Q 46 44 46 60 L 46 112 Q 46 128 62 128 L 106 128"
            fill="none"
            stroke="#36241b"
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M -6 44 L 30 44 Q 46 44 46 60 L 46 112 Q 46 128 62 128 L 106 128"
            fill="none"
            stroke="#b58d52"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M -6 44 L 30 44 Q 46 44 46 60 L 46 112 Q 46 128 62 128 L 106 128"
            fill="none"
            stroke="#1e1232"
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Base purple plasma stream */}
          <path
            d="M -6 44 L 30 44 Q 46 44 46 60 L 46 112 Q 46 128 62 128 L 106 128"
            fill="none"
            stroke={outerColor}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.82"
          />
          {/* Flowing bright spirit filament */}
          <path
            d="M -6 44 L 30 44 Q 46 44 46 60 L 46 112 Q 46 128 62 128 L 106 128"
            fill="none"
            stroke={brightColor}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={pipeFlowClass}
          />
          {/* Subtle upper wisp flickering off the bend */}
          <path
            d="M 8 36 Q 22 25 38 35 Q 25 36 12 40 Z"
            fill={midColor}
            opacity="0.72"
            className="soul-flame-mid"
          />

          {/* Spirit fireball comet head entering left side of anvil */}
          <g className="soul-fireball-head">
            <ellipse cx="107" cy="128" rx="14" ry="11" fill={outerColor} opacity="0.45" />
            <path
              d="M 76 124 Q 90 120 100 116 Q 94 123 111 119 Q 120 122 119 129 Q 118 136 108 137 Q 95 138 84 140 Q 94 132 76 128 Z"
              fill={midColor}
            />
            <path
              d="M 88 127 Q 99 122 109 122 Q 115 124 115 129 Q 114 134 106 134 Q 97 134 88 129 Z"
              fill={brightColor}
            />
            <circle cx="109" cy="128" r="4.8" fill={coreColor} />
          </g>
        </g>

        {/* ==================== RIGHT S-PIPE CONDUIT (STEEL-VIOLET RIM) ==================== */}
        <g className="hidden lg:inline">
          <path
            d="M 366 44 L 330 44 Q 314 44 314 60 L 314 112 Q 314 128 298 128 L 228 128"
            fill="none"
            stroke="#0e081a"
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 366 44 L 330 44 Q 314 44 314 60 L 314 112 Q 314 128 298 128 L 228 128"
            fill="none"
            stroke="#5a4978"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 366 44 L 330 44 Q 314 44 314 60 L 314 112 Q 314 128 298 128 L 228 128"
            fill="none"
            stroke="#160e26"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 366 44 L 330 44 Q 314 44 314 60 L 314 112 Q 314 128 298 128 L 228 128"
            fill="none"
            stroke={outerColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.55"
          />
          <path
            d="M 366 44 L 330 44 Q 314 44 314 60 L 314 112 Q 314 128 298 128 L 228 128"
            fill="none"
            stroke={midColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={pipeFlowClass}
          />
        </g>

        {/* ==================== BLACKSMITH SOUL ANVIL ==================== */}
        <g>
          {/* Ground cast shadow */}
          <ellipse cx="180" cy="148" rx="54" ry="4.5" fill="#07040f" opacity="0.88" />

          {/* Dark steel outer silhouette outline */}
          <path
            d="M 110 79 L 144 75 L 245 75 L 247 83 L 222 86 L 209 92 L 208 122 L 225 135 L 228 147 L 197 147 L 194 139 L 166 139 L 163 147 L 132 147 L 135 135 L 152 122 L 151 94 L 130 92 L 110 82 Z"
            fill="#0b0615"
          />

          {/* Left tapered horn body */}
          <path
            d="M 113 80 L 146 77 L 151 92 L 132 90 Z"
            fill="#475569"
          />
          <path
            d="M 114 80 L 146 77 L 146 81 L 121 82 Z"
            fill="#cbd5e1"
          />
          <path
            d="M 122 85 L 149 85 L 151 92 L 132 90 Z"
            fill="#1e293b"
          />

          {/* Right heel jut */}
          <path d="M 218 77 L 244 77 L 245 82 L 220 85 Z" fill="#64748b" />
          <path d="M 218 82 L 244 82 L 222 85 Z" fill="#334155" />

          {/* Main top anvil face & bright flame reflection */}
          <rect x="145" y="77" width="77" height="9" rx="1" fill={`url(#anvilTopSheen_${uid})`} />
          <rect x="147" y="77" width="73" height="2.5" fill="#e2e8f0" />
          <rect x="160" y="76" width="40" height="3" rx="1" fill={brightColor} opacity="0.92" />
          <rect x="168" y="76" width="24" height="2" rx="1" fill={coreColor} />

          {/* Under-ledge shadow bar */}
          <path d="M 149 86 L 220 86 L 208 92 L 152 92 Z" fill="#1e293b" />

          {/* Main sculpted waist & chest */}
          <path
            d="M 152 91 L 208 91 L 207 123 L 223 135 L 137 135 L 153 123 Z"
            fill={`url(#anvilBodyGrad_${uid})`}
          />
          {/* Subtle vertical chamfer highlight on chest */}
          <path d="M 156 93 L 164 93 L 160 123 L 154 123 Z" fill="#64748b" opacity="0.55" />
          <path d="M 197 93 L 205 93 L 206 123 L 200 123 Z" fill="#1e293b" opacity="0.7" />

          {/* Splayed stepped feet + central recessed arch */}
          <path d="M 136 135 L 224 135 L 226 145 L 198 145 L 194 137 L 166 137 L 162 145 L 134 145 Z" fill="#334155" />
          <path d="M 137 135 L 166 135 L 164 138 L 135 138 Z" fill="#64748b" />
          <path d="M 194 135 L 223 135 L 225 138 L 196 138 Z" fill="#64748b" />
          {/* Warm copper bounce gleam on foot corners matching reference */}
          <rect x="135" y="140" width="8" height="4" fill="#9a5d58" opacity="0.7" />
          <rect x="217" y="140" width="8" height="4" fill="#9a5d58" opacity="0.7" />
          {/* Dark arch underside */}
          <path d="M 164 145 L 168 137 L 192 137 L 196 145 Z" fill="#120a1f" />
          {/* Crisp bottom rim */}
          <rect x="134" y="144" width="29" height="2" fill="#0b0615" />
          <rect x="197" y="144" width="29" height="2" fill="#0b0615" />

          {/* ==================== ANVIL CHEST FLAME EMBLEM ==================== */}
          <g>
            <ellipse cx="180" cy="111" rx="14" ry="13" fill={outerColor} opacity="0.32" />
            <path
              d="M 180 94 C 182 100 189 103 189 111 C 189 117 185 121 180 121 C 175 121 171 117 171 111 C 171 106 174 103 176 101 C 176 105 178 106 178 101 C 178 98 179 96 180 94 Z"
              fill={`url(#flameOuterGrad_${uid})`}
              className="soul-flame-outer"
            />
            <path
              d="M 180 101 C 183 105 186 108 186 113 C 186 117 183 120 180 120 C 177 120 174 117 174 113 C 174 109 177 105 180 101 Z"
              fill={`url(#flameMidGrad_${uid})`}
              className="soul-flame-mid"
            />
            <ellipse
              cx="180"
              cy="115"
              rx="3"
              ry="4"
              fill={coreColor}
              className="soul-flame-core"
            />
          </g>
        </g>

        {/* ==================== TOP ANIMATED BLAZING SOUL FLAME ==================== */}
        <g>
          {/* Radiant contact pool on anvil surface */}
          <ellipse cx="180" cy="74" rx="28" ry="6.5" fill={midColor} opacity="0.48" />
          <ellipse cx="180" cy="75" rx="18" ry="4" fill={coreColor} opacity="0.72" />

          {/* Outer sweeping flame tongues */}
          <path
            d="M 180 76 C 160 76 151 64 155 51 C 157 45 161 42 162 36 C 165 42 167 45 168 41 C 169 30 178 21 177 12 C 185 20 189 29 187 39 C 190 35 193 32 195 28 C 197 36 196 42 200 47 C 204 52 207 63 200 71 C 195 75 188 76 180 76 Z"
            fill={`url(#flameOuterGrad_${uid})`}
            className="soul-flame-outer"
          />

          {/* Mid-layer curving bright magenta flames */}
          <path
            d="M 180 76 C 166 76 160 66 164 56 C 166 50 171 47 172 41 C 176 46 177 35 181 26 C 185 34 185 43 189 47 C 191 44 193 41 194 38 C 197 47 200 57 195 68 C 192 73 186 76 180 76 Z"
            fill={`url(#flameMidGrad_${uid})`}
            className="soul-flame-mid"
          />

          {/* Incandescent inner spirit core */}
          <path
            d="M 180 76 C 172 76 169 69 172 62 C 174 57 177 54 179 47 C 183 53 186 58 188 63 C 189 70 186 76 180 76 Z"
            fill={coreColor}
            className="soul-flame-core"
          />

          {/* Floating animated ember sparks */}
          <path d="M 152 46 Q 155 41 154 37 Q 158 41 155 47 Z" fill={midColor} className="soul-ember-1" />
          <path d="M 164 28 Q 167 24 166 20 Q 170 24 167 29 Z" fill={brightColor} className="soul-ember-2" />
          <path d="M 203 42 Q 207 37 206 33 Q 210 38 206 43 Z" fill={midColor} className="soul-ember-3" />
          <circle cx="195" cy="23" r="1.8" fill={brightColor} className="soul-ember-1" />
          <circle cx="158" cy="34" r="1.5" fill={coreColor} className="soul-ember-3" />
          <circle cx="209" cy="54" r="1.6" fill={midColor} className="soul-ember-2" />
        </g>
      </svg>
    </div>
  );
}

export function SoulForgeModal({
  initialTab = 'weapon',
  onClose,
  tokens = 0,
  setTokens,
  resources = {},
  setResources,
  allUnits = [],
  setAllUnits,
  weapons = [],
  setWeapons,
  masks = [],
  setMasks,
}) {
  const [forgeTab, setForgeTab] = useState(initialTab === 'mask' ? 'mask' : 'weapon');
  const [selectedWeaponId, setSelectedWeaponId] = useState(() => getWeaponKey(weapons[0]));
  const [selectedMaterialIds, setSelectedMaterialIds] = useState([]);
  const [selectedMaskId, setSelectedMaskId] = useState(() => {
    const equippedMask = masks.find((m) => m.equippedTo);
    return getMaskKey(equippedMask || masks[0]);
  });
  const [refinementStatus, setRefinementStatus] = useState('idle'); // 'idle' | 'rolling' | 'success' | 'failure'
  const [notice, setNotice] = useState(null);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const enrichedWeapons = useMemo(() => weapons.map(enrichWeaponStats), [weapons]);

  const activeWeapon = useMemo(
    () =>
      enrichedWeapons.find((w) => getWeaponKey(w) === selectedWeaponId) ||
      enrichedWeapons[0] ||
      null,
    [enrichedWeapons, selectedWeaponId]
  );

  const unitOwnerMap = useMemo(() => {
    const map = new Map();
    for (const u of allUnits) {
      map.set(u.instanceId || u.id, u.name);
    }
    return map;
  }, [allUnits]);

  // Weapon calculations
  const activeWeaponKey = getWeaponKey(activeWeapon);
  const weaponMaterialCandidates = useMemo(() => {
    if (!activeWeapon) return [];
    return enrichedWeapons.filter(
      (w) =>
        getWeaponKey(w) !== activeWeaponKey &&
        String(w.templateId ?? w.id) === String(activeWeapon.templateId ?? activeWeapon.id) &&
        !w.equippedTo
    );
  }, [activeWeapon, activeWeaponKey, enrichedWeapons]);

  const weaponLevel = Math.max(0, Math.floor(Number(activeWeapon?.upgradeLv) || 0));
  const weaponConfig = activeWeapon ? getZanpakutoRefinementConfig(weaponLevel) : null;
  const requiredCopies = weaponConfig?.requiredCopies || 0;
  const requiredWeaponOre = weaponConfig?.requiredOre || 0;

  // Keep selected duplicate material IDs synced cleanly with valid candidates
  const resolvedMaterialIds = useMemo(() => {
    if (!weaponConfig) return [];
    const candidateKeys = new Set(weaponMaterialCandidates.map(getWeaponKey));
    const validExisting = selectedMaterialIds.filter((id) => candidateKeys.has(id));
    if (validExisting.length >= requiredCopies) {
      return validExisting.slice(0, requiredCopies);
    }
    const next = [...validExisting];
    for (const c of weaponMaterialCandidates) {
      const ck = getWeaponKey(c);
      if (!next.includes(ck)) next.push(ck);
      if (next.length >= requiredCopies) break;
    }
    return next;
  }, [weaponConfig, weaponMaterialCandidates, selectedMaterialIds, requiredCopies]);

  const selectedWeaponMaterials = useMemo(
    () =>
      resolvedMaterialIds
        .map((id) => weaponMaterialCandidates.find((w) => getWeaponKey(w) === id))
        .filter(Boolean),
    [resolvedMaterialIds, weaponMaterialCandidates]
  );

  const weaponZanpakutoObj = activeWeapon
    ? {
        id: activeWeaponKey,
        templateId: String(activeWeapon.templateId ?? activeWeapon.id),
        name: getWeaponName(activeWeapon),
        baseAtk: getZanpakutoBaseBonusAtk(activeWeapon),
        level: weaponLevel,
        pityBonus: Math.min(100, Math.max(0, Number(activeWeapon.refinementPity) || 0)),
        isEquipped: Boolean(activeWeapon.equippedTo),
      }
    : null;

  const weaponCurAtk = weaponZanpakutoObj ? calculateCurrentAtk(weaponZanpakutoObj) : 0;
  const weaponNextAtk =
    weaponZanpakutoObj && weaponConfig
      ? calculateCurrentAtk({ ...weaponZanpakutoObj, level: weaponLevel + 1 })
      : weaponCurAtk;

  const isWeaponMode = forgeTab === 'weapon';
  const currentItem = activeWeapon;
  const currentLv = weaponLevel;
  const activeConfig = weaponConfig;
  const currentAtk = weaponCurAtk;
  const nextAtk = weaponNextAtk;
  const atkGain = Math.max(0, nextAtk - currentAtk);
  const nextLv = Math.min(5, currentLv + 1);
  const nextBonusPct = activeConfig ? Math.round(activeConfig.atkPct * 100) : 0;
  const targetPityPct = Math.min(100, Math.max(0, Number(currentItem?.refinementPity) || 0));
  const totalSuccessRate = activeConfig
    ? Math.min(100, Math.round(activeConfig.baseSuccessRate + targetPityPct))
    : 100;

  // Milestone line
  const milestoneInfo = useMemo(() => {
    if (currentLv < 3) {
      return {
        level: 3,
        text: 'ออร่าดาบเรืองแสง (+5% Crit)',
      };
    }
    if (currentLv < 5) {
      return {
        level: 5,
        text: UPGRADE_RULES[4].unlockFeature,
      };
    }
    return null;
  }, [currentLv]);

  // Material availability checks
  const haveOre = resources.reishiOre || 0;
  const haveCore = resources.hollowCore || 0;
  const haveWhiteShard = resources.hollowWhiteShard || 0;
  const haveBossCore = resources.bossSoulCore || 0;
  const weaponCopiesReady = selectedWeaponMaterials.length >= requiredCopies;
  const weaponOreReady = haveOre >= requiredWeaponOre;
  const weaponSoulReady = activeConfig ? tokens >= activeConfig.costSoul : false;

  const canForge =
    Boolean(currentItem) &&
    Boolean(activeConfig) &&
    refinementStatus !== 'rolling' &&
    weaponCopiesReady &&
    weaponOreReady &&
    weaponSoulReady;

  const handleToggleMaterialWeapon = (weaponKey) => {
    if (!weaponConfig) return;
    setSelectedMaterialIds((prev) => {
      if (prev.includes(weaponKey)) {
        return prev.filter((id) => id !== weaponKey);
      }
      if (prev.length >= requiredCopies) {
        return [...prev.slice(1), weaponKey];
      }
      return [...prev, weaponKey];
    });
  };

  const handleStartForge = () => {
    if (!isWeaponMode || !currentItem || !activeConfig || refinementStatus === 'rolling') return;

    if (!weaponCopiesReady) {
      setNotice({
        ok: false,
        text: `ต้องใช้ดาบ "${getWeaponName(activeWeapon)}" ที่ยังไม่สวมใส่อีก ${requiredCopies} เล่ม`,
      });
      return;
    }
    if (!weaponOreReady) {
      setNotice({ ok: false, text: `ต้องการแร่เหล็กวิญญาณ ${requiredWeaponOre} ก้อน` });
      return;
    }
    if (!weaponSoulReady) {
      setNotice({ ok: false, text: `ต้องการ ${activeConfig.costSoul} $SOUL` });
      return;
    }

    const materialZanpakutos = selectedWeaponMaterials.map((w) => ({
      id: getWeaponKey(w),
      templateId: String(w.templateId ?? w.id),
      name: getWeaponName(w),
      baseAtk: getZanpakutoBaseBonusAtk(w),
      level: Math.max(0, Math.floor(Number(w.upgradeLv) || 0)),
      pityBonus: Math.min(100, Math.max(0, Number(w.refinementPity) || 0)),
      isEquipped: Boolean(w.equippedTo),
    }));

    const result = upgradeZanpakuto(
      weaponZanpakutoObj,
      materialZanpakutos,
      tokens,
      haveOre
    );
    if (!result.success) {
      setNotice({ ok: false, text: result.error });
      return;
    }

    setTokens(result.remainingSoul);
    if (result.consumedOre > 0 && setResources) {
      setResources((prev) => ({
        ...prev,
        reishiOre: Math.max(0, (prev.reishiOre || 0) - result.consumedOre),
      }));
    }
    setRefinementStatus('rolling');
    setNotice(null);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const success = result.isUpgradeSuccess;
      const consumedSet = new Set(result.consumedMaterialIds);
      let updatedTargetWeapon = null;

      setWeapons((prev) =>
        prev
          .filter((w) => !consumedSet.has(getWeaponKey(w)))
          .map((w) => {
            if (getWeaponKey(w) !== activeWeaponKey) return w;
            updatedTargetWeapon = {
              ...w,
              upgradeLv: result.updatedSword.level,
              bonusAtk: result.newAtk,
              baseBonusAtk: result.updatedSword.baseAtk,
              refinementPity: success ? 0 : result.updatedSword.pityBonus,
              glowAuraUnlocked:
                success && result.updatedSword.level >= 3 ? true : Boolean(w.glowAuraUnlocked),
              passiveUnlocked:
                success && result.updatedSword.level >= 5 ? true : Boolean(w.passiveUnlocked),
            };
            return updatedTargetWeapon;
          })
      );

      if (setAllUnits && updatedTargetWeapon) {
        setAllUnits((prev) =>
          prev.map((u) =>
            u.equippedWeaponId === activeWeaponKey ||
            getWeaponKey(u.equippedWeapon) === activeWeaponKey
              ? { ...u, equippedWeapon: updatedTargetWeapon }
              : u
          )
        );
      }

      setSelectedMaterialIds([]);
      setRefinementStatus(success ? 'success' : 'failure');
      setNotice({
        ok: success,
        text: success
          ? `ตีบวกสำเร็จ: ${getWeaponName(activeWeapon)} +${result.updatedSword.level} (+${result.newAtk} ATK)${
              result.unlockedFeature ? ` · ปลดล็อก ${result.unlockedFeature}` : ''
            }`
          : `ตีบวกล้มเหลว · ดาบหลักปลอดภัย (โบนัสสะสม +10% → ${result.updatedSword.pityBonus}%)`,
      });
      timerRef.current = setTimeout(() => setRefinementStatus('idle'), 1500);
    }, 750);
  };

  const bannerTitle = isWeaponMode
    ? 'หลอมรวมวิญญาณ: ตีบวกดาบฟันวิญญาณ'
    : 'กลืนกินวิญญาณ: วิวัฒนาการหน้ากากฮอลโลว์';

  const currentItemTitle = currentItem
    ? `${getWeaponName(currentItem)} +${currentLv}`
    : 'ยังไม่มีดาบในคลัง';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 pt-8 sm:pt-10 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`soul-forge-modal relative w-full max-h-[92vh] flex flex-col mt-3 ${
          isWeaponMode ? 'max-w-5xl' : 'max-w-6xl !bg-[#141024]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ornate corner gold filigree */}
        <div className="zanpakuto-filigree-corner zanpakuto-filigree-tl" />
        <div className="zanpakuto-filigree-corner zanpakuto-filigree-tr" />
        <div className="zanpakuto-filigree-corner zanpakuto-filigree-bl" />
        <div className="zanpakuto-filigree-corner zanpakuto-filigree-br" />

        {/* Protruding Top Title Banner */}
        <div className="relative z-30 -mt-5 sm:-mt-6 mx-auto px-4 flex items-center justify-center pointer-events-none">
          <div className="relative flex items-center gap-2.5 px-5 sm:px-8 py-2 bg-gradient-to-b from-[#2f1a52] via-[#1c0f33] to-[#130a24] border-2 border-[#FACC15] shadow-[0_0_24px_rgba(168,85,247,0.55),0_4px_12px_rgba(0,0,0,0.85)] rounded-[4px]">
            <span className="hidden sm:inline-block w-2.5 h-2.5 rotate-45 bg-[#FACC15] border border-amber-100 shrink-0" />
            {isWeaponMode ? (
              <PixelSwordIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 drop-shadow-[0_0_6px_rgba(192,132,252,0.8)]" />
            ) : (
              <div className="relative flex items-center justify-center shrink-0">
                <span className="absolute inset-0 rounded-full bg-purple-500/50 blur-[6px]" />
                <PixelSkullIcon className="relative w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_0_8px_rgba(232,121,249,0.9)]" />
              </div>
            )}
            <h2 className="text-sm sm:text-lg font-black text-amber-100 tracking-wide whitespace-nowrap">
              {bannerTitle}
            </h2>
            <span className="hidden sm:inline-block w-2.5 h-2.5 rotate-45 bg-[#FACC15] border border-amber-100 shrink-0" />
          </div>
        </div>

        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่าง"
          className="absolute -top-3 -right-2 sm:top-2.5 sm:right-2.5 z-40 w-8 h-8 flex items-center justify-center rounded-[4px] border-2 border-[#FACC15] bg-[#1c1131] text-amber-200 hover:bg-[#2b1a4a] hover:text-white shadow-[0_2px_8px_rgba(0,0,0,0.8)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Scrollable Body */}
        <div className="p-3 sm:p-5 pt-2.5 sm:pt-3 overflow-y-auto space-y-3.5">
          {/* Mode Switcher + Inventory Balance Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#FACC15]/30 pb-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setForgeTab('weapon');
                  setRefinementStatus('idle');
                  setNotice(null);
                }}
                className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isWeaponMode ? 'pixel-btn-gold' : 'pixel-btn text-slate-200'
                }`}
              >
                <PixelSwordIcon className="w-4 h-4 shrink-0" />
                <span>ดาบฟันวิญญาณ (อุปกรณ์)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setForgeTab('mask');
                  setRefinementStatus('idle');
                  setNotice(null);
                }}
                className={`px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  !isWeaponMode ? 'pixel-btn-violet' : 'pixel-btn text-slate-200'
                }`}
              >
                <PixelMaskIcon className="w-4 h-4 shrink-0" />
                <span>วิวัฒนาการหน้ากาก ({masks.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs font-pixel tabular-nums flex-wrap">
              <span className="pixel-slot px-2 py-1 flex items-center gap-1 text-[#FACC15]">
                <PixelCoinIcon className="w-3.5 h-3.5" />
                <span>{tokens.toLocaleString()} $SOUL</span>
              </span>
              {isWeaponMode ? (
                <>
                  <span className="pixel-slot px-2 py-1 flex items-center gap-1 text-sky-200" title="แร่เหล็กวิญญาณ">
                    <PixelOreIcon className="w-3.5 h-3.5" />
                    <span>{haveOre}</span>
                  </span>
                  <span className="pixel-slot px-2 py-1 flex items-center gap-1 text-rose-200" title="แกนฮอลโลว์">
                    <PixelSkullIcon className="w-3.5 h-3.5" />
                    <span>{haveCore}</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="pixel-slot px-2 py-1 flex items-center gap-1 text-slate-200" title="เศษวิญญาณฮอลโลว์">
                    <span>เศษขาว: {haveWhiteShard}</span>
                  </span>
                  <span className="pixel-slot px-2 py-1 flex items-center gap-1 text-purple-200" title="แกนวิญญาณฮอลโลว์">
                    <span>แกนม่วง: {haveCore}</span>
                  </span>
                  <span className="pixel-slot px-2 py-1 flex items-center gap-1 text-[#FACC15]" title="แกนวิญญาณบอส">
                    <span>แกนบอส: {haveBossCore}</span>
                  </span>
                </>
              )}
            </div>
          </div>

          {!isWeaponMode ? (
            <HollowMaskEvolutionPanel
              tokens={tokens}
              setTokens={setTokens}
              resources={resources}
              setResources={setResources}
              allUnits={allUnits}
              setAllUnits={setAllUnits}
              masks={masks}
              setMasks={setMasks}
              selectedMaskId={selectedMaskId}
              onSelectMaskId={setSelectedMaskId}
            />
          ) : (
            <>
              {/* Inline feedback toast */}
              {notice && (
                <div
                  className={`px-3 py-2 border text-xs font-bold flex items-center justify-between gap-2 rounded-[4px] ${
                    notice.ok
                      ? 'bg-emerald-950/75 border-emerald-400 text-emerald-200'
                      : 'bg-rose-950/75 border-rose-400 text-rose-200'
                  }`}
                >
                  <span>{notice.text}</span>
                  <button
                    type="button"
                    onClick={() => setNotice(null)}
                    className="text-slate-200 hover:text-white cursor-pointer text-xs font-pixel"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* ==================== MAIN 3-COLUMN ANVIL STAGE ==================== */}
              <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_284px_1fr] items-stretch gap-3 lg:gap-0">
                {/* LEFT COLUMN: TARGET SWORD */}
                <div className="soul-forge-subbox relative z-20 rounded-[4px] p-3.5 flex flex-col justify-between gap-3">
                  <div className="text-center text-sm sm:text-base font-black text-amber-100 tracking-wide">
                    ดาบหลัก
                  </div>

                  {currentItem ? (
                    <>
                      {/* Gold-highlighted active item showcase */}
                      <div className="rounded-[4px] border-2 border-amber-400/90 bg-[#1b1130] p-2.5 flex items-center gap-3 shadow-[0_0_16px_rgba(251,191,36,0.2)]">
                        <div className="relative w-14 h-14 shrink-0 rounded-[4px] border border-amber-300/75 bg-[#10091e] flex items-center justify-center">
                          <WeaponIcon weapon={currentItem} sizeClass="w-12 h-12" />
                          <span className="absolute -bottom-1 -right-1 rounded-[2px] border border-amber-300 bg-[#0d0718] px-1 text-[10px] font-black text-amber-200 tabular-nums leading-tight">
                            +{currentLv}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm sm:text-base font-black text-amber-100 truncate">
                            {currentItemTitle}
                          </div>
                          <div className="text-xs sm:text-sm font-bold text-white tabular-nums mt-0.5">
                            +{currentAtk} ATK
                          </div>
                        </div>
                      </div>

                      {/* Before -> After Stat Delta Box */}
                      <div className="rounded-[4px] border border-purple-400/40 bg-[#180f2b] p-3 text-center space-y-1">
                        <div className="text-xs font-bold text-slate-200">พลังโจมตี (ATK):</div>
                        {activeConfig ? (
                          <>
                            <div className="text-sm sm:text-base font-black text-white tabular-nums flex items-center justify-center gap-1.5 flex-wrap">
                              <span>+{currentAtk} ATK</span>
                              <span className="text-slate-300">→</span>
                              <span className="text-emerald-400">
                                +{nextAtk} ATK (+{nextLv})
                              </span>
                            </div>
                            <div className="text-xs font-black text-emerald-400 tabular-nums">
                              ▲ ATK +{atkGain}
                            </div>
                            <div className="text-[11px] text-slate-300 pt-0.5 tabular-nums">
                              ระดับถัดไป: +{nextLv} (โบนัสความแรง +{nextBonusPct}%)
                            </div>
                          </>
                        ) : (
                          <div className="py-1 space-y-1">
                            <div className="text-sm font-black text-amber-300">ระดับสูงสุด (+5 MAX)</div>
                            <div className="text-xs text-emerald-300 font-bold">
                              ปลดล็อกพลังสมบูรณ์แบบแล้ว
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-10">
                      เลือกดาบหลักจากรายการด้านล่าง
                    </div>
                  )}
                </div>

                {/* CENTER COLUMN: SOUL ANVIL & SUCCESS RATE */}
                <div className="relative z-10 flex flex-col items-center justify-between py-2 px-2 text-center gap-2">
                  <div className="text-sm sm:text-base font-black text-amber-100 tracking-wide">
                    แท่นหลอมวิญญาณ
                  </div>

                  <div className="relative w-full flex flex-col items-center justify-center -mt-1">
                    <PixelSoulAnvilArtwork status={refinementStatus} />

                    {refinementStatus !== 'idle' && (
                      <div
                        className={`mt-1 px-2.5 py-0.5 rounded text-[11px] font-black border ${
                          refinementStatus === 'rolling'
                            ? 'bg-purple-950/90 border-purple-300 text-amber-200 animate-pulse'
                            : refinementStatus === 'success'
                              ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                              : 'bg-rose-950/90 border-rose-400 text-rose-200'
                        }`}
                      >
                        {refinementStatus === 'rolling'
                          ? 'กำลังหลอมรวมวิญญาณ...'
                          : refinementStatus === 'success'
                            ? 'ตีบวกสำเร็จ!'
                            : 'ล้มเหลว · โบนัสสะสม +10%'}
                      </div>
                    )}
                  </div>

                  <div className="w-full space-y-1.5 px-1">
                    <div className="text-base sm:text-lg font-black text-white tabular-nums">
                      {activeConfig ? `โอกาสสำเร็จ: ${totalSuccessRate}%` : 'ระดับสูงสุด +5'}
                    </div>
                    <div className="text-[11px] text-purple-200 tabular-nums">
                      (รวมโบนัสล้มเหลวสะสม +{targetPityPct}%)
                    </div>

                    {/* Glowing Cyan-Pink Progress Bar */}
                    <div className="w-full h-3.5 rounded-[3px] border border-purple-300/60 bg-[#080410] p-[2px]">
                      <div
                        className="h-full rounded-[2px] bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-pink-200 shadow-[0_0_12px_rgba(232,121,249,0.75)] transition-[width] duration-300"
                        style={{ width: `${activeConfig ? totalSuccessRate : 100}%` }}
                      />
                    </div>

                    <div className="rounded-[3px] border border-purple-400/45 bg-[#170e28] px-2 py-1 text-[10px] sm:text-[11px] text-slate-200">
                      ปลอดภัย: หากล้มเหลวดาบหลักจะไม่แตกหรือลดขั้น
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: REQUIRED MATERIALS */}
                <div className="soul-forge-subbox relative z-20 rounded-[4px] p-3.5 flex flex-col justify-between gap-3">
                  <div className="text-center text-sm sm:text-base font-black text-amber-100 tracking-wide">
                    วัตถุดิบที่ต้องใช้
                  </div>

                  {activeConfig ? (
                    <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                      {/* Material 1: Duplicate Sword */}
                      <div
                        className={`rounded-[4px] border p-2.5 flex items-center gap-3 ${
                          weaponCopiesReady
                            ? 'border-purple-400/60 bg-[#1c1330]'
                            : 'border-rose-500/65 bg-rose-950/25'
                        }`}
                      >
                        <div className="w-12 h-12 shrink-0 rounded-[4px] border border-purple-300/45 bg-[#10091e] flex items-center justify-center">
                          <WeaponIcon weapon={activeWeapon} sizeClass="w-10 h-10" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-black text-white truncate">
                            {getWeaponName(activeWeapon)} (+0)
                          </div>
                          <div
                            className={`text-xs font-bold tabular-nums mt-0.5 flex items-center gap-1 ${
                              weaponCopiesReady ? 'text-emerald-400' : 'text-rose-300'
                            }`}
                          >
                            <span>
                              {selectedWeaponMaterials.length} / {requiredCopies}
                            </span>
                            {weaponCopiesReady && <span>✓</span>}
                          </div>
                        </div>
                      </div>

                      {/* Material 2: Reishi Ore */}
                      <div
                        className={`rounded-[4px] border p-2.5 flex items-center gap-3 ${
                          weaponOreReady
                            ? 'border-purple-400/60 bg-[#1c1330]'
                            : 'border-rose-500/65 bg-rose-950/25'
                        }`}
                      >
                        <div className="w-12 h-12 shrink-0 rounded-[4px] border border-purple-300/45 bg-[#10091e] flex items-center justify-center">
                          <PixelOreIcon className="w-8 h-8" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-black text-white truncate">
                            แร่เหล็กวิญญาณ
                          </div>
                          <div
                            className={`text-xs font-bold tabular-nums mt-0.5 flex items-center gap-1 ${
                              weaponOreReady ? 'text-emerald-400' : 'text-rose-300'
                            }`}
                          >
                            <span>
                              {Math.min(haveOre, requiredWeaponOre)} / {requiredWeaponOre}
                            </span>
                            <span className="text-[11px] text-slate-400">(มี {haveOre})</span>
                            {weaponOreReady && <span>✓</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-xs text-amber-300 font-bold py-8">
                      ถึงระดับสูงสุดแล้ว (+5 MAX)
                    </div>
                  )}
                </div>
              </div>

              {/* ==================== BOTTOM SUMMARY & GOLD FORGE CTA ==================== */}
              <div className="border-t border-amber-400/35 pt-3 space-y-3">
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-amber-200">
                    <PixelCoinIcon className="w-4 h-4" />
                    <span>{activeConfig ? `${activeConfig.costSoul} $SOUL` : 'MAX'}</span>
                  </span>
                  <span className="text-purple-400/70">|</span>
                  <span className="text-white">{tokens.toLocaleString()} $SOUL</span>
                  {milestoneInfo && (
                    <>
                      <span className="text-purple-400/70">|</span>
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          อัปเกรดถึง +{milestoneInfo.level} เพื่อปลดล็อก: {milestoneInfo.text}
                        </span>
                      </span>
                    </>
                  )}
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    disabled={!canForge}
                    onClick={handleStartForge}
                    className="soul-forge-cta w-full max-w-md py-2.5 px-6 flex flex-col items-center justify-center cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span className="text-sm sm:text-base font-black tracking-wide flex items-center gap-2">
                      <PixelHammerIcon className="w-4 h-4" />
                      <span>
                        {refinementStatus === 'rolling'
                          ? 'กำลังหลอมรวมวิญญาณ...'
                          : 'เริ่มหลอมรวมวิญญาณ'}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-amber-950/90 tabular-nums">
                      {activeConfig
                        ? `ใช้ดาบซ้ำ ${requiredCopies} เล่ม + แร่ ${requiredWeaponOre} ก้อน + ${activeConfig.costSoul} $SOUL`
                        : 'ระดับสูงสุด (+5) แล้ว'}
                    </span>
                  </button>
                </div>
              </div>

              {/* ==================== INVENTORY PICKER BELOW ==================== */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                <div className="pixel-slot p-2.5 space-y-2">
                  <div className="text-xs font-black text-amber-200">
                    เลือกดาบหลัก ({enrichedWeapons.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                    {enrichedWeapons.map((w, idx) => {
                      const key = getWeaponKey(w);
                      const selected = key === activeWeaponKey;
                      const holderName = w.equippedTo ? unitOwnerMap.get(w.equippedTo) : null;
                      return (
                        <button
                          key={key || `forge_w_${idx}`}
                          type="button"
                          onClick={() => {
                            setSelectedWeaponId(key);
                            setSelectedMaterialIds([]);
                            setRefinementStatus('idle');
                          }}
                          className={`p-2 text-left flex items-center gap-2 cursor-pointer ${
                            selected ? 'pixel-slot-active' : 'pixel-btn'
                          }`}
                        >
                          <WeaponIcon weapon={w} sizeClass="w-9 h-9 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">
                              {getWeaponName(w)}
                            </div>
                            <div className="text-[10px] text-amber-300 font-bold tabular-nums">
                              +{w.upgradeLv || 0} · +{w.bonusAtk || 0} ATK
                              {holderName ? ` · ${holderName}` : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pixel-slot p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-purple-200">
                      ดาบวัตถุดิบซ้ำที่เลือกได้ ({weaponMaterialCandidates.length})
                    </span>
                    <span className="text-[10px] text-amber-300 font-pixel">
                      ต้องการ {requiredCopies} เล่ม
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                    {weaponMaterialCandidates.map((w) => {
                      const key = getWeaponKey(w);
                      const isPicked = resolvedMaterialIds.includes(key);
                      return (
                        <button
                          key={`mat_${key}`}
                          type="button"
                          onClick={() => handleToggleMaterialWeapon(key)}
                          className={`p-2 text-left flex items-center gap-2 cursor-pointer ${
                            isPicked ? 'pixel-slot-active' : 'pixel-btn'
                          }`}
                        >
                          <WeaponIcon weapon={w} sizeClass="w-8 h-8 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">
                              {getWeaponName(w)} (+{w.upgradeLv || 0})
                            </div>
                            <div className="text-[10px] text-emerald-300 font-bold">
                              {isPicked ? '✓ เลือกเป็นวัตถุดิบ' : 'กดเพื่อสลับใช้'}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                    {weaponMaterialCandidates.length === 0 && (
                      <div className="col-span-full text-xs text-slate-400 text-center py-4">
                        ไม่มีดาบชื่อเดียวกันที่ไม่ได้สวมใส่ในคลัง
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
