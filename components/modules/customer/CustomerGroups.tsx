'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getCustomerSpending } from '@/lib/api/customer';
import { cn } from '@/lib/utils';
import { ordersLabel, rm, spendLabel } from './spending';

// How customers spread by total spent or by number of orders. Clicking a
// group filters the customer table below.
export default function CustomerGroups({
  spendMin,
  ordersMin,
  onSpendChange,
  onOrdersChange,
}: {
  spendMin: number | null;
  ordersMin: number | null;
  onSpendChange: (min: number | null) => void;
  onOrdersChange: (min: number | null) => void;
}) {
  const [groupBy, setGroupBy] = useState<'spend' | 'orders'>('spend');
  const { data: summary } = useSWR('customer-spending-all', () => getCustomerSpending('all'), {
    revalidateOnFocus: false,
  });

  const bands = (groupBy === 'spend' ? summary?.bands : summary?.order_bands) ?? [];
  const label = groupBy === 'spend' ? spendLabel : ordersLabel;
  const selected = groupBy === 'spend' ? spendMin : ordersMin;
  const select = groupBy === 'spend' ? onSpendChange : onOrdersChange;
  const most = Math.max(1, ...bands.map((b) => b.customers));
  const totalSpent = summary?.spent || 1;

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={groupBy} onValueChange={(value) => setGroupBy(value as 'spend' | 'orders')}>
          <TabsList>
            <TabsTrigger value="spend">By spend</TabsTrigger>
            <TabsTrigger value="orders">By orders</TabsTrigger>
          </TabsList>
        </Tabs>
        {summary && (
          <p className="text-sm text-muted-foreground tabular-nums">
            Typical {summary.median != null ? rm(summary.median) : '—'}
            <span className="mx-2 text-muted-foreground/40">·</span>
            Top 10% {summary.top10 != null ? `${rm(summary.top10)}+` : '—'}
            <span className="mx-2 text-muted-foreground/40">·</span>
            Top 1% {summary.top1 != null ? `${rm(summary.top1)}+` : '—'}
          </p>
        )}
      </div>

      <div className="space-y-0.5">
        {!summary && <p className="px-3 py-8 text-sm text-muted-foreground">Loading…</p>}
        {[...bands].reverse().map((b) => {
          const active = b.min === selected;
          return (
            <button
              key={b.min}
              type="button"
              onClick={() => select(active ? null : b.min)}
              className={cn(
                'grid w-full grid-cols-[7.5rem_1fr_auto] items-center gap-4 rounded-lg px-3 py-2.5 text-left transition-colors sm:grid-cols-[10rem_1fr_9rem_6rem]',
                active ? 'bg-[#662d91]/[0.07]' : 'hover:bg-muted/60'
              )}
            >
              <span className={cn('text-sm font-medium', active && 'text-[#662d91]')}>{label(b)}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn('block h-full rounded-full', active ? 'bg-[#662d91]' : 'bg-[#662d91]/35')}
                  style={{ width: `${Math.max((b.customers / most) * 100, b.customers ? 1.5 : 0)}%` }}
                />
              </span>
              <span className="text-right text-sm tabular-nums">
                <span className="font-semibold">{b.customers.toLocaleString()}</span>
                <span className="text-muted-foreground"> customers</span>
              </span>
              <span className="hidden text-right text-sm tabular-nums text-muted-foreground sm:block">
                {Math.round((b.spent / totalSpent) * 100)}% of sales
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
