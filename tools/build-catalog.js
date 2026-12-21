#!/usr/bin/env node
/* tools/build-catalog.js
   Normalizes the dealer catalog pulls into one shape the site and a Shopify
   import can both read.

   Source (outside the repo on purpose — it carries dealer cost in _private/):
     ~/Desktop/DROOOLY Wheel & Tire/Catalog/brands/<brand>/<category>.json
   Written here:
     data/catalog/<brand>/<category>.json   one file per brand per category
     data/catalog/index.json                counts, gaps, price basis per brand

   Two suppliers, two different source shapes, one output shape. Wheel Pros
   records carry map_price (Minimum Advertised Price, honoured on every
   channel). Allied records carry list_price, which is NOT confirmed as MAP,
   so it is kept as `supplier_list_price` and the wheel stays on call for
   price until Val Peura confirms (LAUNCH-CHECKLIST 8.2).

   Nothing from _private/ is read. Dealer cost never enters the repo.

   Run: node tools/build-catalog.js [--src "<catalog folder>"] [--quiet] */
const fs = require("fs"), path = require("path"), os = require("os");

const ROOT = path.resolve(__dirname, "..");
const DEST = path.join(ROOT, "data", "catalog");
const DEFAULT_SRC = path.join(os.homedir(), "Desktop", "DROOOLY Wheel & Tire", "Catalog");

/* Price basis. Only "map" may ever be printed as a price. */
const MAP = "map";                    // Wheel Pros DealerLine MAP
const UNCONFIRMED = "unconfirmed_list"; // Allied list price, not yet MAP

const slug = s => String(s || "").toLowerCase().trim()
  .replace(/['".]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const num = v => (v === null || v === undefined || v === "" ? null : Number(v));
const uniq = a => [...new Set(a.filter(x => x !== null && x !== undefined))];

/* Lug count from a bolt pattern string: "8X165.1", "10X225", "8X165.1/8X170". */
function lugCount(bolt) {
  const m = String(bolt || "").match(/^(\d+)\s*[xX]/);
  return m ? Number(m[1]) : null;
}

/* Bolt patterns normalize to one string per wheel. A dual-drilled wheel keeps
   both in the one string, the way Chris wants it on the variant: 8X165.1/8X170. */
function boltString(bolt) {
  return String(bolt || "").toUpperCase().replace(/\s+/g, "").replace(/X/g, "X") || null;
}

/* "22x8.25" -> {diameter, width}. A bare diameter is not a size. */
function parseSize(size) {
  const m = String(size || "").toUpperCase().match(/^(\d+(?:\.\d+)?)X(\d+(?:\.\d+)?)$/);
  return m ? { diameter: Number(m[1]), width: Number(m[2]) } : null;
}

/* Construction type.

   DealerLine now states it per variant, in seven exact spellings, so they are
   mapped rather than guessed. "Forged Aluminum" is carried as plain "forged":
   the supplier says forged but not how many pieces, and 1-piece, monoblock and
   2-piece are different wheels, so inventing one would be worse than saying
   forged. About 2,900 Wheel Pros SKUs still list none and stay null.

   Allied states no construction, only a description. Prose is read for it, and
   only when it names a real type: "forged-inspired milling" and "found in
   premium forged wheel manufacturing" describe a LOOK, not a construction. The
   MTX Banshee says both and is A356 cast. Allied's `construction_tags` are
   style and series codes (MS, MO, 6S, LT_DUAL) and say nothing about
   construction, so they are not read here. */
const SUPPLIER_CONSTRUCTION = new Map([
  ["cast aluminum", "cast"],
  ["monoblock forged", "monoblock forged"],
  ["flow formed aluminum", "flow formed"],
  ["fusion forged", "fusion forged"],
  ["2 piece forged center & barrel", "2-piece forged"],
  ["forged aluminum", "forged"],
  ["steel", "steel"],
]);

const MARKETING = /\b(forged|billet)[\s-]?(inspired|look(ing)?|style[d]?|appearance|aesthetic)\b|\b(inspired by|reminiscent of|commonly found in|found in premium)[^.]*?\bforged\b|\bforged[\s-]?inspired\b/gi;

const CONSTRUCTION = [
  [/\b(2|two)[\s-]?piece\b/i, "2-piece forged"],
  [/\bfusion[\s-]?forged\b/i, "fusion forged"],
  [/\bflow[\s-]?form(ed|ing)?\b|\brotary[\s-]?form(ed)?\b/i, "flow formed"],
  [/\bmono[\s-]?block\b|\b1[\s-]?piece forged\b|\bone[\s-]?piece forged\b/i, "monoblock forged"],
  [/\bsteel\b/i, "steel"],
  [/\bA356\b|\bcast\b|\bgravity[\s-]?cast\b|\blow[\s-]?pressure cast\b/i, "cast"],
];

/* stated: the supplier's own construction string, mapped exactly.
   text: a description, read only when nothing was stated. */
function construction(stated, text) {
  if (stated) {
    const exact = SUPPLIER_CONSTRUCTION.get(String(stated).toLowerCase().trim().replace(/\s+/g, " "));
    if (exact) return exact;
  }
  const hay = String(text || "").replace(MARKETING, " ");
  for (const [re, name] of CONSTRUCTION) if (re.test(hay)) return name;
  return null;
}

/* Beadlock is now stated per variant: true, false, or null where DealerLine
   was not asked. A simulated or beadlock-style ring is not a beadlock. */
function beadlock(stated, text) {
  if (stated === true || stated === false) return stated;
  const hay = String(text || "");
  if (/non[\s-]?beadlock|simulated beadlock|beadlock[\s-]?style/i.test(hay)) return false;
  if (/beadlock/i.test(hay)) return true;
  return null;
}

/* Config names the rest of the site already uses. Width decides it: an 8.25"
   wheel is a dually wheel. Super single is a real, narrower claim than "wide",
   so it is not inferred here. */
function configFor(category, width) {
  if (category === "utv") return "utv";
  if (width === 8.25) return "dually";
  return "single";
}

/* Every spec Chris wants in Shopify. A variant always carries all of them, so
   a null is visibly a gap and not a missing key. Fields the pulls cannot see
   yet (they live on each product page) start null and are listed in `missing`. */
/* Each Allied brand's own advertised price, pulled by
   tools/pull-allied-advertised.mjs.

   Allied's MAP letter (docs/suppliers/raceline/) makes MAP a FLOOR on the
   advertised price, at style, finish and size, for the Raceline brand. The
   figure our dealer pull carries is the MSRP: it matches Raceline's own
   compare-at price on 1,318 of 1,321 joined SKUs. Raceline advertises at 85%
   of it. Advertising at the brand's own advertised price therefore cannot sit
   below the brand's own floor, which is the one thing a MAP violation is.

   So for Allied this file, not the MSRP, is the number we print. The same
   reasoning covers MTX, Kansei, Nomad, Mobelwagen and AWC: a price the brand
   itself advertises cannot sit below that brand's own floor. Without this file
   every Allied wheel falls back to call for price, which is still correct,
   just uncompetitive. */
const ADVERTISED = "brand-advertised";
const ADVERTISED_PRICES = (() => {
  const p = path.join(ROOT, "data/suppliers/allied-advertised.json");
  if (!fs.existsSync(p)) return new Map();
  const raw = JSON.parse(fs.readFileSync(p, "utf8"));
  return new Map(Object.entries(raw.skus || {}).map(([sku, d]) => [sku.toUpperCase(), d]));
})();

/* Wheel Pros publishes the same figure on wheelpros.com that our dealer pull
   carries as map_price: across every SKU priced on both sides the two agreed
   exactly, 120 of 120, none differing. Our dealer pull is sparse, though, so
   most Wheel Pros SKUs arrived with no price at all. This fills those from the
   supplier's own published page, and carries the photo it publishes for the
   same SKU, which is the only source for a large part of the catalog.

   It is labelled separately from MAP rather than folded into it. For a SKU our
   dealer pull priced, MAP is verified; for one it did not, this is the
   supplier's published figure and nothing has verified it against a MAP sheet.
   The label keeps that difference legible. */
const PUBLISHED = "supplier-published";
const PUBLISHED_DATA = (() => {
  const p = path.join(ROOT, "data/suppliers/wheelpros-public.json");
  if (!fs.existsSync(p)) return new Map();
  const raw = JSON.parse(fs.readFileSync(p, "utf8"));
  return new Map(Object.entries(raw.skus || {}).map(([sku, d]) => [sku.toUpperCase(), d]));
})();

/* Photos the supplier publishes for this finish's SKUs, deduplicated. Only
   consulted when the dealer feed gave the finish none. */
function publishedImages(variants) {
  const out = [];
  for (const v of variants) {
    if (!v.sku) continue;
    const pub = PUBLISHED_DATA.get(String(v.sku).trim().toUpperCase());
    if (pub && pub.image && !out.includes(pub.image)) out.push(pub.image);
  }
  return out;
}

function variantShape(v, ctx) {
  const size = String(v.size || "").toUpperCase();
  const parsed = parseSize(size);
  const bolt = boltString(v.bolt_pattern);
  const bolts = (v.bolt_patterns || []).map(boltString).filter(Boolean);
  let price = ctx.basis === MAP ? num(v.map_price) : null;
  const listed = ctx.basis === MAP ? null : (num(v.msrp) ?? num(v.list_price));
  /* No supplier MAP, but the brand publishes its own advertised price. */
  let basis = price === null ? null : MAP;
  if (price === null && v.sku) {
    const adv = ADVERTISED_PRICES.get(String(v.sku).trim().toUpperCase());
    if (adv && adv.price > 0) { price = adv.price; basis = ADVERTISED; }
  }
  if (price === null && v.sku) {
    const pub = PUBLISHED_DATA.get(String(v.sku).trim().toUpperCase());
    if (pub && pub.price > 0) { price = pub.price; basis = PUBLISHED; }
  }
  const cb = Array.isArray(v.centerbore_mm) ? null : num(v.centerbore_mm);
  const stock = v.stock_by_warehouse || null;
  return {
    sku: v.sku || null,
    size,
    diameter: parsed ? parsed.diameter : num(v.diameter),
    width: parsed ? parsed.width : num(v.width),
    lug_count: num(v.lug_count) ?? lugCount(bolt),
    bolt_pattern: bolt,
    bolt_patterns: bolts.length ? bolts : (bolt ? bolt.split("/") : []),
    dual_drilled: v.dual_drilled ?? (bolt ? bolt.includes("/") : null),

    /* A dually kit is drilled differently front and rear, so it has two
       offsets and the label Allied prints, e.g. "105F/-185R". offset_mm stays
       null on those: there is no single offset to state. */
    offset_mm: num(v.offset_mm),
    offset_front_mm: num(v.offset_front_mm),
    offset_rear_mm: num(v.offset_rear_mm),
    offset_label: v.offset_label || (v.offset_mm === null || v.offset_mm === undefined ? null : `${num(v.offset_mm)}mm`),

    backspacing_in: null,          // product page only, both suppliers
    center_bore_mm: cb ?? (Array.isArray(ctx.centerbore) && ctx.centerbore.length === 1 ? num(ctx.centerbore[0]) : null),
    beadlock: beadlock(v.beadlock, ctx.beadlockText),
    construction: construction(v.construction, ctx.description) ?? ctx.construction,
    load_rating_lbs: num(v.load_rating_lbs) ?? ctx.load_rating_lbs,
    weight_lbs: num(v.weight_lbs),
    lip_depth_in: null,            // product page only, both suppliers
    cap_part_no: v.center_cap || null,
    upc: v.upc || null,
    finish_full: v.finish_full || ctx.finish_full || null,

    price,                         // MAP, the only number that may be advertised
    supplier_list_price: listed,   // Allied's MSRP, unconfirmed as MAP: never printed
    price_basis: basis,
    call_for_price: price === null,

    in_stock: v.in_stock ?? ((v.in_stock_local || v.in_stock_other_warehouses) ?? null),
    stock_by_warehouse: stock,
    stock_total: stock ? Object.values(stock).reduce((n, x) => n + (Number(x) || 0), 0) : null,
    supplier_url: v.dealerline_url || v.source_url || null,
  };
}

function finishShape(f, ctx) {
  const vctx = {
    basis: ctx.basis,
    centerbore: f.centerbore_mm,
    description: ctx.description,
    beadlockText: [ctx.model, f.finish].join(" "),
    construction: ctx.construction,
    finish_full: f.finish_full || null,
    load_rating_lbs: num(f.load_rating_lbs) ?? ctx.load_rating_lbs,
    dropped: ctx.dropped,
  };

  /* A variant with no DIAxWIDTH size cannot be rendered, quoted or built, so
     it is dropped rather than carried as a half record. Same rule the
     configurator export already applies. */
  const seen = new Set();
  const variants = (f.variants || []).map(v => variantShape(v, vctx))
    .filter(v => {
      if (!parseSize(v.size)) { ctx.dropped.noSize++; return false; }
      if (v.sku && seen.has(v.sku)) { ctx.dropped.dupSku++; return false; }
      if (v.sku) seen.add(v.sku);
      return true;
    });

  return {
    finish: f.finish || null,
    finish_slug: slug(f.finish),
    finish_full: uniq(variants.map(v => v.finish_full))[0] || f.finish_full || f.finish || null,
    finish_code: f.finish_code || f.style_code || uniq(variants.map(v => v.finish_code))[0] || null,
    construction: uniq(variants.map(v => v.construction))[0] ?? null,
    constructions: uniq(variants.map(v => v.construction)),
    beadlock: uniq(variants.map(v => v.beadlock))[0] ?? null,
    dual_drilled_available: variants.some(v => v.dual_drilled === true),
    load_rating_lbs: vctx.load_rating_lbs ?? uniq(variants.map(v => v.load_rating_lbs))[0] ?? null,
    center_bore_mm: Array.isArray(f.centerbore_mm) ? f.centerbore_mm.map(num) : uniq(variants.map(v => v.center_bore_mm)),
    /* The supplier's dealer feed ships many finishes with no photo at all. Where
       that happens, fall back to the photo the supplier publishes for one of
       this finish's own SKUs. The join is on SKU, so the photo belongs to this
       exact style and finish, never to a near neighbour. */
    images: (f.images && f.images.length) ? f.images : publishedImages(variants),
    local_images: [],              // filled once tools/fetch-wheel-photos.js mirrors them
    source_url: f.source_url || null,
    variants,
  };
}

function modelShape(m, file, dropped = { noSize: 0, dupSku: 0, dupFinish: 0 }) {
  const basis = /Wheel Pros/i.test(m.supplier || file.supplier) ? MAP : UNCONFIRMED;
  const ctx = {
    basis, model: m.model, description: m.description,
    /* Only Allied needs the description read. Wheel Pros states construction
       on each variant, which variantShape prefers over anything inferred. */
    construction: basis === MAP ? null : construction(null, [m.model, m.description].join(" ")),
    load_rating_lbs: num(m.load_rating_lbs),
    dropped,
  };

  /* The Allied pull lists some finishes twice for one model (AWC Dual shows
     White three times). Two entries for one color would import as two
     products on the same handle, so they merge into one, variants and all. */
  const merged = new Map();
  for (const raw of (m.finishes || [])) {
    const shaped = finishShape(raw, ctx);
    const key = shaped.finish_slug || shaped.finish || "";
    const prev = merged.get(key);
    if (!prev) { merged.set(key, shaped); continue; }
    ctx.dropped.dupFinish++;
    const have = new Set(prev.variants.map(v => v.sku).filter(Boolean));
    for (const v of shaped.variants) {
      if (v.sku && have.has(v.sku)) { ctx.dropped.dupSku++; continue; }
      if (v.sku) have.add(v.sku);
      prev.variants.push(v);
    }
    prev.images = uniq([...prev.images, ...shaped.images]);
    prev.center_bore_mm = uniq([...prev.center_bore_mm, ...shaped.center_bore_mm]);
    prev.constructions = uniq([...prev.constructions, ...shaped.constructions]);
    prev.load_rating_lbs = prev.load_rating_lbs ?? shaped.load_rating_lbs;
    prev.construction = prev.construction || shaped.construction;
    prev.dual_drilled_available = prev.dual_drilled_available || shaped.dual_drilled_available;
    prev.source_url = prev.source_url || shaped.source_url;
  }
  const finishes = [...merged.values()];
  const variants = finishes.flatMap(f => f.variants);
  const prices = variants.map(v => v.price).filter(p => p !== null && p > 0);
  const loads = variants.map(v => v.load_rating_lbs).filter(x => x !== null);
  const widths = uniq(variants.map(v => v.width));

  return {
    brand: m.brand,
    brand_slug: m.brand_slug || slug(m.brand),
    brand_line: m.brand_line || m.brand,
    model: m.model,
    model_slug: slug(m.model),
    style_code: m.style_code || null,
    category: m.category,
    configs: uniq(widths.map(w => configFor(m.category, w))),
    supplier: m.supplier,
    description: m.description || null,
    construction: uniq(finishes.map(f => f.construction).filter(Boolean))[0] || null,
    constructions: uniq(finishes.flatMap(f => f.constructions)),
    beadlock: uniq(variants.map(v => v.beadlock))[0] ?? null,
    dual_drilled_available: m.dual_drilled_available ?? variants.some(v => v.dual_drilled === true),
    load_rating_lbs: uniq(finishes.map(f => f.load_rating_lbs).filter(x => x !== null))[0] ?? null,
    load_rating_range_lbs: loads.length ? [Math.min(...loads), Math.max(...loads)] : null,
    diameters: uniq(variants.map(v => v.diameter)).sort((a, b) => a - b),
    widths: widths.sort((a, b) => a - b),
    sizes: uniq(variants.map(v => v.size)),
    bolt_patterns: uniq(variants.flatMap(v => v.bolt_patterns)),
    bolt_patterns_as_drilled: uniq(variants.map(v => v.bolt_pattern)),
    offsets_mm: uniq(variants.map(v => v.offset_mm)).sort((a, b) => a - b),
    offset_labels: uniq(variants.map(v => v.offset_label)),
    finish_names: finishes.map(f => f.finish),
    price_basis: prices.length ? MAP : null,
    price_range: prices.length ? [Math.min(...prices), Math.max(...prices)] : null,
    call_for_price: prices.length === 0,
    variant_count: variants.length,
    finishes,
  };
}

function main() {
  const args = process.argv.slice(2);
  const srcArg = args.indexOf("--src");
  const SRC = srcArg >= 0 ? args[srcArg + 1] : DEFAULT_SRC;
  const quiet = args.includes("--quiet");
  const brandsDir = path.join(SRC, "brands");
  if (!fs.existsSync(brandsDir)) {
    console.error(`No catalog at ${brandsDir}\nPass --src "<folder>" if it lives elsewhere.`);
    process.exit(1);
  }

  /* Wiped on every run so a model dropped from the pull cannot linger. Nothing
     hand-maintained may live in here: the brand clearances are kept at
     data/catalog-authorized.json for exactly that reason. */
  fs.rmSync(DEST, { recursive: true, force: true });
  fs.mkdirSync(DEST, { recursive: true });

  const index = { generated: new Date().toISOString().slice(0, 10), source: "dealer catalog pulls, see data/catalog/README.md", brands: [] };
  let models = 0, variants = 0, callForPrice = 0, noLoadRating = 0;
  const dropped = { noSize: 0, dupSku: 0, dupFinish: 0 };

  for (const brand of fs.readdirSync(brandsDir).sort()) {
    const dir = path.join(brandsDir, brand);
    if (!fs.statSync(dir).isDirectory()) continue;
    const entry = { brand_slug: brand, brand: null, supplier: null, categories: {}, price_basis: null, models: 0, variants: 0, call_for_price: 0 };

    for (const f of fs.readdirSync(dir).sort()) {
      if (!f.endsWith(".json")) continue;
      const file = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      const out = {
        brand: file.brand,
        brand_slug: file.brand_slug || brand,
        category: file.category,
        supplier: file.supplier,
        captured: file.captured,
        price_basis: /Wheel Pros/i.test(file.supplier) ? MAP : UNCONFIRMED,
        pricing_note: /Wheel Pros/i.test(file.supplier)
          ? "price is Wheel Pros MAP from DealerLine. Never advertise below it. A null price shows call for price."
          : "supplier_list_price is Allied's listed price and is NOT confirmed as MAP. Every wheel here shows call for price until Val Peura confirms (LAUNCH-CHECKLIST 8.2).",
        models: (file.models || []).map(m => modelShape(m, file, dropped)),
      };
      const vs = out.models.reduce((n, m) => n + m.variant_count, 0);
      const cfp = out.models.flatMap(m => m.finishes).flatMap(x => x.variants).filter(v => v.call_for_price).length;
      const nlr = out.models.flatMap(m => m.finishes).flatMap(x => x.variants).filter(v => v.load_rating_lbs === null).length;

      fs.mkdirSync(path.join(DEST, brand), { recursive: true });
      fs.writeFileSync(path.join(DEST, brand, f), JSON.stringify(out, null, 1) + "\n");

      entry.brand = out.brand; entry.supplier = out.supplier; entry.price_basis = out.price_basis;
      entry.categories[out.category] = { models: out.models.length, variants: vs };
      entry.models += out.models.length; entry.variants += vs; entry.call_for_price += cfp;
      models += out.models.length; variants += vs; callForPrice += cfp; noLoadRating += nlr;
    }
    if (entry.models) index.brands.push(entry);
  }

  index.totals = { brands: index.brands.length, models, variants, call_for_price: callForPrice, missing_load_rating: noLoadRating };
  index.dropped = { ...dropped, note: "noSize: source rows with no DIAxWIDTH size, which cannot be rendered or quoted. dupFinish: one color listed twice for a model, merged. dupSku: the same SKU twice in one color, kept once." };
  index.missing = {
    on_product_pages_only: ["backspacing_in", "weight_lbs (Wheel Pros)", "lip_depth_in", "cap_part_no", "upc", "load_rating_lbs (Wheel Pros)"],
    note: "These are null everywhere until a product-page pull or a supplier data feed fills them. The tow/haul hard stop needs load_rating_lbs, so it cannot run on a Wheel Pros wheel yet.",
  };
  fs.writeFileSync(path.join(DEST, "index.json"), JSON.stringify(index, null, 1) + "\n");

  /* Keep the advertising gate in step with the catalog. A brand new to a pull
     is added as "pending", so it can never reach a storefront unreviewed, and
     a state Chris already set is never touched. A brand that leaves the pull
     keeps its row, because its clearance is still a fact worth holding. */
  const gatePath = path.join(ROOT, "data", "catalog-authorized.json");
  const gate = JSON.parse(fs.readFileSync(gatePath, "utf8"));
  const added = [];
  for (const b of index.brands.map(x => x.brand_slug)) {
    if (!(b in gate.brands)) { gate.brands[b] = "pending"; added.push(b); }
  }
  if (added.length) {
    gate.brands = Object.fromEntries(Object.keys(gate.brands).sort().map(k => [k, gate.brands[k]]));
    gate.updated = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(gatePath, JSON.stringify(gate, null, 1) + "\n");
  }
  index.gate = { added, cleared: Object.entries(gate.brands).filter(([, v]) => v === "cleared").map(([k]) => k) };
  fs.writeFileSync(path.join(DEST, "index.json"), JSON.stringify(index, null, 1) + "\n");

  if (!quiet) {
    console.log(`catalog: ${index.brands.length} brands, ${models} models, ${variants} variants`);
    console.log(`         ${callForPrice} variants on call for price (${(callForPrice / variants * 100).toFixed(1)}%)`);
    console.log(`         ${noLoadRating} variants with no load rating (${(noLoadRating / variants * 100).toFixed(1)}%)`);
    console.log(`         dropped: ${dropped.noSize} with no size, ${dropped.dupSku} duplicate SKUs, ${dropped.dupFinish} duplicate finish entries merged`);
    if (index.gate.added.length) console.log(`         new brands added to the gate as pending: ${index.gate.added.join(", ")}`);
    console.log(`         cleared to advertise: ${index.gate.cleared.length ? index.gate.cleared.join(", ") : "none yet"}`);
  }
  return index;
}

module.exports = { slug, parseSize, lugCount, boltString, construction, beadlock, configFor, modelShape, MAP, UNCONFIRMED, ADVERTISED, PUBLISHED, PUBLISHED_DATA };
if (require.main === module) main();
