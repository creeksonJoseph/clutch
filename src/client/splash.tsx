import './styles/tokens.css';
import './styles/app.css';
import './index.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { Clutch } from './components/Clutch';
import type { InitResponse } from '../shared/types';

function GhostNest() {
  return (
    <svg viewBox="0 0 240 104" width="240" height="104" role="img" aria-label="Nest loading" className="animate-ghost">
      {[0, 1, 2, 3, 4].map((index) => {
        const x = 24 + index * 48;
        const y = index === 1 || index === 3 ? 25 : 34;
        return (
          <path
            key={index}
            d={`M${x} ${y + 24} C${x - 13} ${y + 3} ${x - 10} ${y - 15} ${x} ${y - 17} C${x + 10} ${y - 15} ${x + 13} ${y + 3} ${x} ${y + 24} Z`}
            fill="none"
            stroke="var(--straw-dark)"
            strokeWidth="2"
          />
        );
      })}
      <path d="M18 78 Q120 112 222 78" fill="none" stroke="var(--straw)" strokeWidth="5" strokeLinecap="round" />
      <path d="M30 84 Q120 112 210 84" fill="none" stroke="var(--straw)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export const Splash = () => {
  const [init, setInit] = useState<InitResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setInit(await api.init());
    } catch {
      setError('The nest wobbled.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void api.init()
      .then((data) => {
        if (mounted) setInit(data);
      })
      .catch(() => {
        if (mounted) setError('The nest wobbled.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const cycleJudged = init?.progress.cycleJudged ?? init?.progress.judged ?? 0;
  const buttonLabel = !init?.loggedIn
    ? 'Log in to play'
    : cycleJudged >= 3
      ? 'Forge your egg'
      : init.progress.forged
        ? 'Continue playing'
        : 'Play';

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center gap-3 min-h-[200px] p-4">
        <h1 className="text-[28px] font-display font-semibold text-center text-ink">Clutch</h1>
        <GhostNest />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center gap-3 min-h-[200px] p-4">
        <h1 className="text-[28px] font-display font-semibold text-center text-ink">Clutch</h1>
        <p className="text-[22px] font-display text-ink">{error}</p>
        <p className="text-sm text-ink-soft text-center">Something went wrong. Try again.</p>
        <button
          onClick={() => void loadInit()}
          className="flex items-center justify-center bg-ink text-paper h-12 min-w-28 rounded-radius cursor-pointer px-4"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!init) return null;

  return (
    <div className="flex flex-col justify-center items-center gap-4 p-4 min-h-[200px]">
      <div className="flex items-center gap-2">
        <Clutch eggs={init.clutch as never[]} size={32} wobble />
      </div>
      <h1 className="text-4xl font-display font-semibold text-center text-ink">Clutch</h1>
      <p className="text-sm text-center text-ink-soft">
        {cycleJudged >= 3
          ? "Your next forgery is ready. Study the hosts and fool the flock."
          : init.progress.forged
            ? "Your egg is out in the wild. There's another nest to investigate."
            : "Find the egg that doesn't belong."}
      </p>
      <div className="text-[10px] text-straw-dark border border-straw-dark px-2 py-0.5 rounded">
        Generation {init.gen}
      </div>
      <button
        disabled={!init.loggedIn}
        className="flex items-center justify-center bg-ink text-paper h-12 rounded-radius cursor-pointer disabled:opacity-40 px-4 transition-colors"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        {buttonLabel}
      </button>
      {!init.loggedIn && (
        <p className="text-[11px] text-ink-soft text-center">Log in to play today's nest.</p>
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
