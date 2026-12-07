import { useEffect, useState } from 'react';
import type { ResultsResponse, HistoryItem, EvolutionChange } from '../../shared/types';
import { EggSvg } from './EggSvg';
import { RivalAvatar } from './RivalAvatar';
import { api } from '../api';
import { EvolutionStrip } from './EvolutionStrip';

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
  const rivals = data?.botBoard ?? [];
  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-2xl font-display font-semibold text-ink">Hall of Forgers</h2>
        <p className="text-sm text-ink-soft">The most convincing eggs in this generation.</p>
      </div>

      {error && <p className="text-sm text-rust" role="alert">The Hall couldn't load. Try again in a moment.</p>}
      {!data && !error && <p className="text-sm text-ink-soft">Loading the Hall...</p>}

      {data && (
        <section className="flex flex-col gap-3" aria-labelledby="human-forgers-heading">
          <div>
            <h3 id="human-forgers-heading" className="text-lg font-display font-semibold text-ink">Top forgers</h3>
            <p className="text-xs text-ink-soft">Players ranked by fool rate after at least five inspections.</p>
          </div>
          {data.board.length === 0 && (
            <p className="text-sm text-ink-soft">No forgers have qualified yet. Make an egg that fools the flock.</p>
          )}
          {data.board.length > 0 && (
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
        </section>
      )}

      {data && (data.rivalRecords?.length ?? 0) > 0 && (
        <section className="flex flex-col gap-3 border-t border-straw pt-4" aria-labelledby="your-rivalries-heading">
          <div>
            <h3 id="your-rivalries-heading" className="text-lg font-display font-semibold text-ink">Your rivalries</h3>
            <p className="text-xs text-ink-soft">Rivals you've actually faced. Fresh eggs from familiar rivals can find their way back to your nest.</p>
          </div>
          <ul className="flex flex-col gap-3">
            {data.rivalRecords!.map((rival) => (
              <li key={rival.id} className="flex items-center gap-3 border-b border-straw pb-3">
                <RivalAvatar id={rival.id} size={44} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-semibold text-ink">{rival.name}</p>
                    <p className="shrink-0 text-xs text-ink-soft">{rival.encounters} {rival.encounters === 1 ? 'encounter' : 'encounters'}</p>
                  </div>
                  <p className="text-xs text-ink-soft">{rival.style}</p>
                  <p className="text-xs font-medium text-ink">You caught {rival.caught} · They fooled you {rival.fooled}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && rivals.length > 0 && (
        <section className="flex flex-col gap-3 border-t border-straw pt-4" aria-labelledby="rivals-heading">
          <div>
            <h3 id="rivals-heading" className="text-lg font-display font-semibold text-ink">Rivals</h3>
            <p className="text-xs text-ink-soft">Familiar faces competing to make the most convincing eggs.</p>
          </div>
          <ol className="flex flex-col gap-3">
            {rivals.map((rival, index) => (
              <li key={rival.id} className="flex items-center justify-between gap-3 border-b border-straw pb-3">
                <div className="flex min-w-0 items-center gap-3">
                  <RivalAvatar id={rival.id} size={46} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{index + 1}. {rival.name}</p>
                    <p className="text-xs text-ink-soft">{rival.title} · {rival.style}</p>
                    <p className="text-xs text-ink-soft">{rival.shown} {rival.shown === 1 ? 'inspection' : 'inspections'}</p>
                  </div>
                </div>
                <p className="shrink-0 text-sm font-semibold text-ink">{rival.shown ? `${Math.round(rival.foolRate * 100)}% fooled` : 'Awaiting reviews'}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}

type EvolutionPageProps = {
  history: HistoryItem[];
  note: string;
  generation: number;
  currentClutch: unknown[];
  previousClutch: unknown[];
  changes: EvolutionChange[];
};

export function EvolutionPage({ history, note, generation, currentClutch, previousClutch, changes }: EvolutionPageProps) {
  const { data, error } = useCommunityData();
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl font-display font-semibold text-ink">Species evolution</h2>
        <p className="text-sm text-ink-soft">The flock changes in response to the eggs that fool or evade it.</p>
      </div>

      <section className="flex flex-col gap-3" aria-labelledby="clutch-comparison-heading">
        <div>
          <h3 id="clutch-comparison-heading" className="text-lg font-display font-semibold text-ink">The changing clutch</h3>
          <p className="text-xs text-ink-soft">Genuine host eggs from each generation.</p>
        </div>
        <div className={previousClutch.length > 0 ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3'}>
          {previousClutch.length > 0 && (
            <div className="flex flex-col gap-2 rounded border border-straw bg-paper-2 p-2">
              <p className="text-xs font-semibold text-ink-soft">Generation {generation - 1}</p>
              <div className="grid grid-cols-2 gap-1 justify-items-center">
                {previousClutch.map((egg, index) => <EggSvg key={`previous-${index}`} egg={egg as never} size={54} label={`Previous host egg ${index + 1}`} />)}
              </div>
            </div>
          )}
          <div className="flex flex-col gap-2 rounded border border-straw bg-paper-2 p-2">
            <p className="text-xs font-semibold text-ink">Generation {generation}</p>
            <div className="grid grid-cols-2 gap-1 justify-items-center">
              {currentClutch.map((egg, index) => <EggSvg key={`current-${index}`} egg={egg as never} size={54} label={`Current host egg ${index + 1}`} />)}
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2 border-t border-straw pt-4" aria-labelledby="adaptations-heading">
        <h3 id="adaptations-heading" className="text-lg font-display font-semibold text-ink">What changed</h3>
        {changes.length > 0
          ? <ul className="flex flex-col gap-2">{changes.map((change) => <li key={change.id} className="flex gap-2 text-sm text-ink"><span className="text-moss" aria-hidden="true">↗</span><span>{change.description}</span></li>)}</ul>
          : <p className="text-sm text-ink-soft">The species is holding close to its previous pattern. More generations will reveal new adaptations.</p>}
      </section>

      {history.length > 0
        ? <EvolutionStrip history={history} note={note} />
        : <p className="text-sm text-ink-soft">Generation history will appear as the species adapts.</p>}
      {error && <p className="text-sm text-rust" role="alert">Generation details couldn't load. Try again in a moment.</p>}
      {data?.generation && (
        <section className="flex flex-col gap-3 border-t border-straw pt-4" aria-labelledby="generation-stats-heading">
          <div>
            <h3 id="generation-stats-heading" className="text-lg font-display font-semibold text-ink">This generation</h3>
            <p className="text-xs text-ink-soft">A snapshot of how the flock is doing.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded bg-paper-2 p-3"><p className="text-xl font-semibold">{data.generation.forgeries}</p><p className="text-xs text-ink-soft">Forgeries</p></div>
            <div className="rounded bg-paper-2 p-3"><p className="text-xl font-semibold">{data.generation.judgments}</p><p className="text-xs text-ink-soft">Inspections</p></div>
            <div className="rounded bg-paper-2 p-3"><p className="text-xl font-semibold">{Math.round(data.generation.catchRate * 100)}%</p><p className="text-xs text-ink-soft">Caught</p></div>
          </div>
        </section>
      )}
    </section>
  );
}
