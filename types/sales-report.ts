export type SalesReportRow = {
  ad_spend: number;
  messages: number;
  // Comments people left on the ads that day.
  ad_comments: number;
  wa_orders: number;
  wa_new: number;
  wa_repeat: number;
  wa_sales: number;
  distributor_orders: number;
  distributor_sales: number;
  // Orders an influencer brought in: in total orders and sales, not in the chat figures or ROAS.
  group_buy_orders: number;
  group_buy_sales: number;
  shopee_orders: number;
  lazada_orders: number;
  // Paid orders from lunaawomencare.com: in total orders and sales, not in the chat figures.
  website_orders: number;
  website_sales: number;
  mp_new: number;
  mp_repeat: number;
  mp_sales: number;
  orders: number;
  sales: number;
  // CleanMe, another shop: in none of the figures above.
  cleanme_orders: number;
  cleanme_sales: number;
  marketplace_orders: number;
  cost_per_message: number | null;
  repeat_pct: number | null;
  mp_repeat_pct: number | null;
  cost_per_conversion: number | null;
  conversion_rate: number | null;
  roas: number | null;
  aov: number | null;
};

// Costs staff enter themselves for the month; null means not entered. Meta ad spend comes from Meta.
export type SalesCosts = {
  shopee_ads: number | null;
  lazada_ads: number | null;
  tiktok_ads: number | null;
  group_buy: number | null;
};

export type SalesReport = {
  month: string;
  from: string;
  to: string;
  ad_account: { id: string; name: string | null; currency: string | null } | null;
  target: number | null;
  costs: SalesCosts;
  // Meta ad spend plus the costs entered.
  total_spend: number;
  to_pick_up: number | null;
  days_left: number;
  sales_per_day_needed: number | null;
  totals: SalesReportRow;
  days: (SalesReportRow & { date: string })[];
};
