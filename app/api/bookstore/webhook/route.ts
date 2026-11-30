import { bookstoreConfig, validStripeSignature } from '@/lib/bookstore-server';

type CheckoutEvent = {
  type: string;
  livemode: boolean;
  data?: {
    object?: {
      id?: string;
      object?: string;
      client_reference_id?: string;
      metadata?: { store?: string };
      currency?: string;
      amount_total?: number;
      livemode?: boolean;
      mode?: string;
      status?: string;
      payment_status?: string;
    };
  };
};

export async function POST(request: Request) {
  const config = bookstoreConfig();
  if (!config) return new Response('Webhook is currently closed.', { status: 503 });
  const signature = request.headers.get('Stripe-Signature') ?? '';
  if (!signature || signature.length > 2048 || Number(request.headers.get('Content-Length')) > 65536) {
    return new Response('Invalid request.', { status: 400 });
  }

  const body = new Uint8Array(await request.arrayBuffer());
  if (body.length > 65536 || !await validStripeSignature(body, signature, config.webhookSecret)) {
    return new Response('Invalid signature.', { status: 400 });
  }
  let event: CheckoutEvent;
  try {
    event = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return new Response('Invalid event.', { status: 400 });
  }
  if (!event || event.livemode !== false) return new Response('Only test events are accepted.', { status: 400 });
  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.expired') {
    return new Response(null, { status: 204 });
  }

  const session = event.data?.object;
  if (session?.metadata?.store !== 'abrm-bookstore-test') return new Response(null, { status: 204 });
  const id = session.client_reference_id;
  const sessionId = session.id;
  if (!id || !sessionId?.startsWith('cs_test_') || session.object !== 'checkout.session' ||
    session.livemode !== false || session.mode !== 'payment' || session.currency !== 'usd') {
    return new Response('Invalid Checkout Session.', { status: 400 });
  }

  const status = event.type === 'checkout.session.expired' ? 'expired' : 'paid';
  if ((status === 'paid' && (session.status !== 'complete' || session.payment_status !== 'paid')) ||
    (status === 'expired' && (session.status !== 'expired' || session.payment_status !== 'unpaid'))) {
    return new Response('Unexpected session state.', { status: 400 });
  }

  const order = await config.db.prepare(`
    SELECT expected_cents, stripe_session_id FROM bookstore_test_orders WHERE id = ?
  `).bind(id).first<{ expected_cents: number; stripe_session_id: string | null }>();
  if (!order || (order.stripe_session_id !== null && order.stripe_session_id !== sessionId) ||
    (status === 'paid' && order.expected_cents !== session.amount_total)) {
    return new Response('Session does not match an order.', { status: 400 });
  }

  // Replayed deliveries cannot apply a second transition or change a terminal order.
  const result = await config.db.prepare(`
    UPDATE bookstore_test_orders
    SET status = ?, stripe_session_id = ?, updated_at = ?
    WHERE id = ? AND status = 'reserved' AND (stripe_session_id IS NULL OR stripe_session_id = ?)
  `).bind(status, sessionId, new Date().toISOString(), id, sessionId).run();
  if (result.meta.changes === 0) {
    const existing = await config.db.prepare(`
      SELECT status, stripe_session_id FROM bookstore_test_orders WHERE id = ?
    `).bind(id).first<{ status: string; stripe_session_id: string }>();
    if (existing?.status !== status || existing.stripe_session_id !== sessionId) {
      return new Response('Order requires reconciliation.', { status: 409 });
    }
  }
  return new Response(null, { status: 204 });
}
