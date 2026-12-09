import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getMyOrder } from "@/lib/account";
import { getMarkets } from "@/lib/catalog";
import { formatDate, formatPrice } from "@/lib/format";
import { StatusPill } from "@/components/status-pill";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params, searchParams }: PageProps<"/account/orders/[number]">) {
  const { number } = await params;
  const placed = (await searchParams).placed === "1";
  await requireUser(`/account/orders/${number}`);
  const [order, markets] = await Promise.all([getMyOrder(number), getMarkets()]);
  if (!order) notFound();
  const market = markets.find((m) => m.code === order.market_code) ?? { currency_code: order.currency_code, locale: "en-PH" };
  const a = order.shipping_address ?? {};

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <Link href="/account" className="text-sm underline">← My account</Link>
      {placed && (
        <div className="mt-6 rounded-lg border border-rattan/60 bg-linen p-5">
          <p className="font-serif text-2xl">Salamat! Your order is in.</p>
          <p className="mt-1 text-sm text-muted">Your pieces are reserved. We&apos;ll email a secure payment link to confirm the order.</p>
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Order {order.order_number}</h1>
          <p className="text-sm text-muted">Placed {formatDate(order.placed_at)} · {order.shipping_method}</p>
        </div>
        <StatusPill status={order.status} />
      </div>
      <ul className="mt-8 divide-y divide-sand border-y border-sand">
        {order.order_items.map((i) => (
          <li key={i.id} className="flex gap-4 py-5">
            <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded bg-linen">
              {i.image_url && <Image src={i.image_url} alt="" fill className="object-cover" sizes="80px" />}
            </div>
            <div className="flex-1">
              <p>{i.product_name}</p>
              <p className="text-xs text-muted">{i.size} · Qty {i.quantity}</p>
            </div>
            <p className="text-sm">{formatPrice(i.line_total, market)}</p>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        <div className="text-sm">
          <p className="eyebrow mb-2">Shipping to</p>
          <p>{a.full_name}</p>
          <p className="text-muted">{[a.line1, a.line2, a.city, a.region, a.postal_code, a.country_code].filter(Boolean).join(", ")}</p>
        </div>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal, market)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{Number(order.shipping_total) === 0 ? "Free" : formatPrice(order.shipping_total, market)}</span></div>
          {Number(order.tax_total) > 0 && <div className="flex justify-between text-muted"><span>Tax</span><span>{formatPrice(order.tax_total, market)}</span></div>}
          <div className="flex justify-between border-t border-sand pt-2 text-base font-semibold"><span>Total</span><span>{formatPrice(order.total, market)}</span></div>
        </div>
      </div>
    </div>
  );
}
