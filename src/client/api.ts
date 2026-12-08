import type {
  InitResponse,
  RoundResponse,
  JudgeRequest,
  JudgeResponse,
  ForgeRequest,
  ForgeResponse,
  ResultsResponse,
  ForgeProbeRequest,
  ForgeProbeResponse,
} from '../shared/types';

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(opts?.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  init: () => request<InitResponse>('/api/init'),
  round: () => request<RoundResponse>('/api/round'),
  judge: (body: JudgeRequest) =>
    request<JudgeResponse>('/api/judge', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  forge: (body: ForgeRequest) =>
    request<ForgeResponse>('/api/forge', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  probe: (body: ForgeProbeRequest) =>
    request<ForgeProbeResponse>('/api/forge/probe', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  results: () => request<ResultsResponse>('/api/results'),
  subscribe: () =>
    request<{ status: string }>('/api/subscribe', {
      method: 'POST',
    }),
};