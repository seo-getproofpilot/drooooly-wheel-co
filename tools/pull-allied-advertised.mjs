#!/usr/bin/env node
/* pull-allied-advertised.mjs
   Pulls the advertised price for every Allied brand from that brand's own
   public storefront, and writes data/suppliers/allied-advertised.json.

   Why this is the price we print.

   Our Allied dealer pull carries a list figure, and until this existed every
   Allied wheel exported as "call for price" because that figure was not
   confirmed to be MAP. Allied's own MAP letter (2021-03, saved verbatim under
   docs/suppliers/raceline/MAP-POLICY.txt) settles the question:

     - MAP applies at the style, finish and size level.
     - "A violation occurs when an advertised internet price of a style,
       finish and size is BELOW the MAP advertised price." MAP is a FLOOR.
     - It governs advertising only, never the selling price.

   So the test for any price we advertise is whether it sits below the brand's
   floor. A price the brand itself advertises cannot, because the brand would
   then be violating its own policy on its own storefront. That makes the
   brand's own advertised price the one number we can print with confidence.

   It is also the competitive one. Across 1,321 joined Raceline SKUs the
   brand's advertised price is exactly 85% of the figure we hold, on 91% of
   them, and the brand's own compare-at price equals our held figure on 1,318
   of 1,321. Our figure is the MSRP. Advertising it instead would put us about
   18% above the brand's own site.

   These are public storefront prices. No dealer cost is touched, so this is
   safe in a public repo. Dealer cost stays in _private/, always.

   A SKU is only kept if our catalog already has it. That is what keeps
   apparel, gift cards, lug kits and hub rings out without needing a list of
   product-type rules for six different stores. */
import fs from "node:fs";
import path from "node:path";

const BRANDS = [
  ["raceline",   "racelinewheels.com"],
  ["mtx",        "mtxwheels.com"],
  ["kansei",     "kanseiwheels.com"],
  ["nomad",      "nomadwheels.com"],
  ["mobelwagen", "mobelwagen.com"],
  ["awc",        "alliedwheel.com"],
];

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Every SKU our own catalog holds, so a storefront SKU we do not stock is
   dropped rather than invented into the catalog. */
function catalogSkus(slug) {
  const dir = path.join(ROOT, "data/catalog", slug);
  const out = new Set();
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".json") || f === "index.json") continue;
    const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    for (const m of data.models || [])
      for (const fin of m.finishes || [])
        for (const v of fin.variants || [])
          if (v.sku) out.add(String(v.sku).trim().toUpperCase());
  }
  return out;
}

const sizeOf = title => {
  const first = String(title || "").split("|")[0].trim();
  return /^\d+(\.\d+)?X\d+(\.\d+)?$/i.test(first) ? first.toUpperCase() : null;
};

const out = {
  generated: new Date().toISOString().slice(0, 10),
  basis: "brand-advertised",
  note: "The price each brand advertises on its own storefront. Allied's MAP policy makes MAP a floor, so a brand's own advertised price cannot sit below it. Public pricing only, never dealer cost.",
  sources: {},
  skus: {},
};

for (const [slug, host] of BRANDS) {
  const ours = catalogSkus(slug);
  if (!ours.size) { console.log(`${slug}: not in the catalog, skipped`); continue; }
  let products = 0, kept = 0, offered = 0;
  try {
    for (let p = 1; p <= 20; p++) {
      const res = await fetch(`https://${host}/products.json?limit=250&page=${p}`, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const list = (await res.json()).products || [];
      if (!list.length) break;
      products += list.length;
      for (const pr of list) {
        const archived = (pr.tags || []).some(t => ["archive", "unavailable"].includes(String(t).toLowerCase()));
        for (const v of pr.variants || []) {
          const sku = (v.sku || "").trim().toUpperCase();
          const price = Number(v.price);
          if (!sku || !(price > 0)) continue;
          offered++;
          if (!ours.has(sku)) continue;          // not a wheel we carry
          if (archived && out.skus[sku]) continue;
          out.skus[sku] = {
            brand: slug, price,
            size: sizeOf(v.title),
            available: !!v.available,
            product: pr.title,
            url: `https://${host}/products/${pr.handle}`,
            list: v.compare_at_price ? Number(v.compare_at_price) : null,
          };
          kept++;
        }
      }
      await sleep(500);
    }
    out.sources[slug] = { host, products, offered_skus: offered, matched: kept, coverage: `${Math.round(100 * kept / ours.size)}% of our ${ours.size}` };
    console.log(`  ${slug.padEnd(12)} ${host.padEnd(20)} ${String(products).padStart(4)} products, ${String(kept).padStart(5)} of our ${ours.size} SKUs priced`);
  } catch (err) {
    out.sources[slug] = { host, error: err.message };
    console.error(`  ${slug.padEnd(12)} FAILED: ${err.message}`);
  }
}

fs.mkdirSync(path.join(ROOT, "data/suppliers"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "data/suppliers/allied-advertised.json"), JSON.stringify(out, null, 1) + "\n");
const n = Object.keys(out.skus).length;
console.log(`\ndata/suppliers/allied-advertised.json`);
console.log(`  ${n} SKUs across ${Object.keys(out.sources).length} Allied brands now carry an advertised price`);
