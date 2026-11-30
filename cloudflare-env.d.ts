declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    ABRM_CHECKOUT_MODE?: string;
    ABRM_CHECKOUT_ORIGIN?: string;
    ABRM_STRIPE_TEST_KEY?: string;
    ABRM_STRIPE_TEST_WEBHOOK_SECRET?: string;
    ABRM_TEST_SHIPPING_CENTS?: string;
    BUCKET?: R2Bucket;
  }
}
