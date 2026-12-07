import React from 'react';
import { isSignatureWeaponMatch, resolveWeaponDisplay } from '../data/weapons';
import { resolveArrancarDisplay } from '../data/arrancars';
import { canUnitEquipMask, getMaskFacePlacement } from '../data/masks';
import { getRarityVisual } from '../data/rarityEffects';

/**
 * แสดงภาพตัวละครพร้อมอาวุธจับตรงตำแหน่งมือพอดี หน้ากากฮอลโลว์ ร่างปลดปล่อยอารันคาร์ และออร่าตามระดับ B–UR (UR สีรุ้ง)
 */
export function CharacterAvatar({ char, sizeClass = 'w-16 h-16' }) {
  const arrancarInfo = char?.faction === 'arrancar' ? resolveArrancarDisplay(char) : null;
  const isSegunda = (arrancarInfo?.releaseStage ?? 1) >= 2;
  const charImgSrc = arrancarInfo?.image || char?.image;
  const rarityVis = getRarityVisual(char?.rarity);

  const weapon = char?.equippedWeapon;
  const resolved = weapon ? resolveWeaponDisplay(weapon, undefined, char) : null;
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
  const fistX = hold?.fistX ?? (char?.wideBody ? 0.29 : 0.355);
  const fistY = hold?.fistY ?? 0.678;
  const wScale = hold?.scale ?? (isStage3 ? 1.05 : isStage2 ? 0.82 : 0.78);
  const gripX = hold?.gripX ?? 0.85;
  const gripY = hold?.gripY ?? 0.71;
  const leftStylePct = `${(fistX - wScale * gripX) * 100}%`;
  const topStylePct = `${(fistY - wScale * gripY) * 100}%`;
  const rightFistX = char?.wideBody ? 0.71 : 0.645;
  const rightStylePct = `${(rightFistX - wScale * (1 - gripX)) * 100}%`;
  const wSizePct = `${wScale * 100}%`;
  const mask = canUnitEquipMask(char) ? char?.equippedMask : null;
  const maskPos = mask ? getMaskFacePlacement(char) : null;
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
    <div className={`relative select-none shrink-0 mx-3 ${sizeClass}`}>
      {(rarityVis.hasGlow || isStage2 || isSig || isSegunda) && (
        <div
          style={
            rarityVis.isRainbow
              ? undefined
              : {
                  background: isStage3 || isSegunda || rarityVis.hasGlow
                    ? `radial-gradient(circle, ${auraHex}58 0%, rgba(217,70,239,0.12) 50%, transparent 75%)`
                    : `radial-gradient(circle, ${auraHex}32 0%, transparent 72%)`,
                }
          }
          className={`absolute ${rarityVis.isRainbow || isStage3 || isSegunda ? '-inset-3.5' : '-inset-2'} rounded-full pointer-events-none ${rarityVis.isRainbow ? rarityVis.avatarRing : 'animate-pulse'}`}
        />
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

      <img
        src={charImgSrc}
        alt={char.name}
        style={charFilter ? { filter: charFilter } : undefined}
        className="relative w-full h-full object-contain [image-rendering:pixelated]"
      />
      {/* หน้ากากฮอลโลว์สวมกระชับแนวสายตาบนใบหน้าจริง (เฉพาะยมทูตและหัวหน้าหน่วย) */}
      {mask?.image && maskPos && (
        <img
          src={mask.image}
          alt={mask.name}
          style={{
            left: `${maskPos.leftRatio * 100}%`,
            top: `${maskPos.topRatio * 100}%`,
            width: `${maskPos.widthRatio * 100}%`,
            height: `${maskPos.heightRatio * 100}%`,
            transform: `rotate(${maskPos.rotateDeg}deg)`,
            opacity: 0.96,
          }}
          className="absolute pointer-events-none object-fill drop-shadow-[0_1px_2px_rgba(10,8,22,0.85)]"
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
              filter: isStage3
                ? `drop-shadow(0 0 8px ${auraHex}) drop-shadow(0 0 3px #fde047)`
                : isStage2
                  ? `drop-shadow(0 0 6px ${auraHex})`
                  : 'drop-shadow(0 1px 2px rgba(0,0,0,0.85))',
            }}
            className="absolute pointer-events-none"
          />
          {weapon.dual && (
            <img
              src={weaponSrc}
              alt={`${resolved.name} (2)`}
              style={{
                left: rightStylePct,
                top: topStylePct,
                width: wSizePct,
                height: wSizePct,
                transform: 'scaleX(-1)',
                filter: isStage3
                  ? `drop-shadow(0 0 8px ${auraHex}) drop-shadow(0 0 3px #fde047)`
                  : isStage2
                    ? `drop-shadow(0 0 6px ${auraHex})`
                    : 'drop-shadow(0 1px 2px rgba(0,0,0,0.85))',
              }}
              className="absolute pointer-events-none"
            />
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
 * แสดงไอคอนหน้ากากฮอลโลว์ในคลัง
 */
export function MaskIcon({ mask, sizeClass = 'w-12 h-12' }) {
  if (!mask?.image) return null;
  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      <img
        src={mask.image}
        alt={mask.name}
        className="w-full h-full object-contain [image-rendering:pixelated]"
      />
    </div>
  );
}
