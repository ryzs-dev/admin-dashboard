'use client';

import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  PaginationState,
  SortingState,
  RowSelectionState,
} from '@tanstack/react-table';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Plus, Search, Send, Users, X } from 'lucide-react';
import { createColumns } from './OrderTableColumns';
import { toast } from 'sonner';
import { useMessage } from '@/hooks/useMessage';
import { DatePicker } from '../utils/ui/DatePicker';
import { formatDateToYYYYMMDD } from '@/lib/utils/date';
import { useQuery, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import DeleteDialog from '../alert/DeleteDialog';
import { UUID } from 'crypto';
import { useOrders } from '@/hooks/useOrders';
import { isMarketplaceOrder, Order, OrderBrand, OrderSource } from './types';
import { ChannelOption } from './OrderOrigin';
import { cn } from '@/lib/utils';
import { setAutopilotHold } from '@/lib/api/autopilot';
import { UnmatchedReceiptsButton } from '../receipts/UnmatchedReceipts';
import { createBulkOrder, getOrderPages, getOrderSummary, OrderStatusGroup, setGroupBuy, setOrderBrand } from '@/lib/api/order';
import { BOOKABLE_COURIERS } from '../parcel-daily/couriers';
import { useParcelDailySettings } from '@/hooks/useParcelDaily';

// Ninja Van serves both countries; list it once.
const BULK_COURIERS = {
  Malaysia: BOOKABLE_COURIERS.Malaysia,
  Singapore: BOOKABLE_COURIERS.Singapore.filter(
    (c) => !BOOKABLE_COURIERS.Malaysia.some((m) => m.code === c.code)
  ),
};
import OrderFormDialog from './OrderFormDialog';
import { useProducts } from '@/hooks/useProducts';
import { OrderInput } from '@/types/order';
import { OrderType } from '../customer/types';

interface OrdersResponse {
  rows: Order[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
  };
}

type StatusTab = 'all' | OrderStatusGroup;

const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'needs_shipment', label: 'Needs shipment' },
  { value: 'awaiting_pickup', label: 'Awaiting pickup' },
  { value: 'in_transit', label: 'In transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'problem', label: 'Problem' },
];

const PAGE_SIZES = [10, 20, 50, 100];

// Customer has no fixed width so it absorbs any extra space.
const COLUMN_WIDTHS: Record<string, string> = {
  select: 'w-14',
  created_at: 'w-[158px]',
  origin: 'w-[168px]',
  items: 'w-[120px]',
  status: 'w-[148px]',
  tracking: 'w-[156px]',
  total_amount: 'w-[116px]',
  actions: 'w-16',
};

type OrderTableProps = {
  orderType?: OrderType;
  title?: string;
  description?: string;
  subNav?: React.ReactNode;
};

export function OrderTable({
  orderType = 'all',
  title = 'Orders',
  description = 'Track every order from payment to delivery.',
  subNav,
}: OrderTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { fetchOrders, deleteOrder, createOrder } = useOrders();
  const { products } = useProducts();
  const { sendTrackingInfo } = useMessage();
  const searchParams = useSearchParams();

  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [pagination, setPagination] = useState<PaginationState>(() => ({
    pageIndex: Math.max(Number(searchParams.get('page') || 1) - 1, 0),
    pageSize: PAGE_SIZES.includes(Number(searchParams.get('pageSize')))
      ? Number(searchParams.get('pageSize'))
      : 20,
  }));
  const [status, setStatus] = useState<StatusTab>(
    () => (searchParams.get('status') as StatusTab) || 'all'
  );
  const [location, setLocation] = useState(
    () => searchParams.get('location') || 'all'
  );
  const [source, setSource] = useState(() => searchParams.get('source') || 'all');
  const [brand, setBrand] = useState(() => searchParams.get('brand') || 'all');
  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });

  const [deleteTargetId, setDeleteTargetId] = useState<UUID | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [open, setOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isBulkShipping, setIsBulkShipping] = useState(false);
  const [isMarkingGroupBuy, setIsMarkingGroupBuy] = useState(false);
  const { settings: parcelDailySettings } = useParcelDailySettings();
  const [bulkCourier, setBulkCourier] = useState('spx');
  const defaultBulkCourier = parcelDailySettings?.defaults.courier;
  const defaultBulkDropoff = parcelDailySettings?.defaults.isDropoff;
  useEffect(() => {
    if (defaultBulkCourier) setBulkCourier(defaultBulkCourier);
  }, [defaultBulkCourier]);
  const [bulkDeliveryType, setBulkDeliveryType] = useState<'pickup' | 'dropoff'>(
    'pickup'
  );
  useEffect(() => {
    if (defaultBulkDropoff !== undefined) {
      setBulkDeliveryType(defaultBulkDropoff ? 'dropoff' : 'pickup');
    }
  }, [defaultBulkDropoff]);

  useEffect(() => {
    const handler = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  const isFirstFilterRun = useRef(true);
  useEffect(() => {
    if (isFirstFilterRun.current) {
      isFirstFilterRun.current = false;
      return;
    }
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [search, status, location, source, brand, dateRange, sorting]);

  useEffect(() => {
    setRowSelection({});
  }, [pagination, search, status, location, source, brand, dateRange, sorting]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('page', String(pagination.pageIndex + 1));
    params.set('pageSize', String(pagination.pageSize));
    if (status !== 'all') params.set('status', status);
    if (location !== 'all') params.set('location', location);
    if (source !== 'all') params.set('source', source);
    if (brand !== 'all') params.set('brand', brand);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pagination, status, location, source, brand, router, pathname]);

  const refreshOrders = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['orders'] }),
      queryClient.invalidateQueries({ queryKey: ['orders-summary'] }),
    ]);
  }, [queryClient]);

  const { data: summary } = useQuery({
    queryKey: ['orders-summary', orderType],
    queryFn: () => getOrderSummary(orderType),
    staleTime: 60_000,
  });

  const { data: pages = [] } = useQuery({
    queryKey: ['order-pages'],
    queryFn: getOrderPages,
    staleTime: 60 * 60_000,
  });

  const { data, isLoading, isFetching } = useQuery<OrdersResponse, Error>({
    queryKey: ['orders', orderType, pagination, sorting, status, location, source, brand, search, dateRange],
    queryFn: () =>
      fetchOrders({
        pagination,
        sorting,
        orderType,
        filters: {
          search,
          status,
          location,
          source,
          brand,
          dateFrom: dateRange.from ? new Date(dateRange.from) : undefined,
          dateTo: dateRange.to ? new Date(dateRange.to) : undefined,
        },
      }),
    keepPreviousData: true,
  } as UseQueryOptions<OrdersResponse, Error>);

  const handleCreateOrder = async (input: OrderInput) => {
    setIsCreating(true);
    try {
      const result = await createOrder(input);
      toast.success(
        result?.order?.order_number
          ? `Order ${result.order.order_number} created`
          : 'Order created successfully'
      );
      setIsCreateOpen(false);
      await refreshOrders();
      if (result?.order?.id) {
        router.push(`/orders/${result.order.id}`);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendTracking = useCallback(
    async (selectedIds: string[]) => {
      if (!selectedIds.length) {
        toast.error('No orders selected for tracking');
        return;
      }

      const payload: {
        orderTrackingId: string;
        name: string;
        phone: string;
        courier: string;
        tracking: string;
      }[] = [];

      for (const id of selectedIds) {
        const order = data?.rows.find((o) => o.id === id);
        if (!order) continue;

        const orderTrackingId = order.order_tracking?.id;
        const name = order.customers?.name || '';
        const phone = order.customers?.phone_number || '';
        const courier = order.order_tracking?.courier || '';
        const tracking = order.order_tracking?.tracking_number || '';

        const missingFields: string[] = [];
        if (!orderTrackingId) missingFields.push('order tracking ID');
        if (!phone) missingFields.push('phone');
        if (!tracking) missingFields.push('tracking');
        if (!courier) missingFields.push('courier');

        if (missingFields.length) {
          toast.error(
            `Order ${order.order_number} is missing: ${missingFields.join(', ')}`
          );
          return;
        }

        payload.push({ orderTrackingId: orderTrackingId!, name, phone, courier, tracking });
      }

      if (!payload.length) {
        toast.error('No valid tracking jobs to enqueue.');
        return;
      }

      try {
        await sendTrackingInfo(payload);
        toast.success(`${payload.length} tracking message(s) queued`);
      } catch (err) {
        console.error(err);
        toast.error('Failed to enqueue tracking jobs');
      }
    },
    [data, sendTrackingInfo]
  );

  const onDeleteOrder = async () => {
    if (!deleteTargetId) return;

    setIsDeleting(true);
    try {
      await deleteOrder(deleteTargetId);
      toast.success('Order deleted');
      await refreshOrders();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete order');
    } finally {
      setIsDeleting(false);
      setOpen(false);
      setDeleteTargetId(null);
    }
  };

  // Group buy orders are counted apart from chat sales in the Sales report.
  const changeGroupBuy = useCallback(
    async (orders: Order[], groupBuy: boolean) => {
      if (!orders.length) return;
      setIsMarkingGroupBuy(true);
      try {
        await setGroupBuy(orders.map((o) => o.id), groupBuy);
        const what = orders.length === 1 ? orders[0].order_number : `${orders.length} orders`;
        toast.success(groupBuy ? `${what} marked as group buy.` : `${what} no longer group buy.`);
        await refreshOrders();
      } catch {
        toast.error('Couldn’t change group buy. Please try again.');
      } finally {
        setIsMarkingGroupBuy(false);
      }
    },
    [refreshOrders]
  );

  // CleanMe is another shop: its orders stay out of LUNAA's figures.
  const changeBrand = useCallback(
    async (order: Order) => {
      const next: OrderBrand = order.brand === 'cleanme' ? 'lunaa' : 'cleanme';
      try {
        await setOrderBrand([order.id], next);
        toast.success(
          next === 'cleanme'
            ? `${order.order_number} is now a CleanMe order.`
            : `${order.order_number} is now a LUNAA order.`
        );
        await refreshOrders();
      } catch {
        toast.error('Couldn’t change the shop. Please try again.');
      }
    },
    [refreshOrders]
  );

  const columns = useMemo(
    () =>
      createColumns({
        onViewDetails: (orderId) => router.push(`/orders/${orderId}`),
        onDeleteOrder: (orderId) => {
          setDeleteTargetId(orderId);
          setOpen(true);
        },
        onSendTracking: (orderId) => handleSendTracking([orderId]),
        onCopy: (value, label) => {
          navigator.clipboard.writeText(value);
          toast.success(`${label} copied`);
        },
        onToggleHold: async (order) => {
          const hold = !order.autopilot_hold;
          try {
            await setAutopilotHold(order.id, hold);
            toast.success(
              hold
                ? `${order.order_number} is on hold. Autopilot will skip it.`
                : `${order.order_number} is back with Autopilot.`
            );
            await refreshOrders();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Couldn’t change the hold');
          }
        },
        onToggleGroupBuy: (order) => changeGroupBuy([order], !order.is_group_buy),
        onChangeBrand: changeBrand,
      }),
    [router, handleSendTracking, refreshOrders, changeGroupBuy, changeBrand]
  );

  const total = data?.pagination?.total ?? 0;

  const table = useReactTable({
    data: data?.rows ?? [],
    columns,
    getRowId: (row) => row.id,
    state: { pagination, sorting, rowSelection },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / pagination.pageSize)),
    getCoreRowModel: getCoreRowModel(),
  });

  const selectedRows = table.getSelectedRowModel().rows;
  const hasSelection = selectedRows.length > 0;
  // Shopee, Lazada and CleanMe orders are counted on their own and can't be a group buy.
  const groupBuyChoices = selectedRows
    .map((r) => r.original)
    .filter((o) => !isMarketplaceOrder(o) && o.brand !== 'cleanme');
  const allGroupBuy = groupBuyChoices.length > 0 && groupBuyChoices.every((o) => o.is_group_buy);

  const handleCreateBulkShipments = async () => {
    const ids = selectedRows.map((r) => r.original.id);

    if (!ids.length) {
      toast.error('Select at least one order');
      return;
    }

    setIsBulkShipping(true);
    try {
      const result = await createBulkOrder(ids, {
        isDropoff: bulkDeliveryType === 'dropoff',
        serviceProvider: bulkCourier,
      });
      table.resetRowSelection();
      await refreshOrders();

      if (result.succeeded === result.results.length) {
        toast.success(result.message);
      } else if (result.succeeded > 0) {
        toast.success(result.message);
        const failed = result.results.filter((r) => !r.success);
        const preview = failed
          .slice(0, 3)
          .map((r) => r.error ?? 'Unknown error')
          .join('; ');
        toast.warning(
          failed.length > 3 ? `${preview} (+${failed.length - 3} more)` : preview
        );
      } else {
        toast.error(result.results[0]?.error ?? 'No shipments were created');
      }
    } catch (error: unknown) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setIsBulkShipping(false);
    }
  };

  const hasFilters =
    !!searchInput || !!dateRange.from || location !== 'all' || source !== 'all' || brand !== 'all';
  const firstRow = total === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const lastRow = Math.min((pagination.pageIndex + 1) * pagination.pageSize, total);

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8">
      <OrderFormDialog
        isOpen={isCreateOpen}
        onClose={() => !isCreating && setIsCreateOpen(false)}
        onSubmit={handleCreateOrder}
        products={products ?? []}
        isSubmitting={isCreating}
        audience={orderType === 'distributor' ? 'distributor' : 'customer'}
      />

      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader title={title} description={description}>
          <UnmatchedReceiptsButton onAttached={() => refreshOrders()} />
          <Button onClick={() => setIsCreateOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            New order
          </Button>
        </PageHeader>

        {subNav}

        <Card className="gap-0 overflow-hidden py-0">
          <div className="overflow-x-auto border-b">
            <div className="flex min-w-max gap-1 px-4 pt-3">
              {STATUS_TABS.map((tab) => {
                const isActive = status === tab.value;
                const count = summary?.[tab.value];

                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setStatus(tab.value)}
                    className={cn(
                      '-mb-px flex items-center gap-2 border-b-2 px-3 pb-3 text-sm font-medium transition-colors',
                      isActive
                        ? 'border-[#662d91] text-[#662d91]'
                        : 'border-transparent text-gray-500 hover:text-gray-800'
                    )}
                  >
                    {tab.label}
                    {count !== undefined && (
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-xs tabular-nums',
                          isActive ? 'bg-[#662d91]/[0.08] text-[#662d91]' : 'bg-gray-100 text-gray-600'
                        )}
                      >
                        {count.toLocaleString()}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
            <div className="relative lg:w-96">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search order number, name, phone or email"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="h-10 pl-9"
              />
            </div>

            <DatePicker
              value={
                dateRange.from
                  ? {
                      from: new Date(dateRange.from),
                      to: dateRange.to ? new Date(dateRange.to) : undefined,
                    }
                  : undefined
              }
              onChange={(range) =>
                setDateRange({
                  from: formatDateToYYYYMMDD(range?.from),
                  to: formatDateToYYYYMMDD(range?.to ?? range?.from),
                })
              }
            />

            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger className="h-10 lg:w-[180px]">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All locations</SelectItem>
                <SelectItem value="west">West Malaysia</SelectItem>
                <SelectItem value="east">East Malaysia</SelectItem>
              </SelectContent>
            </Select>

            {orderType !== 'distributor' && (
              <Select value={brand} onValueChange={setBrand}>
                <SelectTrigger className="h-10 lg:w-[140px]" aria-label="Shop">
                  <SelectValue placeholder="Shop" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All shops</SelectItem>
                  <SelectItem value="lunaa">LUNAA</SelectItem>
                  <SelectItem value="cleanme">CleanMe</SelectItem>
                </SelectContent>
              </Select>
            )}

            <Select value={source} onValueChange={setSource}>
              <SelectTrigger className="h-10 shrink-0 lg:w-[204px]" aria-label="Channel">
                <SelectValue placeholder="Channel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All channels</SelectItem>
                <SelectItem value="whatsapp"><ChannelOption channel="whatsapp" /></SelectItem>
                <SelectItem value="messenger"><ChannelOption channel="messenger" /></SelectItem>
                <SelectItem value="instagram"><ChannelOption channel="instagram" /></SelectItem>
                <SelectItem value="shopee"><ChannelOption channel="shopee" /></SelectItem>
                <SelectItem value="lazada"><ChannelOption channel="lazada" /></SelectItem>
                <SelectItem value="website"><ChannelOption channel="website" /></SelectItem>
                <SelectItem value="group_buy">Group buy</SelectItem>
                {pages.length > 0 && (
                  <SelectGroup>
                    <SelectLabel>Page or number</SelectLabel>
                    {pages.map((page) => (
                      <SelectItem key={page.id} value={`page:${page.id}`}>
                        <ChannelOption channel={page.channel as OrderSource} label={page.name} />
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-muted-foreground"
                onClick={() => {
                  setSearchInput('');
                  setDateRange({ from: '', to: '' });
                  setLocation('all');
                  setSource('all');
                  setBrand('all');
                }}
              >
                <X className="h-4 w-4" />
                Clear filters
              </Button>
            )}

            {isFetching && !isLoading && (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground lg:ml-auto" />
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1118px] table-fixed">
              <thead className="border-b">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th
                        key={header.id}
                        className={cn(
                          'whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-muted-foreground',
                          COLUMN_WIDTHS[header.column.id],
                          header.column.id === 'select' && 'pl-6',
                          header.column.id === 'actions' && 'pr-6'
                        )}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody
                className={cn(
                  'divide-y transition-opacity',
                  isFetching && !isLoading && 'opacity-60'
                )}
              >
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      <td className="py-4 pl-6 pr-4">
                        <Skeleton className="h-4 w-4" />
                      </td>
                      {Array.from({ length: columns.length - 1 }).map((__, j) => (
                        <td key={j} className="px-4 py-4">
                          <Skeleton className="h-4 w-24" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : table.getRowModel().rows.length ? (
                  table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => router.push(`/orders/${row.original.id}`)}
                      className={cn(
                        'cursor-pointer transition-colors',
                        row.getIsSelected() ? 'bg-[#662d91]/[0.05]' : 'hover:bg-gray-50'
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td
                          key={cell.id}
                          className={cn(
                            'px-4 py-4 align-middle',
                            cell.column.id === 'select' && 'pl-6',
                            cell.column.id === 'actions' && 'pr-6'
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length} className="px-6 py-16 text-center">
                      <p className="text-sm font-medium text-gray-900">No orders found</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Try a different status, date range or search.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span>
                {isLoading
                  ? 'Loading orders…'
                  : `Showing ${firstRow.toLocaleString()}–${lastRow.toLocaleString()} of ${total.toLocaleString()}`}
              </span>
              <span className="hidden sm:inline">·</span>
              <div className="flex items-center gap-2">
                <span>Rows</span>
                <Select
                  value={String(pagination.pageSize)}
                  onValueChange={(value) =>
                    setPagination({ pageIndex: 0, pageSize: Number(value) })
                  }
                >
                  <SelectTrigger className="h-8 w-[72px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                Page {pagination.pageIndex + 1} of {table.getPageCount()}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <DeleteDialog
        open={open}
        setOpen={setOpen}
        isLoading={isDeleting}
        onConfirm={onDeleteOrder}
        title="Delete order?"
        description="The order will be removed from the list and excluded from totals and analytics."
      />

      {hasSelection && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4 md:pl-[16rem]">
          <div
            data-selection-bar
            className={cn(
              'pointer-events-auto flex max-w-full flex-wrap items-center gap-x-3 gap-y-2',
              'rounded-2xl border bg-card px-3 py-2 shadow-lg shadow-black/[0.08]',
              'animate-in fade-in slide-in-from-bottom-4 duration-200'
            )}
          >
            <div className="flex shrink-0 items-center gap-2.5 pl-1">
              <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-primary px-2 text-xs font-semibold tabular-nums text-primary-foreground">
                {selectedRows.length}
              </span>
              <span className="whitespace-nowrap text-sm font-medium">
                {selectedRows.length === 1 ? 'order selected' : 'orders selected'}
              </span>
              <button
                type="button"
                className="whitespace-nowrap text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                onClick={() => table.resetRowSelection()}
                disabled={isBulkShipping}
              >
                Clear
              </button>
            </div>

            <div className="hidden h-6 w-px bg-border sm:block" aria-hidden />

            <div className="flex flex-wrap items-center gap-2">
              <Select value={bulkCourier} onValueChange={setBulkCourier} disabled={isBulkShipping}>
                <SelectTrigger className="h-9 w-[168px] bg-background">
                  <SelectValue placeholder="Courier" />
                </SelectTrigger>
                <SelectContent>
                  {(['Malaysia', 'Singapore'] as const).map((region) => (
                    <SelectGroup key={region}>
                      <SelectLabel>{region}</SelectLabel>
                      {BULK_COURIERS[region].map((courier) => (
                        <SelectItem key={courier.code} value={courier.code}>
                          {courier.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={bulkDeliveryType}
                onValueChange={(value: 'pickup' | 'dropoff') => setBulkDeliveryType(value)}
                disabled={isBulkShipping}
              >
                <SelectTrigger className="h-9 w-[124px] bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pickup">Pick up</SelectItem>
                  <SelectItem value="dropoff">Drop-off</SelectItem>
                </SelectContent>
              </Select>
              <Button
                size="sm"
                className="h-9"
                onClick={handleCreateBulkShipments}
                disabled={isBulkShipping}
              >
                {isBulkShipping ? 'Creating…' : 'Create shipments'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-9 gap-1.5 bg-background"
                onClick={() => handleSendTracking(selectedRows.map((r) => r.original.id))}
              >
                <Send className="h-3.5 w-3.5" />
                Send tracking
              </Button>
              {groupBuyChoices.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 gap-1.5 bg-background"
                  disabled={isMarkingGroupBuy}
                  onClick={() => changeGroupBuy(groupBuyChoices, !allGroupBuy)}
                >
                  <Users className="h-3.5 w-3.5" />
                  {allGroupBuy ? 'Not group buy' : 'Mark as group buy'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
