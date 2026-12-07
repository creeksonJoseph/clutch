import { useCallback, useEffect, useState } from 'react';
import { navigateTo } from '@devvit/web/client';
import type { InitResponse, ResultsResponse } from '../../shared/types';
import { getDetectiveMastery, getForgerMastery } from '../../shared/mastery';
import { useCounter } from '../hooks/useCounter';
import { api } from '../api';
import { EggSvg } from './EggSvg';
import { RivalAvatar } from './RivalAvatar';

type ResultCardProps = { init: InitResponse };

function MasteryCard({
  label,
  progress,
  metric,
  successLabel,
}: {
  label: string;
  progress: ReturnType<typeof getDetectiveMastery>;
  metric: string;
  successLabel: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-straw bg-paper-2 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">{label}</p>
      <strong className="font-display text-base text-ink">{progress.currentTitle}</strong>
      {progress.next ? (
        <>
          <p className="text-xs text-ink-soft">Next: {progress.next.title}</p>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-straw"
            role="progressbar"
            aria-label={`${label} milestone progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress.countProgress * 100)}
          >
            <div className="h-full rounded-full bg-moss transition-all" style={{ width: `${progress.countProgress * 100}%` }} />
          </div>
          <p className="text-xs text-ink">{progress.count} / {progress.next.count} {metric}</p>
          <p className="text-[11px] text-ink-soft">{Math.round(progress.rate * 100)}% {successLabel} · need {Math.round(progress.next.successRate * 100)}%</p>
        </>
      ) : (
        <p className="text-xs text-moss">Every mastery title earned.</p>
      )}
    </div>
  );
}

export function ResultCard({ init }: ResultCardProps) {
  const { myEgg: initMyEgg, progress: initProgress, streak: initStreak, tier: initTier, subreddit, postUrl } = init;
  const [data, setData] = useState<ResultsResponse>({
    myEgg: initMyEgg, myEggs: initMyEgg ? [initMyEgg] : [], progress: initProgress, streak: initStreak, tier: initTier,
    generation: { forgeries: 0, judgments: 0, catchRate: 0 }, board: [], botInspections: [], botBoard: [], challengeWins: 0,
    masteryStats: { judged: 0, caught: 0, mineShown: 0, mineFooled: 0 },
  });
  const masteryStats = data.masteryStats ?? { judged: 0, caught: 0, mineShown: 0, mineFooled: 0 };
  const detectiveMastery = getDetectiveMastery(masteryStats.judged, masteryStats.caught);
  const forgerMastery = getForgerMastery(masteryStats.mineShown, masteryStats.mineFooled);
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
      <section className="flex flex-col items-center gap-2" aria-labelledby="your-egg-heading">
        {data.myEgg && <EggSvg egg={data.myEgg.egg as never} size={140} label="Your forged egg" />}
        <h2 id="your-egg-heading" className="text-xl font-display font-semibold text-ink">Your egg is out in the wild.</h2>
        <p className="text-sm text-ink-soft text-center">See how well your forgery is holding up.</p>
      </section>

      <section aria-label="Your egg performance" className="flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded bg-paper-2 p-3"><div className="text-2xl font-semibold">{fooled}</div><div className="text-xs text-ink-soft">Fooled</div></div>
          <div className="rounded bg-paper-2 p-3"><div className="text-2xl font-semibold">{caught}</div><div className="text-xs text-ink-soft">Spotted</div></div>
          <div className="rounded bg-paper-2 p-3"><div className="text-2xl font-semibold">{shown}</div><div className="text-xs text-ink-soft">Inspections</div></div>
        </div>
        {shown === 0 && <p className="text-sm text-ink-soft text-center">Your egg is waiting for its first inspection. Check back as the flock finds it.</p>}
        {shown > 0 && <p className="text-xs text-ink-soft text-center">Your fool rate is based on {shown} {shown === 1 ? 'inspection' : 'inspections'} so far.</p>}
      </section>

      {data.botInspections && data.botInspections.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="rival-verdicts-heading">
          <div>
            <h3 id="rival-verdicts-heading" className="text-lg font-display font-semibold text-ink">Rival verdicts</h3>
            <p className="text-xs text-ink-soft">See how the flock's familiar faces judged your egg.</p>
          </div>
          <ul className="flex flex-col gap-2">
            {data.botInspections.slice(-5).reverse().map((entry) => (
              <li key={entry.botId} className="flex items-center justify-between gap-2 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <RivalAvatar id={entry.botId} size={32} />
                  <span className="truncate font-semibold">{entry.botName}</span>
                </div>
                <span className={entry.caught ? 'shrink-0 text-rust font-medium' : 'shrink-0 text-moss font-medium'}>{entry.caught ? 'Spotted it' : 'Fooled'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3 border-t border-straw pt-4" aria-labelledby="mastery-heading">
        <div>
          <h3 id="mastery-heading" className="text-lg font-display font-semibold text-ink">Mastery</h3>
          <p className="text-xs text-ink-soft">Earn titles by catching fakes and fooling rival inspectors.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <MasteryCard label="Detective" progress={detectiveMastery} metric="investigations" successLabel="caught" />
          <MasteryCard label="Forger" progress={forgerMastery} metric="inspections" successLabel="fooled" />
        </div>
      </section>

      {data.myEggs && data.myEggs.length > 1 && (
        <section className="flex flex-col gap-2 border-t border-straw pt-3" aria-labelledby="egg-history-heading">
          <h3 id="egg-history-heading" className="text-base font-display font-semibold text-ink">Your earlier eggs</h3>
          <ul className="flex flex-col gap-2">
            {data.myEggs.slice(1, 5).map((egg, index) => (
              <li key={egg.id ?? index} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-ink-soft">Egg {data.myEggs!.length - index - 1}</span>
                <span className="font-medium">{egg.fooled} fooled · {egg.shown} inspected</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-2 border-t border-straw pt-3" aria-labelledby="daily-record-heading">
        <h3 id="daily-record-heading" className="text-base font-display font-semibold text-ink">Your progress</h3>
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-soft">Total investigations</span>
          <span className="font-semibold">{data.progress.judged}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-soft">Current brood</span>
          <span className="font-semibold">{data.progress.cycleJudged ?? 0} of 3</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-soft">Streak</span><span className="font-semibold">{data.streak}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-soft">Spotlight wins</span><span className="font-semibold">{data.challengeWins ?? 0}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-soft">Title</span><span className="font-semibold text-rust">{data.tier}</span>
        </div>
      </section>

      {confirmed && <p className="text-sm text-moss text-center">Joined r/{subreddit}</p>}
      <div className="flex flex-wrap justify-end gap-2 mt-auto">
        <button onClick={handleDiscuss} className="h-10 rounded border border-ink px-3 text-ink text-sm font-semibold cursor-pointer">Discuss your egg</button>
        {!subPrompted && <button onClick={handleJoin} disabled={joining} className="h-10 rounded bg-ink px-3 text-paper text-sm font-semibold cursor-pointer disabled:opacity-50">{joining ? 'Joining...' : `Join r/${subreddit}`}</button>}
      </div>
    </div>
  );
}
