import React, { useCallback, useState } from 'react';
import { getSignatureWeaponForUnit, isSignatureWeaponMatch, resolveWeaponDisplay } from '../data/weapons';
import { resolveArrancarDisplay } from '../data/arrancars';
import { canUnitEquipMask, getCharacterFaceAnchor, getMaskFacePlacement } from '../data/masks';
import { getRarityVisual } from '../data/rarityEffects';
import { getPixelMaskDataUrl } from '../utils/pixelMask';
import { AnimatedCharacterSprite } from './AnimatedCharacterSprite';

function usePixelMaskUrl(src, maskObj, faceYaw = -0.21) {
  const [, setTick] = useState(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);
  return src ? getPixelMaskDataUrl(src, maskObj, faceYaw, bump) : null;
}

/**
 * แสดงภาพตัวละครพร้อมอาวุธจับตรงตำแหน่งมือพอดี หน้ากากฮอลโลว์ ร่างปลดปล่อยอารันคาร์ และออร่าตามระดับ B–UR (UR สีรุ้ง)
 */
export function CharacterAvatar({
  char,
  sizeClass = 'w-16 h-16',
  animated = false,
  noMargin = false,
  autoSignatureWeapon = false,
}) {
  const arrancarInfo = char?.faction === 'arrancar' ? resolveArrancarDisplay(char) : null;
  const isSegunda = (arrancarInfo?.releaseStage ?? 1) >= 2;
  const charImgSrc = arrancarInfo?.image || char?.image;
  const faceAnchor = animated ? getCharacterFaceAnchor(char) : null;
  const rarityVis = getRarityVisual(char?.rarity);

  const weapon = char?.equippedWeapon || (autoSignatureWeapon ? getSignatureWeaponForUnit(char) : null);
  const isReaperSigArmed = Boolean(
    char?.faction === 'reaper' &&
      weapon?.isReaperSignature &&
      weapon?.armedSpriteSrc
  );
  const effectiveChar = charImgSrc && char ? { ...char, effectiveImage: charImgSrc } : char;
  const resolved = weapon && !isReaperSigArmed ? resolveWeaponDisplay(weapon, undefined, effectiveChar) : null;
  const weaponSrc = resolved?.handImage || null;
  const stage = resolved?.stage || 1;
  const isStage2 = stage >= 2;
  const isStage3 = stage >= 3;
  const isSig = isSignatureWeaponMatch(char, weapon);
  const auraHex = rarityVis.hasGlow
    ? rarityVis.auraColor
    : isSegunda
      ? arrancarInfo?.auraColor || '#e879f9'
      : weapon?.effectColor || '#facc15';

  const hold = resolved?.holdPose;
  const fistX = hold?.fistX ?? (char?.wideBody ? 0.30 : 0.355);
  const fistY = hold?.fistY ?? 0.68;
  const wScale = hold?.scale ?? (isStage3 ? 0.86 : isStage2 ? 0.68 : 0.62);
  const gripX = hold?.gripX ?? 0.76;
  const gripY = hold?.gripY ?? 0.64;
  const leftStylePct = `${(fistX - wScale * gripX) * 100}%`;
  const topStylePct = `${(fistY - wScale * gripY) * 100}%`;
  const rightFistX = hold?.rightFistX ?? (char?.wideBody ? 0.67 : 0.625);
  const rightFistY = hold?.rightFistY ?? fistY;
  const rightStylePct = `${(rightFistX - wScale * gripX) * 100}%`;
  const rightTopStylePct = `${(rightFistY - wScale * gripY) * 100}%`;
  const wSizePct = `${wScale * 100}%`;
  const mask = canUnitEquipMask(char, char?.equippedMask) ? char?.equippedMask : null;
  const maskPos = mask ? getMaskFacePlacement(char, mask) : null;
  const pixelMaskUrl = usePixelMaskUrl(mask?.image, mask, maskPos?.faceYaw ?? -0.21);
  const gripRotateDeg = hold?.rotateDeg ?? 0;
  const showFistClasp = Boolean(weaponSrc && !hold?.behindChar && !char?.isModular);
  const fistSkin = hold?.fistColor || '#e3b9b0';
  const isRightHandWeapon = fistX > 0.5;
  const weaponFilter = isStage3
    ? `drop-shadow(0 0 8px ${auraHex}) drop-shadow(0 0 3px #fde047)`
    : isStage2
      ? `drop-shadow(0 0 6px ${auraHex})`
      : 'drop-shadow(0 1px 2px rgba(0,0,0,0.85))';

  const charFilter = rarityVis.hasGlow
    ? rarityVis.avatarShadow
    : isSegunda
      ? `drop-shadow(0 0 5px ${auraHex}aa)`
      : undefined;

  return (
    <div className={`relative select-none shrink-0 ${noMargin ? '' : 'mx-3'} ${sizeClass}`}>
      {(rarityVis.hasGlow || isStage2 || isSig || isSegunda) && (
        <div
          style={{
            background: rarityVis.isRainbow
              ? 'radial-gradient(circle, rgba(244,114,182,0.62) 0%, rgba(34,211,238,0.42) 48%, rgba(168,85,247,0.24) 72%, transparent 92%)'
              : isStage3 || isSegunda || rarityVis.hasGlow
                ? `radial-gradient(circle, ${auraHex}58 0%, rgba(217,70,239,0.12) 50%, transparent 75%)`
                : `radial-gradient(circle, ${auraHex}32 0%, transparent 72%)`,
          }}
          className={`absolute left-1/2 top-1/2 ${rarityVis.isRainbow ? 'w-[140%] h-[140%]' : isStage3 || isSegunda ? 'w-[175%] h-[175%]' : 'w-[125%] h-[125%]'} -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none ${rarityVis.isRainbow ? 'opacity-80 blur-[2px] animate-pulse' : 'animate-pulse'}`}
        />
      )}

      {/* เอฟเฟคใส่หน้ากาก: สายฟ้าเส้นเล็กๆ หลายเส้นพุ่งจากพื้นขึ้นด้านบนแบบซุปเปอร์ไซย่า 2 (ไม่มีออร่า) */}
      {mask && (
        <div className="absolute -inset-4 pointer-events-none overflow-visible z-20">
          <div className="absolute bottom-0 left-[18%] w-1 h-7 bg-amber-300 rounded-full animate-ssj2-surge shadow-[0_0_10px_#fde047]" style={{ animationDelay: '0s' }} />
          <div className="absolute bottom-0 left-[36%] w-1.5 h-8 bg-cyan-300 rounded-full animate-ssj2-surge shadow-[0_0_10px_#67e8f9]" style={{ animationDelay: '0.12s' }} />
          <div className="absolute bottom-0 left-[52%] w-1 h-6 bg-yellow-200 rounded-full animate-ssj2-surge shadow-[0_0_10px_#fef08a]" style={{ animationDelay: '0.25s' }} />
          <div className="absolute bottom-0 left-[72%] w-1.5 h-7 bg-purple-300 rounded-full animate-ssj2-surge shadow-[0_0_10px_#d8b4fe]" style={{ animationDelay: '0.18s' }} />
          <div className="absolute bottom-0 left-[85%] w-1 h-8 bg-fuchsia-300 rounded-full animate-ssj2-surge shadow-[0_0_10px_#f0abfc]" style={{ animationDelay: '0.35s' }} />
          <div className="absolute bottom-0 left-[30%] w-1 h-6 bg-rose-200 rounded-full animate-ssj2-surge shadow-[0_0_10px_#fb7185]" style={{ animationDelay: '0.42s' }} />
        </div>
      )}

      {/* ระดับ 3 (ปลดปล่อยวิญญาณ): จิตวิญญาณประจำดาบลอยอลังการแบบจางๆ ด้านหลังตัวละคร */}
      {isStage3 && resolved?.spiritImage && (
        <img
          src={resolved.spiritImage}
          alt={weapon.spiritName || resolved.name}
          style={{
            left: '-40%',
            top: '-54%',
            width: '180%',
            height: '180%',
            opacity: 0.46,
            filter: `drop-shadow(0 0 10px ${auraHex}) drop-shadow(0 0 4px rgba(253,224,71,0.45))`,
          }}
          className="absolute pointer-events-none object-contain animate-pulse"
        />
      )}

      {/* อาวุธประเภทวงแหวนล้อมรอบตัว (#25, #48) แสดงด้านหลังตัวละคร */}
      {weaponSrc && hold?.behindChar && (
        <img
          src={weaponSrc}
          alt={resolved.name}
          style={{ left: leftStylePct, top: topStylePct, width: wSizePct, height: wSizePct, filter: weaponFilter }}
          className="absolute pointer-events-none"
        />
      )}

      {isReaperSigArmed ? (
        <img
          src={weapon.armedSpriteSrc}
          alt={char.name}
          style={{
            imageRendering: 'auto',
            filter: charFilter || 'drop-shadow(0 4px 8px rgba(0,0,0,0.85))',
          }}
          className="relative w-full h-full object-contain -scale-x-100"
        />
      ) : animated ? (
        <AnimatedCharacterSprite
          src={charImgSrc}
          alt={char.name}
          faceAnchor={faceAnchor}
          seedKey={char?.instanceId || char?.id || char?.name}
          style={charFilter ? { filter: charFilter } : undefined}
        />
      ) : (
        <img
          src={charImgSrc}
          alt={char.name}
          style={charFilter ? { filter: charFilter } : undefined}
          className="relative w-full h-full object-contain"
        />
      )}

      {/* หน้ากากฮอลโลว์เนียนสมูท สวมเต็มใบหน้าครอบแก้มถึงปลายคางและหันตามทิศทางใบหน้า */}
      {pixelMaskUrl && maskPos && (
        <img
          src={pixelMaskUrl}
          alt={mask.name}
          style={{
            left: `${maskPos.leftRatio * 100}%`,
            top: `${maskPos.topRatio * 100}%`,
            width: `${maskPos.widthRatio * 100}%`,
            height: `${maskPos.heightRatio * 100}%`,
            filter: 'drop-shadow(0 1px 1.5px rgba(10,6,18,0.58))',
          }}
          className="absolute pointer-events-none object-fill"
        />
      )}

      {weaponSrc && !hold?.behindChar && (
        <>
          <img
            src={weaponSrc}
            alt={resolved.name}
            style={{
              left: leftStylePct,
              top: topStylePct,
              width: wSizePct,
              height: wSizePct,
              transformOrigin: `${gripX * 100}% ${gripY * 100}%`,
              transform: gripRotateDeg ? `rotate(${gripRotateDeg}deg)` : undefined,
              filter: isStage3
                ? `drop-shadow(0 0 8px ${auraHex}) drop-shadow(0 0 3px #fde047)`
                : isStage2
                  ? `drop-shadow(0 0 6px ${auraHex})`
                  : 'drop-shadow(0 1px 2px rgba(0,0,0,0.88))',
            }}
            className="absolute pointer-events-none"
          />

          {/* กำปั้นมือพิกเซลสีผิวเดียวกับตัวละคร กุมทับด้ามจับให้แนบสนิทไม่ลอย */}
          {showFistClasp && (
            <svg
              viewBox="0 0 9 9"
              shapeRendering="crispEdges"
              style={{
                left: `${fistX * 100}%`,
                top: `${fistY * 100}%`,
                width: '7.4%',
                height: '7.4%',
                transform: `translate(-50%, -50%)${isRightHandWeapon ? ' scaleX(-1)' : ''}${gripRotateDeg ? ` rotate(${Math.round(gripRotateDeg * 0.4)}deg)` : ''}`,
              }}
              className="absolute pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]"
            >
              <rect x="2" y="1" width="5" height="7" fill="#18101c" />
              <rect x="1" y="2" width="7" height="5" fill="#18101c" />
              <rect x="2" y="2" width="5" height="5" fill={fistSkin} />
              <rect x="2" y="5" width="5" height="2" fill="rgba(24,14,22,0.22)" />
              <rect x="3" y="3" width="1" height="3" fill="rgba(24,14,22,0.34)" />
              <rect x="5" y="3" width="1" height="3" fill="rgba(24,14,22,0.34)" />
            </svg>
          )}

          {weapon.dual && (
            <>
              <img
                src={weaponSrc}
                alt={`${resolved.name} (2)`}
                style={{
                  left: rightStylePct,
                  top: rightTopStylePct,
                  width: wSizePct,
                  height: wSizePct,
                  transformOrigin: `${gripX * 100}% ${gripY * 100}%`,
                  transform: `scaleX(-1)${gripRotateDeg ? ` rotate(${gripRotateDeg}deg)` : ''}`,
                  filter: isStage3
                    ? `drop-shadow(0 0 8px ${auraHex}) drop-shadow(0 0 3px #fde047)`
                    : isStage2
                      ? `drop-shadow(0 0 6px ${auraHex})`
                      : 'drop-shadow(0 1px 2px rgba(0,0,0,0.88))',
                }}
                className="absolute pointer-events-none"
              />
              {showFistClasp && (
                <svg
                  viewBox="0 0 9 9"
                  shapeRendering="crispEdges"
                  style={{
                    left: `${rightFistX * 100}%`,
                    top: `${rightFistY * 100}%`,
                    width: '7.4%',
                    height: '7.4%',
                    transform: `translate(-50%, -50%) scaleX(-1)${gripRotateDeg ? ` rotate(${Math.round(gripRotateDeg * 0.4)}deg)` : ''}`,
                  }}
                  className="absolute pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]"
                >
                  <rect x="2" y="1" width="5" height="7" fill="#18101c" />
                  <rect x="1" y="2" width="7" height="5" fill="#18101c" />
                  <rect x="2" y="2" width="5" height="5" fill={fistSkin} />
                  <rect x="2" y="5" width="5" height="2" fill="rgba(24,14,22,0.22)" />
                  <rect x="3" y="3" width="1" height="3" fill="rgba(24,14,22,0.34)" />
                  <rect x="5" y="3" width="1" height="3" fill="rgba(24,14,22,0.34)" />
                </svg>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

/**
 * แสดงไอคอนอาวุธ (รองรับทั้งระดับ 1 / ระดับ 2 / ระดับ 3 ปลดปล่อยวิญญาณ)
 */
export function WeaponIcon({ weapon, sizeClass = 'w-12 h-12', forceStage }) {
  const resolved = weapon ? resolveWeaponDisplay(weapon, forceStage) : null;
  const weaponSrc = resolved?.image;
  if (!weaponSrc) return null;

  const isStage2 = resolved.stage >= 2;
  const isStage3 = resolved.stage >= 3;
  const auraHex = weapon?.effectColor || '#facc15';
  const imgStyle = isStage3
    ? { filter: `drop-shadow(0 0 8px ${auraHex}) drop-shadow(0 0 3px #fde047)` }
    : isStage2
      ? { filter: `drop-shadow(0 0 6px ${auraHex})` }
      : { filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.75))' };

  if (weapon.dual) {
    return (
      <div className={`relative shrink-0 ${sizeClass}`}>
        <img
          src={weaponSrc}
          alt={resolved.name}
          style={imgStyle}
          className="absolute inset-0 w-full h-full object-contain -translate-x-1"
        />
        <img
          src={weaponSrc}
          alt={`${resolved.name} pair`}
          style={{ ...imgStyle, transform: 'scaleX(-1)' }}
          className="absolute inset-0 w-full h-full object-contain translate-x-1"
        />
      </div>
    );
  }

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      {isStage2 && (
        <div
          style={{
            background: isStage3
              ? `radial-gradient(circle, ${auraHex}58 0%, rgba(250,204,21,0.22) 50%, transparent 75%)`
              : `radial-gradient(circle, ${auraHex}40 0%, transparent 70%)`,
          }}
          className="absolute -inset-1 rounded-lg pointer-events-none animate-pulse"
        />
      )}
      <img
        src={weaponSrc}
        alt={resolved.name}
        style={imgStyle}
        className="relative w-full h-full object-contain"
      />
    </div>
  );
}

/**
 * แสดงไอคอนหน้ากากฮอลโลว์แบบ Pixel Art เต็มใบหน้า
 */
export function MaskIcon({ mask, sizeClass = 'w-12 h-12', showOwner = false }) {
  const pixelSrc = usePixelMaskUrl(mask?.image, mask, -0.14);
  if (!mask?.image) return null;
  return (
    <div className="inline-flex flex-col items-center">
      <div className={`relative shrink-0 ${sizeClass}`}>
        <img
          src={pixelSrc || mask.image}
          alt={mask.name}
          style={{ transform: 'perspective(220px) rotateY(-28deg) scaleX(-1)' }}
          className="w-full h-full object-contain"
        />
      </div>
      {showOwner && mask?.ownerName && (
        <span className="text-[10px] font-black text-amber-300 truncate max-w-[84px] text-center mt-0.5 leading-tight">
          {mask.ownerName}
        </span>
      )}
    </div>
  );
}

