import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

async function start(opts) {
  const server = createApp({ basePath: '/app', env: 'test', version: 'abc1234', db: null, ...opts });
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, close: () => server.close() };
}

test('healthz reports version and env under the base path', async () => {
  const app = await start();
  const res = await fetch(`${app.base}/app/healthz`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok', version: 'abc1234', env: 'test', database: 'disabled' });
  app.close();
});

test('base path without trailing slash redirects', async () => {
  const app = await start();
  const res = await fetch(`${app.base}/app`, { redirect: 'manual' });
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('location'), '/app/');
  app.close();
});

test('paths outside the base path are not served', async () => {
  const app = await start();
  assert.equal((await fetch(`${app.base}/healthz`)).status, 404);
  assert.equal((await fetch(`${app.base}/appx/`)).status, 404);
  app.close();
});

test('home page counts visits when a database is present', async () => {
  let n = 0;
  const db = { ping: async () => 'ok', countVisit: async () => ++n };
  const app = await start({ db });
  await fetch(`${app.base}/app/`);
  const html = await (await fetch(`${app.base}/app/`)).text();
  assert.match(html, /<strong>2<\/strong>/);
  app.close();
});
