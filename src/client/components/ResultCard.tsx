import type { InitResponse } from '../../shared/types';
import { EggSvg } from './EggSvg';

type ResultCardProps = {
  init: InitResponse;
  onDiscuss: () => void;
  onJoin: () => void;
};

export function ResultCard({ init, onDiscuss, onJoin }: ResultCardProps) {
  const { myEgg, streak, tier } = init;
  const shown = myEgg?.shown ?? 0;
  const fooled = myEgg?.fooled ?? 0;
  const foolLine = shown >= 3 ? `Fooled ${fooled} of ${shown} hosts so far` : 'Waiting for hosts to inspect your egg';

  return (
    <div className="flex flex-col gap-4 p-4 min-h-screen">
      <header className="flex justify-between items-center">
        <h1 className="text-xl font-display font-semibold text-ink">Clutch</h1>
        <span className="text-ink-soft">Gen {init.gen}</span>
      </header>

      {myEgg && (
        <div className="flex flex-col items-center gap-2">
          <EggSvg egg={myEgg.egg as never} size={140} label="Your forged egg" />
          <div className="w-px h-8 bg-straw mx-2" />
        </div>
      )}

      <p className="text-2xl font-display font-semibold text-ink text-center">{foolLine}</p>

      <div className="flex justify-between gap-4 text-sm text-ink-soft">
        <div className="text-center">
          <div className="text-xs">Caught</div>
          <div className="font-semibold">{init.progress.caught} of 3</div>
        </div>
        <div className="text-center">
          <div className="text-xs">Streak</div>
          <div className="font-semibold">{streak}</div>
        </div>
        <div className="text-center">
          <div className="text-xs">Title</div>
          <div className="font-semibold text-rust">{tier}</div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-xs text-straw-dark text-center">Generation note</div>
        <p className="text-sm text-ink-soft text-center">{init.note}</p>
      </div>

      <p className="text-xs text-ink-soft text-center">
        Some forgeries are made by wild cuckoos (computer players), so there is always a nest to inspect.
      </p>

      <div className="flex flex-col gap-2 mt-auto">
        <button
          onClick={onDiscuss}
          className="w-full h-12 rounded bg-ink text-paper text-sm font-semibold cursor-pointer"
        >
          Discuss your tells
        </button>
        <button
          onClick={onJoin}
          className="w-full h-12 rounded border border-ink text-ink text-sm font-semibold cursor-pointer"
        >
          Join r/ClutchGame
        </button>
      </div>
    </div>
  );
}