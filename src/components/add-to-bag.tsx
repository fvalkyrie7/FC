"use client";
import Link from "next/link";
import { useState } from "react";
import { useBag } from "./bag";

type Variant = { id: string; size: string; stock: number };

export function AddToBag({ productId, variants, oneOfOne }: { productId: string; variants: Variant[]; oneOfOne: boolean }) {
  const { add, lines } = useBag();
  const firstInStock = variants.find((v) => v.stock > 0);
  const [variantId, setVariantId] = useState(variants.length === 1 ? firstInStock?.id : undefined);
  const [added, setAdded] = useState(false);
  const selected = variants.find((v) => v.id === variantId);
  const inBag = lines.find((l) => l.variantId === variantId)?.quantity ?? 0;
  const canAdd = selected && selected.stock > inBag;

  if (!firstInStock) return <button className="btn w-full" disabled>Sold out</button>;

  return (
    <div className="space-y-4">
      {!(variants.length === 1 && variants[0].size === "One Size") && (
        <div>
          <p className="mb-2 text-sm">Size</p>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                disabled={v.stock <= 0}
                onClick={() => setVariantId(v.id)}
                className={`min-w-12 rounded-md border px-3 py-2 text-sm transition ${
                  v.id === variantId ? "border-ink bg-ink text-cream" : "border-sand bg-white hover:border-ink"
                } disabled:cursor-not-allowed disabled:text-muted disabled:line-through`}
              >
                {v.size}
              </button>
            ))}
          </div>
          {selected && selected.stock <= 2 && !oneOfOne && (
            <p className="mt-2 text-xs text-terracotta">Only {selected.stock} left in {selected.size}</p>
          )}
        </div>
      )}
      <button
        className="btn w-full"
        disabled={!canAdd}
        onClick={() => {
          if (!selected) return;
          add({ productId, variantId: selected.id, quantity: 1 });
          setAdded(true);
        }}
      >
        {!selected ? "Choose a size" : !canAdd ? "All available pieces are in your bag" : "Add to Bag"}
      </button>
      {added && (
        <p className="text-sm">
          Added to your bag. <Link href="/bag" className="underline">View bag</Link>
        </p>
      )}
    </div>
  );
}
