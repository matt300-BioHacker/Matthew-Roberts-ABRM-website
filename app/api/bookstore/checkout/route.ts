import { paperbacks } from '@/lib/bookstore';
import { bookstoreConfig } from '@/lib/bookstore-server';

export async function POST(request: Request) {
  const config = bookstoreConfig();
  if (!config) return new Response('Checkout is currently closed.', { status: 503 });
  if (request.headers.get('origin') !== config.origin || new URL(request.url).origin !== config.origin) {
    return new Response('Request not allowed.', { status: 403 });
  }
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
    return new Response('Unsupported form.', { status: 415 });
  }

  const body = await request.text();
  if (body.length > 2048) return new Response('Form is too large.', { status: 413 });
  const form = new URLSearchParams(body);
  const product = paperbacks.find(book => book.id === form.get('product'));
  const delivery = form.get('delivery');
  const dedication = form.get('dedication')?.trim() ?? '';
  if (!product || (delivery !== 'pickup' && delivery !== 'shipping') || dedication.length > 120 ||
    (product.id === 'personalized' ? !dedication : Boolean(dedication))) {
    return new Response('Choose a paperback and delivery method. Add a short dedication for a personalized copy.', { status: 400 });
  }

  const orderId = crypto.randomUUID();
  const shipping = delivery === 'shipping' ? config.shippingCents : 0;
  const total = product.cents + shipping;
  const expiresAt = Math.floor(Date.now() / 1000) + 35 * 60;
  const reservation = await config.db.prepare(`
    INSERT INTO bookstore_test_orders (id, product, delivery, dedication, expected_cents, status, expires_at)
    SELECT ?, ?, ?, ?, ?, 'reserved', ?
    FROM bookstore_test_inventory
    WHERE id = 'paperbacks' AND copies > (
      SELECT COUNT(*) FROM bookstore_test_orders WHERE status IN ('reserved', 'paid')
    )
  `).bind(orderId, product.id, delivery, dedication || null, total, expiresAt).run();
  if (reservation.meta.changes !== 1) {
    return new Response('No test copies are available.', { status: 409 });
  }

  const params = new URLSearchParams({
    mode: 'payment',
    'payment_method_types[0]': 'card',
    expires_at: String(expiresAt),
    client_reference_id: orderId,
    'metadata[store]': 'abrm-bookstore-test',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(product.cents),
    'line_items[0][price_data][product_data][name]': product.name,
    success_url: config.origin + '/books/order-return',
    cancel_url: config.origin + '/books#direct-bookstore',
  });
  if (delivery === 'shipping') {
    params.set('shipping_address_collection[allowed_countries][0]', 'US');
    params.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
    params.set('shipping_options[0][shipping_rate_data][display_name]', 'US shipping (test)');
    params.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'usd');
    params.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(shipping));
  }

  let session: { id?: string; url?: string; livemode?: boolean };
  try {
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + config.key,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Idempotency-Key': orderId,
      },
      body: params,
    });
    if (!response.ok) {
      if ([400, 401, 403, 404].includes(response.status)) {
        await config.db.prepare(`
          UPDATE bookstore_test_orders SET status = 'failed'
          WHERE id = ? AND status = 'reserved' AND stripe_session_id IS NULL
        `).bind(orderId).run();
      }
      return new Response('Test checkout could not be opened.', { status: 502 });
    }
    session = await response.json();
  } catch {
    // Keep the reservation when the provider may have created a session.
    // Reconcile against Stripe before restoring its copy to the available pool.
    return new Response('Test checkout could not be opened.', { status: 502 });
  }

  if (session.livemode !== false || !session.id?.startsWith('cs_test_') || !session.url ||
    new URL(session.url).origin !== 'https://checkout.stripe.com') {
    return new Response('Unexpected checkout session.', { status: 502 });
  }
  await config.db.prepare(`
    UPDATE bookstore_test_orders SET stripe_session_id = ?
    WHERE id = ? AND (stripe_session_id IS NULL OR stripe_session_id = ?)
  `).bind(session.id, orderId, session.id).run();
  return Response.redirect(session.url, 303);
}
