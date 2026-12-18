import React from 'react';

const BASE_PROPS = {
  viewBox: '0 0 16 16',
  shapeRendering: 'crispEdges',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
};

function IconImage({ src, label, className = 'w-6 h-6' }) {
  return (
    <img
      src={src}
      alt={label}
      referrerPolicy="no-referrer"
      className={`inline-block shrink-0 object-contain select-none pointer-events-none ${className}`}
    />
  );
}

export function PixelCoinIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/soul_coin.png" label="$SOUL" className={className} />;
}

export function PixelTicketIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="1" y="4" width="14" height="8" fill="#9f1239" />
      <rect x="2" y="5" width="12" height="6" fill="#e11d48" />
      <rect x="1" y="7" width="1" height="2" fill="#0b0912" />
      <rect x="14" y="7" width="1" height="2" fill="#0b0912" />
      <rect x="5" y="5" width="1" height="1" fill="#fda4af" />
      <rect x="5" y="7" width="1" height="2" fill="#fda4af" />
      <rect x="5" y="10" width="1" height="1" fill="#fda4af" />
      <rect x="8" y="6" width="4" height="4" fill="#fde047" />
      <rect x="9" y="7" width="2" height="2" fill="#9f1239" />
    </svg>
  );
}

export function PixelShardIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/mask_shard.png" label="เศษหน้ากาก" className={className} />;
}

export function PixelOreIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/reishi_ore.png" label="หินวิญญาณพื้นฐาน" className={className} />;
}

export function PixelSkullIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/boss_skull.png" label="แกนวิญญาณฮอลโลว์" className={className} />;
}

export function PixelBoltIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="8" y="1" width="4" height="2" fill="#fde047" />
      <rect x="6" y="3" width="5" height="2" fill="#facc15" />
      <rect x="4" y="5" width="6" height="2" fill="#fef08a" />
      <rect x="3" y="7" width="10" height="2" fill="#facc15" />
      <rect x="6" y="9" width="5" height="2" fill="#eab308" />
      <rect x="5" y="11" width="4" height="2" fill="#ca8a04" />
      <rect x="4" y="13" width="2" height="2" fill="#a16207" />
    </svg>
  );
}

export function PixelToriiIcon({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 24 22"
      shapeRendering="crispEdges"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="ประตูเซ็นไกมง"
      className={`inline-block shrink-0 select-none ${className}`}
    >
      {/* Dark outline & curved slate tiled roof (Kasagi) */}
      <rect x="0" y="1" width="4" height="1" fill="#1f1414" />
      <rect x="20" y="1" width="4" height="1" fill="#1f1414" />
      <rect x="0" y="2" width="24" height="2" fill="#1f1414" />
      <rect x="1" y="2" width="3" height="1" fill="#64748b" />
      <rect x="4" y="2" width="16" height="1" fill="#475569" />
      <rect x="20" y="2" width="3" height="1" fill="#64748b" />
      <rect x="1" y="3" width="22" height="1" fill="#334155" />
      <rect x="2" y="4" width="20" height="1" fill="#1f1414" />

      {/* Upper crimson crossbeam (Shimaki) */}
      <rect x="3" y="5" width="18" height="2" fill="#1f1414" />
      <rect x="4" y="5" width="16" height="1" fill="#ef4444" />
      <rect x="4" y="6" width="16" height="1" fill="#b91c1c" />

      {/* Upper pillar sections & golden center plaque */}
      <rect x="4" y="7" width="4" height="2" fill="#1f1414" />
      <rect x="5" y="7" width="1" height="2" fill="#ef4444" />
      <rect x="6" y="7" width="1" height="2" fill="#b91c1c" />
      <rect x="16" y="7" width="4" height="2" fill="#1f1414" />
      <rect x="17" y="7" width="1" height="2" fill="#ef4444" />
      <rect x="18" y="7" width="1" height="2" fill="#b91c1c" />

      <rect x="10" y="6" width="4" height="4" fill="#1f1414" />
      <rect x="11" y="6" width="1" height="3" fill="#fde047" />
      <rect x="12" y="6" width="1" height="3" fill="#eab308" />

      {/* Lower crossbeam (Nuki) */}
      <rect x="2" y="9" width="20" height="3" fill="#1f1414" />
      <rect x="3" y="10" width="18" height="1" fill="#dc2626" />
      <rect x="5" y="10" width="2" height="1" fill="#ef4444" />
      <rect x="17" y="10" width="2" height="1" fill="#ef4444" />
      <rect x="10" y="9" width="4" height="1" fill="#b45309" />

      {/* Vertical crimson pillars (Hashira) */}
      <rect x="4" y="12" width="4" height="5" fill="#1f1414" />
      <rect x="5" y="12" width="1" height="5" fill="#ef4444" />
      <rect x="6" y="12" width="1" height="5" fill="#b91c1c" />

      <rect x="16" y="12" width="4" height="5" fill="#1f1414" />
      <rect x="17" y="12" width="1" height="5" fill="#ef4444" />
      <rect x="18" y="12" width="1" height="5" fill="#b91c1c" />

      {/* Dark slate stone bases (Kamebara) */}
      <rect x="3" y="17" width="6" height="4" fill="#1f1414" />
      <rect x="4" y="18" width="4" height="1" fill="#475569" />
      <rect x="4" y="19" width="4" height="1" fill="#334155" />

      <rect x="15" y="17" width="6" height="4" fill="#1f1414" />
      <rect x="16" y="18" width="4" height="1" fill="#475569" />
      <rect x="16" y="19" width="4" height="1" fill="#334155" />

      {/* Glowing cyan/white Senkaimon portal doorway */}
      <rect x="9" y="13" width="6" height="7" fill="#22d3ee" />
      <rect x="10" y="14" width="4" height="5" fill="#67e8f9" />
      <rect x="11" y="14" width="2" height="5" fill="#ffffff" />
    </svg>
  );
}

export function PixelFlaskIcon({ className = 'w-6 h-6' }) {
  return <IconImage src="/icons/energy_flask.png" label="พลังงาน (Energy)" className={className} />;
}

export function PixelButterflyIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="5" y="2" width="1" height="2" fill="#fb923c" />
      <rect x="10" y="2" width="1" height="2" fill="#fb923c" />
      <rect x="1" y="4" width="5" height="5" fill="#18181b" />
      <rect x="10" y="4" width="5" height="5" fill="#18181b" />
      <rect x="2" y="5" width="3" height="3" fill="#fb7185" />
      <rect x="11" y="5" width="3" height="3" fill="#fb7185" />
      <rect x="2" y="9" width="4" height="4" fill="#27272a" />
      <rect x="10" y="9" width="4" height="4" fill="#27272a" />
      <rect x="3" y="10" width="2" height="2" fill="#f97316" />
      <rect x="11" y="10" width="2" height="2" fill="#f97316" />
      <rect x="7" y="4" width="2" height="9" fill="#fde047" />
    </svg>
  );
}

export function PixelSwordIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/soul_sword.png" label="ดาบฟันวิญญาณ" className={className} />;
}

export function PixelShieldIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="3" y="2" width="10" height="2" fill="#fbbf24" />
      <rect x="2" y="4" width="12" height="5" fill="#b45309" />
      <rect x="3" y="4" width="10" height="5" fill="#1e293b" />
      <rect x="7" y="4" width="2" height="7" fill="#fbbf24" />
      <rect x="4" y="6" width="8" height="2" fill="#f59e0b" />
      <rect x="4" y="9" width="8" height="3" fill="#334155" />
      <rect x="6" y="12" width="4" height="2" fill="#f59e0b" />
      <rect x="7" y="14" width="2" height="1" fill="#b45309" />
    </svg>
  );
}

export function PixelBootIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="4" y="2" width="5" height="6" fill="#0ea5e9" />
      <rect x="5" y="3" width="3" height="4" fill="#38bdf8" />
      <rect x="4" y="8" width="8" height="4" fill="#0284c7" />
      <rect x="3" y="12" width="10" height="2" fill="#0f172a" />
      <rect x="1" y="5" width="3" height="1" fill="#bae6fd" />
      <rect x="1" y="8" width="3" height="1" fill="#7dd3fc" />
    </svg>
  );
}

export function PixelTargetIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="5" y="2" width="6" height="12" fill="#ef4444" />
      <rect x="2" y="5" width="12" height="6" fill="#ef4444" />
      <rect x="4" y="4" width="8" height="8" fill="#f8fafc" />
      <rect x="6" y="6" width="4" height="4" fill="#ef4444" />
      <rect x="7" y="7" width="2" height="2" fill="#fde047" />
    </svg>
  );
}

export function PixelHammerIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="4" y="2" width="9" height="4" fill="#94a3b8" />
      <rect x="5" y="3" width="7" height="2" fill="#e2e8f0" />
      <rect x="7" y="6" width="2" height="8" fill="#b45309" />
      <rect x="8" y="6" width="1" height="8" fill="#78350f" />
    </svg>
  );
}

export function PixelPotionIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="6" y="1" width="4" height="2" fill="#92400e" />
      <rect x="6" y="3" width="4" height="2" fill="#cbd5e1" />
      <rect x="4" y="5" width="8" height="2" fill="#10b981" />
      <rect x="3" y="7" width="10" height="6" fill="#059669" />
      <rect x="4" y="8" width="8" height="4" fill="#34d399" />
      <rect x="7" y="8" width="2" height="4" fill="#ecfdf5" />
      <rect x="6" y="9" width="4" height="2" fill="#ecfdf5" />
      <rect x="4" y="13" width="8" height="2" fill="#065f46" />
    </svg>
  );
}

export function PixelScrollIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/scroll.png" label="คัมภีร์วิถีมาร" className={className} />;
}

export function PixelJewelIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/soul_gem.png" label="เศษวิญญาณ" className={className} />;
}

export function PixelCrownIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="2" y="4" width="2" height="6" fill="#fbbf24" />
      <rect x="7" y="3" width="2" height="7" fill="#fde047" />
      <rect x="12" y="4" width="2" height="6" fill="#fbbf24" />
      <rect x="2" y="7" width="12" height="5" fill="#f59e0b" />
      <rect x="2" y="12" width="12" height="2" fill="#b45309" />
      <rect x="7" y="9" width="2" height="2" fill="#e11d48" />
    </svg>
  );
}

export function PixelShopIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="2" y="2" width="12" height="3" fill="#e11d48" />
      <rect x="4" y="2" width="2" height="3" fill="#fef3c7" />
      <rect x="8" y="2" width="2" height="3" fill="#fef3c7" />
      <rect x="12" y="2" width="2" height="3" fill="#fef3c7" />
      <rect x="3" y="5" width="10" height="8" fill="#78350f" />
      <rect x="5" y="7" width="6" height="4" fill="#fbbf24" />
      <rect x="2" y="13" width="12" height="2" fill="#451a03" />
    </svg>
  );
}

export function PixelCompassIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="5" y="1" width="6" height="2" fill="#fbbf24" />
      <rect x="3" y="3" width="10" height="10" fill="#b45309" />
      <rect x="4" y="4" width="8" height="8" fill="#1e293b" />
      <rect x="7" y="5" width="2" height="3" fill="#ef4444" />
      <rect x="7" y="8" width="2" height="3" fill="#e2e8f0" />
      <rect x="5" y="13" width="6" height="2" fill="#92400e" />
    </svg>
  );
}

export function PixelGiftIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="4" y="2" width="3" height="2" fill="#fde047" />
      <rect x="9" y="2" width="3" height="2" fill="#fde047" />
      <rect x="2" y="4" width="12" height="3" fill="#e11d48" />
      <rect x="3" y="7" width="10" height="7" fill="#be123c" />
      <rect x="7" y="4" width="2" height="10" fill="#fbbf24" />
      <rect x="3" y="9" width="10" height="2" fill="#fbbf24" />
    </svg>
  );
}

export function PixelMailIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="2" y="4" width="12" height="8" fill="#fef3c7" />
      <rect x="2" y="4" width="12" height="1" fill="#d97706" />
      <rect x="3" y="5" width="2" height="1" fill="#b45309" />
      <rect x="11" y="5" width="2" height="1" fill="#b45309" />
      <rect x="5" y="6" width="2" height="1" fill="#b45309" />
      <rect x="9" y="6" width="2" height="1" fill="#b45309" />
      <rect x="7" y="7" width="2" height="2" fill="#e11d48" />
    </svg>
  );
}

export function PixelChatIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="2" y="2" width="12" height="9" fill="#38bdf8" />
      <rect x="3" y="3" width="10" height="7" fill="#0f172a" />
      <rect x="5" y="6" width="2" height="2" fill="#7dd3fc" />
      <rect x="8" y="6" width="2" height="2" fill="#7dd3fc" />
      <rect x="11" y="6" width="1" height="2" fill="#7dd3fc" />
      <rect x="4" y="11" width="3" height="2" fill="#38bdf8" />
      <rect x="4" y="13" width="2" height="1" fill="#38bdf8" />
    </svg>
  );
}

export function PixelGuildIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="6" y="2" width="4" height="2" fill="#fbbf24" />
      <rect x="3" y="4" width="10" height="2" fill="#d97706" />
      <rect x="4" y="6" width="2" height="6" fill="#cbd5e1" />
      <rect x="7" y="6" width="2" height="6" fill="#fbbf24" />
      <rect x="10" y="6" width="2" height="6" fill="#cbd5e1" />
      <rect x="2" y="12" width="12" height="2" fill="#78350f" />
    </svg>
  );
}

export function PixelMaskIcon({ className = 'w-5 h-5' }) {
  return <IconImage src="/icons/hollow_mask.png" label="หน้ากากฮอลโลว์" className={className} />;
}

export function PixelBagIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="6" y="1" width="4" height="2" fill="#facc15" />
      <rect x="5" y="3" width="6" height="2" fill="#a855f7" />
      <rect x="3" y="5" width="10" height="9" fill="#78350f" />
      <rect x="4" y="6" width="8" height="7" fill="#b45309" />
      <rect x="3" y="6" width="10" height="3" fill="#d97706" />
      <rect x="7" y="8" width="2" height="3" fill="#facc15" />
      <rect x="4" y="12" width="8" height="1" fill="#92400e" />
    </svg>
  );
}

/**
 * กุญแจวิญญาณ (Spirit Seal Lock) - แม่กุญแจผนึกวิญญาณสีม่วง-ฟ้าเรืองแสงสไตล์พิกเซล
 */
export function PixelSpiritLockIcon({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 20 22"
      shapeRendering="crispEdges"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="กุญแจวิญญาณ"
      className={`inline-block shrink-0 select-none ${className}`}
    >
      {/* Spirit wisp flames around lock */}
      <rect x="9" y="0" width="2" height="1" fill="#67e8f9" />
      <rect x="2" y="8" width="1" height="3" fill="#a855f7" />
      <rect x="17" y="8" width="1" height="3" fill="#a855f7" />
      <rect x="1" y="12" width="1" height="2" fill="#38bdf8" />
      <rect x="18" y="12" width="1" height="2" fill="#38bdf8" />

      {/* Ornate spirit-steel shackle */}
      <rect x="6" y="2" width="8" height="2" fill="#0f0a1a" />
      <rect x="7" y="2" width="6" height="1" fill="#67e8f9" />
      <rect x="5" y="3" width="2" height="6" fill="#0f0a1a" />
      <rect x="13" y="3" width="2" height="6" fill="#0f0a1a" />
      <rect x="6" y="3" width="1" height="6" fill="#cbd5e1" />
      <rect x="13" y="3" width="1" height="6" fill="#94a3b8" />
      <rect x="7" y="3" width="6" height="1" fill="#e2e8f0" />

      {/* Padlock dark obsidian & gold rune frame */}
      <rect x="3" y="8" width="14" height="12" rx="1" fill="#090612" />
      <rect x="4" y="9" width="12" height="10" fill="#1e1633" />
      <rect x="4" y="9" width="12" height="1" fill="#facc15" />
      <rect x="4" y="18" width="12" height="1" fill="#a855f7" />
      <rect x="4" y="9" width="1" height="10" fill="#d97706" />
      <rect x="15" y="9" width="1" height="10" fill="#9333ea" />

      {/* Spirit corner rivets */}
      <rect x="5" y="10" width="1" height="1" fill="#67e8f9" />
      <rect x="14" y="10" width="1" height="1" fill="#67e8f9" />
      <rect x="5" y="17" width="1" height="1" fill="#c084fc" />
      <rect x="14" y="17" width="1" height="1" fill="#c084fc" />

      {/* Glowing cyan soul-flame keyhole */}
      <rect x="8" y="11" width="4" height="3" fill="#22d3ee" />
      <rect x="9" y="11" width="2" height="2" fill="#ecfeff" />
      <rect x="9" y="14" width="2" height="3" fill="#38bdf8" />
      <rect x="9" y="16" width="2" height="1" fill="#a5f3fc" />
    </svg>
  );
}
