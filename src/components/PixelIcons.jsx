import React from 'react';

const BASE_PROPS = {
  viewBox: '0 0 16 16',
  shapeRendering: 'crispEdges',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
};

export function PixelCoinIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="5" y="1" width="6" height="1" fill="#fde68a" />
      <rect x="3" y="2" width="10" height="1" fill="#f59e0b" />
      <rect x="2" y="3" width="12" height="10" fill="#d97706" />
      <rect x="3" y="3" width="10" height="10" fill="#fbbf24" />
      <rect x="1" y="5" width="1" height="6" fill="#b45309" />
      <rect x="14" y="5" width="1" height="6" fill="#92400e" />
      <rect x="5" y="14" width="6" height="1" fill="#78350f" />
      <rect x="3" y="13" width="10" height="1" fill="#92400e" />
      <rect x="7" y="4" width="2" height="8" fill="#fef3c7" />
      <rect x="6" y="5" width="1" height="2" fill="#f59e0b" />
      <rect x="9" y="9" width="1" height="2" fill="#d97706" />
    </svg>
  );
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
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="7" y="1" width="2" height="2" fill="#cffafe" />
      <rect x="5" y="3" width="6" height="3" fill="#22d3ee" />
      <rect x="3" y="6" width="10" height="4" fill="#06b6d4" />
      <rect x="6" y="4" width="2" height="5" fill="#a5f3fc" />
      <rect x="5" y="10" width="6" height="3" fill="#0e7490" />
      <rect x="7" y="13" width="2" height="2" fill="#155e75" />
    </svg>
  );
}

export function PixelOreIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="4" y="3" width="8" height="2" fill="#78716c" />
      <rect x="2" y="5" width="12" height="6" fill="#57534e" />
      <rect x="3" y="11" width="10" height="3" fill="#44403c" />
      <rect x="4" y="5" width="3" height="2" fill="#fb923c" />
      <rect x="9" y="7" width="3" height="3" fill="#f97316" />
      <rect x="5" y="9" width="2" height="2" fill="#fdba74" />
    </svg>
  );
}

export function PixelSkullIcon({ className = 'w-5 h-5' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="4" y="2" width="8" height="2" fill="#e2e8f0" />
      <rect x="3" y="4" width="10" height="6" fill="#f8fafc" />
      <rect x="4" y="6" width="3" height="3" fill="#be123c" />
      <rect x="9" y="6" width="3" height="3" fill="#be123c" />
      <rect x="7" y="9" width="2" height="1" fill="#475569" />
      <rect x="4" y="10" width="8" height="3" fill="#cbd5e1" />
      <rect x="5" y="11" width="1" height="2" fill="#1e293b" />
      <rect x="8" y="11" width="1" height="2" fill="#1e293b" />
      <rect x="10" y="11" width="1" height="2" fill="#1e293b" />
    </svg>
  );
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
    <svg {...BASE_PROPS} className={className}>
      <rect x="1" y="2" width="14" height="2" fill="#dc2626" />
      <rect x="2" y="1" width="12" height="1" fill="#fbbf24" />
      <rect x="2" y="5" width="12" height="2" fill="#b91c1c" />
      <rect x="7" y="4" width="2" height="2" fill="#fbbf24" />
      <rect x="3" y="4" width="2" height="11" fill="#991b1b" />
      <rect x="11" y="4" width="2" height="11" fill="#991b1b" />
      <rect x="2" y="14" width="4" height="1" fill="#451a03" />
      <rect x="10" y="14" width="4" height="1" fill="#451a03" />
      <rect x="6" y="8" width="4" height="6" fill="#22d3ee" opacity="0.7" />
      <rect x="7" y="9" width="2" height="4" fill="#e0f2fe" />
    </svg>
  );
}

export function PixelFlaskIcon({ className = 'w-6 h-6' }) {
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="6" y="1" width="4" height="1" fill="#e9d5ff" />
      <rect x="7" y="2" width="2" height="3" fill="#c084fc" />
      <rect x="6" y="5" width="4" height="2" fill="#a855f7" />
      <rect x="4" y="7" width="8" height="2" fill="#9333ea" />
      <rect x="3" y="9" width="10" height="5" fill="#7e22ce" />
      <rect x="4" y="10" width="8" height="3" fill="#38bdf8" />
      <rect x="5" y="10" width="2" height="1" fill="#bae6fd" />
      <rect x="9" y="11" width="2" height="1" fill="#f0abfc" />
      <rect x="4" y="14" width="8" height="1" fill="#581c87" />
    </svg>
  );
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
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="12" y="1" width="3" height="3" fill="#e2e8f0" />
      <rect x="10" y="3" width="3" height="3" fill="#cbd5e1" />
      <rect x="8" y="5" width="3" height="3" fill="#94a3b8" />
      <rect x="6" y="7" width="3" height="3" fill="#cbd5e1" />
      <rect x="4" y="8" width="2" height="2" fill="#fbbf24" />
      <rect x="6" y="10" width="2" height="2" fill="#fbbf24" />
      <rect x="3" y="10" width="3" height="3" fill="#78350f" />
      <rect x="1" y="13" width="3" height="2" fill="#fbbf24" />
    </svg>
  );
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
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="3" y="2" width="10" height="2" fill="#d97706" />
      <rect x="4" y="4" width="8" height="8" fill="#fef3c7" />
      <rect x="5" y="5" width="6" height="1" fill="#0284c7" />
      <rect x="5" y="7" width="6" height="1" fill="#0284c7" />
      <rect x="5" y="9" width="4" height="1" fill="#0284c7" />
      <rect x="3" y="12" width="10" height="2" fill="#b45309" />
    </svg>
  );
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
  return (
    <svg {...BASE_PROPS} className={className}>
      <rect x="4" y="2" width="8" height="2" fill="#f8fafc" />
      <rect x="3" y="4" width="10" height="7" fill="#f1f5f9" />
      <rect x="4" y="6" width="3" height="2" fill="#09070f" />
      <rect x="9" y="6" width="3" height="2" fill="#09070f" />
      <rect x="10" y="3" width="2" height="3" fill="#dc2626" />
      <rect x="11" y="8" width="2" height="3" fill="#dc2626" />
      <rect x="5" y="11" width="6" height="3" fill="#cbd5e1" />
    </svg>
  );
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
