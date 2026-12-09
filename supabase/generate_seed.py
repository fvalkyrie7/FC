"""Generates supabase/seed.sql (and placeholder product art) for Manila Rewoven.

Edit the data below, then run:  python3 supabase/generate_seed.py
All prices are PLACEHOLDERS (accessible-luxury tier, ~PHP 4,000-9,000) until the
price tier is decided. International prices = PH price / FX x market markup,
rounded to the market's step, so each market gets a clean, explicit price.
"""
from __future__ import annotations

import math
import pathlib
import uuid

ROOT = pathlib.Path(__file__).resolve().parent.parent
NS = uuid.UUID("6d616e69-6c61-7265-776f-76656e000001")


def uid(kind: str, key: str) -> str:
    return str(uuid.uuid5(NS, f"{kind}:{key}"))


def q(v) -> str:
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


# --- Markets -----------------------------------------------------------------
# code, name, currency, symbol, locale, tax_inclusive, tax_rate, rounding, markup, fx (1 PHP =), sort
MARKETS = [
    ("PH", "Philippines",          "PHP", "₱",   "en-PH", True,  0.12, 50,  1.00, 1.0,     1),
    ("US", "United States",        "USD", "$",   "en-US", False, 0.00, 5,   1.20, 0.0172,  2),
    ("CA", "Canada",               "CAD", "CA$", "en-CA", False, 0.00, 5,   1.20, 0.0240,  3),
    ("GB", "United Kingdom",       "GBP", "£",   "en-GB", True,  0.20, 5,   1.20, 0.0135,  4),
    ("EU", "European Union",       "EUR", "€",   "en-IE", True,  0.21, 5,   1.20, 0.0158,  5),
    ("AU", "Australia & NZ",       "AUD", "A$",  "en-AU", True,  0.10, 5,   1.20, 0.0262,  6),
    ("SG", "Singapore",            "SGD", "S$",  "en-SG", True,  0.09, 5,   1.10, 0.0228,  7),
    ("AE", "Middle East (GCC)",    "AED", "AED", "en-AE", True,  0.05, 10,  1.15, 0.0632,  8),
    ("JP", "Japan",                "JPY", "¥",   "ja-JP", True,  0.10, 500, 1.20, 2.62,    9),
    # HK gets no explicit prices: shows the FX fallback in action.
    ("HK", "Hong Kong",            "HKD", "HK$", "en-HK", True,  0.00, 50,  None, 0.134,  10),
]

COUNTRIES = [
    ("PH", "Philippines", "PH"), ("US", "United States", "US"), ("CA", "Canada", "CA"),
    ("GB", "United Kingdom", "GB"), ("AU", "Australia", "AU"), ("NZ", "New Zealand", "AU"),
    ("SG", "Singapore", "SG"), ("AE", "United Arab Emirates", "AE"), ("SA", "Saudi Arabia", "AE"),
    ("QA", "Qatar", "AE"), ("KW", "Kuwait", "AE"), ("JP", "Japan", "JP"), ("HK", "Hong Kong", "HK"),
    ("IE", "Ireland", "EU"), ("FR", "France", "EU"), ("DE", "Germany", "EU"), ("IT", "Italy", "EU"),
    ("ES", "Spain", "EU"), ("NL", "Netherlands", "EU"), ("BE", "Belgium", "EU"), ("AT", "Austria", "EU"),
    ("PT", "Portugal", "EU"),
]

# market, name, amount, free_over, days min, days max
SHIPPING = [
    ("PH", "Metro Manila & Cebu courier", 250, 7500, 1, 3),
    ("PH", "Provincial standard", 350, 7500, 3, 7),
    ("US", "International express (DHL)", 45, 300, 4, 7),
    ("CA", "International express (DHL)", 55, 400, 4, 8),
    ("GB", "International express (DHL)", 35, 250, 4, 7),
    ("EU", "International express (DHL)", 40, 300, 4, 8),
    ("AU", "International express (DHL)", 50, 400, 3, 6),
    ("SG", "Regional express", 20, 200, 2, 4),
    ("AE", "International express (DHL)", 120, 900, 3, 6),
    ("JP", "Regional express", 3500, 30000, 2, 5),
    ("HK", "Regional express", 180, 1500, 2, 4),
]

CATEGORIES = [
    ("tops", "Tops & Barong", 1), ("outerwear", "Outerwear", 2), ("bottoms", "Trousers & Skirts", 3),
    ("dresses", "Dresses", 4), ("bags", "Bags", 5), ("accessories", "Accessories", 6),
]

COLLECTIONS = [
    ("drop-01", "Drop 01: Rewoven Heritage", "drop",
     "Pieces cut from what our grandmothers kept.",
     "Our first drop reworks heirloom calado linens, piña offcuts and vintage denim into resort pieces made for the tropics. Most are one of one.",
     "/images/lineup.jpg", "2026-11-15"),
    ("resort-edit", "The Resort Edit", "edit",
     "Breathable, island-ready, made to travel.",
     "Lightweight natural fibres for long lunches, beach weddings and the flight home.",
     "/images/hero.jpg", None),
]

MATERIALS = [
    ("pina-silk-organza", "Piña-silk organza", "Kalibo, Aklan", "Sheer fabric hand-loomed from pineapple-leaf fibre blended with silk. We use offcuts from barong workshops.", True),
    ("abaca", "Abaca", "Bicol", "Manila hemp, one of the strongest natural fibres, stripped and woven by hand.", False),
    ("inabel", "Inabel", "Paoay, Ilocos Norte", "Handwoven Ilocano cotton on pedal looms, bought as end-of-bolt remnants.", True),
    ("deadstock-linen", "Deadstock linen", "Manila garment district", "Surplus linen bolts from export factories that would otherwise be landfilled.", True),
    ("vintage-denim", "Vintage denim", "Ukay-ukay markets", "Pre-loved jeans sourced from Philippine thrift markets, washed and taken apart by hand.", True),
    ("calado", "Calado embroidered linen", "Lumban, Laguna", "Heirloom table linens with hand-cut calado openwork, rescued from estate sales.", True),
    ("banig", "Banig", "Basey, Samar", "Tikog grass mats woven by hand, re-cut as panels.", False),
    ("reclaimed-leather", "Reclaimed leather", "Marikina", "Leather offcuts from Marikina shoemakers.", True),
    ("capiz", "Capiz shell", "Roxas, Capiz", "Translucent windowpane-oyster shell, from shell-craft workshop seconds.", True),
    ("deadstock-cotton", "Deadstock striped cotton", "Manila garment district", "Shirting cotton from cancelled export orders.", True),
]

ARTISANS = [
    ("lumban-calado-guild", "Lumban Calado Guild", "Lumban", "Laguna", "Calado embroidery",
     "A circle of embroiderers who restore and re-stitch the heirloom linens we rescue."),
    ("paoay-weavers", "Paoay Inabel Weavers", "Paoay", "Ilocos Norte", "Inabel weaving",
     "Third-generation pedal-loom weavers who sell us end-of-bolt remnants and weave our custom stripes."),
    ("basey-banig", "Basey Banig Weavers", "Basey", "Samar", "Banig weaving",
     "Women's cooperative weaving tikog-grass banig, paid above fair-trade rates."),
    ("qc-atelier", "Manila Rewoven Atelier", "Quezon City", "Metro Manila", "Patternmaking & reconstruction",
     "Our studio team, who take garments apart and cut each piece by hand."),
    ("kalibo-pina", "Kalibo Piña Loomers", "Kalibo", "Aklan", "Piña weaving",
     "Piña weavers whose barong workshop offcuts become our panels and trims."),
]

CLOTHING = ["XS", "S", "M", "L", "XL"]

# slug, name, subtitle, category, collection, artisan, fit, one_of_a_kind, PH price, compare_at,
# featured, hours, upcycled_from, image, materials [(slug, pct)], sizes {size: stock}, description, story
PRODUCTS = [
    ("reconstructed-denim-terno-bolero", "Reconstructed Denim Terno Bolero", "Butterfly-sleeve bolero in vintage denim and piña-silk organza",
     "outerwear", "drop-01", "qc-atelier", "women", True, 8900, None, True, 26,
     "Seven pairs of vintage jeans and piña-silk organza offcuts", "denim-terno-bolero.jpg",
     [("vintage-denim", 85), ("pina-silk-organza", 15)], {"S": 1},
     "A cropped, structured bolero with the terno's signature butterfly sleeve, pieced from seven pairs of vintage jeans. Lined at the shoulders with piña-silk organza.",
     "Each bolero is cut from a different set of jeans, so the fades and patch layout are unique to this piece."),
    ("patchwork-deadstock-barong-shirt", "Patchwork Deadstock Barong Shirt", "Short-sleeve barong in striped deadstock cotton and piña panels",
     "tops", "drop-01", "qc-atelier", "unisex", False, 5800, None, True, 9,
     "Cancelled export shirting and barong workshop offcuts", "patchwork-barong-shirt.jpg",
     [("deadstock-cotton", 60), ("vintage-denim", 25), ("pina-silk-organza", 15)], {"S": 2, "M": 3, "L": 2, "XL": 1},
     "A relaxed barong shirt patched from striped deadstock cotton, denim and piña panels. Mother-of-pearl buttons.",
     "Cut in small runs: panel placement shifts from shirt to shirt."),
    ("inabel-linen-resort-trousers", "Inabel & Linen Resort Trousers", "High-waisted wide-leg trousers in handwoven Inabel and deadstock linen",
     "bottoms", "resort-edit", "paoay-weavers", "unisex", False, 6200, None, True, 11,
     "Inabel end-of-bolt remnants and surplus linen", "inabel-resort-trousers.jpg",
     [("inabel", 55), ("deadstock-linen", 45)], {"XS": 1, "S": 2, "M": 2, "L": 1},
     "Breezy, high-waisted wide-leg trousers patched in terracotta Inabel stripes and natural linen. Side pockets, hidden button fly.",
     "The Inabel is bought from Paoay weavers as remnants too short for blankets."),
    ("heirloom-calado-corset-top", "Heirloom Calado Corset Top", "Sculptural corset cut from vintage calado table linens",
     "tops", "drop-01", "lumban-calado-guild", "women", True, 7800, None, True, 22,
     "A 1960s calado tablecloth from a Laguna estate sale", "calado-corset-top.jpg",
     [("calado", 80), ("deadstock-linen", 20)], {"M": 1},
     "An asymmetric boned corset top cut around the original calado openwork of an heirloom tablecloth. Lace-up back.",
     "Restored and re-stitched by the Lumban Calado Guild before being cut."),
    ("banig-leather-weekender-tote", "Banig & Reclaimed Leather Weekender Tote", "Checkerboard weekender in Samar banig and Marikina leather",
     "bags", "resort-edit", "basey-banig", "unisex", False, 8500, None, True, 14,
     "Marikina shoemaker leather offcuts", "banig-weekender-tote.jpg",
     [("banig", 50), ("reclaimed-leather", 50)], {"One Size": 3},
     "A structured weekender in alternating banig and reclaimed leather squares, with rolled leather handles and a cotton-lined interior.",
     "The banig is woven to size by the Basey cooperative; the leather is offcut from Marikina shoe workshops."),
    ("relaxed-pina-barong-tagalog", "Relaxed Piña Barong Tagalog", "Unisex barong with deadstock striped bib and cuffs",
     "tops", "drop-01", "kalibo-pina", "unisex", False, 7200, None, False, 12,
     "Piña workshop offcuts and cancelled export shirting", "pina-barong-tagalog.jpg",
     [("pina-silk-organza", 70), ("deadstock-cotton", 30)], {"S": 1, "M": 2, "L": 2},
     "A relaxed-fit barong tagalog in piña-silk organza with a blue-striped deadstock cotton bib and cuffs.",
     None),
    ("reconstructed-denim-barong-jacket", "Reconstructed Denim Barong Jacket", "Barong-cut jacket with denim yoke and calado front",
     "outerwear", "drop-01", "qc-atelier", "unisex", True, 8200, None, False, 20,
     "Vintage denim and an heirloom calado runner", "denim-barong-jacket.jpg",
     [("calado", 60), ("vintage-denim", 40)], {"L": 1},
     "A barong-cut overshirt jacket with a vintage denim yoke and a front panel of heirloom calado embroidery.",
     None),
    ("patchwork-linen-midi-dress", "Patchwork Linen Midi Dress", "Tiered sundress in indigo and natural deadstock linen",
     "dresses", "resort-edit", "qc-atelier", "women", False, 6800, None, False, 10,
     "Surplus linen bolts and denim", "patchwork-midi-dress.jpg",
     [("deadstock-linen", 80), ("vintage-denim", 20)], {"XS": 1, "S": 2, "M": 2, "L": 1},
     "A tiered midi sundress patched in indigo, chambray and natural linen, with adjustable straps and pockets.",
     None),
    ("upcycled-denim-tote", "Upcycled Denim Tote", "Everyday tote in two-tone vintage denim",
     "bags", None, "qc-atelier", "unisex", False, 4200, None, False, 4,
     "Two pairs of vintage jeans", "upcycled-denim-tote.jpg",
     [("vintage-denim", 100)], {"One Size": 6},
     "A roomy everyday tote pieced from two contrasting washes of vintage denim, with an inner pocket.",
     None),
    ("abaca-fringe-clutch", "Abaca Fringe Clutch", "Hand-knotted abaca clutch with leather trim",
     "accessories", "resort-edit", "basey-banig", "women", False, 4500, None, False, 8,
     "Marikina leather offcuts", None,
     [("abaca", 80), ("reclaimed-leather", 20)], {"One Size": 4},
     "A soft envelope clutch in hand-knotted abaca with a fringed flap and reclaimed leather piping.",
     None),
    ("capiz-shell-drop-earrings", "Capiz Shell Drop Earrings", "Lightweight capiz drops on brass hooks",
     "accessories", None, "kalibo-pina", "women", False, 2400, None, False, 2,
     "Shell-craft workshop seconds", None,
     [("capiz", 100)], {"One Size": 10},
     "Featherlight earrings in translucent capiz shell, cut from shell-craft workshop seconds.",
     None),
    ("inabel-wrap-skirt", "Inabel Wrap Skirt", "Midi wrap skirt in indigo Inabel stripes",
     "bottoms", "drop-01", "paoay-weavers", "women", False, 5400, 6200, False, 7,
     "Inabel end-of-bolt remnants", None,
     [("inabel", 100)], {"XS": 1, "S": 2, "M": 2, "L": 1},
     "A tie-waist midi wrap skirt in handwoven indigo Inabel.",
     None),
    ("calado-linen-camp-shirt", "Calado Linen Camp Shirt", "Camp-collar shirt with calado pocket",
     "tops", "resort-edit", "lumban-calado-guild", "men", False, 5600, None, False, 8,
     "Surplus linen and calado napkins", None,
     [("deadstock-linen", 85), ("calado", 15)], {"M": 2, "L": 3, "XL": 2},
     "A boxy camp-collar shirt in deadstock linen, with a chest pocket cut from a vintage calado napkin.",
     None),
    ("pina-organza-overshirt", "Piña Organza Overshirt", "Sheer layering overshirt with Inabel trims",
     "outerwear", "drop-01", "kalibo-pina", "unisex", True, 8800, None, False, 18,
     "Piña workshop offcuts", None,
     [("pina-silk-organza", 85), ("inabel", 15)], {"M": 1},
     "A sheer, collarless overshirt in pieced piña-silk organza, bound in Inabel stripes.",
     None),
    ("deadstock-linen-shift-dress", "Deadstock Linen Shift Dress", "Clean-lined shift in terracotta linen",
     "dresses", "resort-edit", "qc-atelier", "women", False, 5900, None, False, 7,
     "Surplus linen bolts", None,
     [("deadstock-linen", 100)], {"XS": 1, "S": 2, "M": 3, "L": 1},
     "A sleeveless shift dress in terracotta deadstock linen with a keyhole back.",
     None),
    ("banig-belt-bag", "Banig Belt Bag", "Hands-free belt bag in banig and leather",
     "bags", None, "basey-banig", "unisex", False, 4800, None, False, 6,
     "Marikina leather offcuts", None,
     [("banig", 60), ("reclaimed-leather", 40)], {"One Size": 5},
     "A compact belt bag in woven banig with a reclaimed leather strap and brass hardware.",
     None),
]

PALETTE = ["#C9A27A", "#8B5E3C", "#2F4A6D", "#B5562F", "#D9C8AE", "#6E7F5B"]


def placeholder_svg(name: str, i: int) -> str:
    a, b = PALETTE[i % len(PALETTE)], PALETTE[(i + 2) % len(PALETTE)]
    words = name.split()
    lines = [" ".join(words[: len(words) // 2 + len(words) % 2]), " ".join(words[len(words) // 2 + len(words) % 2 :])]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
  <defs>
    <pattern id="weave" width="40" height="40" patternUnits="userSpaceOnUse">
      <rect width="40" height="40" fill="#F3ECE1"/>
      <rect width="20" height="20" fill="{a}" opacity=".35"/>
      <rect x="20" y="20" width="20" height="20" fill="{b}" opacity=".35"/>
      <path d="M0 10h40M0 30h40" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>
    </pattern>
  </defs>
  <rect width="600" height="800" fill="url(#weave)"/>
  <rect x="60" y="300" width="480" height="200" fill="#F7F3EC" opacity=".92"/>
  <text x="300" y="380" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="#2B2620">{lines[0]}</text>
  <text x="300" y="425" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="#2B2620">{lines[1]}</text>
  <text x="300" y="470" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" letter-spacing="3" fill="#8B7B66">PHOTO COMING SOON</text>
</svg>
"""


def market_price(php: float, m) -> float | None:
    _, _, _, _, _, _, _, rounding, markup, fx, _ = m
    if markup is None:
        return None
    if m[0] == "PH":
        return float(php)
    return float(math.ceil(php * fx * markup / rounding) * rounding)


def main() -> None:
    out: list[str] = []
    w = out.append
    w("-- Generated by supabase/generate_seed.py. Edit that file and re-run instead of editing here.")
    w("-- All prices are PLACEHOLDERS until the price tier is decided.\n")
    w("begin;\n")

    w("insert into public.markets (code, name, currency_code, currency_symbol, locale, tax_inclusive, tax_rate, price_rounding, is_default, sort_order) values")
    w(",\n".join(f"  ({q(c)}, {q(n)}, {q(cur)}, {q(sym)}, {q(loc)}, {q(ti)}, {tr}, {r}, {q(c == 'PH')}, {s})"
                 for c, n, cur, sym, loc, ti, tr, r, _mk, _fx, s in MARKETS) + "\non conflict (code) do nothing;\n")

    w("insert into public.fx_rates (currency_code, rate_from_php) values")
    w(",\n".join(f"  ({q(m[2])}, {m[9]})" for m in MARKETS) + "\non conflict (currency_code) do update set rate_from_php = excluded.rate_from_php, updated_at = now();\n")

    w("insert into public.market_countries (country_code, country_name, market_code) values")
    w(",\n".join(f"  ({q(c)}, {q(n)}, {q(m)})" for c, n, m in COUNTRIES) + "\non conflict (country_code) do nothing;\n")

    w("insert into public.shipping_rates (id, market_code, name, amount, free_over, est_days_min, est_days_max, sort_order) values")
    w(",\n".join(f"  ({q(uid('ship', m + n))}, {q(m)}, {q(n)}, {a}, {q(f)}, {d1}, {d2}, {i})"
                 for i, (m, n, a, f, d1, d2) in enumerate(SHIPPING)) + "\non conflict (id) do nothing;\n")

    w("insert into public.categories (id, slug, name, sort_order) values")
    w(",\n".join(f"  ({q(uid('cat', s))}, {q(s)}, {q(n)}, {o})" for s, n, o in CATEGORIES) + "\non conflict (slug) do nothing;\n")

    w("insert into public.collections (id, slug, name, kind, tagline, description, hero_image, launch_at) values")
    w(",\n".join(f"  ({q(uid('col', s))}, {q(s)}, {q(n)}, {q(k)}, {q(t)}, {q(d)}, {q(h)}, {q(l)})"
                 for s, n, k, t, d, h, l in COLLECTIONS) + "\non conflict (slug) do nothing;\n")

    w("insert into public.materials (id, slug, name, origin, description, is_upcycled) values")
    w(",\n".join(f"  ({q(uid('mat', s))}, {q(s)}, {q(n)}, {q(o)}, {q(d)}, {q(u)})" for s, n, o, d, u in MATERIALS) + "\non conflict (slug) do nothing;\n")

    w("insert into public.artisans (id, slug, name, community, region, craft, bio) values")
    w(",\n".join(f"  ({q(uid('art', s))}, {q(s)}, {q(n)}, {q(c)}, {q(r)}, {q(cr)}, {q(b)})" for s, n, c, r, cr, b in ARTISANS) + "\non conflict (slug) do nothing;\n")

    prod_rows, mat_rows, img_rows, var_rows, price_rows = [], [], [], [], []
    img_dir = ROOT / "public" / "images" / "products"
    img_dir.mkdir(parents=True, exist_ok=True)
    for i, p in enumerate(PRODUCTS):
        (slug, name, sub, cat, col, art, fit, ooak, php, cmp, feat, hours, upc, img, mats, sizes, desc, story) = p
        pid = uid("prod", slug)
        prod_rows.append(
            f"  ({q(pid)}, {q(slug)}, {q(name)}, {q(sub)}, {q(desc)}, {q(story)}, {q(upc)}, {q(uid('cat', cat))}, "
            f"{q(uid('col', col) if col else None)}, {q(uid('art', art))}, {q(fit)}, {q(ooak)}, {hours}, "
            f"{q('Hand wash cold or dry clean. Line dry in shade.')}, {q(feat)}, now() - interval '{i} days')")
        for ms, pct in mats:
            mat_rows.append(f"  ({q(pid)}, {q(uid('mat', ms))}, {pct})")
        if img is None:
            img = f"{slug}.svg"
            (img_dir / img).write_text(placeholder_svg(name, i))
        img_rows.append(f"  ({q(uid('img', slug))}, {q(pid)}, {q('/images/products/' + img)}, {q(name)}, 0)")
        order = {s: n for n, s in enumerate(CLOTHING + ["One Size"])}
        for size, stock in sizes.items():
            sku = "MR-" + "".join(x[0] for x in slug.split("-")).upper() + "-" + size.replace(" ", "").upper()
            var_rows.append(f"  ({q(uid('var', slug + size))}, {q(pid)}, {q(sku)}, {q(size)}, {stock}, {order[size]})")
        for m in MARKETS:
            amt = market_price(php, m)
            if amt is None:
                continue
            cmp_amt = market_price(cmp, m) if cmp else None
            price_rows.append(f"  ({q(pid)}, {q(m[0])}, {amt:.2f}, {q(cmp_amt)})")

    w("insert into public.products (id, slug, name, subtitle, description, story, upcycled_from, category_id, collection_id, artisan_id, fit, is_one_of_a_kind, hours_to_make, care, is_featured, created_at) values")
    w(",\n".join(prod_rows) + "\non conflict (slug) do nothing;\n")
    w("insert into public.product_materials (product_id, material_id, share_pct) values")
    w(",\n".join(mat_rows) + "\non conflict do nothing;\n")
    w("insert into public.product_images (id, product_id, url, alt, sort_order) values")
    w(",\n".join(img_rows) + "\non conflict (id) do nothing;\n")
    w("insert into public.product_variants (id, product_id, sku, size, stock, sort_order) values")
    w(",\n".join(var_rows) + "\non conflict (sku) do nothing;\n")
    w("insert into public.product_prices (product_id, market_code, amount, compare_at_amount) values")
    w(",\n".join(price_rows) + "\non conflict (product_id, market_code) do update set amount = excluded.amount, compare_at_amount = excluded.compare_at_amount;\n")

    w("insert into public.app_settings (key, value) values ('demo_mode', 'true') on conflict (key) do nothing;\n")
    w("commit;")
    (ROOT / "supabase" / "seed.sql").write_text("\n".join(out) + "\n")
    print(f"wrote seed.sql: {len(PRODUCTS)} products, {len(price_rows)} prices, {len(MARKETS)} markets")


if __name__ == "__main__":
    main()
