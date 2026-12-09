import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getCurrentMarket } from "@/lib/market";
import { getShippingRates } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default async function Checkout() {
  if (!isSupabaseConfigured) {
    return <p className="mx-auto max-w-xl px-5 py-20 text-center text-muted">Checkout is available once Supabase is connected.</p>;
  }
  const user = await requireUser("/checkout");
  const { market } = await getCurrentMarket();
  const rates = await getShippingRates(market.code);
  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <h1 className="font-serif text-5xl">Checkout</h1>
      <p className="mt-2 text-sm text-muted">Signed in as {user.email} · shipping to {market.name} · prices in {market.currency_code}</p>
      <CheckoutForm rates={rates} defaultName={user.name ?? ""} defaultCountry={market.code === "EU" ? "" : market.code} />
    </div>
  );
}
