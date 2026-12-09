import "server-only";
import snapshot from "@/data/catalog-snapshot.json";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import type {
  Artisan, Category, Collection, Market, Material, Product, ProductFilter, ShippingRate,
} from "./types";

// Everything the storefront reads goes through here. With Supabase keys it
// queries the database; without them it serves the bundled snapshot of
// seed.sql so the design can be previewed (read-only, no sign-in).

type SnapshotProduct = Omit<Product, "price"> & { prices: Record<string, Product["price"]> };
const snap = snapshot as unknown as {
  markets: Market[];
  market_countries: { country_code: string; market_code: string }[];
  shipping_rates: ShippingRate[];
  categories: Category[];
  collections: Collection[];
  materials: Material[];
  artisans: Artisan[];
  products: SnapshotProduct[];
};

const PRODUCT_SELECT = `
  id, slug, name, subtitle, description, story, upcycled_from, fit, is_one_of_a_kind,
  hours_to_make, care, is_featured, created_at, category_id, collection_id, artisan_id,
  category:categories(slug, name),
  collection:collections(slug, name),
  artisan:artisans(*),
  images:product_images(url, alt, sort_order),
  variants:product_variants(id, size, stock, sort_order),
  materials:product_materials(share_pct, material:materials(*))
`;

function tidy(p: Omit<Product, "price">, price: Product["price"]): Product {
  return {
    ...p,
    images: [...(p.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    variants: [...(p.variants ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    materials: [...(p.materials ?? [])].sort((a, b) => (b.share_pct ?? 0) - (a.share_pct ?? 0)),
    price: price ? { amount: Number(price.amount), compare_at_amount: price.compare_at_amount == null ? null : Number(price.compare_at_amount) } : null,
  };
}

async function attachPrices(rows: Omit<Product, "price">[], market: string): Promise<Product[]> {
  if (!rows.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_market_prices")
    .select("product_id, amount, compare_at_amount")
    .eq("market_code", market)
    .in("product_id", rows.map((r) => r.id));
  if (error) throw error;
  const byId = new Map(data.map((d) => [d.product_id as string, d]));
  return rows.map((r) => tidy(r, (byId.get(r.id) as Product["price"]) ?? null));
}

export async function getMarkets(): Promise<Market[]> {
  if (!isSupabaseConfigured) return snap.markets;
  const supabase = await createClient();
  const { data, error } = await supabase.from("markets").select("*").eq("is_active", true).order("sort_order");
  if (error) throw error;
  return data as Market[];
}

export async function resolveMarketCode(country: string | undefined): Promise<string> {
  if (!isSupabaseConfigured) {
    const hit = snap.market_countries.find((c) => c.country_code === country?.toUpperCase());
    return hit?.market_code ?? snap.markets.find((m) => m.is_default)!.code;
  }
  const supabase = await createClient();
  const { data } = await supabase.rpc("resolve_market", { p_country: country ?? "" });
  return (data as string) ?? "PH";
}

export async function getProducts(market: string, f: ProductFilter = {}): Promise<Product[]> {
  if (!isSupabaseConfigured) {
    let list = snap.products;
    if (f.category) list = list.filter((p) => p.category?.slug === f.category);
    if (f.collection) list = list.filter((p) => p.collection?.slug === f.collection);
    if (f.featured) list = list.filter((p) => p.is_featured);
    if (f.search) {
      const s = f.search.toLowerCase();
      list = list.filter((p) => `${p.name} ${p.subtitle} ${p.description}`.toLowerCase().includes(s));
    }
    list = [...list].sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    return list.slice(0, f.limit ?? 100).map(({ prices, ...p }) => tidy(p, prices[market] ?? null));
  }
  const supabase = await createClient();
  let q = supabase.from("products").select(PRODUCT_SELECT)
    .eq("status", "active").order("is_featured", { ascending: false }).order("created_at", { ascending: false });
  if (f.category) {
    const { data: c } = await supabase.from("categories").select("id").eq("slug", f.category).maybeSingle();
    if (!c) return [];
    q = q.eq("category_id", c.id);
  }
  if (f.collection) {
    const { data: c } = await supabase.from("collections").select("id").eq("slug", f.collection).maybeSingle();
    if (!c) return [];
    q = q.eq("collection_id", c.id);
  }
  if (f.featured) q = q.eq("is_featured", true);
  if (f.search) q = q.textSearch("search", f.search, { type: "websearch" });
  q = q.limit(f.limit ?? 100);
  const { data, error } = await q;
  if (error) throw error;
  return attachPrices(data as unknown as Omit<Product, "price">[], market);
}

export async function getProductsByIds(market: string, ids: string[]): Promise<Product[]> {
  if (!ids.length) return [];
  if (!isSupabaseConfigured) {
    return ids.flatMap((id) => {
      const hit = snap.products.find((p) => p.id === id);
      if (!hit) return [];
      const { prices, ...p } = hit;
      return [tidy(p, prices[market] ?? null)];
    });
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).in("id", ids);
  if (error) throw error;
  const priced = await attachPrices(data as unknown as Omit<Product, "price">[], market);
  return ids.flatMap((id) => priced.filter((p) => p.id === id));
}

export async function getProduct(market: string, slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured) {
    const hit = snap.products.find((p) => p.slug === slug);
    if (!hit) return null;
    const { prices, ...p } = hit;
    return tidy(p, prices[market] ?? null);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select(PRODUCT_SELECT).eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return (await attachPrices([data as unknown as Omit<Product, "price">], market))[0];
}

/** "You may also like": same category or shared materials, in stock. */
export async function getRelated(market: string, product: Product, limit = 4): Promise<Product[]> {
  const all = await getProducts(market);
  const mats = new Set(product.materials.map((m) => m.material.slug));
  return all
    .filter((p) => p.id !== product.id && p.variants.some((v) => v.stock > 0))
    .map((p) => ({
      p,
      score:
        (p.category_id === product.category_id ? 3 : 0) +
        p.materials.filter((m) => mats.has(m.material.slug)).length * 2 +
        (p.collection_id && p.collection_id === product.collection_id ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured) return snap.categories;
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, slug, name").order("sort_order");
  if (error) throw error;
  return data;
}

export async function getCollection(slug: string): Promise<Collection | null> {
  if (!isSupabaseConfigured) return snap.collections.find((c) => c.slug === slug) ?? null;
  const supabase = await createClient();
  const { data } = await supabase.from("collections").select("*").eq("slug", slug).maybeSingle();
  return data as Collection | null;
}

export async function getMaterials(): Promise<Material[]> {
  if (!isSupabaseConfigured) return snap.materials;
  const supabase = await createClient();
  const { data, error } = await supabase.from("materials").select("*").order("name");
  if (error) throw error;
  return data as Material[];
}

export async function getArtisans(): Promise<Artisan[]> {
  if (!isSupabaseConfigured) return snap.artisans;
  const supabase = await createClient();
  const { data, error } = await supabase.from("artisans").select("*").order("name");
  if (error) throw error;
  return data as Artisan[];
}

export async function getShippingRates(market: string): Promise<ShippingRate[]> {
  if (!isSupabaseConfigured) return snap.shipping_rates.filter((s) => s.market_code === market);
  const supabase = await createClient();
  const { data, error } = await supabase.from("shipping_rates").select("*")
    .eq("market_code", market).eq("is_active", true).order("sort_order");
  if (error) throw error;
  return data as ShippingRate[];
}
