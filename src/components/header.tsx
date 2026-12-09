import Link from "next/link";
import { getCurrentMarket } from "@/lib/market";
import { getUser } from "@/lib/auth";
import { BagLink } from "./bag-link";
import { MarketSelector } from "./market-selector";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/craft", label: "Our Craft" },
  { href: "/drop-01", label: "Drop 01" },
  { href: "/journal", label: "Journal" },
];

export async function Header() {
  const [{ market, markets }, user] = await Promise.all([getCurrentMarket(), getUser()]);
  return (
    <header className="sticky top-0 z-30 border-b border-sand/70 bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <Link href="/" className="font-serif text-xl tracking-[0.08em] uppercase sm:text-2xl">
          Fashion Collection
        </Link>
        <nav className="hidden gap-8 text-sm md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-rattan-dark">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/shop" aria-label="Search" className="hidden hover:text-rattan-dark sm:block">
            <SearchIcon />
          </Link>
          <MarketSelector current={market.code} markets={markets.map((m) => ({ code: m.code, name: m.name, currency: m.currency_code }))} />
          <Link href={user ? "/account" : "/login"} aria-label="Account" className="flex items-center gap-2 hover:text-rattan-dark">
            {user?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar} alt="" className="h-7 w-7 rounded-full" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon />
            )}
          </Link>
          <BagLink />
        </div>
      </div>
      <nav className="flex justify-center gap-6 border-t border-sand/70 py-2 text-sm md:hidden">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}>
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
function UserIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}
