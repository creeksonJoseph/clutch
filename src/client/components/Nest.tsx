import { EggSvg } from './EggSvg';
import type { Egg } from '../../shared/genome';

type NestProps = {
  roundId: string;
  eggs: Egg[];
  locked: boolean;
  onPick: (i: number) => void;
  reveal: null | { correctIndex: number; pick: number };
};

const POSITIONS = [
  { x: 22, y: 38, tilt: -6 },
  { x: 50, y: 30, tilt: -2 },
  { x: 78, y: 38, tilt: 6 },
  { x: 36, y: 68, tilt: -4 },
  { x: 64, y: 68, tilt: 4 },
];

export function Nest({ eggs, locked, onPick, reveal }: NestProps) {
  return (
    <div className="relative w-full h-[260px] flex items-center justify-center">
      <svg
        width="260"
        height="260"
        viewBox="0 0 260 260"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <ellipse cx="130" cy="190" rx="90" ry="40" fill="var(--nest)" />
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = ((i / 5) * Math.PI * 2) - Math.PI / 2;
          const sx = 130 + Math.cos(angle) * 70;
          const sy = 190 + Math.sin(angle) * 35;
          return (
            <ellipse
              key={i}
              cx={sx}
              cy={sy}
              rx={8}
              ry={3}
              fill="var(--straw)"
              transform={`rotate(${(i * 13 + 7) % 20 - 10}, ${sx}, ${sy})`}
            />
          );
        })}
      </svg>
      {eggs.map((egg, i) => {
        const pos = POSITIONS[i]!;
        const isFake = reveal ? i === reveal.correctIndex : false;
        const isPicked = reveal ? i === reveal.pick : false;
        const state = isFake && reveal ? 'fake' : isPicked && reveal ? 'picked' : 'idle';
        return (
          <button
            key={i}
            onClick={() => !locked && !reveal && onPick(i)}
            disabled={locked || !!reveal}
            className="absolute p-0"
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: `translate(-50%, -50%) rotate(${pos.tilt}deg)`,
            }}
          >
            <EggSvg
              egg={egg}
              size={96}
              state={state as 'idle' | 'picked' | 'fake' | 'ejected'}
              label={`Egg ${i + 1} of 5`}
              tilt={pos.tilt}
            />
          </button>
        );
      })}
    </div>
  );
}