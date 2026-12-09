import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProduct, getRelated } from "@/lib/catalog";
import { getCurrentMarket } from "@/lib/market";
import { formatPrice } from "@/lib/format";
import { AddToBag } from "@/components/add-to-bag";
import { ProductCard } from "@/components/product-card";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { market } = await getCurrentMarket();
  const p = await getProduct(market.code, slug);
  return { title: p?.name ?? "Not found", description: p?.subtitle ?? undefined };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const { market } = await getCurrentMarket();
  const product = await getProduct(market.code, slug);
  if (!product) notFound();
  const related = await getRelated(market.code, product);
  const img = product.images[0];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <nav className="mb-6 text-xs text-muted">
        <Link href="/shop" className="hover:underline">Shop</Link>
        {product.category && <> / <Link href={`/shop?category=${product.category.slug}`} className="hover:underline">{product.category.name}</Link></>}
      </nav>
      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-linen">
          {img && <Image src={img.url} alt={img.alt || product.name} fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />}
        </div>
        <div>
          {product.collection && <p className="eyebrow">{product.collection.name}</p>}
          <h1 className="mt-2 font-serif text-4xl leading-tight md:text-5xl">{product.name}</h1>
          {product.subtitle && <p className="mt-2 text-muted">{product.subtitle}</p>}
          <p className="mt-6 text-2xl">
            {product.price ? formatPrice(product.price.amount, market) : `Not available in ${market.name}`}
            {product.price?.compare_at_amount && (
              <span className="ml-3 text-base text-muted line-through">{formatPrice(product.price.compare_at_amount, market)}</span>
            )}
          </p>
          <p className="mt-1 text-xs text-muted">
            {market.tax_inclusive ? "Taxes included." : "Import duties and taxes may be due on delivery."} Shipping calculated at checkout.
          </p>
          {product.is_one_of_a_kind && (
            <p className="mt-6 rounded-md border border-rattan/60 bg-linen px-4 py-3 text-sm">
              <strong className="font-medium">One of one.</strong> This exact piece is the only one in existence. Once it is gone, it is gone.
            </p>
          )}
          <div className="mt-8">
            {product.price && <AddToBag productId={product.id} variants={product.variants} oneOfOne={product.is_one_of_a_kind} />}
          </div>
          <p className="mt-8 leading-relaxed">{product.description}</p>

          <dl className="mt-8 divide-y divide-sand border-y border-sand text-sm">
            {product.upcycled_from && <Row label="Made from">{product.upcycled_from}</Row>}
            <Row label="Materials">
              {product.materials.map((m) => `${m.material.name}${m.share_pct ? ` ${m.share_pct}%` : ""}`).join(", ")}
            </Row>
            {product.artisan && <Row label="Made by">{product.artisan.name}, {product.artisan.community}, {product.artisan.region}</Row>}
            {product.hours_to_make && <Row label="Hand time">About {product.hours_to_make} hours</Row>}
            {product.care && <Row label="Care">{product.care}</Row>}
          </dl>
          {product.story && <p className="mt-6 font-serif text-xl italic leading-snug text-rattan-dark">“{product.story}”</p>}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="mb-8 text-2xl">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {related.map((p) => <ProductCard key={p.id} product={p} market={market} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
