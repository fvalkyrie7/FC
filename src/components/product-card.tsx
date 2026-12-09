import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { Market, Product } from "@/lib/types";
import { QuickAdd } from "./quick-add";

export function ProductCard({ product, market, reason }: { product: Product; market: Market; reason?: string }) {
  const img = product.images[0];
  const soldOut = product.variants.every((v) => v.stock <= 0);
  const singleVariant = product.variants.length === 1 ? product.variants[0] : null;
  return (
    <div className="group flex flex-col overflow-hidden rounded-lg border border-sand bg-white">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-linen">
        {img && (
          <Image src={img.url} alt={img.alt || product.name} fill sizes="(min-width:1024px) 25vw, 50vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]" />
        )}
        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {product.is_one_of_a_kind && <Badge>One of one</Badge>}
          {soldOut && <Badge dark>Sold</Badge>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4">
        {reason && <p className="text-xs text-rattan-dark">{reason}</p>}
        <Link href={`/products/${product.slug}`} className="text-sm leading-snug hover:underline">{product.name}</Link>
        <p className="mt-auto pt-2 text-sm font-semibold">
          {product.price ? formatPrice(product.price.amount, market) : <span className="text-muted">Not available in {market.code}</span>}
          {product.price?.compare_at_amount && (
            <span className="ml-2 text-xs font-normal text-muted line-through">{formatPrice(product.price.compare_at_amount, market)}</span>
          )}
        </p>
        <div className="pt-3">
          {soldOut || !product.price ? (
            <button className="btn w-full" disabled>{soldOut ? "Sold out" : "Unavailable"}</button>
          ) : singleVariant ? (
            <QuickAdd productId={product.id} variantId={singleVariant.id} />
          ) : (
            <Link href={`/products/${product.slug}`} className="btn w-full">Choose size</Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Badge({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide ${dark ? "bg-ink text-cream" : "bg-cream/95 text-ink"}`}>
      {children}
    </span>
  );
}
