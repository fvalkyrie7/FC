"use client";

import Image from "next/image";
import Link from "next/link";
import { usePricedBag } from "@/components/use-priced-bag";
import { formatPrice } from "@/lib/format";

export function BagView() {
  const { bag, state, subtotal } = usePricedBag();
  if (!bag.ready || (!state && bag.lines.length)) return <p className="mt-10 text-muted">Loading your bag…</p>;
  if (!bag.lines.length || !state)
    return (
      <div className="mt-10">
        <p className="text-muted">Your bag is empty.</p>
        <Link href="/shop" className="btn mt-6">Explore the Collection</Link>
      </div>
    );
  const { market, lines } = state;
  const unavailable = lines.some((l) => l.unitPrice == null || l.inStock < l.quantity);

  return (
    <div className="mt-10 grid gap-10 md:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-sand border-y border-sand">
        {lines.map((l) => (
          <li key={l.variantId} className="flex gap-4 py-5">
            <Link href={`/products/${l.slug}`} className="relative h-28 w-24 shrink-0 overflow-hidden rounded bg-linen">
              {l.image && <Image src={l.image} alt="" fill className="object-cover" sizes="96px" />}
            </Link>
            <div className="flex flex-1 flex-col">
              <Link href={`/products/${l.slug}`} className="hover:underline">{l.name}</Link>
              <p className="text-xs text-muted">{l.size}</p>
              {l.inStock < l.quantity && <p className="mt-1 text-xs text-terracotta">{l.inStock === 0 ? "Just sold out" : `Only ${l.inStock} available`}</p>}
              {l.unitPrice == null && <p className="mt-1 text-xs text-terracotta">Not sold in {market.name}</p>}
              <div className="mt-auto flex items-center gap-3 pt-2 text-sm">
                {l.inStock > 1 ? (
                  <select value={l.quantity} onChange={(e) => bag.setQuantity(l.variantId, Number(e.target.value))}
                    className="rounded border border-sand bg-white px-2 py-1">
                    {Array.from({ length: Math.min(l.inStock, 5) }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
                  </select>
                ) : (
                  <span className="text-xs text-muted">Qty 1</span>
                )}
                <button onClick={() => bag.remove(l.variantId)} className="text-xs underline">Remove</button>
              </div>
            </div>
            <p className="text-sm font-medium">{formatPrice((l.unitPrice ?? 0) * l.quantity, market)}</p>
          </li>
        ))}
      </ul>
      <aside className="h-fit rounded-lg border border-sand bg-white p-6">
        <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatPrice(subtotal, market)}</span></div>
        <p className="mt-2 text-xs text-muted">Shipping to {market.name}, calculated at checkout. {market.tax_inclusive ? "Taxes included." : "Duties may apply on delivery."}</p>
        <Link href="/checkout" aria-disabled={unavailable} className={`btn mt-6 w-full ${unavailable ? "pointer-events-none opacity-50" : ""}`}>Checkout</Link>
        <Link href="/shop" className="mt-3 block text-center text-sm underline">Continue shopping</Link>
      </aside>
    </div>
  );
}

