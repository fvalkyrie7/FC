export type Market = {
  code: string;
  name: string;
  currency_code: string;
  currency_symbol: string;
  locale: string;
  tax_inclusive: boolean;
  tax_rate: number;
  is_default: boolean;
};

export type ShippingRate = {
  id: string;
  market_code: string;
  name: string;
  amount: number;
  free_over: number | null;
  est_days_min: number;
  est_days_max: number;
};

export type Category = { id: string; slug: string; name: string };
export type Collection = {
  id: string;
  slug: string;
  name: string;
  kind: "drop" | "edit";
  tagline: string | null;
  description: string | null;
  hero_image: string | null;
  launch_at: string | null;
};
export type Material = {
  id: string;
  slug: string;
  name: string;
  origin: string | null;
  description: string | null;
  is_upcycled: boolean;
};
export type Artisan = {
  id: string;
  slug: string;
  name: string;
  community: string | null;
  region: string | null;
  craft: string | null;
  bio: string | null;
};

export type Price = { amount: number; compare_at_amount: number | null };

export type Product = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  description: string;
  story: string | null;
  upcycled_from: string | null;
  fit: "women" | "men" | "unisex" | null;
  is_one_of_a_kind: boolean;
  hours_to_make: number | null;
  care: string | null;
  is_featured: boolean;
  created_at: string;
  category_id: string;
  collection_id: string | null;
  artisan_id: string | null;
  category: { slug: string; name: string } | null;
  collection: { slug: string; name: string } | null;
  artisan: Artisan | null;
  images: { url: string; alt: string; sort_order: number }[];
  variants: { id: string; size: string; stock: number; sort_order: number }[];
  materials: { share_pct: number | null; material: Material }[];
  /** Price in the requested market (null if not sold there). */
  price: Price | null;
};

export type ProductFilter = {
  category?: string;
  collection?: string;
  featured?: boolean;
  search?: string;
  limit?: number;
};

export type OrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  size: string | null;
  image_url: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type Order = {
  id: string;
  order_number: string;
  status: string;
  market_code: string;
  currency_code: string;
  subtotal: number;
  shipping_total: number;
  tax_total: number;
  total: number;
  shipping_method: string | null;
  shipping_address: Record<string, string> | null;
  placed_at: string;
  order_items: OrderItem[];
};
