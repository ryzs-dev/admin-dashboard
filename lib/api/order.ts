import { OrderType, Query } from '@/components/modules/customer/types';
import { OrderTrackingInput } from '@/components/modules/tracking/types';
import { OrderInput, UpdateLineItemsInput } from '@/types/order';
import { Order } from '@/components/modules/order/types';
import axios from 'axios';
import { format } from 'date-fns';
import { UUID } from 'crypto';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/orders`,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function getAllOrders(params?: Query) {
  const { offset } = params ?? {};

  const queryParams: Record<string, any> = {
    ...params,
    dateFrom: params?.dateFrom && format(params.dateFrom, 'yyyy-MM-dd'),
    dateTo: params?.dateTo && format(params.dateTo, 'yyyy-MM-dd'),
    limit: params?.limit ?? 10,
    offset: offset ?? 0,
  };

  const res = await api.get('/', { params: queryParams });

  return res.data as {
    total: number;
    orders: Order[];
    pagination: { limit: number; offset: number; total: number };
  };
}

export type OrderStatusGroup =
  | 'needs_shipment'
  | 'awaiting_pickup'
  | 'in_transit'
  | 'delivered'
  | 'problem';

export async function getOrderSummary(orderType?: OrderType) {
  const { data } = await api.get('/summary', {
    params: { order_type: orderType },
  });
  return data as Record<'all' | OrderStatusGroup, number>;
}

// Marks orders as group buy (sold through an influencer), or takes the mark off.
export async function setGroupBuy(ids: string[], groupBuy: boolean) {
  const { data } = await api.post('/group-buy', { ids, group_buy: groupBuy });
  return data as { success: boolean; updated: number };
}

export type OrderPage = { id: string; name: string; channel: string; brand: 'lunaa' | 'cleanme' };

// The Pages and numbers an order can come from.
export async function getOrderPages() {
  const { data } = await api.get('/pages');
  return (data.pages ?? []) as OrderPage[];
}

// Says whose sales these orders are.
export async function setOrderBrand(ids: string[], brand: 'lunaa' | 'cleanme') {
  const { data } = await api.post('/brand', { ids, brand });
  return data as { success: boolean; updated: number };
}

export async function getOrderById(id: UUID) {
  const { data } = await api.get(`/${id}`);
  return data;
}

export async function getOrderByCustomerId(customer_id: UUID) {
  const { data } = await api.get(`/customer/${customer_id}`);
  return data;
}

export async function createOrder(order: OrderInput) {
  try {
    const { data } = await api.post('/', order);
    return data as {
      success: boolean;
      message: string;
      order: { id: string; order_number?: string };
    };
  } catch (error: any) {
    console.error(error?.response?.data || error.message);
    throw new Error(
      error?.response?.data?.error || 'Failed to create order'
    );
  }
}

export type BulkShipmentResultItem = {
  order_id: string;
  success: boolean;
  error?: string;
  data?: unknown;
};

export async function createBulkOrder(
  orderIds: string[],
  options?: { isDropoff?: boolean; serviceProvider?: string }
) {
  try {
    const { data } = await api.post('/create/bulk', {
      order_ids: orderIds,
      is_dropoff: options?.isDropoff === true,
      service_provider: options?.serviceProvider,
    });

    return data as {
      success: boolean;
      message: string;
      succeeded: number;
      failed: number;
      results: BulkShipmentResultItem[];
    };
  } catch (error: any) {
    console.error(error?.response?.data || error.message);

    throw new Error(
      error?.response?.data?.error ||
        error?.response?.data?.message ||
        'Failed to create bulk shipments'
    );
  }
}

export async function updateOrder(id: UUID, order: Partial<OrderInput>) {
  const { data } = await api.patch(`/${id}`, order);
  return data;
}

export async function deleteOrder(id: UUID) {
  const { data } = await api.delete(`/${id}`);
  return data;
}

export async function bulkDeleteOrders(ids: UUID[]) {
  const { data } = await api.delete('/bulk', { data: { ids } });
  return data;
}

export async function createOrderTrackingByOrderId(
  id: UUID,
  orderTrackingData: OrderTrackingInput
) {
  const { data } = await api.post(`/${id}/tracking`, orderTrackingData);
  return data;
}

export async function getOrderTrackingByOrderId(id: UUID) {
  const { data } = await api.get(`/${id}/tracking`);
  return data;
}

export async function updateLineItems(
  order_id: UUID,
  payload: UpdateLineItemsInput
) {
  const { data } = await api.patch(`/${order_id}/line-items`, payload);
  return data;
}
