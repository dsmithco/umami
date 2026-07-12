'use client';
import type { CSSProperties } from 'react';

// Gray Sand loading mark: the rounded-tile logo filling with flowing water.
// The teal water rises and falls with a rippled surface (the brand wave) that
// scrolls horizontally, so it reads as water sloshing/filling. Falls back to a
// static half-full tile under prefers-reduced-motion.
const TEAL = '#0f766e';
const ID = 'gstwl';

export function WaterLoader({
  size = 68,
  placement = 'absolute',
}: {
  size?: number;
  placement?: 'absolute' | 'center' | 'inline';
}) {
  const wrap: CSSProperties =
    placement === 'inline'
      ? { display: 'inline-flex' }
      : placement === 'center'
        ? { display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }
        : { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' };

  return (
    <div style={wrap} role="status" aria-label="Loading">
      <style>{`
        @keyframes ${ID}Flow { from { transform: translateX(0); } to { transform: translateX(-20px); } }
        @keyframes ${ID}Fill { 0%,100% { transform: translateY(74px); } 50% { transform: translateY(12px); } }
        .${ID}-fill { animation: ${ID}Fill 2.6s ease-in-out infinite; }
        .${ID}-flow { animation: ${ID}Flow 1.3s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .${ID}-fill { animation: none; transform: translateY(42px); }
          .${ID}-flow { animation: none; }
        }
      `}</style>
      <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <defs>
          <clipPath id={`${ID}clip`}>
            <rect x="10" y="10" width="80" height="80" rx="20" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${ID}clip)`}>
          <rect x="10" y="10" width="80" height="80" fill={TEAL} opacity="0.08" />
          <g className={`${ID}-fill`}>
            <g className={`${ID}-flow`}>
              <path
                d="M-30,0 q10,-5 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 V120 H-30 Z"
                fill={TEAL}
              />
            </g>
          </g>
        </g>
        <rect x="10" y="10" width="80" height="80" rx="20" stroke={TEAL} strokeWidth="4" fill="none" />
      </svg>
    </div>
  );
}
