import { UUID } from 'crypto';

export interface Customer {
  id: UUID;
  name: string;
  email: string;
  fb_name?: string;
  phone_number: string;
  created_at: string;
  updated_at: string;
  total_amount_spent: number;
  total_purchase_count: number;
  has_recent_purchase: boolean;
  last_order_date?: string | Date;
  repeat_customer: 'returning' | 'new';
  country?: CountryCode;
  // Orders from CleanMe, another shop: not in the two totals above.
  cleanme_orders?: number;
}

export type CustomerTypeFilter = 'all' | 'returning' | 'new';

export type CountryCode = 'MY' | 'SG';

export type CountryFilter = 'all' | CountryCode;

export const COUNTRY_LABELS: Record<CountryCode, string> = {
  MY: 'Malaysia',
  SG: 'Singapore',
};

export type CustomerSortField =
  | 'name'
  | 'created_at'
  | 'total_amount_spent'
  | 'total_purchase_count'
  | 'last_order_date';

export interface Query {
  type?: CustomerTypeFilter;
  country?: CountryCode;
  page?: number;
  limit?: number;
  offset?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filter?: FilterType;
  dateFrom?: Date;
  dateTo?: Date;
  tracking?: string;
  location?: string;
  status?: string | null;
  source?: string;
  brand?: string;
  order_type?: OrderType;
  minSpent?: number;
  maxSpent?: number;
  minOrders?: number;
  maxOrders?: number;
}

export type OrderType = 'all' | 'customer' | 'distributor';

export type FilterType = 'all' | 'today' | 'week' | 'month';

export interface Address {
  id: UUID;
  full_address: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
}
