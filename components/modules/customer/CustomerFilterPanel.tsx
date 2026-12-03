'use client';

import useSWR from 'swr';
import { useCustomerSummary } from '@/hooks/useCustomer';
import { getCustomerSpending, SpendingBand } from '@/lib/api/customer';
import { cn } from '@/lib/utils';
import { ordersLabel, spendLabel } from './spending';
import {
  COUNTRY_LABELS,
  CountryCode,
  CountryFilter,
  CustomerTypeFilter,
  FilterType,
} from './types';

const LAST_ORDER: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'Any time' },
  { value: 'month', label: 'This month' },
  { value: 'week', label: 'This week' },
  { value: 'today', label: 'Today' },
];

function Heading({ children }: { children: React.ReactNode }) {
  return <p className="mb-1.5 px-2 text-[13px] font-medium text-muted-foreground">{children}</p>;
}

function OptionRow({
  label,
  count,
  active,
  share,
  onClick,
}: {
  label: string;
  count?: number;
  active: boolean;
  share?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex w-full flex-col gap-1.5 rounded-lg px-2 py-2 text-left text-sm transition-colors',
        active ? 'bg-[#662d91]/[0.08] font-semibold text-[#662d91]' : 'hover:bg-muted/60'
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span>{label}</span>
        <span className="font-normal tabular-nums text-muted-foreground">
          {count == null ? '' : count.toLocaleString()}
        </span>
      </span>
      {share != null && (
        <span className="block h-[3px] rounded-full bg-muted">
          <span
            className={cn('block h-full rounded-full', active ? 'bg-[#662d91]' : 'bg-[#662d91]/30')}
            style={{ width: `${Math.max(share * 100, 2)}%` }}
          />
        </span>
      )}
    </button>
  );
}

function Pill({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-full border px-3 py-1.5 text-sm transition-colors',
        active
          ? 'border-[#662d91] bg-[#662d91]/[0.08] font-medium text-[#662d91]'
          : 'border-border bg-background hover:bg-muted/60'
      )}
    >
      {children}
    </button>
  );
}

function Bands({
  bands,
  label,
  selected,
  onSelect,
}: {
  bands?: SpendingBand[];
  label: (b: SpendingBand) => string;
  selected: number | null;
  onSelect: (min: number | null) => void;
}) {
  if (!bands) return <p className="px-2 py-2 text-sm text-muted-foreground">Loading…</p>;
  const most = Math.max(1, ...bands.map((b) => b.customers));
  return (
    <div className="space-y-0.5">
      {[...bands].reverse().map((b) => {
        const active = b.min === selected;
        return (
          <OptionRow
            key={b.min}
            label={label(b)}
            count={b.customers}
            share={b.customers / most}
            active={active}
            onClick={() => onSelect(active ? null : b.min)}
          />
        );
      })}
    </div>
  );
}

// The Customers page's filters, all in one panel with how many customers
// each choice holds.
export default function CustomerFilterPanel({
  type,
  onTypeChange,
  spendMin,
  onSpendChange,
  ordersMin,
  onOrdersChange,
  country,
  onCountryChange,
  lastOrder,
  onLastOrderChange,
}: {
  type: CustomerTypeFilter;
  onTypeChange: (type: CustomerTypeFilter) => void;
  spendMin: number | null;
  onSpendChange: (min: number | null) => void;
  ordersMin: number | null;
  onOrdersChange: (min: number | null) => void;
  country: CountryFilter;
  onCountryChange: (country: CountryFilter) => void;
  lastOrder: FilterType;
  onLastOrderChange: (filter: FilterType) => void;
}) {
  const { summary } = useCustomerSummary();
  const { data: spending } = useSWR('customer-spending-all', () => getCustomerSpending('all'), {
    revalidateOnFocus: false,
  });

  const types: { value: CustomerTypeFilter; label: string; count?: number }[] = [
    { value: 'all', label: 'All', count: summary?.total },
    { value: 'returning', label: 'Returning', count: summary?.returning },
    { value: 'new', label: 'New', count: summary?.new },
  ];

  return (
    <aside className="w-full space-y-7 rounded-2xl border bg-card px-4 py-5 lg:w-[264px] lg:shrink-0 lg:overflow-y-auto">
      <div>
        <Heading>Customers</Heading>
        <div className="space-y-0.5">
          {types.map((t) => (
            <OptionRow
              key={t.value}
              label={t.label}
              count={t.count}
              active={type === t.value}
              onClick={() => onTypeChange(t.value)}
            />
          ))}
        </div>
      </div>

      <div>
        <Heading>Spent</Heading>
        <Bands bands={spending?.bands} label={spendLabel} selected={spendMin} onSelect={onSpendChange} />
      </div>

      <div>
        <Heading>Orders</Heading>
        <Bands
          bands={spending?.order_bands}
          label={ordersLabel}
          selected={ordersMin}
          onSelect={onOrdersChange}
        />
      </div>

      <div className="px-2">
        <p className="mb-2 text-[13px] font-medium text-muted-foreground">Country</p>
        <div className="flex flex-wrap gap-1.5">
          <Pill active={country === 'all'} onClick={() => onCountryChange('all')}>
            Any
          </Pill>
          {(Object.keys(COUNTRY_LABELS) as CountryCode[]).map((code) => (
            <Pill key={code} active={country === code} onClick={() => onCountryChange(code)}>
              {COUNTRY_LABELS[code]}
            </Pill>
          ))}
        </div>
      </div>

      <div className="px-2">
        <p className="mb-2 text-[13px] font-medium text-muted-foreground">Last order</p>
        <div className="flex flex-wrap gap-1.5">
          {LAST_ORDER.map((o) => (
            <Pill key={o.value} active={lastOrder === o.value} onClick={() => onLastOrderChange(o.value)}>
              {o.label}
            </Pill>
          ))}
        </div>
      </div>
    </aside>
  );
}
