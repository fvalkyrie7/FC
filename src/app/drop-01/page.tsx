import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCollection, getProducts } from "@/lib/catalog";
import { getCurrentMarket } from "@/lib/market";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = { title: "Drop 01: Rewoven Heritage" };

export default async function Drop01() {
  const { market } = await getCurrentMarket();
  const [collection, products] = await Promise.all([getCollection("drop-01"), getProducts(market.code, { collection: "drop-01" })]);
  if (!collection) notFound();
  return (
    <>
      <section className="relative h-[420px] overflow-hidden bg-linen">
        {collection.hero_image && <Image src={collection.hero_image} alt="" fill priority className="object-cover opacity-90" sizes="100vw" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-5 pb-12 text-cream">
          <p className="text-xs tracking-[0.2em] uppercase">Drop 01</p>
          <h1 className="mt-2 font-serif text-5xl md:text-6xl">Rewoven Heritage</h1>
          <p className="mt-3 max-w-xl text-cream/90">{collection.tagline}</p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 py-12">
        <p className="max-w-2xl text-lg leading-relaxed">{collection.description}</p>
        <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {products.map((p) => <ProductCard key={p.id} product={p} market={market} />)}
        </div>
      </div>
    </>
  );
}
