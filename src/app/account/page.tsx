import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getMyOrders, getMyProfile, getRecommendations } from "@/lib/account";
import { getCurrentMarket } from "@/lib/market";
import { formatDate, formatPrice } from "@/lib/format";
import { StatusPill } from "@/components/status-pill";
import { ProductCard } from "@/components/product-card";
import { claimDemoOrders, signOut, updateProfile } from "@/app/actions";

export const metadata: Metadata = { title: "My account" };

export default async function Account() {
  const user = await requireUser("/account");
  const { market, markets } = await getCurrentMarket();
  const [orders, recs, profile] = await Promise.all([getMyOrders(), getRecommendations(market.code, 8), getMyProfile()]);
  const marketFor = (code: string) => markets.find((m) => m.code === code) ?? market;
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const firstName = (profile?.full_name ?? user.name ?? "").split(" ")[0];

  return (
    <div className="mx-auto max-w-7xl px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="mt-2 font-serif text-5xl">{firstName ? `Mabuhay, ${firstName}` : "Mabuhay"}</h1>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
        </div>
        <form action={signOut}><button className="btn-outline px-4 py-2">Sign out</button></form>
      </div>

      {/* Orders */}
      <section className="mt-12">
        <h2 className="text-2xl">Your orders</h2>
        {orders.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-sand bg-white p-8 text-center">
            <p className="text-muted">No orders yet. When you buy a piece, it will appear here with its story.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/shop" className="btn">Start shopping</Link>
              {demo && (
                <form action={claimDemoOrders}>
                  <button className="btn-outline">Load sample orders (demo)</button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 divide-y divide-sand overflow-hidden rounded-lg border border-sand bg-white">
            {orders.map((o) => {
              const m = marketFor(o.market_code);
              return (
                <Link key={o.id} href={`/account/orders/${o.order_number}`} className="flex flex-wrap items-center gap-4 p-5 hover:bg-linen/60">
                  <div className="flex -space-x-3">
                    {o.order_items.slice(0, 3).map((i) => (
                      <div key={i.id} className="relative h-16 w-14 overflow-hidden rounded border-2 border-white bg-linen">
                        {i.image_url && <Image src={i.image_url} alt="" fill className="object-cover" sizes="56px" />}
                      </div>
                    ))}
                  </div>
                  <div className="min-w-48 flex-1">
                    <p className="font-medium">{o.order_number}</p>
                    <p className="text-sm text-muted">{o.order_items.map((i) => i.product_name).join(", ")}</p>
                  </div>
                  <p className="text-sm text-muted">{formatDate(o.placed_at)}</p>
                  <StatusPill status={o.status} />
                  <p className="w-28 text-right font-medium">{formatPrice(o.total, m)}</p>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Recommendations */}
      <section className="mt-16">
        <h2 className="text-2xl">{orders.length ? "Picked for you" : "Start with these"}</h2>
        <p className="mt-1 text-sm text-muted">
          {orders.length ? "Based on the materials, makers and styles in your past orders." : "Our featured pieces this season."}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {recs.map(({ product, reason }) => <ProductCard key={product.id} product={product} market={market} reason={reason} />)}
        </div>
      </section>

      {/* Profile */}
      <section className="mt-16 max-w-xl">
        <h2 className="text-2xl">Your details</h2>
        <form action={updateProfile} className="mt-6 space-y-3">
          <input name="full_name" defaultValue={profile?.full_name ?? ""} placeholder="Full name" className="input" />
          <input name="phone" defaultValue={profile?.phone ?? ""} placeholder="Mobile number" className="input" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="marketing_opt_in" defaultChecked={profile?.marketing_opt_in} /> Email me early access to new drops
          </label>
          <button className="btn">Save</button>
        </form>
      </section>
    </div>
  );
}
