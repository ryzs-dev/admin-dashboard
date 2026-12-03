// Spend and order-count groups on the Customers page. [min, max)
// Same edges as the database function get_customer_spending.
export type Range = { min: number; max: number | null };

export const SPEND_RANGES: Range[] = [
  { min: 0, max: 200 },
  { min: 200, max: 400 },
  { min: 400, max: 600 },
  { min: 600, max: 1000 },
  { min: 1000, max: 1500 },
  { min: 1500, max: 2000 },
  { min: 2000, max: null },
];

export const ORDER_RANGES: Range[] = [
  { min: 1, max: 2 },
  { min: 2, max: 3 },
  { min: 3, max: 4 },
  { min: 4, max: 5 },
  { min: 5, max: 6 },
  { min: 6, max: 10 },
  { min: 10, max: null },
];

export const rm = (n: number) => `RM ${Math.round(n).toLocaleString('en-MY')}`;

export const spendLabel = (r: Range) =>
  r.max == null ? `${rm(r.min)}+` : r.min === 0 ? `Under ${rm(r.max)}` : `${rm(r.min)} – ${rm(r.max)}`;

export const ordersLabel = (r: Range) =>
  r.max == null
    ? `${r.min}+ orders`
    : r.max - r.min === 1
      ? `${r.min} ${r.min === 1 ? 'order' : 'orders'}`
      : `${r.min}–${r.max - 1} orders`;
