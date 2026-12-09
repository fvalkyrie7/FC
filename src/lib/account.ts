import "server-only";
import { createClient } from "./supabase/server";
import { getProductsByIds } from "./catalog";
import type { Order, Product } from "./types";

const ORDER_SELECT = "id, order_number, status, market_code, currency_code, subtotal, shipping_total, tax_total, total, shipping_method, shipping_address, placed_at, order_items(id, product_id, product_name, size, image_url, unit_price, quantity, line_total)";

export async function getMyOrders(): Promise<Order[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).order("placed_at", { ascending: false });
  if (error) throw error;
  return data as unknown as Order[];
}

export async function getMyOrder(orderNumber: string): Promise<Order | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("order_number", orderNumber).maybeSingle();
  if (error) throw error;
  return data as unknown as Order | null;
}

export async function getMyProfile() {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("full_name, email, phone, marketing_opt_in, created_at").maybeSingle();
  return data as { full_name: string | null; email: string | null; phone: string | null; marketing_opt_in: boolean; created_at: string } | null;
}

/** Picks from the recommend_products() database function, with the reason for each. */
export async function getRecommendations(market: string, limit = 8): Promise<{ product: Product; reason: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("recommend_products", { p_market: market, p_limit: limit });
  if (error) throw error;
  const rows = (data ?? []) as { product_id: string; reason: string }[];
  const products = await getProductsByIds(market, rows.map((r) => r.product_id));
  return rows.flatMap((r) => {
    const product = products.find((p) => p.id === r.product_id);
    return product ? [{ product, reason: r.reason }] : [];
  });
}
