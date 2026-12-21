#!/usr/bin/env node
/* tools/shopify-export.js
   Writes a Shopify product CSV from data/catalog/, ready to import into a
   staging store. Reads nothing but data/catalog/ — run tools/build-catalog.js
   first.

   One product per style + finish. Variants per size / bolt pattern / offset.
   Everything imports as DRAFT: nothing goes live from an import.

   Brand gate (CLAUDE.md rule 3): only brands marked "cleared" in
   data/catalog-authorized.json are exported. --include-pending exports the
   rest too, for staging review only, and says so in the filename.

   Price gate (CLAUDE.md rule 4): the only number written to Variant Price is
   Wheel Pros MAP. Allied list prices are NOT confirmed as MAP, so those
   variants export at 0.00 with the call-for-price tag, same as a Wheel Pros
   wheel with no MAP. Dealer cost is never read: it is not in this repo.

   Run: node tools/shopify-export.js [--include-pending] [--out dist/shopify] */
const fs = require("fs"), path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "data", "catalog");

/* Image URLs that do not resolve, from tools/check-images.mjs. Shopify's
   importer fetches each Image Src itself, so a dead URL silently yields a
   product with no photo. Every Wheel Pros URL resolves; 181 of Allied's 460
   are 404 on its Shopify CDN. Those are dropped here rather than imported. */
const COLLAPSE = { groups: 0, dropped: 0, repriced: 0 };
const UNKNOWN_BOLT = { variants: 0, repriced: 0 };
const BROKEN = new Set((() => {
  const f = path.join(ROOT, "data", "catalog-broken-images.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
})());
const liveImages = imgs => (imgs || []).filter(u => !BROKEN.has(u));

/* Where the live site serves its own wheel art, for brands whose photography
   is ours rather than a supplier's CDN. */
const SITE_ASSETS = "https://seo-getproofpilot.github.io/drooooly-wheel-co/";
const LIMIT = 100;   // Shopify's variants-per-product cap on the CSV importer

/* Shopify product type, per catalog category. */
const PRODUCT_TYPE = {
  dually: "Dually Wheels",
  "truck-suv": "Truck & SUV Wheels",
  utv: "UTV Wheels",
  street: "Street Wheels",
  van: "Van Wheels",
  "drag-race": "Drag & Race Wheels",
  "trailer-commercial": "Trailer & Commercial Wheels",
};

/* Product-level metafields. Supplier lives here and never in a tag, because
   tags are rendered by most themes and the customer never sees "Wheel Pros". */
const PRODUCT_METAFIELDS = [
  ["spec.construction", "single_line_text_field", m => m.construction],
  ["spec.finish_full", "single_line_text_field", m => m.finish_full],
  ["spec.style_code", "single_line_text_field", m => m.style_code],
  ["spec.load_rating_lbs", "number_integer", m => m.load_rating_lbs],
  ["ops.supplier", "single_line_text_field", m => m.supplier],
  ["ops.price_basis", "single_line_text_field", m => m.price_basis],
  ["ops.source_url", "url", m => m.source_url],
];

/* Variant-level metafields. UPC is not here: it is Shopify's own
   Variant Barcode column. */
const VARIANT_METAFIELDS = [
  ["spec.diameter_in", "number_decimal", v => v.diameter],
  ["spec.width_in", "number_decimal", v => v.width],
  ["spec.lug_count", "number_integer", v => v.lug_count],
  ["spec.bolt_pattern", "single_line_text_field", v => v.bolt_pattern],
  ["spec.bolt_patterns", "single_line_text_field", v => (v.bolt_patterns || []).join(", ") || null],
  ["spec.dual_drilled", "boolean", v => v.dual_drilled],
  ["spec.offset_mm", "number_decimal", v => v.offset_mm],
  ["spec.offset_front_mm", "number_decimal", v => v.offset_front_mm],
  ["spec.offset_rear_mm", "number_decimal", v => v.offset_rear_mm],
  ["spec.offset_label", "single_line_text_field", v => v.offset_label],
  ["spec.backspacing_in", "number_decimal", v => v.backspacing_in],
  ["spec.center_bore_mm", "number_decimal", v => v.center_bore_mm],
  ["spec.beadlock", "boolean", v => v.beadlock],
  ["spec.load_rating_lbs", "number_integer", v => v.load_rating_lbs],
  ["spec.weight_lbs", "number_decimal", v => v.weight_lbs],
  ["spec.lip_depth_in", "number_decimal", v => v.lip_depth_in],
  ["spec.cap_part_no", "single_line_text_field", v => v.cap_part_no],
  ["spec.finish_full", "single_line_text_field", v => v.finish_full],
  ["ops.call_for_price", "boolean", v => v.call_for_price],
  ["ops.supplier_sku", "single_line_text_field", v => v.sku],
  ["ops.alternate_skus", "single_line_text_field", v => v.alternate_skus || null],
  ["ops.stock_total", "number_integer", v => v.stock_total],
];

const HEADERS = [
  "Handle", "Title", "Body (HTML)", "Vendor", "Product Category", "Type", "Tags", "Published",
  "Option1 Name", "Option1 Value", "Option2 Name", "Option2 Value", "Option3 Name", "Option3 Value",
  "Variant SKU", "Variant Grams", "Variant Inventory Tracker", "Variant Inventory Policy",
  "Variant Fulfillment Service", "Variant Price", "Variant Compare At Price",
  "Variant Requires Shipping", "Variant Taxable", "Variant Barcode",
  "Image Src", "Image Position", "Image Alt Text", "Status",
  ...PRODUCT_METAFIELDS.map(([k, t]) => `Metafield: ${k} [${t}]`),
  ...VARIANT_METAFIELDS.map(([k, t]) => `Variant Metafield: ${k} [${t}]`),
];

/* One wheel style in one color is one product, even when the pull files it
   under two categories: Fuel's Blitz Gloss Black is listed in dually.json
   (8.25" widths) and truck-suv.json (single widths). Those are widths of one
   wheel, not two products, and two rows on one handle would fight each other
   on import. They merge, and the categories become tags. */
const CATEGORY_RANK = ["dually", "truck-suv", "utv", "street", "van", "drag-race", "trailer-commercial"];
const primaryCategory = cats => CATEGORY_RANK.find(c => cats.includes(c)) || cats[0];

const slug = s => String(s || "").toLowerCase().trim()
  .replace(/['".]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const cell = v => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const lbsToGrams = lbs => (lbs === null || lbs === undefined ? "" : Math.round(lbs * 453.59237));

/* A finish's variants become one product, unless there are more than Shopify
   will take. Then they split by bolt pattern and diameter, which is how a
   customer shops anyway: they know their bolt pattern. */
function splitFinish(model, finish) {
  const vs = finish.variants;
  if (vs.length <= LIMIT) return [{ key: null, variants: vs }];
  const by = new Map();
  for (const v of vs) {
    const k = `${v.bolt_pattern || "na"}|${v.diameter ?? "na"}`;
    if (!by.has(k)) by.set(k, { key: { bolt: v.bolt_pattern, diameter: v.diameter }, variants: [] });
    by.get(k).variants.push(v);
  }
  return [...by.values()];
}

/* A tag has to be a real value. The supplier ships some wheels with a bolt
   pattern of "-", and Shopify rejects the entire product, silently, when a tag
   is a bare dash. That cost us the two Kansei Roku products on three separate
   imports: the option value was fixed first, but the tag kept the raw figure,
   which is why the Raceline wheel next to them imported fine (its bolt pattern
   was blank, so it produced no tag at all rather than a dash). */
const realBolt = b => b && /\d/.test(String(b));

function tagsFor(model, finish, variants, categories) {
  const t = new Set([
    ...(categories || [model.category]),
    ...(model.configs || []),
    ...new Set(variants.map(v => v.lug_count).filter(Boolean).map(n => `${n} lug`)),
    ...new Set(variants.map(v => v.bolt_pattern).filter(realBolt)),
    ...new Set(variants.map(v => v.diameter).filter(Boolean).map(d => `${d}in`)),
  ]);
  if (variants.some(v => v.beadlock === true)) t.add("beadlock");
  if (variants.some(v => v.dual_drilled === true)) t.add("dual drilled");
  for (const c of new Set(variants.map(v => v.construction).filter(Boolean))) t.add(c);
  if (variants.every(v => v.call_for_price)) t.add("call-for-price");
  /* A listing with no photo should be findable and holdable, not quietly
     published blank. 762 of 2,601 style+finish combos have none today. */
  if (!liveImages(finish.images).length) t.add("needs-photo");
  /* Nothing empty or punctuation-only ever reaches the tag list. */
  return [...t].filter(x => x && /[a-z0-9]/i.test(String(x))).join(", ");
}

function rowsForProduct(model, finish, group, file, categories) {
  const images = liveImages(finish.images);
  const parts = [model.brand_slug, model.model_slug, finish.finish_slug];
  let titleSuffix = "";
  if (group.key) {
    parts.push(slug(group.key.bolt), String(group.key.diameter).replace(".", "-"));
    titleSuffix = ` ${group.key.bolt} ${group.key.diameter}"`;
  }
  const handle = parts.filter(Boolean).join("-");
  let variants = group.variants;
  const useOffset = variants.some(v => v.offset_mm !== null || v.offset_label);
  const useBolt = !group.key;   // a split product already fixes the bolt pattern

  const pmeta = PRODUCT_METAFIELDS.map(([, , get]) => get({
    construction: finish.construction, finish_full: finish.finish_full,
    style_code: model.style_code || finish.finish_code,
    load_rating_lbs: finish.load_rating_lbs,
    supplier: file.supplier, price_basis: file.price_basis, source_url: finish.source_url,
  }));

  /* Shopify rejects a whole product, silently, when two of its variants carry
     the same option values. An HD and dually catalog collides constantly: the
     supplier lists several SKUs at one size, bolt pattern and offset. Where the
     hub bore is what separates them, the bore joins the offset label, because a
     bore that does not match the hub is a wheel that does not go on the truck.
     It is added for every variant of that product, not just the colliding ones,
     so one product never mixes two spellings of the same option. */
  /* The supplier sometimes ships a wheel with no bolt pattern: a blank, or a
     bare "-". Shopify rejects the whole product when one variant's option value
     is empty while its siblings have one, which silently cost us three products.
     The gap is named rather than filled, because a bolt pattern is the one spec
     that decides whether a wheel goes on the truck at all, and it is never
     guessed. A variant in that state also goes to call for price, so it reaches
     a person instead of being bought on an unknown fitment. */
  const boltMissing = v => !v.bolt_pattern || !/\d/.test(String(v.bolt_pattern));
  const boltValue = v => (boltMissing(v) ? "Not specified" : v.bolt_pattern);

  const offsetBase = v => v.offset_label || (v.offset_mm === null ? "Standard" : `${v.offset_mm}mm`);
  const boreDisambiguates = (() => {
    const bores = new Map();
    for (const v of variants) {
      const key = [v.size, useBolt ? boltValue(v) : "", offsetBase(v)].join("|");
      if (!bores.has(key)) bores.set(key, new Set());
      bores.get(key).add(v.center_bore_mm ?? null);
    }
    return [...bores.values()].some(set => set.size > 1);
  })();
  const offsetValue = v => {
    const base = offsetBase(v);
    if (!boreDisambiguates || v.center_bore_mm == null) return base;
    return `${base} / ${v.center_bore_mm}mm bore`;
  };

  /* What is left after the bore is accounted for are SKUs the supplier lists at
     the same size, bolt pattern, offset and bore. Nothing in the dealer feed
     says what separates them: American Force prints two part numbers ending -20
     and -21 with every attribute we hold identical. Shopify would reject the
     whole product, and a customer cannot be asked to choose between two options
     that read exactly alike, so they collapse to one variant.

     Nothing is lost or invented. Every part number stays on the variant in
     ops.alternate_skus, and fitment is verified before we build, which is where
     the right part gets picked. Where the collapsed SKUs disagree on price, the
     variant goes to call for price rather than us choosing a number: that is
     the same mechanism 8,180 variants already use, and it cannot underquote. */
  for (const v of variants) {
    if (boltMissing(v) && v.price !== null) {
      v.price = null; v.call_for_price = true; v.price_basis = null;
      UNKNOWN_BOLT.repriced++;
    }
    if (boltMissing(v)) UNKNOWN_BOLT.variants++;
  }

  const collapsed = [];
  {
    const byTuple = new Map();
    for (const v of variants) {
      const key = [v.size, useBolt ? boltValue(v) : "", useOffset ? offsetValue(v) : ""].join("|");
      if (!byTuple.has(key)) byTuple.set(key, []);
      byTuple.get(key).push(v);
    }
    for (const vs of byTuple.values()) {
      if (vs.length === 1) { collapsed.push(vs[0]); continue; }
      const prices = [...new Set(vs.map(v => v.price).filter(p => p !== null && p !== undefined))];
      const merged = { ...vs[0] };
      merged.alternate_skus = vs.map(v => v.sku).filter(Boolean).join(", ");
      if (prices.length > 1) { merged.price = null; merged.call_for_price = true; merged.price_basis = null; }
      collapsed.push(merged);
      COLLAPSE.groups++; COLLAPSE.dropped += vs.length - 1;
      if (prices.length > 1) COLLAPSE.repriced++;
    }
  }
  variants = collapsed;

  const rows = [];
  variants.forEach((v, i) => {
    const first = i === 0;
    const opts = [["Size", v.size]];
    if (useBolt) opts.push(["Bolt Pattern", boltValue(v)]);
    /* A dually kit is drilled differently front and rear, so its option value is
       the label Allied prints ("105F/-185R") rather than one number. */
    if (useOffset) opts.push(["Offset", offsetValue(v)]);
    while (opts.length < 3) opts.push([null, null]);

    rows.push([
      handle,
      first ? `${model.brand} ${model.model} ${finish.finish}${titleSuffix}` : "",
      first ? (model.description ? `<p>${model.description.replace(/\n+/g, "</p><p>")}</p>` : "") : "",
      first ? model.brand : "",
      "", // Product Category: left to the store's own taxonomy mapping
      first ? (PRODUCT_TYPE[primaryCategory(categories)] || "Wheels") : "",
      first ? tagsFor(model, finish, variants, categories) : "",
      first ? "FALSE" : "",
      ...opts.flatMap(([n, val]) => [first ? n : (n ? n : ""), val]).slice(0, 6),
      v.sku,
      lbsToGrams(v.weight_lbs),
      "", // Inventory Tracker: blank = not tracked. These drop-ship.
      "continue",
      "manual",
      v.price === null ? "0.00" : v.price.toFixed(2),
      "",
      "TRUE",
      "TRUE",
      v.upc || "",
      first && images[0] ? images[0] : "",
      first && images[0] ? "1" : "",
      first && images[0] ? `${model.brand} ${model.model} wheel in ${finish.finish}` : "",
      first ? "draft" : "",
      ...(first ? pmeta : PRODUCT_METAFIELDS.map(() => "")),
      ...VARIANT_METAFIELDS.map(([, , get]) => get(v)),
    ]);
  });

  // Extra images ride on their own rows, which is how Shopify's CSV takes them.
  images.slice(1).forEach((src, n) => {
    const r = new Array(HEADERS.length).fill("");
    r[0] = handle;
    r[HEADERS.indexOf("Image Src")] = src;
    r[HEADERS.indexOf("Image Position")] = String(n + 2);
    r[HEADERS.indexOf("Image Alt Text")] = `${model.brand} ${model.model} wheel in ${finish.finish}`;
    rows.push(r);
  });
  return rows;
}

/* Brands we are cleared to sell but hold no dealer pull for: today that is
   Amani and XF Offroad, both on the Elite account, which has not cleared.
   Their models come from the site's own brands.js.

   They ship WITHOUT size variants. Their size lists are not the manufacturer's
   published matrix (all 14 Amani models carry one identical list, 13 of 16 XF
   models carry another, and neither sets sizeSource, which is how a real
   matrix is marked), and qc-catalog.js flags them. Turning a placeholder list
   into buyable sizes would be inventing fitment, which is the one thing this
   catalog must never do. One configure-with-us variant each, call for price,
   and we spec the size with the brand. */
function eliteProducts(auth) {
  const vm = require("vm");
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "brands.js"), "utf8"), ctx, { filename: "brands.js" });
  const inCatalog = new Set(fs.readdirSync(SRC).filter(f => fs.statSync(path.join(SRC, f)).isDirectory()));

  const out = [];
  for (const brand of ctx.window.BRANDS || []) {
    if (auth.brands[brand.slug] !== "cleared") continue;   // kg1 is declined here
    if (inCatalog.has(brand.slug)) continue;               // dealer data wins
    for (const m of brand.models || []) {
      for (const finish of (m.finishes && m.finishes.length ? m.finishes : ["As shown"])) {
        out.push({ brand, model: m, finish });
      }
    }
  }
  return out;
}

function eliteRows(entry) {
  const { brand, model, finish } = entry;
  const handle = [brand.slug, slug(model.model), slug(finish)].filter(Boolean).join("-");
  /* Shopify's importer fetches Image Src itself, so a local path is useless to
     it. The live site serves these same files publicly, and Shopify copies them
     onto its own CDN at import, so the dependency ends there. */
  const img = model.img ? SITE_ASSETS + model.img : null;
  const configs = (model.configs || []).join(", ");
  const tags = new Set(["call-for-price", "configure-with-us", ...(model.configs || [])]);
  if (!img) tags.add("needs-photo");
  if ((model.configs || []).includes("dually")) tags.add("dually");

  const row = new Array(HEADERS.length).fill("");
  const put = (name, v) => { const i = HEADERS.indexOf(name); if (i >= 0) row[i] = v; };
  put("Handle", handle);
  put("Title", `${brand.name} ${model.model} ${finish}`);
  put("Body (HTML)", `<p>${brand.name} ${model.model}, ${finish}. We spec the size, bolt pattern and offset with the brand for your truck, then confirm the whole assembly before we build it.</p>`);
  put("Vendor", brand.name);
  put("Type", (model.configs || []).includes("dually") ? "Dually Wheels" : "Truck & SUV Wheels");
  put("Tags", [...tags].join(", "));
  put("Published", "FALSE");
  put("Option1 Name", "Build");
  put("Option1 Value", "Configure with us");
  put("Variant Inventory Policy", "continue");
  put("Variant Fulfillment Service", "manual");
  put("Variant Price", "0.00");
  put("Variant Requires Shipping", "TRUE");
  put("Variant Taxable", "TRUE");
  put("Status", "draft");
  put("Metafield: spec.finish_full [single_line_text_field]", finish);
  put("Metafield: ops.supplier [single_line_text_field]", "Elite Wheel Distributors (account not cleared)");
  put("Metafield: ops.price_basis [single_line_text_field]", "none");
  put("Variant Metafield: ops.call_for_price [boolean]", "true");
  if (configs) put("Variant Metafield: spec.bolt_patterns [single_line_text_field]", (brand.bolts || []).join(", "));
  if (img) {
    put("Image Src", img);
    put("Image Position", "1");
    put("Image Alt Text", `${brand.name} ${model.model} wheel in ${finish}`);
  }
  return [row];
}

function main() {
  const args = process.argv.slice(2);
  const includePending = args.includes("--include-pending");
  const outArg = args.indexOf("--out");
  const OUT = path.join(ROOT, outArg >= 0 ? args[outArg + 1] : path.join("dist", "shopify"));

  if (!fs.existsSync(SRC)) { console.error("No data/catalog/. Run: node tools/build-catalog.js"); process.exit(1); }
  const auth = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "catalog-authorized.json"), "utf8"));

  const rows = []; const skipped = []; const stats = { products: 0, variants: 0, split: 0, callForPrice: 0, merged: 0, noPhoto: 0, droppedImages: 0, brands: [] };

  /* Pass one: gather every style + finish across the category files. */
  const products = new Map();
  for (const brand of fs.readdirSync(SRC).sort()) {
    const dir = path.join(SRC, brand);
    if (!fs.statSync(dir).isDirectory()) continue;
    const state = auth.brands[brand] || "pending";
    if (state !== "cleared" && !includePending) { skipped.push(`${brand} (${state})`); continue; }
    stats.brands.push(`${brand}:${state}`);

    for (const f of fs.readdirSync(dir).sort()) {
      if (!f.endsWith(".json")) continue;
      const file = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      for (const model of file.models) {
        for (const finish of model.finishes) {
          const key = `${model.brand_slug}|${model.model_slug}|${finish.finish_slug}`;
          const prev = products.get(key);
          if (!prev) {
            products.set(key, {
              model, file, categories: [model.category],
              finish: { ...finish, variants: [...finish.variants] },
              skus: new Set(finish.variants.map(v => v.sku).filter(Boolean)),
            });
            continue;
          }
          stats.merged++;
          if (!prev.categories.includes(model.category)) prev.categories.push(model.category);
          for (const v of finish.variants) {
            if (v.sku && prev.skus.has(v.sku)) continue;
            if (v.sku) prev.skus.add(v.sku);
            prev.finish.variants.push(v);
          }
          prev.finish.images = [...new Set([...prev.finish.images, ...finish.images])];
          prev.finish.construction = prev.finish.construction || finish.construction;
          prev.finish.load_rating_lbs = prev.finish.load_rating_lbs ?? finish.load_rating_lbs;
          prev.model = { ...prev.model, description: prev.model.description || model.description,
            configs: [...new Set([...(prev.model.configs || []), ...(model.configs || [])])] };
        }
      }
    }
  }

  /* Pass two: write them, splitting any style too big for one Shopify product. */
  for (const { model, file, finish, categories } of products.values()) {
    const groups = splitFinish(model, finish);
    if (groups.length > 1) stats.split += groups.length;
    for (const g of groups) {
      if (!g.variants.length) continue;
      stats.products++; stats.variants += g.variants.length;
      stats.callForPrice += g.variants.filter(v => v.call_for_price).length;
      stats.droppedImages += (finish.images || []).length - liveImages(finish.images).length;
      if (!liveImages(finish.images).length) stats.noPhoto++;
      rows.push(...rowsForProduct(model, finish, g, file, categories));
    }
  }

  /* Cleared brands with no dealer pull, appended to the same import file. */
  const elite = eliteProducts(auth);
  for (const e of elite) { rows.push(...eliteRows(e)); stats.products++; stats.variants++; stats.callForPrice++; }
  stats.elite = elite.length;

  fs.mkdirSync(OUT, { recursive: true });
  const name = includePending ? "products-INCLUDES-PENDING-BRANDS.csv" : "products.csv";
  const dest = path.join(OUT, name);
  fs.writeFileSync(dest, [HEADERS.map(cell).join(","), ...rows.map(r => r.map(cell).join(","))].join("\n") + "\n");

  console.log(`${path.relative(ROOT, dest)}`);
  console.log(`  ${stats.products} products, ${stats.variants - COLLAPSE.dropped} variants exported (${stats.variants} in the catalog), ${rows.length} CSV rows`);
  console.log(`  ${stats.callForPrice} variants on call for price (price 0.00 + call-for-price tag)`);
  if (stats.elite) console.log(`  ${stats.elite} of those are Elite brands with no dealer data: one configure-with-us variant each, no invented sizes`);
  console.log(`  ${stats.noPhoto} products have NO usable photo and carry the needs-photo tag`);
  if (stats.droppedImages) console.log(`  ${stats.droppedImages} dead image URLs dropped before import`);
  if (stats.merged) console.log(`  ${stats.merged} style+finish pairs filed under two categories were merged into one product`);
  if (stats.split) console.log(`  ${stats.split} products came from splitting styles over Shopify's ${LIMIT}-variant cap`);
  console.log(`  ${COLLAPSE.groups} groups of SKUs were identical on every option, collapsed to one variant each, ${COLLAPSE.dropped} rows folded in`);
  console.log(`  ${COLLAPSE.repriced} of those disagreed on price and went to call for price rather than us picking one`);
  console.log(`  ${UNKNOWN_BOLT.variants} variants have no bolt pattern from the supplier, labelled "Not specified" and forced to call for price`);
  console.log(`  every product imports as draft, Published FALSE`);
  if (skipped.length) console.log(`  skipped, not cleared to advertise: ${skipped.join(", ")}`);
  if (includePending) console.log(`\n  WARNING: this file includes brands that are NOT cleared to advertise.\n  Staging review only. Do not import into a live store.`);
}

module.exports = { HEADERS, splitFinish, rowsForProduct, tagsFor, LIMIT };
if (require.main === module) main();
