import './styles/tokens.css';
import './styles/app.css';
import './index.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';

import { navigateTo } from '@devvit/web/client';
import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  return (
    <div className="flex flex-col justify-center items-center min-h-screen gap-4">
      <h1 className="text-4xl font-display font-semibold text-center text-ink">
        Clutch
      </h1>
      <p className="text-base text-center text-ink-soft">
        A cuckoo hid a fake in the nest.
      </p>
      <button
        className="flex items-center justify-center bg-ink text-paper h-12 rounded-radius cursor-pointer transition-colors px-4 hover:bg-ink-soft"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        Play
      </button>
      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 text-[0.8em] text-ink-soft">
        <button
          className="cursor-pointer hover:text-ink transition-colors"
          onClick={() => navigateTo('https://developers.reddit.com/docs')}
        >
          Docs
        </button>
        <span className="text-ink-soft">|</span>
        <button
          className="cursor-pointer hover:text-ink transition-colors"
          onClick={() => navigateTo('https://www.reddit.com/r/Devvit')}
        >
          r/Devvit
        </button>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);