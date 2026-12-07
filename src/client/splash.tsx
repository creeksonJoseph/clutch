import './styles/tokens.css';
import './styles/app.css';
import './index.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { Clutch } from './components/Clutch';
import type { InitResponse } from '../shared/types';

export const Splash = () => {
  const [init, setInit] = useState<InitResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    api.init()
      .then((data) => {
        if (!mounted) return;
        setInit(data);
        setLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Failed to load');
        setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const buttonLabel = !init?.loggedIn
    ? 'Log in to play'
    : init.progress.forged || init.progress.judged >= 3
      ? 'See your egg'
      : 'Play';

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center gap-3 min-h-[200px] p-4">
        <h1 className="text-4xl font-display font-semibold text-center text-ink">Clutch</h1>
        <p className="text-sm text-ink-soft">Loading nest...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center gap-3 min-h-[200px] p-4">
        <h1 className="text-4xl font-display font-semibold text-center text-ink">Clutch</h1>
        <p className="text-sm text-ink-soft text-center">{error}</p>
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
      <p className="text-sm text-center text-ink-soft">A cuckoo hid a fake in the nest.</p>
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
