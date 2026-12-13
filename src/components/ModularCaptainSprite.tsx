import React, { useEffect, useMemo, useState } from 'react';
import { getRarityVisual } from '../data/rarityEffects';
import { getCaptainId, getCaptainPoseSrc } from '../utils/spriteSheetCombat';
import type { CaptainPoseKey } from '../utils/spriteSheetCombat';
import { CharacterAvatar } from './CharacterAvatar';

const preloadedCaptainSrcs = new Set<string>();

function preloadCaptainPoses(captainId: number): void {
  if (typeof Image === 'undefined') return;
  const list = captainId === 1
    ? (['basic', 'skill', 'bankai', 'hit', 'bankai_step_1', 'bankai_step_2', 'bankai_step_3', 'bankai_step_4', 'bankai_step_5', 'bankai_step_6', 'bankai_step_7'] as const)
    : (['basic', 'skill', 'bankai', 'hit'] as const);

  list.forEach((poseOrStep) => {
    let src = '';
    if (poseOrStep.startsWith('bankai_step_') && captainId === 1) {
      const stepNum = Number(poseOrStep.replace('bankai_step_', ''));
      src = getCaptainPoseSrc(1, 'bankai', stepNum);
    } else {
      src = getCaptainPoseSrc(captainId, poseOrStep as CaptainPoseKey);
    }
    if (preloadedCaptainSrcs.has(src)) return;
    preloadedCaptainSrcs.add(src);
    const img = new Image();
    img.src = src;
  });
}

export interface ModularCaptainSpriteProps {
  unit: {
    faction?: string;
    image?: string;
    templateId?: number | string;
    id?: number | string;
    name?: string;
    rarity?: string;
    hp?: number;
    bankaiTurnsLeft?: number;
    equippedMask?: unknown;
    isMasked?: boolean;
    equippedWeapon?: unknown;
  };
  facing?: 'right' | 'left';
  poseOverride?: CaptainPoseKey | null;
  bankaiStepOverride?: number | null;
  animStage?: 'idle' | 'move' | 'vfx' | 'impact' | 'return';
  isActiveActor?: boolean;
  isTakingHit?: boolean;
  actionType?: string | null;
  alpha?: number;
  animated?: boolean;
}

function resolveCaptainCombatPose({
  poseOverride,
  animStage = 'idle',
  isActiveActor = false,
  isTakingHit = false,
  actionType = null,
  bankaiTurnsLeft = 0,
}: {
  poseOverride?: CaptainPoseKey | null;
  animStage?: 'idle' | 'move' | 'vfx' | 'impact' | 'return';
  isActiveActor?: boolean;
  isTakingHit?: boolean;
  actionType?: string | null;
  bankaiTurnsLeft?: number;
}): CaptainPoseKey {
  if (poseOverride) return poseOverride;
  if (isTakingHit && animStage === 'impact') return 'hit';
  if (!isActiveActor || animStage === 'idle') return 'idle';

  const isBankaiMove =
    actionType === 'bankai' ||
    actionType === 'ultimate' ||
    actionType === 'forbiddenChant' ||
    actionType === 'releaseChant';

  if (animStage === 'move') {
    if (isBankaiMove || bankaiTurnsLeft > 0) return 'bankai';
    return actionType === 'skill' ? 'skill' : 'basic';
  }

  if (animStage === 'vfx' || animStage === 'impact') {
    if (isBankaiMove || bankaiTurnsLeft > 0) return 'bankai';
    if (actionType === 'skill') return 'skill';
    return 'basic';
  }

  return bankaiTurnsLeft > 0 ? 'bankai' : 'basic';
}

export function ModularCaptainSprite({
  unit,
  facing = 'right',
  poseOverride = null,
  bankaiStepOverride = null,
  animStage = 'idle',
  isActiveActor = false,
  isTakingHit = false,
  actionType = null,
  alpha = 1,
  animated = true,
}: ModularCaptainSpriteProps) {
  const captainId = useMemo(() => getCaptainId(unit) ?? 1, [unit]);
  const rarityVis = useMemo(() => getRarityVisual(unit?.rarity), [unit?.rarity]);
  const [bankaiStep, setBankaiStep] = useState<number>(1);

  useEffect(() => {
    preloadCaptainPoses(captainId);
  }, [captainId]);

  // Drive 7-step Bankai animation for Captain #1 when active in Bankai pose
  useEffect(() => {
    if (captainId !== 1 || bankaiStepOverride !== null) return undefined;
    const isBankaiActive =
      isActiveActor &&
      (actionType === 'bankai' || actionType === 'ultimate' || animStage === 'vfx' || animStage === 'impact');
    if (!isBankaiActive) {
      setBankaiStep(1);
      return undefined;
    }

    let current = 1;
    setBankaiStep(1);
    const interval = setInterval(() => {
      current = current >= 7 ? 1 : current + 1;
      setBankaiStep(current);
    }, 125); // ~8 FPS 7-step cycle

    return () => clearInterval(interval);
  }, [captainId, isActiveActor, actionType, animStage, bankaiStepOverride]);

  const activePose = resolveCaptainCombatPose({
    poseOverride,
    animStage,
    isActiveActor,
    isTakingHit,
    actionType,
    bankaiTurnsLeft: Number(unit?.bankaiTurnsLeft ?? 0),
  });

  if (activePose === 'idle') {
    return (
      <div
        style={alpha < 1 ? { opacity: alpha } : undefined}
        className={`${facing === 'right' ? '-scale-x-100' : ''} w-full h-full`}
      >
        <CharacterAvatar
          char={{
            ...unit,
            equippedMask: unit?.isMasked ? unit?.equippedMask : null,
          }}
          animated={animated}
          sizeClass="w-full h-full"
          noMargin
        />
      </div>
    );
  }

  const effectiveBankaiStep = bankaiStepOverride !== null ? bankaiStepOverride : bankaiStep;
  const poseSrc =
    captainId === 1 && activePose === 'bankai'
      ? getCaptainPoseSrc(1, 'bankai', effectiveBankaiStep)
      : getCaptainPoseSrc(captainId, activePose);

  const flipAction = facing === 'left';

  return (
    <div
      style={alpha < 1 ? { opacity: alpha } : undefined}
      className="relative w-full h-full select-none overflow-visible"
    >
      {(rarityVis.hasGlow || activePose === 'bankai' || activePose === 'skill') && (
        <div
          style={{
            background:
              activePose === 'bankai'
                ? 'radial-gradient(circle, rgba(250,204,21,0.62) 0%, rgba(168,85,247,0.4) 55%, transparent 84%)'
                : rarityVis.isRainbow
                  ? 'radial-gradient(circle, rgba(244,114,182,0.56) 0%, rgba(34,211,238,0.38) 48%, transparent 84%)'
                  : `radial-gradient(circle, ${rarityVis.auraColor || '#38bdf8'}48 0%, transparent 74%)`,
          }}
          className="absolute left-1/2 top-1/2 w-[165%] h-[165%] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none animate-pulse"
        />
      )}

      <img
        src={poseSrc}
        alt={`${unit?.name || `Captain #${captainId}`} ${activePose}`}
        referrerPolicy="no-referrer"
        style={{
          left: '-32%',
          top: '-45.5%',
          width: '164%',
          height: '164%',
          filter:
            activePose === 'hit'
              ? 'drop-shadow(0 0 8px rgba(244,63,94,0.85))'
              : activePose === 'bankai'
                ? 'drop-shadow(0 0 12px rgba(168,85,247,0.85)) drop-shadow(0 0 5px rgba(250,204,21,0.75))'
                : rarityVis.hasGlow
                  ? rarityVis.avatarShadow
                  : 'drop-shadow(0 4px 8px rgba(0,0,0,0.8))',
        }}
        className={`absolute max-w-none pointer-events-none object-contain [image-rendering:pixelated] ${
          flipAction ? '-scale-x-100' : ''
        }`}
      />
    </div>
  );
}
