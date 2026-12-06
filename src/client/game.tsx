import './styles/tokens.css';
import './styles/app.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';

import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { useGame } from './state/useGame';
import { Nest } from './components/Nest';
import { TellHint } from './components/TellHint';
import { api } from './api';

export const Game = () => {
  const { screen, init, round, judgeResult, error, nest, startRound, judge, loadInit } = useGame();

  useEffect(() => {
    void loadInit();
  }, [loadInit]);
  if (screen === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-ink">Loading nest...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-2xl font-display text-ink">The nest wobbled.</p>
        <p className="text-ink-soft">Something went wrong. Try again.</p>
        <button
          onClick={loadInit}
          className="bg-ink text-paper h-10 rounded px-4 cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!init) return null;

  if (screen === 'forging') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-2xl font-display text-ink">Forge coming next</p>
        <button
          onClick={() => api.init().then(() => loadInit())}
          className="bg-ink text-paper h-10 rounded px-4 cursor-pointer"
        >
          Continue
        </button>
      </div>
    );
  }

  if (screen === 'result') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-2xl font-display text-ink">Result card coming next</p>
        <button
          onClick={() => api.init().then(() => loadInit())}
          className="bg-ink text-paper h-10 rounded px-4 cursor-pointer"
        >
          Continue
        </button>
      </div>
    );
  }

  // judging screen
  return (
    <div className="flex flex-col gap-4 min-h-screen p-4">
      <header className="flex justify-between items-center">
        <h1 className="text-xl font-display font-semibold text-ink">Clutch</h1>
        <span className="text-ink-soft">Gen {init.gen}</span>
      </header>
      <p className="text-2xl font-display font-semibold text-ink text-center">
        One of these is a cuckoo's fake. Tap it.
      </p>
      <p className="text-sm text-ink-soft text-center">Nest {nest} of 3</p>
      {round ? (
        <>
          <Nest
            roundId={round.roundId}
            eggs={round.eggs as never[]}
            locked={!!judgeResult}
            onPick={(i) => judge(i)}
            reveal={judgeResult ? { correctIndex: judgeResult.correctIndex, pick: -1 } : null}
          />
          {judgeResult && (
            <div className="flex flex-col items-center gap-2">
              <p className={`text-2xl font-display ${judgeResult.caught ? 'text-moss' : 'text-rust'}`}>
                {judgeResult.caught ? 'Caught it.' : 'Fooled. You threw out a real egg.'}
              </p>
              <TellHint tell={judgeResult.tell} />
              <button
              onClick={() => {
                void startRound();
              }}
                className="bg-ink text-paper h-10 rounded px-4 cursor-pointer"
              >
                {nest >= 3 ? 'Build your forgery' : 'Next nest'}
              </button>
            </div>
          )}
          {!judgeResult && (
            <button
              onClick={() => void startRound()}
              className="bg-ink text-paper h-10 rounded px-4 cursor-pointer"
            >
              Start Nest {nest}
            </button>
          )}
        </>
      ) : null}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>
);