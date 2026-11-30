import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Bookstore checkout', robots: { index: false } };

export default function BookstoreOrderReturn() {
  return <main id="main" className="wrap">
    <section className="page-hero">
      <h1>Bookstore checkout</h1>
      <p>This is a test checkout. The bookstore verifies the payment result before recording a paid order.</p>
      <Link href="/books" className="button">Back to books</Link>
    </section>
  </main>;
}
