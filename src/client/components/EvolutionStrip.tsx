import type { HistoryItem } from '../../shared/types';

type EvolutionStripProps = {
  history: HistoryItem[];
  note: string;
};

export function EvolutionStrip({ history, note }: EvolutionStripProps) {
  const items = history.slice(-8);
  if (items.length === 0) return null;

  const width = 280;
  const height = 70;
  const pad = 24;
  const plotW = width - pad * 2;
  const plotH = height - 26;

  const xs = items.map((_, i) => pad + (i / Math.max(items.length - 1, 1)) * plotW);
  const ys = items.map((it) => pad + plotH - it.catchRate * plotH);

  let lineD = '';
  xs.forEach((x, i) => {
    lineD += (i === 0 ? 'M' : 'L') + x + ' ' + ys[i]!;
  });

  return (
    <section className="flex flex-col gap-2 border border-straw p-3 rounded bg-paper-2" aria-label="Species evolution">
      <h2 className="text-base font-display font-semibold text-ink text-center">The species is adapting.</h2>
      <div className="text-[10px] text-straw-dark text-center">How often fakes were caught</div>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="block">
        <path d={lineD} fill="none" stroke="var(--rust)" strokeWidth={2} />
        {items.map((it, i) => {
          const x = xs[i]!;
          const y = ys[i]!;
          return (
            <g key={it.gen}>
              {it.simulated ? (
                <circle cx={x} cy={y} r={3} fill="none" stroke="var(--rust)" strokeWidth={1.5} />
              ) : (
                <circle cx={x} cy={y} r={3} fill="var(--rust)" />
              )}
            </g>
          );
        })}
      </svg>
      <div className="flex gap-1 justify-center text-[10px] text-ink-soft">
        {items.map((it) => (
          <span key={it.gen}>
            G{it.gen}
          </span>
        ))}
      </div>
      <div className="text-[12px] text-ink-soft text-center">{note}</div>
    </section>
  );
}
