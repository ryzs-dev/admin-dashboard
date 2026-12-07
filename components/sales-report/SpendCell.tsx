'use client';

import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Loader2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatCurrency } from '@/lib/utils/currency';
import { SalesCosts, SalesReport } from '@/types/sales-report';
import { saveSalesCosts } from '@/lib/api/sales-report';

// The costs staff type in themselves. Meta ad spend is read from Meta.
const KINDS: { key: keyof SalesCosts; label: string }[] = [
  { key: 'shopee_ads', label: 'Shopee ads' },
  { key: 'lazada_ads', label: 'Lazada ads' },
  { key: 'tiktok_ads', label: 'TikTok ads' },
  { key: 'group_buy', label: 'Group buy' },
];

const amountOf = (text: string) => {
  const clean = text.replace(/[,\sRMrm]/g, '');
  return clean === '' ? null : Number(clean);
};

/** Total ad spent: Meta ads plus the costs entered for the month, with the form to enter them. */
export function SpendCell({
  report,
  isLoading,
  onSaved,
}: {
  report?: SalesReport;
  isLoading?: boolean;
  onSaved: (r: SalesReport) => void;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<keyof SalesCosts, string>>({ shopee_ads: '', lazada_ads: '', tiktok_ads: '', group_buy: '' });
  const [saving, setSaving] = useState(false);

  const t = report?.totals;
  const costs = report?.costs;
  const entered = KINDS.filter((k) => costs?.[k.key] != null);

  const start = () => {
    setValues({
      shopee_ads: costs?.shopee_ads != null ? String(costs.shopee_ads) : '',
      lazada_ads: costs?.lazada_ads != null ? String(costs.lazada_ads) : '',
      tiktok_ads: costs?.tiktok_ads != null ? String(costs.tiktok_ads) : '',
      group_buy: costs?.group_buy != null ? String(costs.group_buy) : '',
    });
    setOpen(true);
  };

  const typed = KINDS.map((k) => amountOf(values[k.key]));
  const valid = typed.every((n) => n == null || (Number.isFinite(n) && n >= 0));
  const total = (t?.ad_spend ?? 0) + typed.reduce<number>((sum, n) => sum + (n != null && Number.isFinite(n) ? n : 0), 0);

  const save = async () => {
    if (!report) return;
    if (!valid) {
      toast.error('Enter each cost in ringgit, like 2074.10');
      return;
    }
    setSaving(true);
    try {
      const next = Object.fromEntries(KINDS.map((k, i) => [k.key, typed[i]])) as SalesCosts;
      onSaved(await saveSalesCosts(report.month, next));
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Couldn’t save the costs');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Total ad spent</p>
        {report && (
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Pencil className="h-3 w-3" />
            {entered.length ? 'Edit costs' : 'Add costs'}
          </button>
        )}
      </div>
      {isLoading ? (
        <Skeleton className="mt-1.5 h-6 w-24" />
      ) : (
        <p className="mt-1 truncate text-2xl font-medium leading-8 tabular-nums tracking-tight text-foreground">
          {formatCurrency(report?.total_spend ?? t?.ad_spend ?? 0)}
        </p>
      )}
      <div className="mt-1 text-xs text-muted-foreground">
        {entered.length && t && costs ? (
          [`Meta ${formatCurrency(t.ad_spend)}`, ...entered.map((k) => `${k.label} ${formatCurrency(costs[k.key] ?? 0)}`)].join(' · ')
        ) : t?.messages ? (
          `${t.messages.toLocaleString()} messages · ${formatCurrency(t.cost_per_message ?? 0)} each`
        ) : report?.ad_account ? (
          'No ad spend this month'
        ) : (
          'Meta ads not connected'
        )}
      </div>

      <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Costs for {report ? format(parseISO(`${report.month}-01`), 'MMMM yyyy') : ''}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Meta ads</span>
              <span className="tabular-nums">{formatCurrency(t?.ad_spend ?? 0)}</span>
            </div>
            {KINDS.map((k) => (
              <div key={k.key} className="flex items-center justify-between gap-4">
                <Label htmlFor={`cost-${k.key}`} className="text-sm font-normal text-muted-foreground">
                  {k.label}
                </Label>
                <Input
                  id={`cost-${k.key}`}
                  inputMode="decimal"
                  value={values[k.key]}
                  onChange={(e) => setValues((v) => ({ ...v, [k.key]: e.target.value }))}
                  placeholder="0.00"
                  className="h-9 w-36 text-right tabular-nums"
                />
              </div>
            ))}
            <div className="flex items-center justify-between border-t pt-4 text-sm font-medium">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(total)}</span>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
