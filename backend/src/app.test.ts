import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './app.js';

test('GET /api/health and /api/status respond cleanly without billing', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  try {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { ok: boolean };
    assert.equal(health.ok, true);

    const statusRes = await fetch(`${baseUrl}/status`);
    assert.equal(statusRes.status, 200);

    const searchRes = await fetch(`${baseUrl}/places/search?query=cafe`);
    assert.equal(searchRes.status, 200);
    const searchBody = (await searchRes.json()) as {
      places: unknown[];
      providerStatus: { available: boolean };
    };
    assert.equal(Array.isArray(searchBody.places), true);
  } finally {
    server.close();
  }
});
