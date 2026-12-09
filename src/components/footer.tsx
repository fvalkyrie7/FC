import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-sand bg-linen">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-serif text-2xl tracking-[0.08em] uppercase">Fashion Collection</p>
          <p className="mt-3 text-sm text-muted">Conscious style, craftsmanship reimagined. Upcycled in Quezon City with artisan partners across the islands.</p>
        </div>
        <FooterCol title="Shop" links={[["All pieces", "/shop"], ["Drop 01", "/drop-01"], ["The Resort Edit", "/shop?collection=resort-edit"], ["Bags & accessories", "/shop?category=bags"]]} />
        <FooterCol title="About" links={[["Our Craft", "/craft"], ["Journal", "/journal"], ["Materials", "/craft#materials"], ["Artisans", "/craft#artisans"]]} />
        <FooterCol title="Help" links={[["My account", "/account"], ["Shipping & duties", "/journal#shipping"], ["Care guide", "/journal#care"], ["Contact", "mailto:hello@manilarewoven.com"]]} />
      </div>
      <p className="border-t border-sand py-5 text-center text-xs text-muted">© {new Date().getFullYear()} Fashion Collection. Made by hand in the Philippines.</p>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="hover:text-rattan-dark">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
