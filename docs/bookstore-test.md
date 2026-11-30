# Bookstore sandbox review

This branch adds the direct paperback catalog, coming-soon education catalog, and a Stripe sandbox checkout prototype. The existing retailer, academy and starter guide routes remain in place. There is no live checkout path. All three paperback choices use one inventory pool. Each checkout reserves one copy, and a signed completion or expiration event advances the order out of reserved state.

## Prepare a sandbox

1. Reconcile this branch against the actual Sites source and build it in a private test environment with isolated D1 data.
2. Generate the Drizzle migration and metadata with `pnpm db:generate`, review the generated files, then apply the migration before enabling checkout.
3. Seed only the test database with a disposable count using `INSERT INTO bookstore_test_inventory (id, copies) VALUES ('paperbacks', 20);`. Confirm the sellable production count separately.
4. Configure `ABRM_CHECKOUT_MODE=test`, `ABRM_CHECKOUT_ORIGIN` as the exact HTTPS sandbox origin, and `ABRM_TEST_SHIPPING_CENTS` as a sandbox-only US shipping rate in cents. Store `ABRM_STRIPE_TEST_KEY` and `ABRM_STRIPE_TEST_WEBHOOK_SECRET` as runtime secrets.
5. Register a Stripe sandbox webhook at `/api/bookstore/webhook` for `checkout.session.completed` and `checkout.session.expired`. Use the endpoint-specific signing secret.
6. Test shipping, pickup, all editions, missing personalization, declined cards, last-copy concurrency, abandoned checkout, duplicate and invalid webhooks, and reconciliation after a simulated provider timeout.

Sandbox inventory and orders live in dedicated test tables. The return page never updates the order. A reservation with an ambiguous Stripe response stays reserved until the signed expiration arrives or an operator reconciles it against Stripe. Stripe sandbox IDs and data must be used throughout.

Before a live release, complete authenticated order operations, confirmation messages and tracking, reconciliation, refunds, tax, shipping and pickup settings, and policy review. Course content, account entitlements, administration, and student progress are separate work.
