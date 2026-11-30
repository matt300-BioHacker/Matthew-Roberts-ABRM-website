import { env } from 'cloudflare:workers';

export function bookstoreConfig() {
  const key = env.ABRM_STRIPE_TEST_KEY;
  const webhookSecret = env.ABRM_STRIPE_TEST_WEBHOOK_SECRET;
  const origin = env.ABRM_CHECKOUT_ORIGIN;
  const shippingCents = Number(env.ABRM_TEST_SHIPPING_CENTS);
  if (
    env.ABRM_CHECKOUT_MODE !== 'test' ||
    !key || !/^(sk|rk)_test_[A-Za-z0-9]+$/.test(key) ||
    !webhookSecret?.startsWith('whsec_') ||
    !origin || !/^https:\/\/[^/?#@]+$/.test(origin) ||
    !Number.isSafeInteger(shippingCents) || shippingCents < 0 || shippingCents > 10000 ||
    !env.DB
  ) return null;
  return { key, webhookSecret, origin, shippingCents, db: env.DB };
}

const encoder = new TextEncoder();

export async function validStripeSignature(body: Uint8Array, header: string, secret: string) {
  const fields = header.split(',').map(field => field.trim());
  const timestamps = fields.filter(field => /^t=\d+$/.test(field));
  if (timestamps.length !== 1) return false;
  const timestamp = timestamps[0].slice(2);
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const signatures = fields.filter(field => /^v1=[0-9a-f]{64}$/i.test(field));
  if (signatures.length === 0) return false;
  const prefix = encoder.encode(timestamp + '.');
  const payload = new Uint8Array(prefix.length + body.length);
  payload.set(prefix);
  payload.set(body, prefix.length);
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'],
  );
  for (const field of signatures) {
    const signature = Uint8Array.from(field.slice(3).match(/../g)!, hex => parseInt(hex, 16));
    if (await crypto.subtle.verify('HMAC', key, signature, payload)) return true;
  }
  return false;
}
