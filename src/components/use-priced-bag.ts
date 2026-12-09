"use client";

import { useEffect, useState } from "react";
import { useBag } from "./bag";
import { priceBag, type PricedLine } from "@/app/actions";
import type { Market } from "@/lib/types";

/** The bag, priced server-side in the shopper's current market. */
export function usePricedBag() {
  const bag = useBag();
  const [state, setState] = useState<{ market: Market; lines: PricedLine[] } | null>(null);
  useEffect(() => {
    if (!bag.ready) return;
    let live = true;
    priceBag(bag.lines).then((r) => live && setState(r));
    return () => {
      live = false;
    };
  }, [bag.lines, bag.ready]);
  const subtotal = state?.lines.reduce((s, l) => s + (l.unitPrice ?? 0) * l.quantity, 0) ?? 0;
  return { bag, state, subtotal };
}

