import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Order, OrderSource } from './types';

const CHANNELS: Record<OrderSource, string> = {
  whatsapp: 'WhatsApp',
  messenger: 'Messenger',
  instagram: 'Instagram',
  shopee: 'Shopee',
  lazada: 'Lazada',
  website: 'Website',
};

/** The channel's own logo. Decorative: always shown beside its name. */
export function ChannelLogo({ channel, size = 24 }: { channel: OrderSource; size?: number }) {
  return (
    <Image
      src={`/images/integrations/${channel}.png`}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-[22%]"
    />
  );
}

/** A channel's logo and name on one line, for menus. */
export function ChannelOption({ channel, label }: { channel: OrderSource; label?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <ChannelLogo channel={channel} size={18} />
      <span className="truncate">{label ?? CHANNELS[channel]}</span>
    </span>
  );
}

// The Page or number an order came in on. Orders typed on the WhatsApp order line don't say
// which one; Shopee, Lazada and the website have none, so they go by the channel's name.
function originLabel(order: Pick<Order, 'page_name'>, channel: OrderSource) {
  if (order.page_name) return order.page_name;
  return channel === 'whatsapp' ? 'Typed by staff' : CHANNELS[channel];
}

/** Where an order came from: the channel's logo, then the Page or number. */
export function OrderOrigin({ order, inline }: { order: Pick<Order, 'source' | 'page_name'>; inline?: boolean }) {
  const channel: OrderSource = order.source && order.source in CHANNELS ? order.source : 'whatsapp';
  const label = originLabel(order, channel);
  return (
    <div className="flex min-w-0 items-center gap-2.5" title={`${CHANNELS[channel]}: ${label}`}>
      <ChannelLogo channel={channel} size={inline ? 20 : 24} />
      <span className="sr-only">{CHANNELS[channel]}</span>
      <span
        className={cn(
          'truncate text-sm text-foreground',
          !order.page_name && channel === 'whatsapp' && 'text-muted-foreground'
        )}
      >
        {label}
      </span>
    </div>
  );
}
