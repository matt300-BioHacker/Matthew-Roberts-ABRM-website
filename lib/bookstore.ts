export const paperbacks = [
  { id: 'paperback', name: 'Chronic Pain Help Guide paperback', cents: 2199 },
  { id: 'signed', name: 'Signed paperback', cents: 2500 },
  { id: 'personalized', name: 'Personalized signed paperback', cents: 3000 },
] as const;

export const upcomingEducation = [
  { name: 'ABRM Picture Guidebook', price: '$24.99' },
  { name: 'ABRM Foundations Online Course', price: '$79.99' },
  { name: 'Complete educational bundle', price: '$109.99' },
];

export function paperbackPrice(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}
