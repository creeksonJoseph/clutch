import { useState } from 'react';
import { Nest } from './Nest';
import { TellHint } from './TellHint';

export function JudgeScreen({ onPick }: { onPick: (i: number) => void }) {
  const [round] = useState<{ roundId: string; eggs: unknown[]; nest: number } | null>(null);
  const [reveal, setReveal] = useState<null | { correctIndex: number; pick: number; caught: boolean }>(null);
  const [locked, setLocked] = useState(false);

  const handlePick = (i: number) => {
    if (!round) return;
    setLocked(true);
    setReveal({ correctIndex: 0, pick: i, caught: false });
    setTimeout(() => {
      setLocked(false);
      setReveal(null);
      onPick(i);
    }, 1500);
  };

  if (!round) return null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-2xl font-display font-semibold text-ink text-center">
        One of these is a cuckoo's fake. Tap it.
      </p>
      <p className="text-sm text-ink-soft text-center">Nest {round.nest} of 3</p>
      <Nest
        roundId={round.roundId}
        eggs={round.eggs as never[]}
        referenceEggs={[]}
        locked={locked}
        onPick={handlePick}
        reveal={reveal}
        onRevealComplete={() => {}}
      />
      {reveal && <TellHint tell={{ trait: 'baseHue', text: 'Test tell' }} />}
    </div>
  );
}