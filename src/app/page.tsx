import Image from "next/image";
import Link from "next/link";
import { getMaterials, getProducts } from "@/lib/catalog";
import { getCurrentMarket } from "@/lib/market";
import { ProductCard } from "@/components/product-card";

export default async function Home() {
  const { market } = await getCurrentMarket();
  const [featured, materials] = await Promise.all([getProducts(market.code, { featured: true, limit: 4 }), getMaterials()]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-linen">
        <div className="mx-auto grid max-w-7xl items-center md:grid-cols-[5fr_7fr]">
          <div className="relative z-10 px-5 py-16 md:py-24">
            <h1 className="font-serif text-6xl leading-[0.95] tracking-wide uppercase md:text-7xl">Fashion<br />Collection</h1>
            <p className="mt-6 max-w-sm text-xl leading-snug">Conscious Style, Craftsmanship Reimagined.</p>
            <p className="mt-4 max-w-sm text-sm text-muted">
              Modern Filipiniana cut from heirloom calado, piña offcuts, Inabel remnants and vintage denim. Most pieces are one of one.
            </p>
            <Link href="/shop" className="btn mt-8">Explore the Collection <span aria-hidden>→</span></Link>
          </div>
          <div className="relative h-80 md:h-[520px]">
            <Image src="/images/hero.jpg" alt="Two models in upcycled denim and linen in a rattan-filled Manila room" fill priority
              sizes="(min-width:768px) 60vw, 100vw" className="object-cover" />
            <div className="absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-linen to-transparent md:block" />
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="text-2xl">Featured Pieces</h2>
          <Link href="/shop" className="text-sm underline underline-offset-4">Shop all</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {featured.map((p) => <ProductCard key={p.id} product={p} market={market} />)}
        </div>
      </section>

      {/* Drop 01 */}
      <section className="bg-sand/60">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2">
          <div className="relative aspect-[16/8] overflow-hidden rounded-lg">
            <Image src="/images/lineup.jpg" alt="Drop 01 lineup on dress forms" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div>
            <p className="eyebrow">Now live</p>
            <h2 className="mt-3 font-serif text-5xl">Drop 01: Rewoven Heritage</h2>
            <p className="mt-4 max-w-md text-muted">
              A terno bolero built from seven pairs of jeans. A corset cut around a 1960s calado tablecloth. Pieces cut from what our grandmothers kept.
            </p>
            <Link href="/drop-01" className="btn-outline mt-8">See the drop</Link>
          </div>
        </div>
      </section>

      {/* Materials */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <p className="eyebrow">What we work with</p>
        <h2 className="mt-3 max-w-2xl font-serif text-4xl">Natural fibres from across the islands, and fabric that already had a life.</h2>
        <div className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {materials.slice(0, 10).map((m) => (
            <div key={m.id} className="border-t border-sand pt-4">
              <p className="font-serif text-xl">{m.name}</p>
              <p className="mt-1 text-xs text-muted">{m.origin}{m.is_upcycled ? " · reclaimed" : ""}</p>
            </div>
          ))}
        </div>
        <Link href="/craft" className="mt-10 inline-block text-sm underline underline-offset-4">Read about our craft</Link>
      </section>

      {/* Promise strip */}
      <section className="border-y border-sand bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 text-center sm:grid-cols-3">
          {[
            ["Made by hand", "Every piece is cut and sewn in our Quezon City atelier with artisan partners."],
            ["Shipped worldwide", `Prices shown in ${market.currency_code}${market.tax_inclusive ? ", taxes included" : ", duties calculated at delivery"}.`],
            ["Fully traceable", "Every piece tells you what it was before, what it is made of and who made it."],
          ].map(([t, d]) => (
            <div key={t}>
              <p className="font-serif text-2xl">{t}</p>
              <p className="mx-auto mt-2 max-w-xs text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
