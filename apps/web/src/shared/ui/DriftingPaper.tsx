import type { CSSProperties } from 'react';

const slips = [
  { x: 4, size: 34, time: 46, start: 8, sway: 60 },
  { x: 13, size: 20, time: 62, start: 41, sway: -40, marked: true },
  { x: 24, size: 46, time: 54, start: 27, sway: 50 },
  { x: 35, size: 26, time: 70, start: 60, sway: -70 },
  { x: 47, size: 38, time: 58, start: 14, sway: 40 },
  { x: 56, size: 22, time: 50, start: 36, sway: -50, marked: true },
  { x: 67, size: 42, time: 66, start: 50, sway: 70 },
  { x: 77, size: 28, time: 48, start: 21, sway: -60 },
  { x: 87, size: 36, time: 60, start: 3, sway: -40 },
  { x: 95, size: 22, time: 56, start: 46, sway: -80, marked: true },
];

export const DriftingPaper = () => (
  <div aria-hidden className="drift pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden">
    {slips.map(({ x, size, time, start, sway, marked }) => (
      <span
        key={x}
        className="drift-path"
        style={{ left: `${x}%`, '--size': `${size}px`, '--time': `${time}s`, '--start': `${-start}s`, '--sway': `${sway}px` } as CSSProperties}
      >
        <span className={`drift-slip ${marked ? 'drift-marked' : ''}`} />
      </span>
    ))}
  </div>
);
