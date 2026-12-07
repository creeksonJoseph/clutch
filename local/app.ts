// The same Hono wiring as src/server/index.ts, minus the Devvit `serve(...)` call.
import { Hono } from 'hono';
import { api } from '../src/server/routes/api';
import { forms } from '../src/server/routes/forms';
import { menu } from '../src/server/routes/menu';
import { triggers } from '../src/server/routes/triggers';
import { scheduler } from '../src/server/routes/scheduler';

export const app = new Hono();
const internal = new Hono();
internal.route('/menu', menu);
internal.route('/form', forms);
internal.route('/triggers', triggers);
internal.route('/scheduler', scheduler);
app.route('/api', api);
app.route('/internal', internal);
