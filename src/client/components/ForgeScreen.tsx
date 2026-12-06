import { useState } from 'react';
import type { Egg } from '../../shared/genome';
import { EggSvg } from './EggSvg';
import { Clutch } from './Clutch';
import { ScrawlPad } from './ScrawlPad';

type ForgeScreenProps = {
  clutch: Egg[];
  onLaid: (r: { streak: number; tier: string }) => void;
};

const TABS = [
  { id: 'color', label: 'Color' },
  { id: 'speckles', label: 'Speckles' },
  { id: 'ring', label: 'Ring' },
  { id: 'scrawl', label: 'Scrawl' },
];

export function ForgeScreen({ clutch, onLaid }: ForgeScreenProps) {
  const [tab, setTab] = useState('color');
  const [egg, setEgg] = useState<Egg>({
    baseHue: 38,
    baseSat: 45,
    baseLight: 70,
    speckleDensity: 26,
    speckleSize: 3.5,
    speckleDark: 55,
    speckleSeed: 1,
    ringStrength: 0,
    scrawls: [],
  });
  const [strokes, setStrokes] = useState<[number, number][][]>([]);
  const [laying, setLaying] = useState(false);
  const eggSize = 140;
  const maxStrokes = 4;

  const layEgg = async () => {
    setLaying(true);
    try {
      const forgedEgg = { ...egg, scrawls: strokes };
      const res = await fetch('/api/forge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ egg: forgedEgg }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Forge failed' }));
        throw new Error(err.message || 'Forge failed');
      }
      const data = await res.json();
      onLaid(data);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Forge failed');
    } finally {
      setLaying(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      <header className="flex justify-between items-center">
        <h1 className="text-xl font-display font-semibold text-ink">Clutch</h1>
        <span className="text-ink-soft">Forge</span>
      </header>
      <p className="text-sm text-ink-soft text-center">Now be the cuckoo. Copy the hosts' eggs.</p>

      <div className="flex items-center gap-4 mb-2">
        <span className="text-xs text-straw-dark">The hosts' eggs today</span>
        <Clutch eggs={clutch} size={48} />
      </div>

      <div className="flex items-center justify-center" style={{ height: '40dvh', width: '100%' }}>
          <div
            className="relative"
            style={{ width: eggSize, height: eggSize, position: 'relative' }}
          >
            <div style={{ pointerEvents: 'none' }}>
              <EggSvg egg={egg} size={eggSize} label="Your forgery" />
            </div>
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: eggSize,
                height: eggSize,
                touchAction: 'none',
              }}
            >
              <ScrawlPad
                strokes={strokes}
                onChange={setStrokes}
                maxStrokes={maxStrokes}
                size={eggSize}
                egg={egg}
              />
            </div>
          </div>
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`h-10 px-3 rounded text-sm font-medium transition-colors ${
              tab === t.id
                ? 'bg-straw text-ink'
                : 'bg-paper-2 text-ink border border-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {tab === 'color' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-ink-soft">Hue</span>
              <span className="text-xs text-ink">{egg.baseHue}</span>
            </div>
            <input
              type="range"
              min="0"
              max="360"
              value={egg.baseHue}
              onChange={(e) => setEgg({ ...egg, baseHue: parseInt(e.target.value, 10) })}
              className="w-full h-2 bg-straw rounded appearance-none cursor-pointer"
            />
          </div>
        )}
        {tab === 'speckles' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-ink-soft">Count</span>
              <span className="text-xs text-ink">{egg.speckleDensity}</span>
            </div>
            <input
              type="range"
              min="0"
              max="60"
              value={egg.speckleDensity}
              onChange={(e) => setEgg({ ...egg, speckleDensity: parseInt(e.target.value, 10) })}
              className="w-full h-2 bg-straw rounded appearance-none cursor-pointer"
            />
            <button
              onClick={() => setEgg({ ...egg, speckleSeed: Math.floor(Math.random() * 4294967296) })}
              className="text-xs border border-ink px-2 py-1 rounded"
            >
              Shuffle speckles
            </button>
          </div>
        )}
        {tab === 'ring' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-ink-soft">Strength</span>
              <span className="text-xs text-ink">{egg.ringStrength}</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={egg.ringStrength}
              onChange={(e) => setEgg({ ...egg, ringStrength: parseInt(e.target.value, 10) })}
              className="w-full h-2 bg-straw rounded appearance-none cursor-pointer"
            />
          </div>
        )}
        {tab === 'scrawl' && (
          <div className="space-y-2">
            <p className="text-xs text-ink-soft">Draw on the egg with your finger</p>
            <span className="text-xs text-straw-dark">{strokes.length} of {maxStrokes} lines</span>
          </div>
        )}
      </div>

      <button
        onClick={layEgg}
        disabled={laying}
        className={`w-full h-12 rounded bg-ink text-paper text-sm font-semibold cursor-pointer disabled:opacity-50 transition-colors`}
      >
        {laying ? 'Laying...' : 'Lay egg'}
      </button>
    </div>
  );
}