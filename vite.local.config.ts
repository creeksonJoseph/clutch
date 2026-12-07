// Local playground: the REAL client and the REAL server routes, no Reddit, no upload.
// Run with:  npm run dev:local   then open  http://localhost:5173/__dev
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

const ROOT = process.cwd();
const MOCK_SERVER = path.resolve(ROOT, 'local/mocks/devvit-server.ts');
const MOCK_CLIENT = path.resolve(ROOT, 'local/mocks/devvit-client.ts');
const APP = path.resolve(ROOT, 'local/app.ts');

function cookies(req: IncomingMessage): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

async function toRequest(req: IncomingMessage): Promise<Request> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(new URL(req.url ?? '/', 'http://localhost'), {
    method: req.method,
    headers: req.headers as unknown as HeadersInit,
    body: hasBody && chunks.length ? Buffer.concat(chunks) : undefined,
  });
}

async function send(res: ServerResponse, r: Response): Promise<void> {
  res.statusCode = r.status;
  r.headers.forEach((v, k) => res.setHeader(k, v));
  res.end(Buffer.from(await r.arrayBuffer()));
}

const PANEL = (state: string) => `<!doctype html><meta charset="utf-8"><title>Clutch local</title>
<style>body{font:15px system-ui;max-width:560px;margin:32px auto;padding:0 16px;color:#1e1b16;background:#f3ead8}
a{display:inline-block;margin:4px 6px 4px 0;padding:8px 12px;background:#1e1b16;color:#f3ead8;border-radius:8px;text-decoration:none}
h2{margin:22px 0 6px}code{background:#e8dcc3;padding:2px 6px;border-radius:4px}</style>
<h1>Clutch local playground</h1><p>${state}</p>
<h2>Open the game</h2><a href="/splash.html">Splash (feed view)</a><a href="/game.html">Game (expanded view)</a>
<h2>Who am I?</h2><a href="/__dev/user?name=alice">alice</a><a href="/__dev/user?name=bob">bob</a><a href="/__dev/user?name=carol">carol</a><a href="/__dev/user?name=guest">logged out</a>
<h2>Which post?</h2><a href="/__dev/post/new">New post (bound, like the daily cycle)</a><a href="/__dev/post/legacy">Legacy post (unbound, reproduces old bugs)</a>
<h2>Time and data</h2><a href="/__dev/daily">Run daily cycle (next day)</a><a href="/__dev/season">Simulate a season</a><a href="/__dev/reset">Reset all data</a>`;

function localApi(): Plugin {
  return {
    name: 'clutch-local-api',
    configureServer(server: ViteDevServer) {
      let booted = false;
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '/';
        if (url === '/') {
          res.statusCode = 302;
          res.setHeader('Location', '/__dev');
          res.end();
          return;
        }
        const isApi = /^\/(api|internal)\//.test(url);
        const isDev = url === '/__dev' || url.startsWith('/__dev/');
        if (!isApi && !isDev) return next();
        try {
          const mock = (await server.ssrLoadModule(MOCK_SERVER)) as typeof import('./local/mocks/devvit-server');
          const { app } = (await server.ssrLoadModule(APP)) as typeof import('./local/app');
          const ck = cookies(req);
          const user = ck.dev_user ?? 'alice';
          const ctxFor = (postId?: string) => ({
            userId: user === 'guest' ? undefined : `t2_${user}`,
            username: user === 'guest' ? undefined : user,
            postId,
            subredditName: 'clutch_local',
          });
          const run = <T,>(postId: string | undefined, fn: () => Promise<T>) =>
            mock.runAs(ctxFor(postId), fn) as Promise<T>;

          if (!booted) {
            booted = true;
            await run(undefined, async () =>
              app.request('/internal/triggers/on-app-install', {
                method: 'POST',
                body: JSON.stringify({ type: 'AppInstall' }),
                headers: { 'Content-Type': 'application/json' },
              })
            );
          }
          const post = ck.dev_post ?? 't3_local1';

          if (isDev) {
            const back = (cookie?: string) => {
              if (cookie) res.setHeader('Set-Cookie', cookie + '; Path=/');
              res.statusCode = 302;
              res.setHeader('Location', '/__dev');
              res.end();
            };
            const u = new URL(url, 'http://localhost');
            if (u.pathname === '/__dev/user') return back(`dev_user=${u.searchParams.get('name') ?? 'alice'}`);
            if (u.pathname === '/__dev/post/legacy') return back(`dev_post=t3_legacy_${Date.now()}`);
            if (u.pathname === '/__dev/post/new') {
              const r = await run(undefined, async () => {
                const { createPost } = (await server.ssrLoadModule(path.resolve(ROOT, 'src/server/core/post'))) as typeof import('./src/server/core/post');
                const latest = (await mock.redis.get('latest:gen')) ?? '0';
                return createPost(parseInt(latest, 10));
              });
              return back(`dev_post=${r.id}`);
            }
            if (u.pathname === '/__dev/daily') {
              await run(undefined, async () => app.request('/internal/scheduler/daily-cycle', { method: 'POST' }));
              return back();
            }
            if (u.pathname === '/__dev/season') {
              await run(undefined, async () => app.request('/internal/menu/fast-forward', { method: 'POST' }));
              return back();
            }
            if (u.pathname === '/__dev/reset') {
              mock.resetStore();
              booted = false;
              return back('dev_post=t3_local1');
            }
            const latest = (await mock.redis.get('latest:gen')) ?? '0';
            res.setHeader('Content-Type', 'text/html');
            res.end(PANEL(`Playing as <code>${user}</code> on post <code>${post}</code>. Latest generation: <code>${latest}</code>.`));
            return;
          }

          const r = await run(post, async () => app.fetch(await toRequest(req)));
          await send(res, r);
        } catch (err) {
          console.error('[local api]', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ status: 'error', message: String(err) }));
        }
      });
    },
  };
}

export default defineConfig({
  root: path.resolve(ROOT, 'src/client'),
  publicDir: false,
  plugins: [react(), tailwind(), localApi()],
  resolve: {
    alias: {
      '@devvit/web/server': MOCK_SERVER,
      '@devvit/web/client': MOCK_CLIENT,
    },
  },
  server: { port: 5173, fs: { allow: [ROOT] } },
});
