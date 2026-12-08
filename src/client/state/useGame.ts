import { useCallback, useRef, useState } from 'react';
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
  const [judging, setJudging] = useState(false);

  const initInFlightRef = useRef(false);
  const roundInFlightRef = useRef(false);
  const judgingRef = useRef(false);

  const loadInit = useCallback(async () => {
    if (initInFlightRef.current) return;
    initInFlightRef.current = true;
    try {
      setError(null);
      const data = await api.init();
      setInit(data);
      setRound(null);
      setJudgeResult(null);
      setPick(-1);
      const cycleJudged = data.progress.cycleJudged ?? data.progress.judged;
      if (cycleJudged >= 3) {
        setScreen('forging');
      } else {
        setScreen('judging');
        setNest(data.progress.nextNest ?? 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      initInFlightRef.current = false;
    }
  }, []);

  const startRound = useCallback(async () => {
    if (!init || !init.loggedIn || roundInFlightRef.current) return;
    roundInFlightRef.current = true;
    try {
      setError(null);
      const data = await api.round();
      setRound(data);
      setJudgeResult(null);
      setPick(-1);
      setNest(data.nest);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start round';
      // The player may have completed a brood in another tab. Resync into the forge step.
      if (message.includes('Lay your egg to start the next brood')) {
        roundInFlightRef.current = false;
        await loadInit();
        return;
      }
      setError(message);
    } finally {
      roundInFlightRef.current = false;
    }
  }, [init, loadInit]);

  const judge = useCallback(
    async (index: number) => {
      if (!round || !init || judgingRef.current || judgeResult) return;
      judgingRef.current = true;
      setJudging(true);
      try {
        setError(null);
        setPick(index);
        const data = await api.judge({ roundId: round.roundId, pick: index });
        setJudgeResult(data);
        return data;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Judge failed';
        if (message.includes('Already answered')) {
          judgingRef.current = false;
          setJudging(false);
          await loadInit();
          return;
        }
        setError(message);
      } finally {
        judgingRef.current = false;
        setJudging(false);
      }
    },
    [round, init, judgeResult, loadInit]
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
    judging,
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