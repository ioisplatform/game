import React from 'react';

export const TaskGoldCoinIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
    <circle cx="12" cy="12" r="10.5" fill="#FFCA28" stroke="#F59E0B" strokeWidth="1.2" />
    <circle cx="12" cy="12" r="7.5" fill="#FFE082" opacity="0.55" />
    <rect x="8.8" y="8.8" width="6.4" height="6.4" rx="1.2" fill="#FFF8E1" stroke="#F59E0B" strokeWidth="1" />
    <rect x="10.4" y="10.4" width="3.2" height="3.2" rx="0.5" fill="#FBBF24" />
  </svg>
);

export const TaskActivenessHeartIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
    <path
      d="M12 20.6l-1.45-1.32C5.4 14.62 2 11.54 2 7.75 2 4.67 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.42 5.5 5.5 0 3.79-3.4 6.87-8.55 11.54L12 20.6z"
      fill="#FF8A00"
    />
    <path
      d="M5.5 11.2h2.8l1.6-3.2 2.4 6.2 1.8-3.8h4.4"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const TaskExpHexIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
    <polygon
      points="12,1.8 20.8,6.8 20.8,17.2 12,22.2 3.2,17.2 3.2,6.8"
      fill="#29B6F6"
      stroke="#0288D1"
      strokeWidth="1"
    />
    <polygon
      points="12,3.6 19.2,7.7 19.2,16.3 12,20.4 4.8,16.3 4.8,7.7"
      fill="#4FC3F7"
      opacity="0.55"
    />
    <text
      x="12"
      y="14.2"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="6.6"
      fontWeight="900"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      EXP
    </text>
  </svg>
);

export const TaskFamilyCoinIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
    <circle cx="12" cy="12" r="10.2" fill="#B8C7FF" stroke="#8FA4F5" strokeWidth="1.1" />
    <circle cx="12" cy="12" r="7.4" fill="#E3E9FF" opacity="0.65" />
    <path
      d="M12 6.8l1.6 3.25 3.6.52-2.6 2.53.61 3.58L12 15l-3.21 1.68.61-3.58-2.6-2.53 3.6-.52L12 6.8z"
      fill="#7C94EE"
    />
  </svg>
);

export const TaskFamilyFundIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
    <rect x="2.5" y="6" width="19" height="13.5" rx="3" fill="#FFC107" stroke="#F59E0B" strokeWidth="1" />
    <path d="M2.5 9.2h19v2.2h-19z" fill="#FFE082" opacity="0.7" />
    <rect x="14.2" y="10.8" width="7.8" height="4.2" rx="1.6" fill="#FFA000" />
    <circle cx="16.8" cy="12.9" r="1.05" fill="#FFF8E1" />
  </svg>
);

export const TaskFamilyActivityIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
    <path
      d="M12 20.6l-1.45-1.32C5.4 14.62 2 11.54 2 7.75 2 4.67 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.42 5.5 5.5 0 3.79-3.4 6.87-8.55 11.54L12 20.6z"
      fill="#49C6F8"
    />
    <path
      d="M7.5 6.2c-1.5 0-2.6 1.1-2.6 2.5"
      fill="none"
      stroke="#E0F7FF"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const ActivenessChestArt: React.FC<{
  tier: 10 | 40 | 70 | 100;
  unlocked?: boolean;
  claimed?: boolean;
  size?: number;
}> = ({ tier, unlocked = false, claimed = false, size = 40 }) => {
  const palette =
    tier === 10
      ? { body: '#66BB6A', lid: '#81C784', trim: '#D9F99D', lock: '#2E7D32' }
      : tier === 40
      ? { body: '#90CAF9', lid: '#BBDEFB', trim: '#E3F2FD', lock: '#1976D2' }
      : tier === 70
      ? { body: '#FFB300', lid: '#FFCA28', trim: '#FFF59D', lock: '#E65100' }
      : { body: '#9C6ADE', lid: '#B388FF', trim: '#FFD54F', lock: '#F59E0B' };

  return (
    <div
      className={`relative inline-flex items-center justify-center transition-transform ${
        claimed ? 'opacity-65 scale-95' : unlocked ? 'scale-105 drop-shadow-[0_4px_10px_rgba(255,193,7,0.55)]' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox="0 0 48 44" aria-hidden="true">
        <ellipse cx="24" cy="39" rx="16" ry="3.5" fill="rgba(0,0,0,0.16)" />
        {/* Chest Body */}
        <rect x="7" y="19" width="34" height="19" rx="4" fill={palette.body} stroke="#FFFFFF" strokeWidth="1.6" />
        {/* Chest Lid */}
        <path
          d="M7 21 C7 11, 13 7, 24 7 C35 7, 41 11, 41 21 Z"
          fill={palette.lid}
          stroke="#FFFFFF"
          strokeWidth="1.6"
        />
        {/* Straps */}
        <rect x="13" y="8.5" width="4.5" height="29" rx="1.5" fill={palette.trim} opacity="0.92" />
        <rect x="30.5" y="8.5" width="4.5" height="29" rx="1.5" fill={palette.trim} opacity="0.92" />
        {/* Center seam */}
        <rect x="7" y="19.5" width="34" height="3" fill={palette.lock} opacity="0.28" />
        {/* Clasp */}
        <rect x="20.5" y="17.5" width="7" height="7" rx="2" fill={palette.trim} stroke={palette.lock} strokeWidth="1.4" />
        <circle cx="24" cy="21" r="1.4" fill={palette.lock} />
      </svg>
      {claimed && (
        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center shadow">
          ✓
        </span>
      )}
    </div>
  );
};

export const FamilyGiftBoxArt: React.FC<{
  unlocked?: boolean;
  claimed?: boolean;
  size?: number;
}> = ({ unlocked = false, claimed = false, size = 38 }) => (
  <div
    className={`relative inline-flex items-center justify-center ${
      claimed ? 'opacity-65 scale-95' : unlocked ? 'scale-105 drop-shadow-[0_4px_10px_rgba(255,107,157,0.45)]' : ''
    }`}
    style={{ width: size, height: size }}
  >
    <svg width={size} height={size} viewBox="0 0 46 44" aria-hidden="true">
      <ellipse cx="23" cy="40" rx="14" ry="3" fill="rgba(0,0,0,0.08)" />
      <rect x="8" y="18" width="30" height="20" rx="4" fill="#FF8AA8" stroke="#FFFFFF" strokeWidth="1.3" />
      <rect x="6" y="12" width="34" height="8" rx="3" fill="#FFA4BC" stroke="#FFFFFF" strokeWidth="1.3" />
      <rect x="20.2" y="12" width="5.6" height="26" fill="#FFD54F" />
      <path d="M23 12 C18 4, 11 6, 13 12 Z" fill="#FFD54F" stroke="#F59E0B" strokeWidth="0.9" />
      <path d="M23 12 C28 4, 35 6, 33 12 Z" fill="#FFD54F" stroke="#F59E0B" strokeWidth="0.9" />
      <circle cx="23" cy="12" r="2.6" fill="#FFB300" />
    </svg>
    {claimed && (
      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center shadow">
        ✓
      </span>
    )}
  </div>
);
