import { UUID } from 'crypto';
import { OrderReceiptSummary } from '@/types/receipt';
import { Address, Customer } from '../customer/types';
import { OrderTracking } from '../tracking/types';

export interface Order {
  id: UUID;
  customer_id: UUID;
  order_number: string;
  addresses?: Address;
  customers?: Customer;
  order_date: string;
  status: 'unpaid' | 'paid' | 'refunded';
  total_amount: number;
  payment_method: string;
  order_items: OrderItems[];
  order_tracking?: OrderTracking;
  created_at: string;
  updated_at: string;
  shipment_description?: string;
  source?: OrderSource;
  // The Page or number it came in on; empty when staff typed the order themselves.
  page_name?: string | null;
  buyer_name?: string | null;
  agent_name?: string | null;
  autopilot_hold?: boolean;
  // Sold through an influencer's group buy: counted apart from chat sales in the reports.
  is_group_buy?: boolean;
  // Whose sale it is. CleanMe is another shop, kept out of every LUNAA figure.
  brand?: OrderBrand;
  order_receipts?: OrderReceiptSummary[];
}

export type OrderBrand = 'lunaa' | 'cleanme';

export type OrderSource = 'whatsapp' | 'messenger' | 'instagram' | 'shopee' | 'lazada' | 'website';

// Channels other than WhatsApp (the default, unlabelled) whose orders have a customer record.
export const CHAT_CHANNEL_LABELS: Partial<Record<OrderSource, string>> = {
  messenger: 'Messenger',
  instagram: 'Instagram',
  website: 'Website',
};

export const MARKETPLACE_LABELS: Partial<Record<OrderSource, string>> = {
  shopee: 'Shopee',
  lazada: 'Lazada',
};

export const isMarketplaceOrder = (order: { source?: string | null }) =>
  order.source === 'shopee' || order.source === 'lazada';

export interface OrderItems {
  id: UUID;
  order_id: string;
  product_id: string;
  quantity: number;
  products: {
    id: UUID;
    code: string;
    name: string;
    price: number;
  };
}
