import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const subscribers=sqliteTable('subscribers',{email:text('email').primaryKey(),source:text('source').notNull(),consent:integer('consent').notNull(),createdAt:text('created_at').notNull()});
export const inquiries=sqliteTable('inquiries',{id:text('id').primaryKey(),name:text('name').notNull(),email:text('email').notNull(),service:text('service').notNull(),note:text('note').notNull(),consent:integer('consent').notNull(),createdAt:text('created_at').notNull()});

export const bookstoreTestInventory = sqliteTable('bookstore_test_inventory', {
  id: text('id').primaryKey(),
  copies: integer('copies').notNull(),
});

export const bookstoreTestOrders = sqliteTable('bookstore_test_orders', {
  id: text('id').primaryKey(),
  product: text('product').notNull(),
  delivery: text('delivery').notNull(),
  dedication: text('dedication'),
  expectedCents: integer('expected_cents').notNull(),
  status: text('status').notNull(),
  expiresAt: integer('expires_at').notNull(),
  stripeSessionId: text('stripe_session_id').unique(),
  updatedAt: text('updated_at'),
});
