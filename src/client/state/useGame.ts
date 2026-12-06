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
      setNest(data.nest);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start round');
    }
  }, [init]);

  const judge = useCallback(
    async (pick: number) => {
      if (!round || !init) return;
      try {
        setError(null);
        const data = await api.judge({ roundId: round.roundId, pick });
        setJudgeResult(data);
        const nextJudged = init.progress.judged + 1;
        if (nextJudged >= 3) {
          setScreen('forging');
        }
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