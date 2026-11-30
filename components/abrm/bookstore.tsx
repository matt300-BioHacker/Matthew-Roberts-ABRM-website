import Link from 'next/link';
import { paperbacks, paperbackPrice, upcomingEducation } from '@/lib/bookstore';

export function DirectBookstore({ showTestCheckout }: { showTestCheckout: boolean }) {
  return <section id="direct-bookstore" className="empty-section" aria-labelledby="direct-bookstore-title">
    <h2 id="direct-bookstore-title">Buy from Matthew</h2>
    <p>{showTestCheckout ? 'Stripe test checkout. Use test details only. Test orders are never fulfilled.' :
      'Direct orders are coming soon. The retailer links above are available now.'}</p>
    <div className="stack">
      {paperbacks.map(book => <article className="panel" key={book.id}>
        <h3>{book.name}</h3>
        <p>{paperbackPrice(book.cents)}</p>
        {showTestCheckout && <form className="stack" method="post" action="/api/bookstore/checkout">
          <input type="hidden" name="product" value={book.id} />
          <label>Delivery <select name="delivery" defaultValue="shipping">
            <option value="shipping">US shipping</option>
            <option value="pickup">Local pickup</option>
          </select></label>
          {book.id === 'personalized' && <label>Dedication <input name="dedication" maxLength={120} required /></label>}
          <div><button className="button" type="submit">Open test checkout</button></div>
        </form>}
      </article>)}
    </div>
  </section>;
}

export function UpcomingEducation() {
  return <section className="empty-section" aria-labelledby="upcoming-education-title">
    <h2 id="upcoming-education-title">Coming soon</h2>
    <p>ABRM shares Matthew Roberts’ personal discoveries and educational material. ABRM is not clinically validated as a treatment.</p>
    <div className="stack">
      {upcomingEducation.map(item => <article className="panel" key={item.name}>
        <h3>{item.name}</h3><p>Proposed price {item.price}</p>
      </article>)}
    </div>
    <Link className="text-link" href="/guide">Get the free ABRM Help Guide</Link>
  </section>;
}
