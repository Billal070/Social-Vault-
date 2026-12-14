import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  dispatchOrderFulfillment,
  signInternalRequest,
} from './fulfillment-dispatch.ts';

const SECRET = 'test-secret-that-is-never-a-real-key';

test('signInternalRequest signs timestamp.nonce.rawBody with HMAC-SHA256', () => {
  const input = {
    timestamp: '1760000000',
    nonce: '11111111-1111-4111-8111-111111111111',
    rawBody: '{"orderId":"22222222-2222-4222-8222-222222222222"}',
    secret: SECRET,
  };
  const expected = crypto
    .createHmac('sha256', SECRET)
    .update(`${input.timestamp}.${input.nonce}.${input.rawBody}`)
    .digest('hex');
  assert.equal(signInternalRequest(input), expected);
});

test('dispatchOrderFulfillment calls the Admin fast path with signed headers', async () => {
  const orderId = '22222222-2222-4222-8222-222222222222';
  const captured: { url?: string; init?: RequestInit } = {};
  const fetchImpl = (async (url: string, init: RequestInit) => {
    captured.url = url;
    captured.init = init;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as unknown as typeof fetch;

  const result = await dispatchOrderFulfillment({
    adminUrl: 'https://admin.example.test/',
    secret: SECRET,
    orderId,
    fetchImpl,
    nowMs: 1_760_000_000_000,
  });

  assert.equal(result.dispatched, true);
  assert.equal(captured.url, 'https://admin.example.test/api/internal/fulfill-order');
  const headers = captured.init?.headers as Record<string, string>;
  assert.equal(captured.init?.method, 'POST');
  assert.equal(captured.init?.body, JSON.stringify({ orderId }));
  assert.equal(headers['x-sv-timestamp'], '1760000000');
  assert.match(headers['x-sv-nonce'], /^[0-9a-f-]{36}$/i);
  assert.equal(
    headers['x-sv-signature'],
    signInternalRequest({
      timestamp: headers['x-sv-timestamp'],
      nonce: headers['x-sv-nonce'],
      rawBody: String(captured.init?.body),
      secret: SECRET,
    })
  );
});

test('a dispatch failure is reported but never throws or leaks the secret', async () => {
  const fetchImpl = (async () => {
    throw new Error('connection reset');
  }) as unknown as typeof fetch;

  const result = await dispatchOrderFulfillment({
    adminUrl: 'https://admin.example.test',
    secret: SECRET,
    orderId: '22222222-2222-4222-8222-222222222222',
    fetchImpl,
  });

  assert.equal(result.dispatched, false);
  assert.ok(!JSON.stringify(result).includes(SECRET));
});
