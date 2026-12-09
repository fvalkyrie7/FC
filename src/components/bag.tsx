"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type BagLine = { variantId: string; productId: string; quantity: number };

type BagCtx = {
  lines: BagLine[];
  count: number;
  ready: boolean;
  add: (line: BagLine) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};

const Ctx = createContext<BagCtx | null>(null);
const KEY = "mr_bag_v1";

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from storage once
      if (raw) setLines(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const add = useCallback((line: BagLine) => {
    setLines((cur) => {
      const hit = cur.find((l) => l.variantId === line.variantId);
      if (hit) return cur.map((l) => (l.variantId === line.variantId ? { ...l, quantity: l.quantity + line.quantity } : l));
      return [...cur, line];
    });
  }, []);
  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setLines((cur) => cur.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.max(1, quantity) } : l)));
  }, []);
  const remove = useCallback((variantId: string) => setLines((cur) => cur.filter((l) => l.variantId !== variantId)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({ lines, ready, count: lines.reduce((n, l) => n + l.quantity, 0), add, setQuantity, remove, clear }),
    [lines, ready, add, setQuantity, remove, clear],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBag() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBag must be used inside BagProvider");
  return ctx;
}
