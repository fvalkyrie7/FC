"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProductsByIds } from "@/lib/catalog";
import { getCurrentMarket, MARKET_COOKIE } from "@/lib/market";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { BagLine } from "@/components/bag";

export async function setMarket(code: string) {
  const jar = await cookies();
  jar.set(MARKET_COOKIE, code, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) await supabase.from("profiles").update({ market_code: code }).eq("id", data.user.id);
  }
  revalidatePath("/", "layout");
}

export type PricedLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  size: string;
  image: string | null;
  quantity: number;
  unitPrice: number | null;
  inStock: number;
};

/** Prices the bag in the shopper's current market, straight from the database. */
export async function priceBag(lines: BagLine[]) {
  const { market } = await getCurrentMarket();
  const products = await getProductsByIds(market.code, [...new Set(lines.map((l) => l.productId))]);
  const priced: PricedLine[] = lines.flatMap((l) => {
    const p = products.find((x) => x.id === l.productId);
    const v = p?.variants.find((x) => x.id === l.variantId);
    if (!p || !v) return [];
    return [{
      variantId: v.id, productId: p.id, slug: p.slug, name: p.name, size: v.size,
      image: p.images[0]?.url ?? null, quantity: l.quantity,
      unitPrice: p.price?.amount ?? null, inStock: v.stock,
    }];
  });
  return { market, lines: priced };
}

export type CheckoutState = { error?: string; orderNumber?: string };

export async function placeOrder(input: {
  lines: BagLine[];
  shippingRateId: string;
  address: Record<string, string>;
}): Promise<CheckoutState> {
  if (!isSupabaseConfigured) return { error: "Checkout needs the Supabase connection (preview mode)." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Please sign in to check out." };
  const { market } = await getCurrentMarket();
  const required = ["full_name", "line1", "city", "country_code"];
  if (required.some((k) => !input.address[k]?.trim())) return { error: "Please complete your shipping address." };

  const { data, error } = await supabase.rpc("place_order", {
    p_market: market.code,
    p_items: input.lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
    p_shipping_rate_id: input.shippingRateId,
    p_shipping_address: input.address,
  });
  if (error) return { error: error.message };
  const row = Array.isArray(data) ? data[0] : data;
  revalidatePath("/account");
  return { orderNumber: row?.order_number };
}

export async function claimDemoOrders() {
  const supabase = await createClient();
  const { error } = await supabase.rpc("claim_demo_orders");
  if (error) throw new Error(error.message);
  revalidatePath("/account");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  await supabase.from("profiles").update({
    full_name: String(formData.get("full_name") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    marketing_opt_in: formData.get("marketing_opt_in") === "on",
  }).eq("id", data.user.id);
  revalidatePath("/account");
}
