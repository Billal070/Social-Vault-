import crypto from 'node:crypto';

/**
 * Server-to-server dispatch to the Admin fulfillment fast path.
 * The HMAC secret never leaves the Buyer server environment.
 */

export function signInternalRequest(input: {
  timestamp: string;
  nonce: string;
  rawBody: string;
  secret: string;
}): string {
  return crypto
    .createHmac('sha256', input.secret)
    .update(`${input.timestamp}.${input.nonce}.${input.rawBody}`, 'utf8')
    .digest('hex');
}

export interface DispatchResult {
  dispatched: boolean;
  status?: number;
  message?: string;
}

export async function dispatchOrderFulfillment(input: {
  adminUrl: string;
  secret: string;
  orderId: string;
  fetchImpl?: typeof fetch;
  nowMs?: number;
}): Promise<DispatchResult> {
  const rawBody = JSON.stringify({ orderId: input.orderId });
  const timestamp = String(Math.floor((input.nowMs ?? Date.now()) / 1000));
  const nonce = crypto.randomUUID();
  const signature = signInternalRequest({
    timestamp,
    nonce,
    rawBody,
    secret: input.secret,
  });

  const fetchImpl = input.fetchImpl ?? fetch;

  try {
    const response = await fetchImpl(
      `${input.adminUrl.replace(/\/+$/, '')}/api/internal/fulfill-order`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-sv-timestamp': timestamp,
          'x-sv-nonce': nonce,
          'x-sv-signature': signature,
        },
        body: rawBody,
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      }
    );

    const json = (await response.json().catch(() => ({}))) as { message?: string };
    return {
      dispatched: response.ok,
      status: response.status,
      message: json.message,
    };
  } catch (error) {
    return {
      dispatched: false,
      message:
        error instanceof Error ? error.message : 'Admin fulfillment dispatch failed.',
    };
  }
}
