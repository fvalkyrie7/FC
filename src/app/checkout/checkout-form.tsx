"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { placeOrder } from "@/app/actions";
import { useBag } from "@/components/bag";
import { usePricedBag } from "@/components/use-priced-bag";
import { formatPrice } from "@/lib/format";
import type { ShippingRate } from "@/lib/types";

export function CheckoutForm({ rates, defaultName, defaultCountry }: { rates: ShippingRate[]; defaultName: string; defaultCountry: string }) {
  const router = useRouter();
  const { clear } = useBag();
  const { bag, state, subtotal } = usePricedBag();
  const [rateId, setRateId] = useState(rates[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!bag.ready || (bag.lines.length && !state)) return <p className="mt-10 text-muted">Loading…</p>;
  if (!bag.lines.length || !state) return <p className="mt-10 text-muted">Your bag is empty.</p>;

  const { market } = state;
  const rate = rates.find((r) => r.id === rateId);
  const shipping = rate ? (rate.free_over != null && subtotal >= rate.free_over ? 0 : Number(rate.amount)) : 0;
  const preTax = subtotal + shipping;
  const total = market.tax_inclusive ? preTax : Math.round(preTax * (1 + Number(market.tax_rate)) * 100) / 100;

  function submit(form: FormData) {
    setError(null);
    const address = Object.fromEntries(
      ["full_name", "phone", "line1", "line2", "city", "region", "postal_code", "country_code"].map((k) => [k, String(form.get(k) ?? "").trim()]),
    );
    start(async () => {
      const res = await placeOrder({ lines: bag.lines, shippingRateId: rateId, address });
      if (res.error) return setError(res.error);
      clear();
      router.push(`/account/orders/${res.orderNumber}?placed=1`);
    });
  }

  return (
    <form action={submit} className="mt-10 grid gap-10 md:grid-cols-[1fr_340px]">
      <div className="space-y-8">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-3 text-lg">Shipping address</legend>
          <input name="full_name" required defaultValue={defaultName} placeholder="Full name" className="input sm:col-span-2" />
          <input name="line1" required placeholder="Address" className="input sm:col-span-2" />
          <input name="line2" placeholder="Apartment, building, barangay (optional)" className="input sm:col-span-2" />
          <input name="city" required placeholder="City" className="input" />
          <input name="region" placeholder="Province / state" className="input" />
          <input name="postal_code" placeholder="Postal code" className="input" />
          <input name="country_code" required defaultValue={defaultCountry} maxLength={2} placeholder="Country code (e.g. PH)" className="input uppercase" />
          <input name="phone" placeholder="Mobile number (for the courier)" className="input sm:col-span-2" />
        </fieldset>
        <fieldset>
          <legend className="mb-3 text-lg">Delivery</legend>
          <div className="space-y-2">
            {rates.map((r) => (
              <label key={r.id} className={`flex cursor-pointer items-center justify-between rounded-md border bg-white px-4 py-3 text-sm ${r.id === rateId ? "border-ink" : "border-sand"}`}>
                <span className="flex items-center gap-3">
                  <input type="radio" name="rate" checked={r.id === rateId} onChange={() => setRateId(r.id)} />
                  <span>{r.name}<span className="block text-xs text-muted">{r.est_days_min}–{r.est_days_max} business days{r.free_over != null ? ` · free over ${formatPrice(r.free_over, market)}` : ""}</span></span>
                </span>
                <span>{r.free_over != null && subtotal >= r.free_over ? "Free" : formatPrice(r.amount, market)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <aside className="h-fit rounded-lg border border-sand bg-white p-6 text-sm">
        <ul className="space-y-2 border-b border-sand pb-4">
          {state.lines.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-3">
              <span>{l.name} <span className="text-muted">· {l.size} × {l.quantity}</span></span>
              <span>{formatPrice((l.unitPrice ?? 0) * l.quantity, market)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1 py-4">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(subtotal, market)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{shipping === 0 ? "Free" : formatPrice(shipping, market)}</span></div>
          {!market.tax_inclusive && Number(market.tax_rate) > 0 && (
            <div className="flex justify-between"><span>Tax</span><span>{formatPrice(total - preTax, market)}</span></div>
          )}
        </div>
        <div className="flex justify-between border-t border-sand pt-4 text-base font-semibold"><span>Total</span><span>{formatPrice(total, market)}</span></div>
        {market.tax_inclusive && Number(market.tax_rate) > 0 && <p className="mt-1 text-xs text-muted">Includes {Math.round(Number(market.tax_rate) * 100)}% tax</p>}
        {error && <p className="mt-4 rounded bg-terracotta/10 p-3 text-terracotta">{error}</p>}
        <button className="btn mt-6 w-full" disabled={pending || !rateId}>{pending ? "Placing order…" : "Place order"}</button>
        <p className="mt-3 text-xs text-muted">Your pieces are reserved when you place the order. We will send a secure payment link to confirm it.</p>
      </aside>
    </form>
  );
}
