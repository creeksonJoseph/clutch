import { useState } from 'react';
import { showToast } from '@devvit/web/client';
import type { Egg } from '../../shared/genome';
import { api } from '../api';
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
  const [forgeError, setForgeError] = useState<string | null>(null);
  const eggSize = 140;
  const eggHeight = (eggSize / 200) * 260;
  const maxStrokes = 4;

  const layEgg = async () => {
    setLaying(true);
    setForgeError(null);
    try {
      const forgedEgg = { ...egg, scrawls: strokes };
      const data = await api.forge({ egg: forgedEgg });
      onLaid(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Forge failed';
      setForgeError(message);
      showToast(message);
    } finally {
      setLaying(false);
    }
  };

  return (
    <div className="forge-journey flex flex-col gap-4">
      <h2 className="text-xl font-display font-semibold text-ink text-center">
        Make an egg that belongs here.
      </h2>

      <section className="reference-nest" aria-label="Genuine host eggs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-straw-dark uppercase">
            The hosts' nest
          </span>
          <span className="text-xs text-ink-soft">Your reference</span>
        </div>
        <div className="reference-eggs">
          <Clutch eggs={clutch} size={56} />
        </div>
      </section>

      <section className="forge-preview" aria-label="Your egg">
        <span className="text-xs font-semibold tracking-wide text-straw-dark uppercase">
          Your egg
        </span>
        <div
          className="relative"
          style={{ width: eggSize, height: eggHeight + 44, position: 'relative' }}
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
              height: eggHeight,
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
      </section>

      <div className="flex gap-2 justify-center flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={`h-10 px-3 border-b-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'border-rust text-ink'
                : 'border-transparent text-ink-soft'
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
              <label htmlFor="forge-hue" className="text-xs text-ink-soft">Color</label>
              <span className="text-xs text-ink">{egg.baseHue}</span>
            </div>
            <input
              id="forge-hue"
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
              <label htmlFor="forge-speckles" className="text-xs text-ink-soft">Speckle count</label>
              <span className="text-xs text-ink">{egg.speckleDensity}</span>
            </div>
            <input
              id="forge-speckles"
              type="range"
              min="0"
              max="60"
              value={egg.speckleDensity}
              onChange={(e) => setEgg({ ...egg, speckleDensity: parseInt(e.target.value, 10) })}
              className="w-full h-2 bg-straw rounded appearance-none cursor-pointer"
            />
            <button
              onClick={() => setEgg({ ...egg, speckleSeed: Math.floor(Math.random() * 4294967296) })}
              className="text-xs text-rust underline underline-offset-4"
            >
              Shuffle speckles
            </button>
          </div>
        )}
        {tab === 'ring' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label htmlFor="forge-ring" className="text-xs text-ink-soft">Ring strength</label>
              <span className="text-xs text-ink">{egg.ringStrength}</span>
            </div>
            <input
              id="forge-ring"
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
            <p className="text-xs text-ink-soft">Draw on your egg.</p>
            <span className="text-xs text-straw-dark">{strokes.length} of {maxStrokes} lines</span>
          </div>
        )}
      </div>

      {forgeError && (
        <p className="text-xs text-rust text-center" role="alert">{forgeError}</p>
      )}

      <button
        onClick={layEgg}
        disabled={laying}
        className="w-full h-12 rounded bg-ink text-paper text-sm font-semibold cursor-pointer disabled:opacity-50 transition-colors"
      >
        {laying ? 'Laying...' : 'Lay egg'}
      </button>
    </div>
  );
}
