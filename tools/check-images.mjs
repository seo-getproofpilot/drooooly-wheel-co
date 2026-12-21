#!/usr/bin/env node
/* tools/check-images.mjs
   Checks every product image URL in data/catalog/ and writes the dead ones to
   data/catalog-broken-images.json, which tools/shopify-export.js reads so a
   dead URL never reaches a Shopify import.

   This matters because Shopify's importer fetches each Image Src itself. A URL
   that 404s does not fail the import, it just produces a product with no
   photo, which is worse than an obvious error.

   Last full run 2026-12-18: 2,384 of 2,565 resolved. Every Wheel Pros URL on
   both dl.wheelpros.com and media.wheelpros.com is fine; 181 of Allied's 460
   on its Shopify CDN are 404.

   Run: node tools/check-images.mjs [--concurrency 12] */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "data", "catalog");
const OUT = path.join(ROOT, "data", "catalog-broken-images.json");

function allImages() {
  const urls = new Set();
  for (const brand of fs.readdirSync(SRC)) {
    const dir = path.join(SRC, brand);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith(".json")) continue;
      for (const m of JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")).models)
        for (const fin of m.finishes) for (const u of fin.images || []) urls.add(u);
    }
  }
  return [...urls];
}

async function head(url) {
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(25000) });
    return res.status;
  } catch { return 0; }
}

async function main() {
  const arg = process.argv.indexOf("--concurrency");
  const limit = arg >= 0 ? Number(process.argv[arg + 1]) : 12;
  const urls = allImages();
  const broken = [];
  let done = 0;

  const queue = [...urls];
  await Promise.all(Array.from({ length: limit }, async () => {
    for (let u = queue.pop(); u; u = queue.pop()) {
      const status = await head(u);
      if (status !== 200) broken.push(u);
      if (++done % 250 === 0) process.stdout.write(`${done}/${urls.length}\n`);
    }
  }));

  broken.sort();
  fs.writeFileSync(OUT, JSON.stringify(broken, null, 1) + "\n");
  const byHost = {};
  for (const u of broken) { const h = new URL(u).host; byHost[h] = (byHost[h] || 0) + 1; }
  console.log(`${urls.length - broken.length}/${urls.length} resolved (${((1 - broken.length / urls.length) * 100).toFixed(1)}%)`);
  console.log(`broken by host:`, byHost);
  console.log(`wrote ${path.relative(ROOT, OUT)}`);
}

if (import.meta.filename === process.argv[1]) main();
