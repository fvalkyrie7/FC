"use client";
import { useTransition } from "react";
import { setMarket } from "@/app/actions";

export function MarketSelector({ current, markets }: { current: string; markets: { code: string; name: string; currency: string }[] }) {
  const [pending, start] = useTransition();
  return (
    <label className="relative">
      <span className="sr-only">Shipping to</span>
      <select
        value={current}
        disabled={pending}
        onChange={(e) => start(() => setMarket(e.target.value))}
        className="cursor-pointer appearance-none rounded border border-sand bg-transparent py-1 pr-6 pl-2 text-xs"
        title="Shipping destination and currency"
      >
        {markets.map((m) => (
          <option key={m.code} value={m.code}>
            {m.code} · {m.currency}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[10px]">▾</span>
    </label>
  );
}
