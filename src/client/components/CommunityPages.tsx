import { useEffect, useState } from 'react';
import type { ResultsResponse, HistoryItem } from '../../shared/types';
import { api } from '../api';
import { EvolutionStrip } from './EvolutionStrip';

type CommunityData = Pick<ResultsResponse, 'board' | 'botBoard' | 'generation'>;

function useCommunityData() {
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const next = await api.results();
        if (active) { setData(next); setError(false); }
      } catch {
        if (active) setError(true);
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  return { data, error };
}

export function HallOfForgers() {
  const { data, error } = useCommunityData();
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl font-display font-semibold text-ink">Hall of Forgers</h2>
        <p className="text-sm text-ink-soft">The most convincing eggs in this generation.</p>
      </div>
      {error && <p className="text-sm text-rust" role="alert">The Hall couldn't load. Try again in a moment.</p>}
      {!data && !error && <p className="text-sm text-ink-soft">Loading the Hall...</p>}
      {data && data.board.length === 0 && (
        <p className="text-sm text-ink-soft">No forgers have qualified yet. Make an egg that fools the flock.</p>
      )}
      {data && data.board.length > 0 && (
        <ol className="flex flex-col gap-3">
          {data.board.map((forger, index) => (
            <li key={`${forger.name}-${index}`} className="flex items-center justify-between gap-3 border-b border-straw pb-3">
              <div>
                <p className="font-semibold text-ink">{index + 1}. {forger.name}</p>
                <p className="text-xs text-ink-soft">{forger.shown} inspections</p>
              </div>
              <p className="font-display text-xl text-ink">{Math.round(forger.foolRate * 100)}%</p>
            </li>
          ))}
        </ol>
      )}
      <p className="text-xs text-ink-soft">Rankings use inspected human forgeries that meet the minimum inspection threshold.</p>
    </section>
  );
}

type EvolutionPageProps = { history: HistoryItem[]; note: string };

export function EvolutionPage({ history, note }: EvolutionPageProps) {
  const { data } = useCommunityData();
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl font-display font-semibold text-ink">Species evolution</h2>
        <p className="text-sm text-ink-soft">Every generation changes what makes an egg convincing.</p>
      </div>
      <EvolutionStrip history={history} note={note} />
      {data?.generation && (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded bg-paper-2 p-3"><p className="text-xl font-semibold">{data.generation.forgeries}</p><p className="text-xs text-ink-soft">Forgeries</p></div>
          <div className="rounded bg-paper-2 p-3"><p className="text-xl font-semibold">{data.generation.judgments}</p><p className="text-xs text-ink-soft">Inspections</p></div>
          <div className="rounded bg-paper-2 p-3"><p className="text-xl font-semibold">{Math.round(data.generation.catchRate * 100)}%</p><p className="text-xs text-ink-soft">Caught</p></div>
        </div>
      )}
      {data?.botBoard && data.botBoard.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-lg font-display font-semibold">Your rivals</h3>
          {data.botBoard.map((rival, index) => (
            <div key={rival.id} className="flex items-center justify-between border-b border-straw py-2 text-sm">
              <span>{index + 1}. {rival.name}</span>
              <span className="text-ink-soft">{rival.shown ? `${Math.round(rival.foolRate * 100)}% fooled` : 'Awaiting inspections'}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
