#!/usr/bin/env node
/* create-collections.mjs
   Creates dist/shopify/collections.json on a Shopify store as smart
   collections, and publishes them to the Online Store channel.

   Usage:
     node tools/create-collections.mjs --store drooooly-staging-site.myshopify.com
     node tools/create-collections.mjs --store <store> --apply

   Without --apply it prints what it would do and changes nothing.

   It runs through `shopify store execute` rather than a raw Admin API token,
   which is how the other staging store on this machine was built. That matters:

     - No token has to exist, be stored, or be pasted anywhere. The CLI's own
       device login carries the auth, and this repo is public.
     - The login lives under an isolated HOME (~/.shopify-seo-home) as
       seo@getproofpilot.com, so Chris's personal Shopify login, which is tied
       to a real client's live store, is never touched. Never run
       `shopify auth logout` without that HOME set.

   Publishing is not optional. A product or collection that is not published to
   the Online Store channel returns 404 on the storefront even though it exists
   in admin, which looks exactly like a broken import. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const argv = process.argv.slice(2);
const arg = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const STORE = arg("--store") || process.env.SHOPIFY_STORE;
const APPLY = argv.includes("--apply");
const SEO_HOME = process.env.SHOPIFY_SEO_HOME || path.join(os.homedir(), ".shopify-seo-home");

if (!STORE) {
  console.error("usage: node tools/create-collections.mjs --store <store>.myshopify.com [--apply]");
  process.exit(1);
}
/* The CLI's saved default theme store under that HOME is another client's staging
   site, so every command here passes --store explicitly and this refuses it
   outright. Overwriting their store is the one irreversible mistake available. */
if (/midsouth/i.test(STORE)) {
  console.error(`REFUSED: ${STORE} is another client's store. This catalog is DROOOLY's.`);
  process.exit(2);
}

function gql(query, variables = {}, mutate = false) {
  const args = ["shopify", "store", "execute", "-s", STORE, "-q", query,
                "-v", JSON.stringify(variables), "--json", "--no-color", "--no-input"];
  if (mutate) args.push("--allow-mutations");
  const out = execFileSync("npx", args, {
    cwd: path.join(os.homedir(), "drooooly-theme"),
    env: { ...process.env, HOME: SEO_HOME },
    encoding: "utf8", maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"],
  });
  const parsed = JSON.parse(out);
  if (parsed.errors) throw new Error(JSON.stringify(parsed.errors));
  return parsed.data ?? parsed;
}

const COLUMN = { tag: "TAG", vendor: "VENDOR", type: "TYPE" };
const RELATION = { equals: "EQUALS", not_equals: "NOT_EQUALS" };
const cols = JSON.parse(fs.readFileSync("dist/shopify/collections.json", "utf8"));

if (!APPLY) {
  console.log(`Would create or update ${cols.length} smart collections on ${STORE},`);
  console.log(`then publish them to the Online Store channel. Nothing changed.\n`);
  for (const c of cols.slice(0, 8)) console.log(`  ${c.handle}  (${c.rules.length} rule${c.rules.length > 1 ? "s" : ""})`);
  if (cols.length > 8) console.log(`  ... and ${cols.length - 8} more`);
  console.log(`\nRe-run with --apply to push them.`);
  process.exit(0);
}

/* The Online Store channel, so collections are actually reachable. */
const pubs = gql(`query { publications(first: 25) { nodes { id name } } }`);
const online = (pubs.publications?.nodes || []).find(p => /online store/i.test(p.name));
if (!online) console.warn("WARNING: no Online Store publication found. Collections will exist but 404 on the storefront.");

const FIND = `query($q: String!) { collections(first: 1, query: $q) { nodes { id handle } } }`;
const CREATE = `mutation($input: CollectionInput!) { collectionCreate(input: $input) { collection { id handle } userErrors { field message } } }`;
const UPDATE = `mutation($input: CollectionInput!) { collectionUpdate(input: $input) { collection { id handle } userErrors { field message } } }`;
const PUBLISH = `mutation($id: ID!, $pub: ID!) { publishablePublish(id: $id, input: {publicationId: $pub}) { userErrors { field message } } }`;

const input = c => ({
  title: c.title, handle: c.handle, descriptionHtml: c.body_html,
  ruleSet: {
    appliedDisjunctively: !!c.disjunctive,
    rules: c.rules.map(r => ({ column: COLUMN[r.column], relation: RELATION[r.relation], condition: r.condition })),
  },
});

let created = 0, updated = 0, published = 0, failed = 0;
for (const c of cols) {
  try {
    const found = gql(FIND, { q: `handle:${c.handle}` });
    const existing = found.collections.nodes[0];
    const data = gql(existing ? UPDATE : CREATE,
      { input: existing ? { id: existing.id, ...input(c) } : input(c) }, true);
    const res = data.collectionUpdate || data.collectionCreate;
    if (res.userErrors?.length) {
      console.error(`  FAILED   ${c.handle}: ${res.userErrors.map(e => e.message).join("; ")}`);
      failed++; continue;
    }
    const id = res.collection.id;
    existing ? updated++ : created++;
    console.log(`  ${existing ? "updated" : "created"}  ${c.handle}`);

    /* Internal collections stay unpublished: they are for us, not customers. */
    if (online && !["needs-photo", "call-for-price"].includes(c.handle)) {
      const p = gql(PUBLISH, { id, pub: online.id }, true);
      if (p.publishablePublish?.userErrors?.length)
        console.error(`           publish failed: ${p.publishablePublish.userErrors.map(e => e.message).join("; ")}`);
      else published++;
    }
  } catch (err) {
    console.error(`  FAILED   ${c.handle}: ${String(err.message).split("\n")[0]}`);
    failed++;
  }
}
console.log(`\n${created} created, ${updated} updated, ${published} published to Online Store, ${failed} failed.`);
console.log(`"needs-photo" and "call-for-price" are left unpublished on purpose: they are internal.`);
