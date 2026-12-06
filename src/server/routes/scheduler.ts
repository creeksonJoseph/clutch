import { Hono } from 'hono';

export const scheduler = new Hono();

scheduler.post('/daily-cycle', async (c) => {
  return c.json({ status: 'ok' }, 200);
});