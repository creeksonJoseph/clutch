import { useCallback, useEffect, useState } from 'react';
import { navigateTo } from '@devvit/web/client';
import type { InitResponse, ResultsResponse } from '../../shared/types';
import { useCounter } from '../hooks/useCounter';
import { api } from '../api';
import { EggSvg } from './EggSvg';

type ResultCardProps = { init: InitResponse };

export function ResultCard({ init }: ResultCardProps) {
  const { myEgg: initMyEgg, progress: initProgress, streak: initStreak, tier: initTier, subreddit, postUrl } = init;
  const [data, setData] = useState<ResultsResponse>({
    myEgg: initMyEgg, progress: initProgress, streak: initStreak, tier: initTier,
    generation: { forgeries: 0, judgments: 0, catchRate: 0 }, board: [], botInspections: [], botBoard: [],
  });
  const [subPrompted, setSubPrompted] = useState(false);
  const [joining, setJoining] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    let visible = true;
    const refresh = async () => {
      try { const next = await api.results(); if (visible) setData(next); } catch { /* retain last successful data */ }
    };
    void refresh();
    const id = window.setInterval(() => void refresh(), 20000);
    return () => { visible = false; window.clearInterval(id); };
  }, []);

  const shown = useCounter(data.myEgg?.shown ?? 0);
  const fooled = useCounter(data.myEgg?.fooled ?? 0);
  const caught = Math.max(0, shown - fooled);
  const handleDiscuss = useCallback(() => { void navigateTo(postUrl); }, [postUrl]);
  const handleJoin = useCallback(async () => {
    setJoining(true);
    try {
      await api.subscribe();
      setSubPrompted(true);
      setConfirmed(true);
      window.setTimeout(() => setConfirmed(false), 2000);
    } catch { /* keep the action available */ }
    finally { setJoining(false); }
  }, []);

  return (
    <div className="flex flex-col gap-4 min-h-full">
      <div className="flex flex-col items-center gap-2">
        {data.myEgg && <EggSvg egg={data.myEgg.egg as never} size={140} label="Your forged egg" />}
        <h2 className="text-xl font-display font-semibold text-ink">Your egg is out in the wild.</h2>
        <p className="text-sm text-ink-soft text-center">See how well your forgery is holding up.</p>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded bg-paper-2 p-3"><div className="text-2xl font-semibold">{fooled}</div><div className="text-xs text-ink-soft">Fooled</div></div>
        <div className="rounded bg-paper-2 p-3"><div className="text-2xl font-semibold">{caught}</div><div className="text-xs text-ink-soft">Spotted</div></div>
        <div className="rounded bg-paper-2 p-3"><div className="text-2xl font-semibold">{shown}</div><div className="text-xs text-ink-soft">Inspections</div></div>
      </div>
      {shown === 0 && <p className="text-sm text-ink-soft text-center">Your egg is waiting for its first inspection. Check back as the flock finds it.</p>}
      {shown > 0 && <p className="text-xs text-ink-soft text-center">Your fool rate is based on {shown} {shown === 1 ? 'inspection' : 'inspections'} so far.</p>}

      {data.botInspections && data.botInspections.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-lg font-display font-semibold text-ink">Recent rival reviews</h3>
          <ul className="flex flex-col gap-2">
            {data.botInspections.slice(-5).reverse().map((entry) => (
              <li key={entry.botId} className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{entry.botName}</span>
                <span className={entry.caught ? 'text-rust font-medium' : 'text-moss font-medium'}>{entry.caught ? 'Spotted it' : 'Fooled'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex items-center justify-between border-t border-straw pt-3 text-sm">
        <span className="text-ink-soft">Your daily run</span>
        <span className="font-semibold">{data.progress.caught} of 3 fakes spotted</span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink-soft">Streak</span><span className="font-semibold">{data.streak}</span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink-soft">Title</span><span className="font-semibold text-rust">{data.tier}</span>
      </div>

      {confirmed && <p className="text-sm text-moss text-center">Joined r/{subreddit}</p>}
      <div className="flex flex-wrap justify-end gap-2 mt-auto">
        <button onClick={handleDiscuss} className="h-10 rounded border border-ink px-3 text-ink text-sm font-semibold cursor-pointer">Discuss your egg</button>
        {!subPrompted && <button onClick={handleJoin} disabled={joining} className="h-10 rounded bg-ink px-3 text-paper text-sm font-semibold cursor-pointer disabled:opacity-50">{joining ? 'Joining...' : `Join r/${subreddit}`}</button>}
      </div>
    </div>
  );
}
