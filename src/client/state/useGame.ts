import { useCallback, useState } from 'react';
import type {
  InitResponse,
  RoundResponse,
  JudgeResponse,
  ResultsResponse,
} from '../../shared/types';
import { api } from '../api';

export type GameScreen = 'loading' | 'judging' | 'forging' | 'result';

export function useGame() {
  const [screen, setScreen] = useState<GameScreen>('loading');
  const [init, setInit] = useState<InitResponse | null>(null);
  const [round, setRound] = useState<RoundResponse | null>(null);
  const [judgeResult, setJudgeResult] = useState<JudgeResponse | null>(null);
  const [results, setResults] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nest, setNest] = useState<number>(1);
  const [pick, setPick] = useState<number>(-1);

  const loadInit = useCallback(async () => {
    try {
      setError(null);
      const data = await api.init();
      setInit(data);
      if (data.progress.judged >= 3 && data.progress.forged) {
        setScreen('result');
      } else if (data.progress.judged >= 3) {
        setScreen('forging');
      } else {
        setScreen('judging');
        setNest(data.progress.nextNest ?? 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, []);

  const startRound = useCallback(async () => {
    if (!init) return;
    try {
      setError(null);
      const data = await api.round();
      setRound(data);
      setJudgeResult(null);
      setPick(-1);
      setNest(data.nest);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start round';
      // The server says all nests are done: our progress was stale, so resync instead of erroring.
      if (message.includes('All three nests')) {
        await loadInit();
        return;
      }
      setError(message);
    }
  }, [init, loadInit]);

  const judge = useCallback(
    async (index: number) => {
      if (!round || !init) return;
      try {
        setError(null);
        setPick(index);
        const data = await api.judge({ roundId: round.roundId, pick: index });
        setJudgeResult(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Judge failed');
      }
    },
    [round, init]
  );

  const forge = useCallback(
    async (egg: unknown) => {
      if (!init) return;
      try {
        setError(null);
        const data = await api.forge({ egg });
        setScreen('result');
        return data;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Forge failed');
      }
    },
    [init]
  );

  const refreshResults = useCallback(async () => {
    try {
      const data = await api.results();
      setResults(data);
    } catch {
      // ignore
    }
  }, []);

  return {
    screen,
    setScreen,
    init,
    setInit,
    round,
    setRound,
    judgeResult,
    setJudgeResult,
    pick,
    results,
    error,
    setError,
    nest,
    setNest,
    loadInit,
    startRound,
    judge,
    forge,
    refreshResults,
  };
}