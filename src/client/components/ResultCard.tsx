import { useCallback, useEffect, useState } from 'react';
import { navigateTo } from '@devvit/web/client';
import type { ResultsResponse } from '../../shared/types';
import { useCounter } from '../hooks/useCounter';
import { api } from '../api';
import type { InitResponse } from '../../shared/types';
import { EggSvg } from './EggSvg';

type ResultCardProps = {
  init: InitResponse;
};

export function ResultCard({ init }: ResultCardProps) {
  const { myEgg: initMyEgg, progress: initProgress, streak: initStreak, tier: initTier, subreddit, postUrl } = init;
  const [data, setData] = useState<ResultsResponse>({
    myEgg: initMyEgg,
    progress: initProgress,
    streak: initStreak,
    tier: initTier,
    generation: { forgeries: 0, judgments: 0, catchRate: 0 },
    board: [],
  });
  const [subPrompted, setSubPrompted] = useState(false);
  const [joining, setJoining] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        setData(await api.results());
      } catch {
        // ignore poll failures
      }
    }, 20000);
    return () => clearInterval(id);
  }, []);

  const shown = useCounter((data.myEgg?.shown ?? 0));
  const fooled = useCounter((data.myEgg?.fooled ?? 0));
  const foolLine = shown >= 3 ? `Fooled ${fooled} of ${shown} hosts so far` : 'Waiting for hosts to inspect your egg';

  const handleDiscuss = useCallback(() => {
    void navigateTo(postUrl);
  }, [postUrl]);

  const handleJoin = useCallback(async () => {
    setJoining(true);
    try {
      await api.subscribe();
      setSubPrompted(true);
      setConfirmed(true);
      window.setTimeout(() => setConfirmed(false), 2000);
    } catch {
      // join failed; keep button visible
    } finally {
      setJoining(false);
    }
  }, []);

  return (
    <div className="flex flex-col gap-4 p-4 min-h-[100dvh]">
      <header className="flex justify-between items-center">
        <h1 className="text-xl font-display font-semibold text-ink">Clutch</h1>
        <span className="text-ink-soft">Gen {init.gen}</span>
        {init.archive && (
          <span className="text-[10px] text-straw-dark border border-straw-dark px-2 py-0.5 rounded">
            Archive
          </span>
        )}
      </header>

      {data.myEgg && (
        <div className="flex flex-col items-center gap-2">
          <EggSvg egg={data.myEgg.egg as never} size={140} label="Your forged egg" />
        </div>
      )}

      <p className="text-2xl font-display font-semibold text-ink text-center">{foolLine}</p>

      <div className="flex justify-between gap-4 text-sm text-ink-soft">
        <div className="text-center">
          <div className="text-xs">Caught</div>
          <div className="font-semibold">{data.progress.caught} of 3</div>
        </div>
        <div className="text-center">
          <div className="text-xs">Streak</div>
          <div className="font-semibold">{data.streak}</div>
        </div>
        <div className="text-center">
          <div className="text-xs">Title</div>
          <div className="font-semibold text-rust">{data.tier}</div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="text-xs text-straw-dark text-center">Generation note</div>
        <p className="text-sm text-ink-soft text-center">{init.note}</p>
      </div>

      <p className="text-xs text-ink-soft text-center">
        Some forgeries are made by wild cuckoos (computer players), so there is always a nest to inspect.
      </p>

      {confirmed && (
        <p className="text-sm text-moss text-center">Joined r/{subreddit}</p>
      )}

      <div className="flex flex-col gap-2 mt-auto">
        <button
          onClick={handleDiscuss}
          className="w-full h-12 rounded bg-ink text-paper text-sm font-semibold cursor-pointer"
        >
          Discuss your tells
        </button>
        {!subPrompted && (
          <button
            onClick={handleJoin}
            disabled={joining}
            className="w-full h-12 rounded border border-ink text-ink text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {joining ? 'Joining...' : `Join r/${subreddit}`}
          </button>
        )}
      </div>
    </div>
  );
}
