import './styles/tokens.css';
import './styles/app.css';
import './index.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';

import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useGame } from './state/useGame';
import { Nest } from './components/Nest';
import { Clutch } from './components/Clutch';
import { TellHint } from './components/TellHint';
import { ForgeScreen } from './components/ForgeScreen';
import { ResultCard } from './components/ResultCard';
import { CuckooMascot } from './components/CuckooMascot';
import { RivalAvatar } from './components/RivalAvatar';
import { HallOfForgers, EvolutionPage } from './components/CommunityPages';

type Destination = 'nest' | 'egg' | 'hall' | 'evolution';

function GameDockIcon({ name }: { name: Destination }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'nest' && <>
        <path d="M3 14c2.2 3.7 5.2 5.5 9 5.5s6.8-1.8 9-5.5" />
        <path d="M5 12c2.3-1.8 4.7-2.7 7-2.7s4.7.9 7 2.7" />
        <path d="m7 15.5-2 2M11 16l-1 3M15 16l1 3M19 15.5l2 2" />
      </>}
      {name === 'egg' && <>
        <path d="M12 3c4.3 0 7 6.3 7 11.2a7 7 0 0 1-14 0C5 9.3 7.7 3 12 3Z" />
        <circle cx="9" cy="11" r=".7" fill="currentColor" stroke="none" />
        <circle cx="14.5" cy="15" r=".7" fill="currentColor" stroke="none" />
        <circle cx="11" cy="17" r=".7" fill="currentColor" stroke="none" />
      </>}
      {name === 'hall' && <>
        <path d="M8 4h8v4a4 4 0 0 1-8 0V4Z" />
        <path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4" />
        <path d="M12 12v5M8 20h8M10 17h4" />
      </>}
      {name === 'evolution' && <>
        <path d="M12 21v-8" />
        <path d="M12 13c-5 0-8-3-8-8 5 0 8 3 8 8Z" />
        <path d="M12 16c0-5 3-8 8-8 0 5-3 8-8 8Z" />
      </>}
    </svg>
  );
}

export const Game = () => {
  const { screen, init, judgeResult, judging, pick, error, nest, startRound, judge, loadInit, round } = useGame();
  const [destination, setDestination] = useState<Destination>('nest');
  const [revealComplete, setRevealComplete] = useState(false);
  const [quickCatch, setQuickCatch] = useState(false);
  const [sessionScore, setSessionScore] = useState(0);
  const roundStartedAt = useRef(0);
  const lastRoundId = useRef<string | null>(null);
  const handleRevealComplete = useCallback(() => setRevealComplete(true), []);

  useEffect(() => { void loadInit(); }, [loadInit]);
  useEffect(() => {
    if (!round || round.roundId === lastRoundId.current) return;
    lastRoundId.current = round.roundId;
    roundStartedAt.current = Date.now();
  }, [round]);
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
        ['nest', 'Nest'],
        ['egg', 'Your Egg'],
        ['hall', 'Hall'],
        ['evolution', 'Evolution'],
      ] as [Destination, string][]).map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => navigate(id)}
          aria-current={activeDestination === id ? 'page' : undefined}
          className={activeDestination === id ? 'game-dock-item active' : 'game-dock-item'}
        >
          <span className="game-dock-icon"><GameDockIcon name={id} /></span>
          <span className="game-dock-label">{label}</span>
        </button>
      ))}
    </nav>
  );

  let content;
  if (activeDestination === 'hall') content = <HallOfForgers />;
  else if (activeDestination === 'evolution') content = <EvolutionPage history={init.history} note={init.note} generation={init.gen} currentClutch={init.clutch} previousClutch={init.previousClutch} changes={init.evolutionChanges} />;
  else if (activeDestination === 'egg') {
    content = init.myEgg
      ? <ResultCard init={init} />
      : <div className="flex flex-col gap-3"><h2 className="text-xl font-display font-semibold">Your egg</h2><p className="text-sm text-ink-soft">Your first forgery will appear here after you complete a brood.</p></div>;
  } else if (screen === 'forging') {
    content = <ForgeScreen clutch={init.clutch as never[]} onLaid={() => { setSessionScore(0); void loadInit(); navigate('nest'); }} />;
  } else {
    const caught = judgeResult?.caught ?? false;
    content = (
      <div className="nest-play-layout">
        <aside className="nest-play-info">
          <CuckooMascot mood={judgeResult ? (caught ? 'happy' : 'thinking') : 'worried'} />
          <div className="nest-play-heading">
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
          </div>
          <div className="nest-play-session">
            <span className="text-[10px] uppercase tracking-wide text-ink-soft">Session catches</span>
            <div className="flex gap-2" role="img" aria-label={`Session score ${sessionScore} of 3`}>
              {Array.from({ length: 3 }, (_, index) => (
                <span key={index} className={index < sessionScore ? 'h-2.5 w-2.5 rounded-full bg-rust' : 'h-2.5 w-2.5 rounded-full bg-straw'} />
              ))}
            </div>
          </div>
          {round?.challenge && (
            <section className="spotlight-banner" aria-label="Rival Spotlight challenge">
              <RivalAvatar id={round.challenge.rivalId} size={44} />
              <div className="flex min-w-0 flex-col gap-1 text-left">
                <span className="spotlight-eyebrow">TODAY'S DARE</span>
                <strong>{round.challenge.title}</strong>
                <p>{round.challenge.prompt}</p>
              </div>
            </section>
          )}
          <section className="nest-family" aria-label="Today's family">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-straw-dark">Today's family</span>
            <Clutch eggs={init.clutch as never[]} size={44} />
          </section>
        </aside>
        {round && (
          <div className="nest-play-board">
            <Nest key={round.roundId} roundId={round.roundId} eggs={round.eggs as never[]} referenceEggs={init.clutch as never[]} locked={!!judgeResult || judging} onPick={(i) => { const quick = Date.now() - roundStartedAt.current <= 6000; setQuickCatch(false); void judge(i).then((result) => { if (!result) return; setQuickCatch(result.caught && quick); if (result.caught) setSessionScore((score) => Math.min(3, score + 1)); }); }} reveal={judgeResult ? { correctIndex: judgeResult.correctIndex, pick, caught } : null} onRevealComplete={handleRevealComplete} />
            {judgeResult && <div className="nest-play-result flex flex-col items-center gap-2 mt-4">
              <p className={`text-2xl font-display ${caught ? 'text-moss' : 'text-rust'} fade-in`}>{caught ? 'Caught it.' : 'Fooled. You threw out a real egg.'}</p>
              {quickCatch && <p className="text-xs font-semibold text-rust">Quick catch</p>}
              <div className="flex items-center gap-2">
                {judgeResult.forger.rivalId && <RivalAvatar id={judgeResult.forger.rivalId} size={34} />}
                <p className="text-xs text-ink-soft">{judgeResult.forger.isBot ? `Laid by ${judgeResult.forger.name ?? 'Wild cuckoo'}` : `Laid by u/${judgeResult.forger.name ?? 'Anonymous forger'}`}</p>
              </div>
              {judgeResult.challengeResult && (
                <p className={judgeResult.challengeResult.success ? 'text-sm font-semibold text-moss' : 'text-sm font-semibold text-rust'}>
                  {judgeResult.challengeResult.success
                    ? `You beat ${judgeResult.challengeResult.rivalName}'s challenge!`
                    : `${judgeResult.challengeResult.rivalName} fooled you this time.`}
                </p>
              )}
              {judgeResult.forger.familiar && <p className="text-xs text-straw-dark">You've faced this rival before.</p>}
              <TellHint tell={judgeResult.tell} />
              {revealComplete && <button onClick={() => { setRevealComplete(false); if (nest >= 3) void loadInit(); else void startRound(); }} className="bg-ink text-paper h-10 rounded px-4 cursor-pointer">{nest >= 3 ? 'Build your forgery' : 'Next nest'}</button>}
            </div>}
          </div>
        )}
      </div>
    );
  }

  return <div className="height-grid game-shell">{header}{dock}<main className="game-main">{content}</main></div>;
};

createRoot(document.getElementById('root')!).render(<StrictMode><Game /></StrictMode>);
