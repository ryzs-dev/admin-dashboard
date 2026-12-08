'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Globe,
  Loader2,
  LogIn,
  Package,
  RefreshCw,
  Unplug,
} from 'lucide-react';
import { toast } from 'sonner';
import DeleteDialog from '@/components/modules/alert/DeleteDialog';
import {
  IntegrationLogo,
  IntegrationStatusBadge,
  useIntegrationStatus,
} from '@/components/modules/integrations/IntegrationBits';
import { getIntegration } from '@/components/modules/integrations/registry';
import { errorMessage } from '@/components/forms/FormDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useWebsite, useWebsiteProducts } from '@/hooks/useWebsite';
import { disconnectWebsite, syncWebsite, WebsiteStatus, WebsiteSyncResult, websiteConnectUrl } from '@/lib/api/website';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/currency';
import { formatFriendlyDateTime } from '@/lib/utils/date';

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">{title}</p>
        <div className="mt-1 text-amber-800">{children}</div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 px-5 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function syncSummary(result: WebsiteSyncResult) {
  const parts = [
    result.created ? `${result.created} new` : null,
    result.adopted || result.merged ? `${(result.adopted ?? 0) + (result.merged ?? 0)} already keyed in` : null,
    result.removed ? `${result.removed} cancelled` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(', ') : 'No new orders';
}

function ConnectionCard({ status, onChanged }: { status: WebsiteStatus; onChanged: () => void }) {
  const [redirecting, setRedirecting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const busy = syncing || status.syncing;

  const connect = () => {
    setRedirecting(true);
    window.location.href = websiteConnectUrl();
  };

  const sync = async () => {
    setSyncing(true);
    try {
      toast.success(syncSummary(await syncWebsite()));
    } catch (err) {
      toast.error(errorMessage(err, 'Couldn’t read orders from the website. Please try again.'));
    } finally {
      setSyncing(false);
      onChanged();
    }
  };

  const disconnect = async () => {
    setDisconnecting(true);
    try {
      await disconnectWebsite();
      toast.success('Website disconnected');
      setConfirming(false);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, 'Couldn’t disconnect the website.'));
    } finally {
      setDisconnecting(false);
    }
  };

  if (!status.connected) {
    return (
      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold">Connect the website</h2>
              <p className="mt-0.5 max-w-xl text-sm text-muted-foreground">
                Sign in with Lunaa’s NEWPAGES account to approve the CRM. The last 14 days of paid orders
                come in first, then new ones every 10 minutes.
              </p>
            </div>
          </div>
          <Button onClick={connect} disabled={!status.configured || status.setupRequired || redirecting} className="gap-1.5">
            {redirecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            Connect with NEWPAGES
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5">
        <div className="flex items-start gap-3">
          <Globe className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-semibold">{status.storeName || 'lunaawomencare.com'}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Paid orders come in every 10 minutes.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/orders?source=website">View orders</Link>
          </Button>
          <Button size="sm" className="gap-1.5" onClick={sync} disabled={busy}>
            <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} />
            {busy ? 'Syncing…' : 'Sync now'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground hover:text-red-600"
            onClick={() => setConfirming(true)}
          >
            <Unplug className="h-3.5 w-3.5" />
            Disconnect
          </Button>
        </div>
      </div>
      <dl className="mt-4 divide-y border-t text-sm">
        <Row label="Orders brought in">
          <span className="tabular-nums">{status.orders.toLocaleString()}</span>
        </Row>
        <Row label="Last synced">
          {status.lastSyncError ? (
            <span className="text-red-600">Failed: {status.lastSyncError}</span>
          ) : status.lastSyncedAt ? (
            <>
              {formatFriendlyDateTime(status.lastSyncedAt)}
              {status.lastResult && (
                <span className="text-muted-foreground"> · {syncSummary(status.lastResult)}</span>
              )}
            </>
          ) : (
            'First sync in progress'
          )}
        </Row>
        {status.connectedAt && <Row label="Connected">{formatFriendlyDateTime(status.connectedAt)}</Row>}
      </dl>
      <DeleteDialog
        open={confirming}
        setOpen={setConfirming}
        isLoading={disconnecting}
        onConfirm={disconnect}
        title="Disconnect the website?"
        description="New website orders stop coming in. Orders already brought in stay, and you can connect again any time."
        confirmLabel="Disconnect"
      />
    </Card>
  );
}

function ToCheckCard({ orders }: { orders: WebsiteStatus['toCheck'] }) {
  if (!orders.length) return null;
  return (
    <Card className="gap-0 py-0">
      <div className="px-5 pt-5">
        <h2 className="text-sm font-semibold">
          {orders.length} {orders.length === 1 ? 'order has' : 'orders have'} an item that isn’t a CRM product
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Usually a set or gift box. Add the right products on the order, then clear the note in its remark.
        </p>
      </div>
      <ul className="mt-3 divide-y border-t text-sm">
        {orders.map((order) => (
          <li key={order.id} className="flex items-start justify-between gap-4 px-5 py-3">
            <span className="min-w-0">
              <span className="font-medium">{order.buyer_name || 'No name'}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {order.remark?.split('Not matched to a product: ')[1] ?? order.remark}
              </span>
            </span>
            <Link
              href={`/orders?search=${encodeURIComponent(order.order_number ?? '')}`}
              className="shrink-0 font-mono text-xs text-primary hover:underline"
            >
              {order.order_number}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ProductsCard() {
  const { products, isLoading, isError, refresh } = useWebsiteProducts(true);
  const unmatched = products?.filter((p) => !p.crmProduct).length ?? 0;
  return (
    <Card className="gap-0 py-0">
      <div className="flex items-start gap-3 px-5 py-4">
        <Package className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div>
          <h2 className="text-sm font-semibold">Products</h2>
          <p className="text-sm text-muted-foreground">
            What each website product counts as in the CRM.
            {unmatched > 0 && ` ${unmatched} aren’t matched; ask for them to be added.`}
          </p>
        </div>
      </div>
      {isError ? (
        <div className="flex flex-col items-center gap-2 border-t px-6 py-10 text-center">
          <AlertCircle className="h-5 w-5 text-red-500" />
          <p className="text-sm">Couldn’t load the website’s products</p>
          <Button variant="outline" size="sm" onClick={() => refresh()}>
            Try again
          </Button>
        </div>
      ) : isLoading || !products ? (
        <div className="space-y-2 border-t p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : !products.length ? (
        <p className="border-t px-6 py-10 text-center text-sm text-muted-foreground">No products on the website.</p>
      ) : (
        <div className="overflow-x-auto border-t">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <th className="px-5 py-2.5 font-medium">On the website</th>
                <th className="px-3 py-2.5 text-right font-medium">Price</th>
                <th className="px-5 py-2.5 font-medium">In the CRM</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map((product) => (
                <tr key={product.id} className={cn(!product.active && 'text-muted-foreground')}>
                  <td className="px-5 py-3">
                    {product.name}
                    {product.option && <span className="text-muted-foreground"> · {product.option}</span>}
                    {!product.active && <span className="ml-2 text-xs">(hidden)</span>}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(product.price)}</td>
                  <td className="px-5 py-3">
                    {product.crmProduct ?? <span className="text-amber-700">Not matched</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export function WebsiteIntegrationPage() {
  const integration = getIntegration('website');
  const badge = useIntegrationStatus('website');
  const { status, isLoading, isError, refresh } = useWebsite();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const connected = searchParams.get('connected');
    const error = searchParams.get('error');
    if (!connected && !error) return;
    if (connected) toast.success('Website connected. Bringing in past orders…');
    if (error) toast.error(error);
    router.replace('/integrations/website');
    refresh();
  }, [searchParams, router, refresh]);

  return (
    <div className="min-h-screen bg-background p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <Link
          href="/integrations"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Integrations
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <IntegrationLogo integration={integration} size={52} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{integration.name}</h1>
                <IntegrationStatusBadge status={badge} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{integration.description}</p>
            </div>
          </div>
          <Button variant="outline" asChild className="shrink-0 gap-1.5">
            <a href={integration.portalUrl} target="_blank" rel="noreferrer">
              Open website
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </Button>
        </div>

        {isError ? (
          <Card className="items-center gap-2 px-6 py-16 text-center">
            <AlertCircle className="h-6 w-6 text-red-500" />
            <p className="text-sm font-medium">Couldn’t load the website details</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => refresh()}>
              Try again
            </Button>
          </Card>
        ) : isLoading || !status ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : (
          <>
            {!status.configured && (
              <Notice title="Waiting for NEWPAGES">
                NEWPAGES has to approve a developer account and send its keys. Once they’re on the server, the
                Connect button turns on.
              </Notice>
            )}
            {status.setupRequired && (
              <Notice title="Database setup needed">The table that keeps the website connection hasn’t been created yet.</Notice>
            )}
            <ConnectionCard status={status} onChanged={() => refresh()} />
            <ToCheckCard orders={status.toCheck} />
            {status.connected && <ProductsCard />}
            {!status.connected && (
              <p className="px-1 text-sm text-muted-foreground">
                An order staff also typed in is matched by customer, total and date, and counted once. New
                orders get a row on the order sheet. Orders cancelled or refunded on the website are removed.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

