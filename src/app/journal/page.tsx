import type { Metadata } from "next";

export const metadata: Metadata = { title: "Journal" };

// Placeholder editorial. Move to a CMS or a `journal_posts` table when ready.
const POSTS = [
  { id: "calado", tag: "Craft", title: "Saving calado: a weekend at the Lumban estate sales", body: "How a 1960s tablecloth became the Heirloom Calado Corset, and why we never cut through the openwork." },
  { id: "pina", tag: "Materials", title: "Piña, the fabric of pineapples", body: "From leaf to loom in Kalibo, and what happens to the offcuts a barong workshop throws away." },
  { id: "shipping", tag: "Help", title: "Shipping & duties", body: "We ship from Manila. Prices outside the Philippines are set per market. Where prices are shown without tax, local duties may be collected on delivery." },
  { id: "care", tag: "Help", title: "Caring for natural fibres", body: "Hand wash cold, dry in the shade, steam rather than iron piña. Store calado flat, wrapped in cotton." },
];

export default function Journal() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <p className="eyebrow">Journal</p>
      <h1 className="mt-3 font-serif text-5xl">Notes from the atelier</h1>
      <div className="mt-12 divide-y divide-sand border-y border-sand">
        {POSTS.map((p) => (
          <article key={p.id} id={p.id} className="py-8">
            <p className="eyebrow">{p.tag}</p>
            <h2 className="mt-2 font-serif text-3xl">{p.title}</h2>
            <p className="mt-3 text-muted leading-relaxed">{p.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
