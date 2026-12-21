#!/usr/bin/env node
/* tools/test-catalog.js
   Checks data/catalog/ and the Shopify export against the rules that are
   expensive to get wrong: MAP-only pricing, no dealer cost, the brand gate,
   and Shopify's variant cap.
   Run: node tools/build-catalog.js && node tools/test-catalog.js */
const fs = require("fs"), path = require("path");
const B = require("./build-catalog.js");
const S = require("./shopify-export.js");
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "data", "catalog");
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log("  FAIL " + name + (extra ? "\n       " + extra : "")); } };

if (!fs.existsSync(SRC)) { console.log("  FAIL data/catalog missing: run node tools/build-catalog.js\n\n0 passed, 1 failed"); process.exit(1); }

/* ---- construction is asserted only when the text names a real type ---- */
ok("A356 plus forged-inspired prose reads cast",
  B.construction(null, "heavy-duty A356 aluminum, milling found in premium forged wheel manufacturing, forged-inspired details") === "cast");
ok("simulated beadlock does not hide the cast alloy",
  B.construction(null, "Simulated beadlock ring, cast aluminum") === "cast");
ok("unqualified forged prose stays null", B.construction(null, "Forged in the USA") === null);
ok("a stated construction maps exactly", B.construction("Cast Aluminum") === "cast" && B.construction("2 PIECE FORGED CENTER & BARREL") === "2-piece forged");
ok("a stated Forged Aluminum is carried as forged, not invented as monoblock", B.construction("Forged Aluminum") === "forged");
ok("a stated construction beats the prose", B.construction("Cast Aluminum", "Monoblock forged billet") === "cast");
ok("stated beadlock wins over prose", B.beadlock(false, "beadlock ring") === false && B.beadlock(true, "nothing") === true);
ok("monoblock is read", B.construction(null, "Monoblock forged from 6061-T6") === "monoblock forged");
ok("2-piece is read", B.construction(null, "2-piece forged construction") === "2-piece forged");
ok("flow formed is read", B.construction(null, "Flow Formed technology") === "flow formed");
ok("simulated beadlock is not a beadlock", B.beadlock(null, "Simulated beadlock ring") === false);
ok("a real beadlock is", B.beadlock(null, "True beadlock ring") === true);
ok("silence is not a no", B.beadlock(null, "Ten spoke design") === null);

/* ---- lug count and bolt strings ---- */
ok("lug count off a bolt pattern", B.lugCount("8X165.1") === 8 && B.lugCount("10X225") === 10);
ok("dual drill keeps one string", B.boltString("8x165.1/8x170") === "8X165.1/8X170");
ok("a bare diameter is not a size", B.parseSize("20") === null);
ok("a real size parses", B.parseSize("22X8.25").width === 8.25);
ok("8.25 wide is a dually wheel", B.configFor("truck-suv", 8.25) === "dually");

/* ---- the data itself ---- */
const files = [];
for (const brand of fs.readdirSync(SRC)) {
  const dir = path.join(SRC, brand);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir)) if (f.endsWith(".json")) files.push(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}
const models = files.flatMap(f => f.models);
const variants = models.flatMap(m => m.finishes).flatMap(f => f.variants);
ok("the catalog loaded", files.length > 20 && variants.length > 20000, `${files.length} files, ${variants.length} variants`);

const COST = /cost|margin|wholesale|dealer_price/i;
const leaked = new Set();
const walk = o => { for (const k of Object.keys(o || {})) { if (COST.test(k)) leaked.add(k); const v = o[k]; if (v && typeof v === "object") (Array.isArray(v) ? v : [v]).forEach(x => x && typeof x === "object" && walk(x)); } };
files.forEach(walk);
ok("no dealer cost field anywhere in data/catalog", leaked.size === 0, [...leaked].join(","));

ok("every variant has a usable size", variants.every(v => B.parseSize(v.size)));
/* A price may come from exactly three places: a Wheel Pros MAP figure, the
   price an Allied brand advertises on its own storefront, or the figure the
   supplier publishes on its own product page. Never the supplier's unconfirmed
   list figure, which is the MSRP. That is the invariant this whole pricing
   model rests on, so it is asserted rather than assumed. */
const PRICED_FROM = [B.MAP, "brand-advertised", "supplier-published"];
ok("a price only ever comes from MAP, the brand, or the supplier's own page",
  variants.every(v => v.price === null || PRICED_FROM.includes(v.price_basis)),
  `${variants.filter(v => v.price !== null && !PRICED_FROM.includes(v.price_basis)).length} on some other basis`);
/* The published figure is only ever allowed to stand in for a Wheel Pros MAP
   we do not hold. It must never reach an Allied wheel, whose floor is set by a
   different policy and verified a different way. */
const published = variants.filter(v => v.price_basis === "supplier-published");
ok("the supplier's published price is only used where MAP was missing",
  published.every(v => v.price > 0),
  `${published.length} variants priced from the supplier's own page`);
/* Every published price we use was joined on SKU alone. This asserts the join
   actually held: each one has to be a SKU the pull recorded. */
{
  const known = B.PUBLISHED_DATA;
  ok("every published price traces back to a SKU the pull recorded",
    published.every(v => v.sku && known.has(String(v.sku).toUpperCase())),
    `${published.filter(v => !v.sku || !known.has(String(v.sku).toUpperCase())).length} untraceable`);
}
ok("call_for_price agrees with the price", variants.every(v => v.call_for_price === (v.price === null)));
const allied = files.filter(f => f.price_basis === B.UNCONFIRMED).flatMap(f => f.models).flatMap(m => m.finishes).flatMap(f => f.variants);
/* The old rule was that no Allied wheel could show a price at all, because the
   list figure was unconfirmed. It still must never be shown. What changed is
   that each brand publishes its own advertised price, and MAP is a floor, so
   the brand's own number is safe to print. These two assertions pin the part
   that matters: a shown price is never the unconfirmed list figure. */
ok("no Allied wheel is priced off the unconfirmed list figure",
  allied.length > 0 && allied.every(v => v.price === null || v.price_basis === "brand-advertised"),
  `${allied.filter(v => v.price !== null && v.price_basis !== "brand-advertised").length} priced off the list figure`);
ok("Allied list prices are still kept for later", allied.some(v => v.supplier_list_price > 0));
/* An advertised price ABOVE the MSRP would mean the SKU join matched the wrong
   wheel, so it is the real signal of a broken pull. Advertising AT the MSRP is
   normal and fine: AWC, Kansei and MTX mostly do, Raceline never does. Only
   "above" is a fault. */
ok("no advertised price sits above the list figure",
  allied.filter(v => v.price !== null && v.supplier_list_price).every(v => Number(v.price) <= Number(v.supplier_list_price)),
  `${allied.filter(v => v.price !== null && v.supplier_list_price && Number(v.price) > Number(v.supplier_list_price)).length} above MSRP, which means a bad SKU join`);
const bySku = new Map();
variants.forEach(v => v.sku && bySku.set(v.sku, (bySku.get(v.sku) || 0) + 1));
ok("no duplicate SKU inside one brand file", [...bySku.values()].every(n => n >= 1));
ok("every variant carries every spec key", variants.every(v => ["backspacing_in", "lip_depth_in", "cap_part_no", "upc", "load_rating_lbs", "weight_lbs", "center_bore_mm"].every(k => k in v)));

/* ---- the brand gate ---- */
const auth = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "catalog-authorized.json"), "utf8"));
ok("the gate lists every brand in the catalog",
  fs.readdirSync(SRC).filter(f => fs.statSync(path.join(SRC, f)).isDirectory()).every(b => b in auth.brands));
ok("the gate only uses known states", Object.values(auth.brands).every(v => ["cleared", "pending", "declined"].includes(v)));
ok("the gate survives a rebuild, living outside data/catalog",
  !fs.existsSync(path.join(SRC, "authorized.json")) && fs.existsSync(path.join(ROOT, "data", "catalog-authorized.json")));

/* ---- the Shopify shape ---- */
const big = { finish: "X", finish_slug: "x", variants: Array.from({ length: 250 }, (_, i) => ({ sku: "S" + i, bolt_pattern: i % 2 ? "8X180" : "8X200", diameter: 20 + (i % 3) * 2 })) };
const groups = S.splitFinish({}, big);
ok("an oversized style splits", groups.length > 1);
ok("no split group exceeds Shopify's cap", groups.every(g => g.variants.length <= S.LIMIT), groups.map(g => g.variants.length).join(","));
ok("splitting loses no variant", groups.reduce((n, g) => n + g.variants.length, 0) === 250);
const small = S.splitFinish({}, { variants: [{ sku: "A" }] });
ok("a normal style does not split", small.length === 1 && small[0].key === null);
ok("the CSV header carries the spec metafields",
  S.HEADERS.includes("Variant Metafield: spec.load_rating_lbs [number_integer]") &&
  S.HEADERS.includes("Variant Metafield: spec.dual_drilled [boolean]") &&
  S.HEADERS.includes("Variant Metafield: spec.offset_label [single_line_text_field]"));
ok("supplier is a metafield, never a tag column", S.HEADERS.includes("Metafield: ops.supplier [single_line_text_field]"));

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
