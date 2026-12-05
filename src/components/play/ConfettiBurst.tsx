import React, { useMemo } from 'react';

const CONFETTI_COLORS = [
  '#f59e0b',
  '#10b981',
  '#38bdf8',
  '#ec4899',
  '#a855f7',
  '#facc15',
  '#fb7185',
];

export const ConfettiBurst: React.FC<{ active: boolean }> = ({ active }) => {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.6 + (i % 3) * 4) % 98}%`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: `${(i % 7) * 0.04}s`,
        duration: `${1.3 + (i % 5) * 0.18}s`,
        rotate: `${(i * 47) % 360}deg`,
        size: 7 + (i % 4) * 2,
      })),
    []
  );

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[130] pointer-events-none overflow-hidden"
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          className="iois-confetti-piece absolute -top-4 rounded-sm"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size * 1.4}px`,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  );
};
