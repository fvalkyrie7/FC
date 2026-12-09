import Link from "next/link";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/catalog";
import { getCurrentMarket } from "@/lib/market";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = { title: "Shop" };

export default async function Shop({ searchParams }: PageProps<"/shop">) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" ? sp.category : undefined;
  const collection = typeof sp.collection === "string" ? sp.collection : undefined;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const { market } = await getCurrentMarket();
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts(market.code, { category, collection, search: q }),
  ]);
  const active = categories.find((c) => c.slug === category);

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <p className="eyebrow">Shop</p>
      <h1 className="mt-2 font-serif text-5xl">{active?.name ?? (collection === "resort-edit" ? "The Resort Edit" : "All pieces")}</h1>
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2 text-sm">
          <Chip href="/shop" active={!category && !collection}>All</Chip>
          {categories.map((c) => (
            <Chip key={c.id} href={`/shop?category=${c.slug}`} active={c.slug === category}>{c.name}</Chip>
          ))}
          <Chip href="/shop?collection=resort-edit" active={collection === "resort-edit"}>Resort Edit</Chip>
        </div>
        <form action="/shop" className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Search piña, denim, tote…" className="input w-56" />
          <button className="btn px-4 py-2">Search</button>
        </form>
      </div>
      <p className="mt-6 text-sm text-muted">{products.length} piece{products.length === 1 ? "" : "s"} · prices in {market.currency_code}</p>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {products.map((p) => <ProductCard key={p.id} product={p} market={market} />)}
      </div>
      {products.length === 0 && <p className="py-20 text-center text-muted">Nothing here yet. Try another filter.</p>}
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`rounded-full border px-4 py-1.5 ${active ? "border-ink bg-ink text-cream" : "border-sand bg-white hover:border-ink"}`}>
      {children}
    </Link>
  );
}
