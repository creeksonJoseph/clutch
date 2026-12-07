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
import { HallOfForgers, EvolutionPage } from './components/CommunityPages';

type Destination = 'nest' | 'egg' | 'hall' | 'evolution';

export const Game = () => {
  const { screen, init, judgeResult, judging, pick, error, nest, startRound, judge, loadInit, round } = useGame();
  const [destination, setDestination] = useState<Destination>('nest');
  const [revealComplete, setRevealComplete] = useState(false);
  const handleRevealComplete = useCallback(() => setRevealComplete(true), []);

  useEffect(() => { void loadInit(); }, [loadInit]);
  useEffect(() => {
    if (screen === 'judging' && init?.loggedIn && !round && !error) void startRound();
  }, [screen, init, round, error, startRound]);

  if (error) return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] gap-4 p-4">
      <p className="text-2xl font-display text-ink">The nest wobbled.</p>
      <p className="text-ink-soft">Something went wrong. Try again.</p>
      <p className="text-xs text-ink-soft max-w-xs text-center">{error}</p>
      <button onClick={() => void loadInit()} className="bg-ink text-paper h-10 rounded px-4 cursor-pointer">Try again</button>
    </div>
  );
  if (screen === 'loading') return <div className="flex items-center justify-center min-h-[100dvh] p-4"><p className="text-ink">Loading nest...</p></div>;
  if (!init) return null;
  if (!init.loggedIn) return <div className="flex flex-col items-center justify-center min-h-[100dvh] gap-3 p-4"><h1 className="text-2xl font-display font-semibold text-ink">Clutch</h1><p className="text-sm text-ink-soft text-center">Log in to play today's nest.</p></div>;

  const activeDestination = destination;
  const navigate = (next: Destination) => setDestination(next);
  const header = (
    <header className="game-topbar">
      <div className="game-brand">
        <span className="game-mark" aria-hidden="true">✦</span>
        <h1>Clutch</h1>
      </div>
      <div className="game-world-meta">
        <span className="game-generation">GEN {init.gen}</span>
        {init.archive && <span className="archive-pill">Archive</span>}
      </div>
    </header>
  );
  const dock = (
    <nav className="game-dock" aria-label="Game sections">
      {([
        ['nest', '🪺', 'Nest'],
        ['egg', '🥚', 'Your Egg'],
        ['hall', '🏆', 'Hall'],
        ['evolution', '🌿', 'Evolution'],
      ] as [Destination, string, string][]).map(([id, symbol, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => navigate(id)}
          aria-current={activeDestination === id ? 'page' : undefined}
          className={activeDestination === id ? 'game-dock-item active' : 'game-dock-item'}
        >
          <span className="game-dock-icon" aria-hidden="true">{symbol}</span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );

  let content;
  if (activeDestination === 'hall') content = <HallOfForgers />;
  else if (activeDestination === 'evolution') content = <EvolutionPage history={init.history} note={init.note} />;
  else if (activeDestination === 'egg') {
    content = init.myEgg
      ? <ResultCard init={init} />
      : <div className="flex flex-col gap-3"><h2 className="text-xl font-display font-semibold">Your egg</h2><p className="text-sm text-ink-soft">Your first forgery will appear here after you complete a brood.</p></div>;
  } else if (screen === 'forging') {
    content = <ForgeScreen clutch={init.clutch as never[]} onLaid={() => { void loadInit(); navigate('nest'); }} />;
  } else {
    const caught = judgeResult?.caught ?? false;
    content = (
      <div className="flex flex-col items-center gap-2">
        <CuckooMascot mood={judgeResult ? (caught ? 'happy' : 'thinking') : 'worried'} />
        <p className="text-xl font-display font-semibold text-ink text-center mt-2">Find the egg that doesn't belong.</p>
        <div className="brood-progress" aria-label={`Brood ${(init.progress.cycle ?? 0) + 1}, nest ${nest} of 3`}>
          <div className="brood-progress-steps">
            {Array.from({ length: 3 }, (_, index) => {
              const completedSteps = judgeResult
                ? (judgeResult.progress.cycleJudged ?? nest)
                : Math.max(0, nest - 1);
              return <span key={index} className={index < completedSteps ? 'brood-step complete' : index === nest - 1 ? 'brood-step current' : 'brood-step'} />;
            })}
          </div>
          <p>Brood {(init.progress.cycle ?? 0) + 1} <span aria-hidden="true">·</span> Nest {nest} of 3</p>
        </div>
        {round && <>
          <Nest key={round.roundId} roundId={round.roundId} eggs={round.eggs as never[]} referenceEggs={init.clutch as never[]} locked={!!judgeResult || judging} onPick={(i) => judge(i)} reveal={judgeResult ? { correctIndex: judgeResult.correctIndex, pick, caught } : null} onRevealComplete={handleRevealComplete} />
          {judgeResult && <div className="flex flex-col items-center gap-2 mt-4">
            <p className={`text-2xl font-display ${caught ? 'text-moss' : 'text-rust'} fade-in`}>{caught ? 'Caught it.' : 'Fooled. You threw out a real egg.'}</p>
            <p className="text-xs text-ink-soft">{judgeResult.forger.isBot ? `Laid by ${judgeResult.forger.name ?? 'Wild cuckoo'}` : `Laid by u/${judgeResult.forger.name ?? 'Anonymous forger'}`}</p>
            <TellHint tell={judgeResult.tell} />
            {revealComplete && <button onClick={() => { setRevealComplete(false); if (nest >= 3) void loadInit(); else void startRound(); }} className="bg-ink text-paper h-10 rounded px-4 cursor-pointer">{nest >= 3 ? 'Build your forgery' : 'Next nest'}</button>}
          </div>}
        </>}
      </div>
    );
  }

  return <div className="height-grid game-shell">{header}<main className="game-main overflow-auto py-2">{content}</main>{dock}</div>;
};

createRoot(document.getElementById('root')!).render(<StrictMode><Game /></StrictMode>);
