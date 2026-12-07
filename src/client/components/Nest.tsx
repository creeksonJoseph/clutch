import React, { useEffect, useRef, useState } from 'react';
import { mulberry32, hashString } from '../../shared/rng';
import { hueName } from '../../shared/copy';
import { EggSvg } from './EggSvg';
import { inspectEggAgainstClutch } from '../../shared/investigation';
import type { Egg } from '../../shared/genome';

type NestProps = {
  roundId: string;
  eggs: Egg[];
  referenceEggs: Egg[];
  locked: boolean;
  onPick: (i: number) => void;
  reveal: null | { correctIndex: number; pick: number; caught: boolean };
  onRevealComplete: () => void;
};

const POSITIONS = [
  { x: 22, y: 38, tilt: -6 },
  { x: 50, y: 30, tilt: -2 },
  { x: 78, y: 38, tilt: 6 },
  { x: 36, y: 68, tilt: -4 },
  { x: 64, y: 68, tilt: 4 },
];

const STROKE_COUNT = 40;

export function Nest({
  roundId,
  eggs,
  referenceEggs,
  locked,
  onPick,
  reveal,
  onRevealComplete,
}: NestProps) {
  const [phase, setPhase] = useState<'idle' | 'picked' | 'shaking' | 'cracking' | 'chick' | 'done'>('idle');
  const [crackProgress, setCrackProgress] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [inspectionUsed, setInspectionUsed] = useState(false);
  const [inspectionClue, setInspectionClue] = useState<string | null>(null);

  const inspectSelectedEgg = () => {
    if (selectedIndex === null || inspectionUsed) return;
    setInspectionClue(inspectEggAgainstClutch(eggs[selectedIndex]!, referenceEggs));
    setInspectionUsed(true);
  };

  const accuseSelectedEgg = () => {
    if (selectedIndex !== null) onPick(selectedIndex);
  };
  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);
  const onRevealCompleteRef = useRef(onRevealComplete);
  useEffect(() => {
    onRevealCompleteRef.current = onRevealComplete;
  }, [onRevealComplete]);

  const [reduced, setReduced] = useState<boolean>(() => {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReduced(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (!reveal) return;
    const defer = window.setTimeout(() => {
      timeouts.current.forEach((t) => clearTimeout(t));
      timeouts.current = [];
      if (reduced) {
        setPhase('done');
        setCrackProgress(1);
        const done = window.setTimeout(() => onRevealCompleteRef.current(), 150);
        timeouts.current = [done];
        return;
      }
      setPhase('picked');
      setCrackProgress(0);

      const shake = window.setTimeout(() => setPhase('shaking'), 250);
      const crack = window.setTimeout(() => {
        setPhase('cracking');
        setCrackProgress(1);
      }, 600);
      const chick = window.setTimeout(() => setPhase('chick'), reveal.caught ? 900 : 800);
      const complete = window.setTimeout(() => {
        setPhase('done');
        onRevealCompleteRef.current();
      }, 1200);
      timeouts.current = [shake, crack, chick, complete];
    }, 0);
    return () => {
      window.clearTimeout(defer);
      timeouts.current.forEach((t) => clearTimeout(t));
      timeouts.current = [];
    };
  }, [reveal, reduced]);

  useEffect(() => {
    return () => {
      timeouts.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const rng = mulberry32(hashString(roundId));
  const straws: React.ReactNode[] = [];
  for (let i = 0; i < STROKE_COUNT; i++) {
    const x1 = 20 + rng() * 220;
    const y1 = 140 + rng() * 100;
    const x2 = x1 + (rng() - 0.5) * 14;
    const y2 = y1 + (rng() - 0.5) * 14;
    const angle = rng() * 360;
    straws.push(
      <line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="var(--straw)"
        strokeWidth={3}
        strokeLinecap="round"
        transform={`rotate(${angle}, ${x1}, ${y1})`}
      />
    );
  }

  return (
    <>
    <div className="nest-stage relative w-full flex items-center justify-center" style={{ minHeight: 300 }}>
      <svg
        width="260"
        height="260"
        viewBox="0 0 260 260"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <ellipse cx="130" cy="190" rx="90" ry="40" fill="var(--nest)" />
        {straws}
      </svg>
      {eggs.map((egg, i) => {
        const pos = POSITIONS[i]!;
        const isFake = reveal ? i === reveal.correctIndex : false;
        const isPicked = reveal ? i === reveal.pick : i === selectedIndex;
        let state = 'idle';
        if (reveal) {
          if (isFake) {
            state = 'fake';
          } else if (isPicked) {
            state = reveal.caught ? 'picked' : phase === 'chick' || phase === 'done' ? 'ejected' : 'picked';
          }
        } else if (isPicked) {
          state = 'picked';
        }
        const showChick = phase === 'chick' && isFake;
        const eggCracked = phase === 'cracking' || phase === 'chick' || phase === 'done';
        return (
          <button
            key={i}
            onClick={() => !locked && !reveal && (!inspectionUsed || selectedIndex === i) && setSelectedIndex(i)}
            disabled={locked || !!reveal || (inspectionUsed && selectedIndex !== i)}
            aria-pressed={selectedIndex === i}
            className="nest-egg-button absolute p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-3"
            aria-label={`Egg ${i + 1} of 5, ${hueName(egg.baseHue)} egg`}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: `translate(-50%, -50%) rotate(${pos.tilt}deg)`,
              transition: 'transform 500ms ease',
            }}
          >
            <span className="nest-egg-visual">
            <EggSvg
              egg={egg}
              size={96}
              state={state as 'idle' | 'picked' | 'fake' | 'ejected'}
              label={`Egg ${i + 1} of 5, ${hueName(egg.baseHue)} egg`}
              tilt={pos.tilt}
              {...(eggCracked ? { crackProgress } : {})}
              showChick={showChick}
              shaking={phase === 'shaking' && isPicked}
            />
            </span>
          </button>
        );
      })}
    </div>
    {selectedIndex !== null && !reveal && !locked && (
      <section className="nest-inspection-panel" aria-live="polite">
        <div className="nest-inspection-copy">
          <span className="nest-inspection-label">{inspectionUsed ? 'FIELD NOTE' : 'ONE CLOSE LOOK'}</span>
          <p>{inspectionClue ?? 'Choose one close look before you decide. You only get one per nest.'}</p>
        </div>
        <div className="nest-inspection-actions">
          {!inspectionUsed && (
            <button type="button" onClick={inspectSelectedEgg} className="nest-inspect-button">
              Inspect egg
            </button>
          )}
          <button type="button" onClick={accuseSelectedEgg} className="nest-accuse-button">
            Accuse this egg
          </button>
        </div>
      </section>
    )}
    </>
  );
}
