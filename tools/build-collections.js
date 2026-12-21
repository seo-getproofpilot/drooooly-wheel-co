#!/usr/bin/env node
/* build-collections.js
   Writes dist/shopify/collections.json: every collection the store needs, as
   SMART collections with tag and vendor rules.

   Smart, not manual, on purpose. Manual collections would have to be
   re-populated on every catalog rebuild, and 26,000 variants is not something
   to re-sort by hand. A rule-based collection picks up a new wheel the moment
   it imports, and drops one that leaves.

   Collections come from data/catalog-authorized.json, so a brand we are not
   cleared to sell cannot get one. KG1 Forged is declined there.

   This writes the definitions. tools/create-collections.mjs pushes them to a
   store, which needs an Admin API token this repo does not and must not hold. */
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");

const auth = JSON.parse(fs.readFileSync(path.join(ROOT, "data/catalog-authorized.json"), "utf8"));
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "data/catalog/index.json"), "utf8"));
const OUT = path.join(ROOT, "dist/shopify");

const slug = s => String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const collections = [];

const add = (title, handle, rules, body, disjunctive = false) =>
  collections.push({ title, handle, body_html: body, disjunctive, published: false, rules });

/* Every wheel we can show. The store's spine. */
add("All wheels", "all-wheels",
  [{ column: "type", relation: "not_equals", condition: "zzz-none" }],
  "<p>Every wheel we can source, across every brand. Fitment verified before we build it.</p>");

/* By what the truck is. The first question a customer actually has. */
const CONFIG = [
  ["Dually wheels", "dually-wheels", "Dually Wheels",
   "<p>Eight-lug dually fitments, front and rear, including the aggressive setups most shops turn away.</p>"],
  ["Truck and SUV wheels", "truck-suv-wheels", "Truck & SUV Wheels",
   "<p>Single rear wheel fitments for lifted and leveled trucks and SUVs.</p>"],
  ["UTV wheels", "utv-wheels", "UTV Wheels",
   "<p>Side-by-side and UTV wheels.</p>"],
  ["Trailer and commercial wheels", "trailer-commercial-wheels", "Trailer & Commercial Wheels",
   "<p>Trailer and commercial wheels, rated and sized for what you are pulling.</p>"],
  ["Street wheels", "street-wheels", "Street Wheels",
   "<p>Street fitments, including the slammed and lowered builds.</p>"],
  ["Van wheels", "van-wheels", "Van Wheels",
   "<p>Van fitments, Sprinter and Transit included.</p>"],
  ["Drag and race wheels", "drag-race-wheels", "Drag & Race Wheels",
   "<p>Drag and race wheels.</p>"],
];
for (const [title, handle, type, body] of CONFIG) {
  add(title, handle, [{ column: "type", relation: "equals", condition: type }], body);
}

/* By brand. One per cleared brand that has products. */
for (const [brandSlug, state] of Object.entries(auth.brands)) {
  if (state !== "cleared") continue;
  const b = (index.brands || []).find(x => x.brand_slug === brandSlug);
  if (!b) continue;   // brands.js-only brands get no collection until they have real SKUs
  add(b.brand, slug(b.brand),
    [{ column: "vendor", relation: "equals", condition: b.brand }],
    `<p>${b.brand} wheels, ${b.models} models. Fitment verified before we build it.</p>`);
}

/* By the specs people shop on. */
for (const d of [20, 22, 24, 26, 28, 30]) {
  add(`${d}in wheels`, `${d}-inch-wheels`,
    [{ column: "tag", relation: "equals", condition: `${d}in` }],
    `<p>${d} inch wheels across every brand we carry.</p>`);
}
/* The exporter writes lug counts as "8 lug", with a space. A hyphen here
   would build four collections that match nothing. */
for (const n of [4, 5, 6, 8, 10]) {
  add(`${n} lug wheels`, `${n}-lug-wheels`,
    [{ column: "tag", relation: "equals", condition: `${n} lug` }],
    `<p>${n} lug fitments.</p>`);
}
add("Forged wheels", "forged-wheels",
  [{ column: "tag", relation: "equals", condition: "forged" },
   { column: "tag", relation: "equals", condition: "monoblock forged" },
   { column: "tag", relation: "equals", condition: "2-piece forged" },
   { column: "tag", relation: "equals", condition: "fusion forged" }],
  "<p>Forged wheels only, by how they are actually made, not by how they are marketed.</p>", true);
add("Beadlock wheels", "beadlock-wheels",
  [{ column: "tag", relation: "equals", condition: "beadlock" }],
  "<p>True beadlock wheels. Simulated beadlock rings are not in here.</p>");

/* Housekeeping, for us rather than customers. Both stay unpublished. */
add("Needs a photo", "needs-photo",
  [{ column: "tag", relation: "equals", condition: "needs-photo" }],
  "<p>Internal. Products with no usable photograph. Keep unpublished.</p>");
add("Call for price", "call-for-price",
  [{ column: "tag", relation: "equals", condition: "call-for-price" }],
  "<p>Internal. No confirmed advertised price, so these quote on request.</p>");

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "collections.json"), JSON.stringify(collections, null, 2) + "\n");

const byKind = { brand: 0, other: 0 };
for (const c of collections) (c.rules[0].column === "vendor" ? byKind.brand++ : byKind.other++);
console.log(`dist/shopify/collections.json`);
console.log(`  ${collections.length} smart collections: ${byKind.brand} brand, ${byKind.other} by config, size, spec and housekeeping`);
console.log(`  all import unpublished`);
const declined = Object.entries(auth.brands).filter(([, s]) => s === "declined").map(([k]) => k);
if (declined.length) console.log(`  no collection for: ${declined.join(", ")}`);
