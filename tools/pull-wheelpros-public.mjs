#!/usr/bin/env node
/* pull-wheelpros-public.mjs
   Pulls the advertised price and the product photo for every Wheel Pros SKU
   from wheelpros.com, and writes data/suppliers/wheelpros-public.json.

   Why this source.

   Our Wheel Pros dealer pull carries map_price, but it is sparse: most SKUs
   came through with no price at all, and roughly a third of the catalog came
   through with no photo. Both gaps have the same fix.

   Every style page on wheelpros.com carries a JSON-LD ProductGroup whose
   hasVariant array lists each variant with its sku, price, colour (the
   finish), size and image. Two things were checked before this tool existed:

     - Across nine sampled style pages, 120 SKUs carried a price on both
       sides and all 120 matched our dealer map_price exactly, none differed.
       So the published price IS MAP, and advertising it cannot sit below the
       brand's own floor.
     - On a sampled page, 131 of 131 variants carried an image, and the image
       is per finish, which is the granularity our products already use
       (a product is one style in one finish).

   The join is on SKU and nothing else. Style pages cross-list other style
   codes, so a page is never assumed to be one style, and a SKU our catalog
   does not already hold is dropped rather than invented into it.

   These are public storefront values. No dealer cost is touched, so this is
   safe in a public repo. Dealer cost stays in _private/, always. */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const UA = "Mozilla/5.0 (compatible; droooly-catalog/1.0)";
const OUT = path.join(ROOT, "data/suppliers/wheelpros-public.json");

const argv = process.argv.slice(2);
const arg = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const ONLY = (arg("--brands") || "").split(",").filter(Boolean);
const LIMIT = Number(arg("--limit") || 0);
const CONCURRENCY = Number(arg("--concurrency") || 6);

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* The brands this supplier covers, as our catalog slugs them, with the URL
   prefixes each site uses for its style pages.

   American Force is a Wheel Pros brand but has no style pages in the
   wheelpros.com sitemap, only a brand landing page. It runs its own site on
   the same Magento stack and the same JSON-LD, so it is read from there.
   Its apparel and accessories carry SKUs our catalog does not hold, so the
   SKU join drops them without needing a product-type rule. */
const SITES = [
  {
    host: "wheelpros.com",
    sitemap: "https://www.wheelpros.com/sitemap.xml",
    prefixes: [
      "fuel", "american-racing", "us-mag", "xd", "kmc", "black-rhino",
      "moto-metal", "niche", "asanti", "dub", "atx", "helo", "rotiform",
      "motegi", "petrol", "mandrus", "msa", "foose", "status", "level-8",
      "tuff", "teraflex", "performance-replicas", "pro-comp",
    ],
  },
  {
    host: "americanforce.com",
    sitemap: "https://www.americanforce.com/sitemap.xml",
    prefixes: ["american-force"],
  },
];

/* Every SKU our own catalog holds. A storefront SKU we do not stock is
   dropped, which keeps apparel, lug kits and hub rings out without needing
   per-page product-type rules. */
function catalogSkus() {
  const base = path.join(ROOT, "data/catalog");
  const out = new Map();
  if (!fs.existsSync(base)) return out;
  for (const slug of fs.readdirSync(base)) {
    const dir = path.join(base, slug);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".json")) continue;
      const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      if (data.supplier && !/wheel\s*pros/i.test(data.supplier)) continue;
      for (const m of data.models || [])
        for (const fin of m.finishes || [])
          for (const v of fin.variants || [])
            if (v.sku) out.set(String(v.sku).trim().toUpperCase(), slug);
    }
  }
  return out;
}

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.text();
    } catch (e) {
      if (i === tries - 1) return null;
      await sleep(800 * (i + 1));
    }
  }
  return null;
}

async function sitemapUrls(site) {
  const cache = path.join(ROOT, "data/suppliers", `.${site.host}-sitemap.txt`);
  let xml;
  if (fs.existsSync(cache)) {
    xml = fs.readFileSync(cache, "utf8");
  } else {
    xml = await get(site.sitemap);
    if (!xml) throw new Error("could not read the sitemap for " + site.host);
    fs.mkdirSync(path.dirname(cache), { recursive: true });
    fs.writeFileSync(cache, xml);
  }
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
  const esc = site.host.replace(/\./g, "\\.");
  const strip = new RegExp(`^https?://(www\\.)?${esc}/?`);
  return [...new Set(locs)].filter(u => {
    const p = u.replace(strip, "").replace(/\/$/, "");
    if (!p || p.includes("/")) return false;          // style pages are one segment
    if (!p.includes("-")) return false;               // brand landing pages are bare
    const pre = site.prefixes.find(b => p === b || p.startsWith(b + "-"));
    if (!pre) return false;
    return ONLY.length ? ONLY.includes(pre) : true;
  });
}

/* Pull every ProductGroup on the page. A page can carry more than one, and
   can cross-list variants whose style code belongs to another page, which is
   exactly why nothing here keys on the page itself. */
function variantsOf(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let data;
    try { data = JSON.parse(m[1]); } catch { continue; }
    for (const node of Array.isArray(data) ? data : [data]) {
      if (!node || node["@type"] !== "ProductGroup") continue;
      for (const v of node.hasVariant || []) {
        if (!v || !v.sku) continue;
        const price = Number((v.offers || {}).price);
        out.push({
          sku: String(v.sku).trim().toUpperCase(),
          price: Number.isFinite(price) && price > 0 ? price : null,
          image: typeof v.image === "string" && /^https?:\/\//.test(v.image) ? v.image : null,
          finish: v.color || null,
          size: v.size || null,
        });
      }
    }
  }
  return out;
}

async function main() {
  const ours = catalogSkus();
  if (!ours.size) {
    console.error("No Wheel Pros SKUs in data/catalog. Run tools/build-catalog.js first.");
    process.exit(1);
  }
  let urls = [];
  for (const site of SITES) {
    const found = await sitemapUrls(site);
    console.log(`  ${site.host}: ${found.length} style pages`);
    urls = urls.concat(found);
  }
  if (LIMIT) urls = urls.slice(0, LIMIT);
  console.log(`${ours.size} Wheel Pros SKUs in our catalog; ${urls.length} style pages to read.`);

  const skus = {};
  const byBrand = {};
  let done = 0, pagesWithData = 0, seen = 0, kept = 0;

  const queue = urls.slice();
  async function worker() {
    for (;;) {
      const url = queue.shift();
      if (!url) return;
      const html = await get(url);
      done++;
      if (done % 25 === 0) process.stdout.write(`\r  ${done}/${urls.length} pages, ${kept} SKUs matched`);
      if (!html) continue;
      const vs = variantsOf(html);
      if (vs.length) pagesWithData++;
      for (const v of vs) {
        seen++;
        const slug = ours.get(v.sku);
        if (!slug) continue;                 // not ours, drop it
        if (!v.price && !v.image) continue;  // nothing worth keeping
        const prev = skus[v.sku];
        if (!prev) {
          kept++;
          skus[v.sku] = { price: v.price, image: v.image, finish: v.finish, size: v.size, brand: slug, source: url };
          byBrand[slug] = byBrand[slug] || { skus: 0, priced: 0, imaged: 0 };
          byBrand[slug].skus++;
          if (v.price) byBrand[slug].priced++;
          if (v.image) byBrand[slug].imaged++;
        } else {
          if (!prev.price && v.price) { prev.price = v.price; byBrand[slug].priced++; }
          if (!prev.image && v.image) { prev.image = v.image; byBrand[slug].imaged++; }
        }
      }
      await sleep(120);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  process.stdout.write("\n");

  const out = {
    generated: new Date().toISOString().slice(0, 10),
    source: "wheelpros.com JSON-LD ProductGroup.hasVariant",
    note: "Public advertised price and photo, joined to our catalog on SKU only. Verified against our dealer map_price on 120 SKUs with zero disagreement.",
    pages_read: done,
    pages_with_structured_data: pagesWithData,
    variants_seen: seen,
    skus_matched: kept,
    by_brand: byBrand,
    skus,
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");

  const priced = Object.values(skus).filter(s => s.price).length;
  const imaged = Object.values(skus).filter(s => s.image).length;
  console.log(`\n${kept} of our SKUs matched: ${priced} with a price, ${imaged} with a photo.`);
  console.log(`Written to ${path.relative(ROOT, OUT)}`);
}

main().catch(e => { console.error(e); process.exit(1); });
