import './styles/tokens.css';
import './styles/app.css';
import './index.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';

import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useGame } from './state/useGame';
import { Nest } from './components/Nest';
import { TellHint } from './components/TellHint';
import { ForgeScreen } from './components/ForgeScreen';
import { ResultCard } from './components/ResultCard';
import { CuckooMascot } from './components/CuckooMascot';

export const Game = () => {
  const { screen, init, round, judgeResult, judging, pick, error, nest, startRound, judge, loadInit } = useGame();
  const [revealComplete, setRevealComplete] = useState(false);
  const handleRevealComplete = useCallback(() => setRevealComplete(true), []);

  useEffect(() => {
    void loadInit();
  }, [loadInit]);

  useEffect(() => {
    if (screen === 'judging' && init?.loggedIn && !round && !error) {
      void startRound();
    }
  }, [screen, init, round, error, startRound]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] gap-4 p-4">
        <p className="text-2xl font-display text-ink">The nest wobbled.</p>
        <p className="text-ink-soft">Something went wrong. Try again.</p>
        <p className="text-xs text-ink-soft max-w-xs text-center">{error}</p>
        <button
          onClick={() => void loadInit()}
          className="bg-ink text-paper h-10 rounded px-4 cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  if (screen === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] p-4">
        <p className="text-ink">Loading nest...</p>
      </div>
    );
  }

  if (!init) return null;

  if (!init.loggedIn) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] gap-3 p-4">
        <h1 className="text-2xl font-display font-semibold text-ink">Clutch</h1>
        <p className="text-sm text-ink-soft text-center">Log in to play today's nest.</p>
      </div>
    );
  }

  const header = (
    <header className="flex justify-between items-center">
      <h1 className="text-xl font-display font-semibold text-ink">Clutch</h1>
      <div className="flex items-center gap-2">
        <span className="text-ink-soft">Gen {init.gen}</span>
        {init.archive && (
          <span className="text-[10px] text-straw-dark border border-straw-dark px-2 py-0.5 rounded">
            Archive
          </span>
        )}
      </div>
    </header>
  );

  if (screen === 'forging') {
    return (
      <div className="height-grid flex flex-col">
        {header}
        <main className="flex-1 overflow-auto p-4">
          <ForgeScreen clutch={init.clutch as never[]} onLaid={() => { void loadInit(); setRevealComplete(false); }} />
        </main>
      </div>
    );
  }

  if (screen === 'result') {
    return (
      <div className="height-grid flex flex-col">
        {header}
        <main className="flex-1 overflow-auto p-4">
          <ResultCard init={init} />
        </main>
      </div>
    );
  }

  const caught = judgeResult?.caught ?? false;
  return (
    <div className="height-grid flex flex-col">
      {header}
      <main className="flex-1 flex flex-col items-center justify-center p-4 overflow-auto">
        <CuckooMascot mood={judgeResult ? (caught ? 'happy' : 'thinking') : 'worried'} />
        <p className="text-xl font-display font-semibold text-ink text-center mt-2">
          Look closely. Which egg is fake?
        </p>
        <p className="text-sm text-ink-soft text-center">Nest {nest} of 3</p>
        {round ? (
          <>
            <Nest
              key={round.roundId}
              roundId={round.roundId}
              eggs={round.eggs as never[]}
              locked={!!judgeResult || judging}
              onPick={(i) => judge(i)}
              reveal={judgeResult ? { correctIndex: judgeResult.correctIndex, pick, caught } : null}
              onRevealComplete={handleRevealComplete}
            />
            {judgeResult && (
              <div className="flex flex-col items-center gap-2 mt-4">
                <p className={`text-2xl font-display ${caught ? 'text-moss' : 'text-rust'} fade-in`}>
                  {caught ? 'Caught it.' : 'Fooled. You threw out a real egg.'}
                </p>
                <p className="text-xs text-ink-soft">
                  {judgeResult.forger.isBot
                    ? `Laid by ${judgeResult.forger.name ?? 'Wild cuckoo'}`
                    : `Laid by u/${judgeResult.forger.name ?? 'Anonymous forger'}`}
                </p>
                <TellHint tell={judgeResult.tell} />
                {revealComplete && (
                  <button
                    onClick={() => {
                      setRevealComplete(false);
                      if (nest >= 3) void loadInit();
                      else void startRound();
                    }}
                    className="bg-ink text-paper h-10 rounded px-4 cursor-pointer"
                  >
                    {nest >= 3 ? 'Build your forgery' : 'Next nest'}
                  </button>
                )}
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>
);
