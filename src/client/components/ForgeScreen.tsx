import { useEffect, useState } from 'react';
import { showToast } from '@devvit/web/client';
import type { EggParams, Egg } from '../../shared/genome';
import { buildEgg } from '../../shared/genome';
import { api } from '../api';
import { EggSvg } from './EggSvg';
import { Clutch } from './Clutch';
import { RivalAvatar } from './RivalAvatar';

type ForgeScreenProps = {
  clutch: Egg[];
  onLaid: (r: { streak: number; tier: string }) => void;
};

const INITIAL_PARAMS: EggParams = {
  baseHue: 180,
  baseSat: 50,
  baseLight: 50,
  speckleDensity: 30,
  speckleSize: 5.5,
  speckleDark: 50,
  speckleSeed: 1,
  ringStrength: 50,
  scrawlCount: 2,
  scrawlLength: 0.49,
  scrawlWobble: 0.5,
};

const SLIDERS: {
  id: Exclude<keyof EggParams, 'speckleSeed'>;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { id: 'baseHue', label: 'Color', min: 0, max: 360, step: 1 },
  { id: 'baseSat', label: 'Richness', min: 0, max: 100, step: 1 },
  { id: 'baseLight', label: 'Brightness', min: 0, max: 100, step: 1 },
  { id: 'speckleDensity', label: 'Speckle count', min: 0, max: 60, step: 1 },
  { id: 'speckleSize', label: 'Speckle size', min: 1, max: 10, step: 0.1 },
  { id: 'speckleDark', label: 'Speckle darkness', min: 0, max: 100, step: 1 },
  { id: 'ringStrength', label: 'Ring strength', min: 0, max: 100, step: 1 },
  { id: 'scrawlCount', label: 'Scrawl count', min: 0, max: 4, step: 1 },
  { id: 'scrawlLength', label: 'Scrawl length', min: 0.08, max: 0.9, step: 0.01 },
  { id: 'scrawlWobble', label: 'Scrawl wobble', min: 0, max: 1, step: 0.01 },
];

const WARMTH_LABELS = ['Cold', 'Cool', 'Warm', 'Hot', 'On the nose'];

export function ForgeScreen({ clutch, onLaid }: ForgeScreenProps) {
  const [params, setParams] = useState<EggParams>(INITIAL_PARAMS);
  const [egg, setEgg] = useState<Egg>(() => buildEgg(INITIAL_PARAMS, INITIAL_PARAMS.speckleSeed));
  const [laying, setLaying] = useState(false);
  const [probing, setProbing] = useState(false);
  const [probesLeft, setProbesLeft] = useState(12);
  const [warmth, setWarmth] = useState<number | null>(null);
  const [probeHint, setProbeHint] = useState<string | null>(null);
  const [forgeError, setForgeError] = useState<string | null>(null);
  const [laidResult, setLaidResult] = useState<Awaited<ReturnType<typeof api.forge>> | null>(null);
  const [inspectionIndex, setInspectionIndex] = useState(0);
  const eggSize = 92;

  useEffect(() => {
    if (!laidResult) return;
    const inspections = laidResult.botInspections ?? [];
    if (inspectionIndex >= inspections.length) {
      const timer = window.setTimeout(() => onLaid(laidResult), 1200);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setInspectionIndex((index) => index + 1), 1200);
    return () => window.clearTimeout(timer);
  }, [laidResult, inspectionIndex, onLaid]);

  const updateTrait = (id: keyof EggParams, value: number) => {
    const next = { ...params, [id]: value };
    setParams(next);
    setEgg(buildEgg(next, next.speckleSeed));
    setWarmth(null);
    setProbeHint(null);
  };

  const checkWithHosts = async () => {
    setProbing(true);
    setForgeError(null);
    try {
      const result = await api.probe({ egg });
      setWarmth(result.warmth);
      setProbeHint(result.hint);
      setProbesLeft(result.probesLeft);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'The hosts are busy';
      setForgeError(message);
      if (message.includes('429')) setProbesLeft(0);
    } finally {
      setProbing(false);
    }
  };

  const layEgg = async () => {
    setLaying(true);
    setForgeError(null);
    try {
      const data = await api.forge({ egg });
      setLaidResult(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Forge failed';
      setForgeError(message);
      showToast(message);
    } finally {
      setLaying(false);
    }
  };

  if (laidResult) {
    const inspections = laidResult.botInspections ?? [];
    const current = inspections[inspectionIndex];
    const fooled = inspections.filter((inspection) => !inspection.caught).length;
    return (
      <div className="flex flex-col items-center gap-4 py-4">
        <h2 className="text-xl font-display font-semibold text-ink">The inspectors are here.</h2>
        <EggSvg egg={egg} size={128} shaking={!!current} label="Your egg under inspection" />
        {current ? (
          <div className="flex items-center gap-3">
            <RivalAvatar id={current.botId} size={42} />
            <div className="flex flex-col gap-1">
              <strong className="text-sm text-ink">{current.botName}</strong>
              <p className={current.caught ? 'text-sm text-rust' : 'text-sm text-moss'}>
                {current.caught ? 'Caught it.' : 'Fooled.'}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-lg font-display font-semibold text-ink">Fooled {fooled} of {inspections.length}</p>
        )}
      </div>
    );
  }

  return (
    <div className="forge-journey flex flex-col gap-2">
      <h2 className="text-lg font-display font-semibold text-ink text-center">
        Make an egg that belongs here.
      </h2>

      <section className="reference-nest" aria-label="Today's family">
        <div className="text-[10px] font-semibold tracking-wide text-straw-dark uppercase">Today's family</div>
        <div className="reference-eggs">
          <Clutch eggs={clutch} size={38} />
        </div>
      </section>

      <section className="forge-preview flex items-center justify-center" aria-label="Your egg">
        <EggSvg egg={egg} size={eggSize} label="Your forgery" />
      </section>

      <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-x-5 gap-y-1">
        {SLIDERS.map((slider) => (
          <label key={slider.id} className="min-w-0 flex flex-col gap-0.5">
            <span className="flex justify-between gap-1 text-[10px] text-ink-soft">
              <span>{slider.label}</span>
              <span className="text-ink tabular-nums">{params[slider.id]}</span>
            </span>
            <input
              aria-label={slider.label}
              type="range"
              min={slider.min}
              max={slider.max}
              step={slider.step}
              value={params[slider.id]}
              onChange={(event) => updateTrait(slider.id, Number(event.target.value))}
              className="w-full h-1.5 bg-straw rounded appearance-none cursor-pointer"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <button
          onClick={checkWithHosts}
          disabled={probing || probesLeft <= 0}
          className="self-start text-xs font-semibold text-ink disabled:opacity-40"
        >
          {probing ? 'Checking...' : `Check with the hosts (${probesLeft} left)`}
        </button>
        {warmth !== null && (
          <div className="flex flex-col gap-1" aria-live="polite">
            <div className="flex items-baseline justify-between gap-2">
              <strong className="text-sm text-ink">{WARMTH_LABELS[warmth]}</strong>
              <span className="text-[10px] text-ink-soft">Host family similarity</span>
            </div>
            <div className="grid grid-cols-5 gap-1" role="meter" aria-label="Host warmth" aria-valuemin={0} aria-valuemax={4} aria-valuenow={warmth}>
              {WARMTH_LABELS.map((label, index) => (
                <div key={label} className="text-center">
                  <div className={index <= warmth ? 'h-1.5 bg-rust' : 'h-1.5 bg-straw'} />
                  <span className="text-[9px] text-ink-soft">{label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-ink-soft">{probeHint}</p>
          </div>
        )}
      </div>

      {forgeError && <p className="text-xs text-rust" role="alert">{forgeError}</p>}

      <button
        onClick={layEgg}
        disabled={laying}
        className="self-end h-9 px-4 bg-ink text-paper text-sm font-semibold cursor-pointer disabled:opacity-50"
      >
        {laying ? 'Laying...' : 'Lay egg'}
      </button>
    </div>
  );
}
