"use client";
import Link from "next/link";
import { useBag } from "./bag";

export function BagLink() {
  const { count } = useBag();
  return (
    <Link href="/bag" className="flex items-center gap-1.5 hover:text-rattan-dark" aria-label={`Bag, ${count} items`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M5 8h14l-1 12H6L5 8Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span>Bag ({count})</span>
    </Link>
  );
}
