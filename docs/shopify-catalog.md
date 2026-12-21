# The wheel catalog, and how it becomes a Shopify store

Built once, in a shape the site and a Shopify import can both read, so the
catalog is not modeled twice.

## The pipeline

```
~/Desktop/DROOOLY Wheel & Tire/Catalog/brands/<brand>/<category>.json   dealer pulls, outside the repo
                      |
                      |  node tools/build-catalog.js
                      v
data/catalog/<brand>/<category>.json                                    normalized, one shape
data/catalog/index.json                                                 counts and known gaps
                      |
                      |  node tools/shopify-export.js
                      v
dist/shopify/products.csv                                               Shopify product import
```

`data/catalog/` is **generated**. `tools/build-catalog.js` wipes it on every
run so a model dropped from a pull cannot linger, so nothing hand-maintained
goes in there. The brand clearances live at `data/catalog-authorized.json`
for that reason.

The source folder stays outside the repo on purpose: it carries dealer cost
and margin in `_private/`, and this repo is public on GitHub. Nothing in
`_private/` is read, and no cost field exists anywhere downstream.

## Two suppliers, one shape

Wheel Pros and Allied publish different records. After `build-catalog.js`
they are the same shape, and the supplier is a field, never something a
customer sees. Customers buy Fuel, MTX and Raceline.

Rebuilt 2026-12-18: 31 brands, 1,219 models, 26,785 variants. 24,330 of those
are Wheel Pros, 2,455 Allied. **Allied is now the complete set** from the
logged-in pull and carries every spec: load rating, center bore, center cap,
UPC, weight, MSRP and stock by warehouse. Wheel Pros gained construction,
beadlock, dual-drill flags and the 5-lug truck patterns.

A model is one wheel style. `finishes` holds its color options, each with
its own photos and every size, bolt pattern and offset that color comes in.
That is the homepage flow already: style, then configuration, then color.

Every variant carries every spec key, so a `null` is a visible gap rather
than a missing field.

## What becomes a product

**One product per style and finish.** Fuel Blitz in Gloss Black is one
product; Gloss Black Milled is another. Handle is
`<brand>-<model>-<finish>`.

A style filed under two categories is still one product. Fuel's Blitz Gloss
Black appears in both `dually.json` (8.25" widths) and `truck-suv.json`
(single widths), because it is one wheel sold in both. The export merges
those and tags the product with both categories. 63 products merge this way.

**Variants are size, bolt pattern and offset**, which is exactly Shopify's
three option slots:

| Option | Value | Notes |
|---|---|---|
| 1 | Size | `22X8.25`, always diameter by width |
| 2 | Bolt Pattern | `8X165.1`. A dual-drilled wheel keeps both in the one string: `8X165.1/8X170` |
| 3 | Offset | `-240mm`, or the label Allied prints for a dually kit, `105F/-185R`. Dropped when no variant has an offset |

A dually kit is drilled differently front and rear, so it has two offsets and
no single number to state. `offset_mm` stays null on those, `offset_front_mm`
and `offset_rear_mm` carry the real figures, and the option value is the label
Allied prints.

Shopify's CSV importer takes 100 variants per product. 18 styles run past it,
to 400. Those split by bolt pattern and diameter, which is how someone shops
anyway, since they know their bolt pattern. The handle gains a suffix and the
title gains `8X180 24"`. 646 products come from splitting, and the worst after
the split is 95 variants.

The export is 3,158 products over 27,767 CSV rows, and 68 style and finish
pairs filed under two categories merge into one product.

## Field mapping

Native Shopify columns:

| Shopify column | From |
|---|---|
| Variant SKU | supplier SKU |
| Variant Barcode | `upc` |
| Variant Grams | `weight_lbs`, converted |
| Variant Price | `price`, from one of three permitted sources. See below |
| Variant Inventory Tracker | blank, these drop-ship |
| Variant Inventory Policy | `continue` |
| Vendor | brand name |
| Type | primary category, e.g. `Dually Wheels` |
| Tags | category, config, lug counts, bolt patterns, diameters, construction, `beadlock`, `call-for-price` |
| Status / Published | always `draft` / `FALSE` |

Metafields. `spec.*` is safe to show. **`ops.*` must never be exposed to the
Storefront API or rendered by a theme**, because `ops.supplier` names Wheel
Pros and Allied.

| Metafield | Type | Level |
|---|---|---|
| `spec.construction` | single_line_text_field | product |
| `spec.finish_full` | single_line_text_field | product |
| `spec.style_code` | single_line_text_field | product |
| `spec.diameter_in`, `spec.width_in` | number_decimal | variant |
| `spec.lug_count` | number_integer | variant |
| `spec.bolt_pattern` | single_line_text_field | variant |
| `spec.bolt_patterns` | single_line_text_field | variant, both drillings |
| `spec.dual_drilled` | boolean | variant, stated by the supplier |
| `spec.offset_mm`, `spec.offset_front_mm`, `spec.offset_rear_mm`, `spec.backspacing_in`, `spec.center_bore_mm` | number_decimal | variant |
| `spec.offset_label` | single_line_text_field | variant, e.g. `105F/-185R` |
| `spec.beadlock` | boolean | variant |
| `spec.load_rating_lbs` | number_integer | both |
| `spec.weight_lbs`, `spec.lip_depth_in` | number_decimal | variant |
| `spec.cap_part_no` | single_line_text_field | variant |
| `ops.supplier`, `ops.price_basis`, `ops.source_url` | text / url | product |
| `ops.call_for_price`, `ops.supplier_sku` | boolean / text | variant |
| `ops.stock_total` | number_integer | variant, Allied warehouses summed |

## Price, which is the rule that matters

A number reaches `Variant Price` from exactly three places, and from nowhere
else. Everything else exports at `0.00` with the `call-for-price` tag and
`ops.call_for_price = true`. Which one a variant used is recorded in
`ops.price_basis`, so any price on the site can be traced back to its source.

1. **`map`, the Wheel Pros MAP figure** taken straight from DealerLine. 11,743
   variants.
2. **`brand-advertised`, the price an Allied brand advertises on its own
   storefront.** Allied's MAP letter makes MAP a floor that governs advertising
   only, so a price the brand itself advertises cannot sit below the brand's
   own floor. 2,382 variants. Allied's own figure is the MSRP and is never
   printed: it is kept as `supplier_list_price` so the number is not lost.
3. **`supplier-published`, the price Wheel Pros publishes on wheelpros.com**
   for a SKU whose DealerLine MAP we do not hold. Across every SKU priced on
   both sides the two agreed exactly, 120 of 120, so the published figure is
   MAP. It keeps its own label anyway, because for a SKU our dealer pull never
   priced, nothing has verified it against a MAP sheet. 4,543 variants.

The dealer cost Allied and Wheel Pros also show stays in the source folder's
`_private/` and appears in no file here.

8,180 of 26,785 variants are on call for price today, which is 30.3%. A theme
that renders `0.00` as "Free" would be a real problem, so the storefront must
branch on the `call-for-price` tag before it prints a price.

Both published-price snapshots go stale. Re-run
`node tools/pull-allied-advertised.mjs` and
`node tools/pull-wheelpros-public.mjs` before any price is published.

## The brand gate

`tools/shopify-export.js` exports only brands marked `cleared` in
`data/catalog-authorized.json`. Everything else needs `--include-pending`,
which writes a file named `products-INCLUDES-PENDING-BRANDS.csv` into
`dist/` and is for staging review only.

**Every brand is `pending` right now.** The dealer chat reports Wheel Pros
and Allied/Raceline as live, while LAUNCH-CHECKLIST says the Raceline
application is unfinished and Price Designs is unsigned, and `brands.js`
already carries `authorized: true` for six brands. Those three disagree, so
nothing is marked cleared until Chris says which agreements are signed.

## Still missing

These live only on each supplier's product page, so the search-results pull
cannot see them. They are `null` everywhere and counted in
`data/catalog/index.json`:

- `load_rating_lbs` on Wheel Pros wheels. 24,339 of 26,785 variants, 90.9%.
  Allied publishes it, so all 2,455 Allied variants are covered.
- `backspacing_in` and `lip_depth_in` on both suppliers.
- `cap_part_no`, `upc` and `weight_lbs` on Wheel Pros. Allied carries all three.
- `construction` on 69 of 1,219 models, which is DealerLine listing none for
  about 2,900 SKUs. The supplier now states it, in seven exact spellings that
  are mapped rather than guessed. "Forged Aluminum" is carried as plain
  `forged`, because the supplier says forged without saying how many pieces,
  and 1-piece, monoblock and 2-piece are different wheels. Allied states none,
  so its description is read, and only when it names a real type.

**The load rating gap blocks CLAUDE.md rule 5.** The tow and haul hard stop
needs that number, and it cannot run on a Wheel Pros wheel until a
product-page pull or a data feed fills it. It must not be guessed.

The Wheel Pros pull now covers 5x127, 5x139.7, 5x150 and 5x135, roughly 95%
of DealerLine's count for those patterns. Photos still point at the suppliers'
CDNs and need mirroring into `assets/` before launch.
