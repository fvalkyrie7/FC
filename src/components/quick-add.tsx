"use client";
import { useState } from "react";
import { useBag } from "./bag";

export function QuickAdd({ productId, variantId }: { productId: string; variantId: string }) {
  const { add } = useBag();
  const [added, setAdded] = useState(false);
  return (
    <button
      className="btn w-full"
      onClick={() => {
        add({ productId, variantId, quantity: 1 });
        setAdded(true);
        setTimeout(() => setAdded(false), 1500);
      }}
    >
      {added ? "Added ✓" : "Add to Bag"}
    </button>
  );
}
