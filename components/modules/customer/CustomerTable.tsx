import { COUNTRY_LABELS, Customer, CustomerSortField } from './types';
import { ArrowDown, ArrowUp, ArrowUpDown, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils/currency';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { formatPhone } from '@/lib/utils/phone';

type CustomerTableProps = {
  customers: Customer[];
  search: string;
  sortBy: CustomerSortField;
  sortOrder: 'asc' | 'desc';
  onSortChange: (field: CustomerSortField) => void;
  isLoading?: boolean;
  isRefreshing?: boolean;
  pageSize: number;
};

function SortHeader({
  label,
  field,
  sortBy,
  sortOrder,
  onSortChange,
  align = 'left',
}: {
  label: string;
  field: CustomerSortField;
  sortBy: CustomerSortField;
  sortOrder: 'asc' | 'desc';
  onSortChange: (field: CustomerSortField) => void;
  align?: 'left' | 'right';
}) {
  const isActive = sortBy === field;
  const Icon = !isActive ? ArrowUpDown : sortOrder === 'asc' ? ArrowUp : ArrowDown;

  return (
    <th
      className={cn(
        'whitespace-nowrap py-3 align-middle',
        align === 'right' ? 'px-4 text-right' : 'px-5 text-left'
      )}
    >
      <button
        type="button"
        onClick={() => onSortChange(field)}
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-foreground',
          isActive ? 'text-foreground' : 'text-muted-foreground'
        )}
      >
        {align === 'right' && <Icon className={cn('h-3.5 w-3.5', !isActive && 'opacity-40')} />}
        {label}
        {align !== 'right' && <Icon className={cn('h-3.5 w-3.5', !isActive && 'opacity-40')} />}
      </button>
    </th>
  );
}

function initials(name: string) {
  const parts = name.replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
}

function formatDate(value?: string | Date) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function CustomerTable({
  customers,
  search,
  sortBy,
  sortOrder,
  onSortChange,
  isLoading,
  isRefreshing,
  pageSize,
}: CustomerTableProps) {
  const router = useRouter();
  const sortProps = { sortBy, sortOrder, onSortChange };

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[680px] table-fixed">
        <colgroup>
          <col />
          <col className="w-[110px]" />
          <col className="w-[140px]" />
          <col className="w-[130px]" />
          <col className="w-[140px]" />
        </colgroup>
        <thead className="sticky top-0 z-10 border-b bg-card shadow-[0_1px_0_var(--border)]">
          <tr>
            <SortHeader label="Customer" field="name" {...sortProps} />
            <SortHeader label="Orders" field="total_purchase_count" align="right" {...sortProps} />
            <SortHeader label="Total spent" field="total_amount_spent" align="right" {...sortProps} />
            <th className="whitespace-nowrap px-4 py-3 text-right align-middle">
              <span className="inline-flex items-center text-xs font-medium text-muted-foreground">
                Avg order
              </span>
            </th>
            <SortHeader label="Last order" field="last_order_date" align="right" {...sortProps} />
          </tr>
        </thead>
        <tbody
          className={cn(
            'divide-y transition-opacity',
            isRefreshing && 'opacity-60'
          )}
        >
          {isLoading ? (
            Array.from({ length: Math.min(pageSize, 10) }).map((_, i) => (
              <tr key={i}>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                  </div>
                </td>
                {Array.from({ length: 4 }).map((__, j) => (
                  <td key={j} className="px-4 py-4">
                    <Skeleton className="ml-auto h-4 w-16" />
                  </td>
                ))}
              </tr>
            ))
          ) : customers.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-6 py-16 text-center">
                <Users className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                <p className="text-sm font-medium text-gray-900">
                  No customers found
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {search.trim()
                    ? 'Try a different name, phone number or email.'
                    : 'Try a different filter.'}
                </p>
              </td>
            </tr>
          ) : (
            customers.map((c) => {
              const orders = c.total_purchase_count ?? 0;
              const spent = c.total_amount_spent ?? 0;

              return (
                <tr
                  key={c.id}
                  className="cursor-pointer transition-colors hover:bg-gray-50"
                  onClick={() => router.push(`/customers/${c.id}`)}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#662d91]/[0.08] text-xs font-semibold text-[#662d91]">
                        {initials(c.name || '')}
                      </div>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-medium text-gray-900">
                          <span className="truncate">
                            {c.name || 'Unnamed customer'}
                          </span>
                          {c.country && (
                            <span
                              title={COUNTRY_LABELS[c.country]}
                              className={cn(
                                'shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium leading-none',
                                c.country === 'SG'
                                  ? 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20'
                                  : 'bg-gray-100 text-gray-500'
                              )}
                            >
                              {c.country}
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatPhone(c.phone_number)}
                          {c.email ? ` · ${c.email}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right">
                    <span className="text-sm font-semibold text-gray-900">
                      {orders}
                    </span>
                    <span className="ml-1 text-xs text-muted-foreground">
                      {orders === 1 ? 'order' : 'orders'}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-medium tabular-nums text-gray-900">
                    {formatCurrency(spent)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right text-sm tabular-nums text-gray-600">
                    {orders > 0 ? formatCurrency(spent / orders) : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right text-sm text-gray-600">
                    {formatDate(c.last_order_date)}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
