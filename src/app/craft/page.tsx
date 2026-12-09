import Image from "next/image";
import type { Metadata } from "next";
import { getArtisans, getMaterials } from "@/lib/catalog";

export const metadata: Metadata = { title: "Our Craft" };

export default async function Craft() {
  const [materials, artisans] = await Promise.all([getMaterials(), getArtisans()]);
  return (
    <div>
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2">
        <div>
          <p className="eyebrow">Our Craft</p>
          <h1 className="mt-3 font-serif text-5xl leading-tight">Nothing new where something beautiful already exists.</h1>
          <p className="mt-6 text-muted leading-relaxed">
            We start with what is already here: heirloom calado linens from estate sales, piña offcuts from barong workshops, Inabel remnants too short for a blanket, and vintage denim from ukay-ukay markets. Our atelier takes each one apart and cuts it into something you will keep for decades.
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
          <Image src="/images/products/calado-corset-top.jpg" alt="Calado corset on a dress form" fill className="object-cover" sizes="(min-width:768px) 50vw, 100vw" />
        </div>
      </section>

      <section id="materials" className="bg-linen">
        <div className="mx-auto max-w-7xl px-5 py-16">
          <h2 className="font-serif text-4xl">Materials</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((m) => (
              <div key={m.id} className="rounded-lg border border-sand bg-white p-6">
                <div className="flex items-center justify-between">
                  <p className="font-serif text-2xl">{m.name}</p>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] ${m.is_upcycled ? "bg-indigo text-cream" : "bg-sand"}`}>
                    {m.is_upcycled ? "Reclaimed" : "Natural fibre"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{m.origin}</p>
                <p className="mt-3 text-sm leading-relaxed">{m.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="artisans" className="mx-auto max-w-7xl px-5 py-16">
        <h2 className="font-serif text-4xl">The hands behind it</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {artisans.map((a) => (
            <div key={a.id} className="border-t border-sand pt-6">
              <p className="eyebrow">{a.craft} · {a.region}</p>
              <p className="mt-2 font-serif text-2xl">{a.name}</p>
              <p className="mt-2 text-sm text-muted leading-relaxed">{a.bio}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
