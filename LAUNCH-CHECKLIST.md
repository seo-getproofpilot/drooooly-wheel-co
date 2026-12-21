# LAUNCH CHECKLIST — DROOOLY Wheel & Tire

**This build is not ready to be public.** It carries invented pricing, brand logos we
are not yet authorised to display, and third-party photography we have not licensed.

Everything below is deliberate — we agreed to build with what we have and clear it
later, rather than block on approvals. This file is the tally so nothing gets
forgotten. Add to it whenever you ship something on an assumption.

**Status key:** 🔴 blocks launch · 🟡 fix before launch · 🟢 done

---

## The quote-first pass — 11 October 2026

The site went **quote-first**: no prices, no checkout, a clear
"we're not affiliated with these brands" disclaimer, and nothing shown that we
can't back up. **Almost nothing was deleted.**

- **[`site-flags.js`](site-flags.js)** is the switchboard. Seven flags, all
  false. Turning something back on is one value.
- **[`PARKED.md`](PARKED.md)** records every hidden item: the original wording,
  the file, the flag, and what has to be true before it returns.

What this resolved, with the flag that holds it:

| Was | Now |
|---|---|
| 2.1 / 2.8 invented prices | the invented FORMULA is gone; real catalogue figures are now shown · `showPrices` ON 2026-10-21 |
| 2.2 MAP unverified | **now live and unverified** — prices are public as of 2026-10-21 with MAP unconfirmed per brand · 🔴 |
| 2.7 "4.9 · 1,200+ trucks fitted", IG counts | off · `showTrustStats` |
| 2.7 financing figures, 1.10 Affirm/Klarna marks | off · `showFinancingClaims` |
| 3.1 brands we aren't authorised to sell | logos off for all but Price Designs · `showUnsignedBrandLogos`, plus the footer disclaimer and `terms.html` |
| 1.5 fabricated gallery captions | off · `showGalleryCaptions` |
| forms delivered nothing | real delivery, honest failure · `form-config.js` |

Still open after this pass: **the Web3Forms access key and the business email**
(forms tell customers to phone until the key is set), the **tagline** choice,
the **11 policy drafts** which are not in this repo, and whether to **delete the
test pages**. Photography rights (section 1) were deliberately not touched.

`noindex` and `robots.txt Disallow` are **unchanged** — still the last switch.

---

## 0. The site is publicly reachable right now

🔴 **This one surprised us, so it goes first.** The repo is public and GitHub Pages
serves it to anyone with the URL — it was never actually private. Until 2026-08-27 it
also shipped `robots.txt: Allow: /` plus a sitemap, i.e. it was actively inviting
Google to index a draft full of placeholder prices.

- 🟢 `robots.txt` now `Disallow: /`
- 🟢 `<meta name="robots" content="noindex, nofollow">` on every page
- 🔴 **Reverse both at launch** — instructions are in `robots.txt`. Nothing ranks
  while they're in place, so this must not be forgotten on the way out.
- 🟡 If you want it genuinely private before then, GitHub Pages on a free plan can't
  do it. Options: private repo + Netlify/Cloudflare Pages with password protection,
  or move it to a staging subdomain behind basic auth.

---

## 1. Photography and image rights

| # | What | Where | Status |
|---|---|---|---|
| 1.1 | **JTX product renders** — their own three-quarter shots: 39 single-series and 28 dually front/rear images, composited into front+rear pairs | `assets/wheels/jtx/single/`, `assets/wheels/jtx/dually/` | 🔴 Ask JTX for media-kit permission. Routine request; they want dealers showing their wheels. |
| 1.1b | **Head-on renders** kept for the on-hold visualiser only; not shown anywhere | `assets/wheels/jtx/drw/` | 🟡 Delete if the visualiser is abandoned. |
| 1.2 | **All other brands' wheel photos** — scraped from manufacturer/dealer sites | `assets/wheels/**` | 🔴 Same ask, per brand. Roll into the distributor conversation. |
| 1.7 | **JTX's header texture** used as the brand band on their pages | `assets/brand/jtx-texture.webp` | 🔴 Their asset, taken from their theme. Include it in the same media-kit permission ask. |
| 1.3 | **JTX build photos hotlinked on the builds gallery** — displayed from their server, not copied here | `builds.html`, `data/builds/jtx.json` | 🟡 We host nothing and every tile links back, which is the lightest possible footing — but get written permission before this is public, or replace with our own installs. **The homepage gallery is now generated from this data (2026-11-09, tools/build-gallery.js) and shows brand-sourced photos only** — 32 JTX builds, each with the vehicle, width and wheel read off the record, interleaved with the 7 Price Designs machine shots. The forty generic truck photographs it replaced carried invented captions and are no longer on the homepage. Two JTX URLs 404'd on their own server and were pruned. |
| 1.8b | **The share card is now the hero photo** — `assets/og-share.jpg` is generated from `assets/hero-c10.jpg` by `tools/make-og.js`, so the hero's rights question (1.8) is now also the link-preview's rights question, and the image travels further: every link anyone sends carries it into iMessage, Facebook and Slack. | `assets/og-share.jpg` | 🔴 Clearing 1.8 clears this. Until then the unlicensed photo is being redistributed by every share, not just viewed on the site. |
| 1.12 | **163 American Force product renders**, taken from the JSON-LD each of their product pages publishes and resized to 680px | `assets/wheels/american-force/`, manifest in `data/specs/american-force-art.json` | 🔴 Their photography, same ask as 1.1 and 1.2 — and a bigger one now, since this is the single largest block of third-party art on the site. Their robots.txt permits the clean product pages and the media path, and the scrape ran one page at a time with a delay, but permitted-to-fetch is not licensed-to-publish. Every file traces to its source URL in the manifest, so it can be removed or re-sourced in one pass. |
| 1.13 | **Price Designs photography** — their beadlock beauty shot and a desert X3, taken from their own storefront (JS-rendered, so these only appear once the page runs; the product feed has none of it). The two GIF-frame cutouts remain for the catalogue cards, where a transparent wheel is needed. | `assets/wheels/price-designs/` | 🔴 Their imagery, same ask as 1.1/1.2. Better footing than the GIF frames — these are real photographs rather than stills pulled from a marketing animation — but still theirs. **The builders add 1,680 layer renders and 534 swatches of his on top of this** — see 4.42, which is the bigger version of the same ask. The floating-cap card (`pd-floating-caps-card.jpg`, and the matching `assets/platforms/` tile) is composited from three of his own machined cap layer renders rather than photographed by us — same ask again, added 2026-10-20. **The homepage showcase card is now `showcase.png`, composited the same way from the truck builder's own default layer stack (2026-10-22), which retires the edge-to-edge storefront photograph that card used to carry.** All of it is his art under the same one ask. |
| 1.14 | **Price Designs' real logo**, their white PRICE-[PD]-DESIGNS lockup, pulled from their own storefront (it is JS-rendered, so it only appears once the page runs — curl saw nothing). | `assets/brands/price-designs.png` | 🟡 Resolved as of 2026-10-01: this is their actual mark, not our typesetting. Still their trademark, so it sits under the same brand-permission ask as every other logo on the site. |
| 1.16 | **Venom Power tread renders and two tyre logos**, read 2026-11-09. Nine Venom Power treads came off each product page on venompowertires.com (the element their template marks as the product shot); before this the brand had been live on the site with nine broken images, because `tireCard()` emitted `src="null"` with no guard. Falken's mark is the Wikimedia Commons SVG, the same source Toyo's uses; Mickey Thompson's is their own site header, recoloured locally because theirs is drawn white for a dark bar. AMP has no logo — amptires.com answers 403 to anything that is not a browser and we do not work around bot gates. | `assets/tires/`, `data/tires/*.json` | 🔴 Their photography and marks, same ask as 1.1/1.2. |
| 1.9 | **Payment-network marks in the footer** — Visa, Mastercard, Amex, Discover and PayPal from `aaronfagan/svg-credit-card-payment-icons` (Apache-2.0); Apple Pay and Google Pay from `simple-icons` (CC0). The licence covers the *files*; it does not license the trademarks. | `assets/pay/` | 🟡 Normal acceptance-mark use, but each network publishes rules: Visa and Mastercard specify minimum size and clear space, Apple requires the Apple Pay mark only where Apple Pay is actually accepted and Google the same for Google Pay. Confirm against the real processor line-up before launch and drop any mark we do not in fact accept. |
| 1.10 | **Affirm and Klarna marks** reused from `assets/lenders/`, now also in the footer as accepted payment | `assets/pay/affirm.svg`, `assets/pay/klarna.svg` | 🔴 Both require an active merchant agreement before their mark may be displayed. Tied to 2.7 and 4.33 — the footer now makes the claim twice as hard as the text badges did. |
| 1.11 | **Instagram and Facebook glyphs** from `simple-icons` (CC0 files, Meta trademarks); the email signature's PNG versions (`email-*.png`) are those same SVG paths rasterised at 48px in `#1f7bff` | `assets/social/` | 🟡 Standard profile-link use. Fine as long as each links to a real DROOOLY account — see 4.34. |
| 1.15 | **The chrome-wheel logo** (email signature, `assets/email-logo.jpg`; full-size master `assets/drooooly-logo-full.png`) — 2026-10-12 version carries our own marks (DWT FORGED on the rim lips, DROOOLY on the centre cap), but the wheel shape is still a JTX Forged dually design. | `assets/email-logo.jpg`, `docs/email-signature.html` | 🟡 Fine for a pre-launch email signature. Before it goes on signage, merch or the site header, either get JTX's OK in the same media-kit ask (1.1) or have the wheel redrawn as an original design. |
| 1.4 | **Truck photography** — 40 files, rights unconfirmed, predates this work | `assets/builds/` | 🔴 Still used on the homepage build gallery. Replace with owned photos or license. |
| 1.5 | **Fabricated captions** on the homepage build gallery | `index.html` | 🔴 Captions describe builds that aren't ours. Rewrite or remove. |
| 1.6 | **Visualizer placeholder plate** | `data/plates/f450-dually-16.json` (`cleared: false`) | 🟢 Page removed; data retained but no longer rendered anywhere. |

**The fix that retires most of this:** photograph every set DROOOLY installs. Phone is
fine — walk around it, get a true side profile. Owned, on-brand, and it's the one
asset a competitor can't copy. Start before launch and 1.3/1.4/1.5 mostly evaporate.

---

- 🔴 **1.8 · The homepage hero photograph** (`assets/hero-c10.jpg`). Supplied by Chris on
  2026-09-30, replacing the white F-450 dually that was there before. A reframed version
  (`hero-c10-v2.jpg`) was live briefly and reverted — it was a full regeneration rather than
  a reposition, and lost grille, bumper and wheel detail. Provenance
  unknown: nobody has said who shot it, whether it is licensed, or whether it is generated
  rather than photographed. It is the first thing anyone sees on the site, so it is the
  worst one to be unsure about — establish the source before launch. The previous hero is
  **kept on disk and unused** (`assets/truck-hero.jpg` plus its portrait crop
  `assets/truck-hero-mobile.jpg`) so the swap can be reversed by changing two `src` values
  in `index.html`; its own rights were never confirmed either, so reverting does not clear
  this item, it only changes which photo it is about.

- 🔴 **1.6 · The side-by-side card photo** (`assets/builds/utv-1.jpg`). Cropped from a
  Raceline marketing image (`Product_Detail_1500x1200_OffroadProven1.jpg`) — their logo
  and headline were cropped off, but the photograph underneath is still theirs and we
  now host it. Same footing as 1.4, and the same permission is needed.

## 2. Pricing — CLAUDE.md rule 4

| # | What | Status |
|---|---|---|
| 2.1 | ~~`shop.html` shows **formula-generated prices**~~ — **resolved 2026-10-05.** `priceEach()` is gone, along with the `rating()` that shared its hash. The grid now publishes a price only where the BRAND is cleared (`pricing: "from"`) and the MODEL carries a real `priceFrom`: 144 cards show a figure, 538 say "priced on request". | 🟢 Was: a formula over brand kind and smallest diameter with `(hash % 10) * 15` of jitter, pricing all 682 cards. |
| 2.2 | MAP terms not verified per brand; some brands forbid advertising price at all. **Prices went public 2026-10-21 on Chris's call, so this is now live exposure rather than a pre-launch question.** 151 of 682 models carry a figure; the other 531 say "Priced on request" and are unaffected. The figures are authorised-dealer listing prices (2.3), not our invention, so the risk is a brand objecting to the advertisement, not a customer being misled. | 🔴 Confirm per brand, or flip `showPrices` back, which restores "Get a quote" everywhere in one line. |
| 2.3 | Brand-level "starting at" figures came from authorised-dealer listings, not our own cost. | 🟡 Re-derive once distributor accounts clear. |
| 2.4 | **The stored set price is for four wheels.** A dually set is six, so dually cards and dually wheel pages no longer restate a four-wheel total — they say the set is six and leave the figure to the quote rather than inventing one by multiplying. | 🟢 |
| 2.5 | **The shop cards no longer show invented star ratings — resolved 2026-10-01.** `★★★★★ 4.6 (17)` was generated by `hash(model + slug)`; the score and the review count were both fabricated, on every card. The restyle replaced that row with a spec line read off the catalogue (`Dually · Super Single · Polished · 22″–30″`), so the slot now carries real information instead of a claim that specific customers said something. **`rating()` itself is now gone — resolved 2026-10-05**, removed with `priceEach()` and the `hash()` they shared, so no page generates a star score any more. | 🟢 |
| 2.6 | **"Free shipping over $999" is gone** (2026-09-29). It sat in the trust strip under the hero and contradicted CLAUDE.md rule 6 — "Mounted mail-order is not a default option… Never present it as free shipping." Replaced with "Fitment verified before we build", which is the approved phrase from rule 1. | 🟢 |
| 2.7 | **RESOLVED IN PART 2026-10-21 — the per-month figures are gone.** Turning `showPrices` on exposed that seven of the eight homepage showcase cards printed "As low as $312/mo", a monthly FINANCING payment gated on `showPrices` rather than `showFinancingClaims`, on a site with no lender — and seven of those eight models hold no catalogue price at all, with the "404" card reusing the Ace's $312 verbatim. Cards now print the catalogue's own per-wheel figure where one exists and "Get a quote" where it does not, and `tools/test-pages.js` fails if a monthly payment or an untraceable figure returns. The rest of this item stands: **"4.9 · 1,200+ trucks fitted" is fabricated**, and so are the Instagram counts (438 posts / 41.2k followers / 163 following) and the financing figures ("as low as $312/mo", "$0 down", "terms up to 24 months", "0% intro offers"). A launching shop has not fitted 1,200 trucks. These are the claims most likely to be challenged by a brand rep or a lender. | 🔴 Decide per claim: substantiate, soften, or remove. |

| 2.9 | **The hero counted wrong, in both halves — resolved 2026-10-05.** It read "22 Forged Brands · 780+ Models". Only 12 of the 22 brands are forged; the other 10 are cast and flow-formed, which is an odd thing to misstate in front of a rep from one of them. And 780+ stopped being true when the discontinued-model prune took the catalogue to 682. `catalog.js` now renders the line from `brands.js`, and `tools/test-pages.js` fails if the markup and the catalogue disagree, so it cannot drift again. | 🟢 |
| 2.10 | **JTX's published sizes were being counted as our guesswork.** `tools/scrape-jtx-sizes.js` read them off 80+ of JTX's own product pages on 2026-09-07 and `build-featured.js` stamped them onto the models — but never recorded that it had, because the stamping predates the `sizeSource` convention. The dealer sheet counts provenance, so it scored JTX 0 of 154 and was ready to tell them their own sizes were our assumption. `tools/backfill-size-source.js` stamped the 142 whose sizes match the scrape exactly, left the 12 JTX publish no list for, and `build-featured.js` now records it on every run. Catalogue-wide this moved 45% → **66% on the brand's own published sizes**. | 🟢 |
| 2.11 | **Dealer sheets are live at `dealer.html?brand=<slug>`** — one per brand, every figure counted from `brands.js` at render time. They disclose, in writing and on every sheet, that we hold no account, that the photography is the brand's and unlicensed, and that we have no trading history. That disclosure is the point: it is the thing we would otherwise be caught on. `dealer.html` with no slug is the **internal** index — it names parent companies and ranks brands by how thin our data is, and `tools/test-dealer.js` fails if a parent company ever appears on a sheet we send. | 🟢 |
| 2.13 | **Price Designs carries an "Authorized dealer" badge and the agreement is not signed yet.** Chris, 2026-10-12: *"not signed on a piece of paper yet, but there's a very good relationship there… I will get this actually signed and set in stone."* Left in place on his call. Worth knowing why it matters more than a normal overstatement: the footer disclaimer reads *"Unless a brand is marked as an authorized dealer line, we are not affiliated with…"*, so this badge **is** the carve-out that makes that sentence true. If the one brand marked authorized is not, the sentence protecting us on the other 21 brands is the thing that weakens. One line either way — `authorized: true/false` on price-designs in `brands.js`; the badge, and `showLogo()`'s treatment of it, follow automatically. | 🟡 Close it out when the paper is signed, or flip to false before launch day. |
| 2.12 | **How we take money is planned, nothing is applied for — see `PAYMENTS.md`.** Dealer and affiliate are alternatives per brand and dealer is **4.7×** the money ($2,199 vs $464 on the common $9,288 package); affiliate earns its place only where a brand declines us, and only as an off-site referral card, or rule 3 is broken. Afterpay and Klarna Pay-in-4 are irrelevant at a $5k–$12k ticket. **Synchrony is a consumer card gated by our MCC**, not a program we join — get the code right at merchant setup or we silently switch off a card this audience already carries. And financing costs about **13% of the gross on every sale**, at every ticket size. | 🟡 Launch quote-first. **Updated by `PAYMENTS-PLAN.md`:** quote-first still needs a processor to invoice, so apply to Stripe + Affirm + Synchrony Car Care now; confirm in writing whether Stripe treats built-to-order as a prohibited "pre-order"; Arkon is Custom Offsets' house brand (via SD Wheel), so never use it as a referral link. |

---

- 🟢 **2.8 · RESOLVED 2026-10-05.** The shop grid now reads `priceFrom` and the
  figure on a card matches the figure on that wheel's own page. Measured before
  the fix: every one of the 144 models with a stored price was contradicted by
  its own page — Fittipaldi FT100 showed **$1,400/wheel on the grid against $225
  on its page**, FA16 $1,415 against $161 — and the drawer carried it to a
  subtotal, adding a JTX 404 at $1,445 against no stored price at all. The cart
  key was rotated to `drooolyBuild1` because those invented numbers were written
  into browsers and a restored cart would have gone on quoting them.
  `tools/test-pages.js` now fails if the formula returns or if the two surfaces
  disagree. What remains is 2.2 — MAP terms per brand — which decides whether
  each of the 144 may be shown at all.

- ~~🔴 **2.8 · The shop grid ignores every real price we hold.**~~ `allProducts()` prices each
  card with `priceEach()` (`catalog.js:37`) — a formula over brand kind and diameter with a
  hash for jitter. It never reads `model.priceFrom`, so JTX Ace shows **$1,320** against a
  stored `priceFrom: 897`, and the 25 UTV styles show formula numbers against Method's and
  Raceline's own advertised prices. Preferring `priceFrom` is a one-line change, but it moves
  the displayed price on ~241 models, so it needs a MAP decision rather than a quiet fix.
- 🟡 **2.9 · UTV prices are the manufacturer's advertised price**, read from Method's and
  Raceline's storefronts (per wheel; set-of-four is that times four). Real numbers, but not
  yet checked against dealer cost or either brand's MAP terms. One style — Method 413 UTV
  Forged Beadlock — is sold out at every variant, so it has no published price and still
  falls back to the formula.

- 🔴 **2.8 — the wheel builders print the first hard prices on the site.** Every
  other product is quote-gated; `build.html` now quotes seven real builders —
  $5,400 for the truck set running to $9,500, $3,000 for the UTVs, $4,400 for the
  sand car — with a live running total on every option. The figures are **Price
  Designs' own published retail**, read on 2026-10-02 straight out of the config
  his storefront downloads, and recorded with their source in each
  `data/builders/pd-*.json`. Nothing is estimated, marked up or rounded. Chris
  approved showing them.

  What still needs confirming with Kade: **that our dealer price leaves margin at
  his retail.** Publishing his retail as ours is only safe if we buy below it. If
  the margin is not there, the fix is a markup in
  `tools/scrape-price-designs.js` and a re-run — the builders, the shop cards and
  the tests all read from the generated specs, so no figure is typed twice.

## 3. Brands — CLAUDE.md rule 3

| # | What | Status |
|---|---|---|
| 3.1 | The brand wall displays brands we are **not yet authorised to sell**. | 🔴 Rule 3 says placeholder-driven until distributor accounts clear. Data is in one file (`brands.js`) so this is a fast swap. |
| 3.2 | 13 tire brands referenced but never loaded with real data. | 🟡 |
| 3.3 | Liberty Forged listed but unstocked. | 🟡 |
| 3.4 | **"Lowered & street" and "Cars & vans" were removed from the homepage** (2026-09-07). Both pointed at inventory we do not carry: Weld, Cosmis, HRE, Vossen, Cragar, Enkei and BBS are not in the catalog, and all 21 brands we do carry are forged truck, off-road or dually. Rule 3 forbids showing brands we are not authorised to sell, so the honest move was to cut the lanes rather than fill them. | 🟡 Restore both when those distributor accounts clear. |
| 3.5 | **AMP Terrain Attack A/T A and R/T are listed, but The Wheel Group halted their US sale in March 2024** (3PMSF snowflake marking failed snow-traction standards; about 600k recalled). The M/T was not affected. Whether sales resumed is unconfirmed. See `TIRE-SOURCING.md` §2. | 🔴 Pull both models from `data/tires/amp.json` unless TWG confirms they're back on sale. |
| 3.6 | **Toyo is listed, but Toyo forbids selling on any website without its written approval for that site** (Authorized Online Seller Application, ToyoDealerProgram@toyotires.com). Stricter than rule 3's general "authorised to sell". See `TIRE-SOURCING.md` §2. | 🔴 Keep Toyo off the live site until the site is approved by name. |
| 3.7 | **Venom Power is not in the tire catalog**, though it's the budget default on most 22–26" packages ("venom power tires" 4,400/mo). Fury is listed, but no Fury account exists yet. | 🟡 Add Venom once the Transamerica (Memphis) account clears; Fury clears via a direct account or Keystone. |

---

## 4. Data gaps we are papering over honestly

These are all *surfaced in the UI* rather than hidden, so they are not blockers — but
each one is a phone call away from being better.

| # | What | Status |
|---|---|---|
| 4.1 | **F-450 wide-front offset** — nobody publishes it. UI says "spec'd by JTX" and declines to draw a stance. | 🟡 One call to JTX fills it in. `data/specs/f450-fitment.json` |
| 4.2 | **Vehicle body measurements** are estimates (`measured: false`), so stance is described in words, not decimals. | 🟡 An afternoon with a tape on a real truck. |
| 4.3 | **Plate scale** is estimated off the photo (`referenceMeasured: false`). Relative sizing is exact; absolute carries the error. | 🟡 |
| 4.4 | **JTX sizes are now scraped, not guessed.** `tools/scrape-jtx-sizes.js` reads all 84 single and 69 dually product pages and refuses to write if they disagree. 142 of 154 models carry published sizes; only the F-450 has real fitment data. | 🟢 Was: 5 of 154 had real specs. |
| 4.5b | **JTX shoot two finishes and only two.** Probed their uploads for B, GB, MB, BR, C and every other plausible code — all 404. There is no plain all-black render. | 🟡 Ask JTX whether a plain-black render exists internally. |
| 4.5d | **Our black render is byte-for-byte the file JTX serve on their own product page** (`26X14-<MODEL>-8-LUG-BM.png`, linked from jtxforged.com/<model>-single/). Nothing was re-cut or re-coloured, so what the site shows is what JTX shows. | 🟢 Verified 2026-08-27. |
| 4.5c | **What "Black Milled" actually looks like in JTX's render:** solid black spoke faces with the bare aluminium on the spoke sides, the undercuts and the surfaces behind. Checked on Centerfire, Silencer, Psycho and Dime — consistent, so it is house style, not a bad file. It reads oddly at a glance because the metal sits behind the faces rather than across them. | 🟡 Worth confirming with JTX that this render represents the black finish they would actually build, since customers read it as chrome bleeding through. |
| 4.5 | **Finish photos exist for two of six finishes.** JTX build Polished, Brushed, Black, Black Milled, Chrome and Custom; they publish renders for Polished and Black Milled only. Swatches show just those two; the rest are named in a "more finishes to order" note. | 🟡 Ask JTX for the missing four and the swatches light up automatically. |
| 4.9 | **Series coverage:** 20 models have single-series art, 14 have a complete dually front+rear pair. Capo's single exists only in polished — JTX publish no three-quarter black for it, only a head-on, which would clash with the rest. Ace has no series render at all and is covered by the view-more link. | 🟡 Ask JTX for the three-quarter black Capo and for Ace. |
| 4.7 | **Ace and Monarch** have no finish art at all (dually-only styles with no single-series render). They fall back to the catalog photo. | 🟡 |
| 4.8 | Other brands have **one photo per model**, so their wheel pages show finishes as text options with no image switching. | 🟡 |
| 4.6 | **Tire width** is not visually represented — a 22x12 and 22x14 share one render. | 🟡 Needs per-width art. |
| 4.10 | **Offset coverage: 4 sourced figures, 1 explicit gap.** 8.25" dually rear (ET+110–130) from the documented aftermarket range; 12" ≈ ET-44, 24x12 ≈ ET-51, 14" ≈ ET-76, 16" ≈ ET-101 from Custom Offsets / Luxxx HD / Specialty Forged / Fittipaldi listings. **10" has no reliable public figure** and carries an explicit null — the page prints "Not published", never a guess. Wide-front (super single) offsets are a known gap for every DRW platform. `data/specs/offsets.json`; `tools/build-specs.js` fails the build if any figure lacks a `source`. | 🟡 One call to JTX would fill the wide-front gap. |
| 4.11 | **573 of 682 models have no sourced bolt pattern** (was written as "602 of 756" — both figures predate the prune; recounted 2026-10-05). Only `jtx` carries a `bolts` array; zero models carry their own. Surfaced honestly — forged brands say "Drilled to order", cast brands say "Not published for this style" — never a blank. `tools/build-featured.js` already reads and emits `e.bolts`, so this is a pure data task: populate `data/featured/<brand>.json`. | 🟡 |
| 4.12 | **42 models are misclassified.** Their `configs` include `"single"` but their only published widths are 8.25" — the dually width (kg1 12, fittipaldi 12, tis 9, american-force 5, amani 3, axe 1). The size filter carries a never-empty guard so their tables still render, but the underlying `configs` in `data/featured/<brand>.json` are wrong. | 🟡 One pass over those files fixes it properly. |
| 4.13 | **377 of 756 models have no photo.** The wheel page now shows a named placeholder ("Photo coming — ask us and we'll send one") instead of requesting `/undefined`, which was firing a 404 on every one of those pages. | 🟡 Fixed in the UI; the art is still missing. |
| 4.14 | **The invented sizes are gone, and so is the thing that invented them.** `tools/build-featured.js:160` carried a hardcoded `["22x12","24x14","26x14"]` fallback, and new models otherwise inherited `brand.models[0].sizes` — which is how 154 JTX models came to share three size-lists. JTX publish **18** sizes per single-series wheel; we were showing 3 or 5. The literal is deleted; sizes are now stamped from `data/specs/jtx-sizes.json`. | 🟢 |
| 4.15 | **12 JTX dually models have no product page to verify against** — `D-206`–`D-217`. `D-200`–`D-205` do have pages, so this is a gap on JTX's site. Their sizes are left exactly as they were rather than blanked or invented, and the generator names them on every run. | 🟡 Ask JTX for the sizes on these twelve. |
| 4.16 | **28 JTX single models carry the line-wide list rather than their own page** — `Grip` and `SS-200`–`SS-226`. This is inference, not invention: all 84 published single pages carry a byte-identical 18-size list, and `SS-###` is JTX's own Single Series naming. Recorded because it is still inference. | 🟡 |
| 4.17 | **The dually lists are genuinely per-model, and we nearly missed it.** A nine-page sample all agreed, which suggested one line-wide list; scraping all 69 found three variants of the front-standard list (60 start at 22", 8 at 24", `Widow` at 26") and two of the super-single list. The scraper stores per model whenever pages disagree and only shares a list when every page matches. | 🟢 The consensus check is what caught it. |
| 4.18 | **`proto.sizes` inheritance still invents sizes for the other 20 brands.** New models added by `build-featured.js` copy the alphabetically-first model's sizes when the data file gives none. Fixed for JTX by real data; unfixed elsewhere because we have no ground truth to replace it with. | 🔴 Same class of defect as 4.14, just without a source yet. |
| 4.19 | **Shop prices moved as a side effect.** `catalog.js:38` derives a card's "from" price from the smallest diameter offered; correcting JTX singles pulled that from 22" to 20", so 91 formula-priced JTX cards dropped $110. The formula behaving correctly on corrected input — and those figures are placeholders anyway (see 2.1). | 🟡 Noted so it is not mistaken for a pricing bug. |
| 4.20 | **The dually lane runs on our own photos, because no manufacturer has any.** JTX's gallery contains no dually trucks (all 70 cached URLs checked), their dually product pages carry no truck photography, and of the other dually brands we carry none has a scrapeable gallery — Vision's 510-image gallery has exactly one dually in it. So the lane falls back to the nine `assets/builds/dually-*.jpg` already in this repo and already on the homepage. Each lane uses **one** source so its credit line stays true: lifted shows 12 hot-linked JTX photos and credits them; dually shows ours and claims nothing. Local tiles carry **no caption** — the captions on these same files elsewhere are fabricated (1.5), and repeating an invented size under a real photo is the part that would actually mislead. | 🟡 Rights on `assets/builds/` are still unconfirmed (1.4). |
| 4.21 | **The lifted lane hides 106 single-config models on purpose.** They have no published width over 8.25 — the dually rear width — because their `configs` are wrong (see 4.12). Showing a dually wheel in a lifted lane would put a data bug on display. Styles whose widths are simply unpublished are still shown: "we don't know" is not "no". | 🟡 Fixing 4.12 removes the need for this. |
| 4.22 | **The homepage hero now has a real mobile image.** `truck-hero.jpg` is a 1672x941 landscape; on a phone `object-fit:cover` showed about a quarter of its width — a vertical slice through the truck's rear door — and the old fix layered a blurred, scaled copy of the same photo underneath to fill the gaps. `assets/truck-hero-mobile.jpg` is that photo cropped to 621x941 around the grille and front wheel, served by a `<source>` at <=560px, so the blur hack is gone. | 🟢 |
| 4.23 | **The mobile CTA photo was cropped** so the truck is visible. The section is a photo with a white form card on it; the card covered the truck entirely, leaving sky and two 22px slivers. The top ~35% of `assets/cta-truck-mobile.jpg` was dead sky, now removed (1080x1600 -> 1080x1040). The original is in git at `65d08b6` if a different framing is wanted. | 🟢 |
| 4.24 | **iOS was zooming the page on every form tap.** Safari zooms in — and stays zoomed — when an input, select or textarea under 16px is focused. It affected the three selects in the homepage fitment finder (14px), the shop sort (13px) and the CTA form inputs (15px): the primary conversion control and the main catalogue control. All raised to 16px under 560px. | 🟢 |

---

- 🟡 **4.25 · The UTV line is a new product category from existing brands.** Method and
  Raceline were already in the catalog as truck brands, so rule 3 is satisfied on the brand —
  but a distributor agreement for truck wheels does not automatically cover a side-by-side
  programme. Confirm both lines are on the same account before launch.
- 🟡 **4.26 · Nine UTV styles ship with no finish.** Raceline's older listings state the
  finish only in the product photograph, in no field we can read. Left empty rather than
  guessed — a swatch we invented would be a colour the customer can't order.
- 🟡 **4.27 · No build photos for the side-by-side lane.** `shop.html?build=utv` renders no
  photo strip because `builds-data.js` has no `utv` entry. Correct behaviour, but it means
  the newest lane is the one with no proof underneath it.

- 🟢 **4.28 · RESOLVED 2026-12-02 — the Instagram handle is off the site.** Chris:
  *"remove the Instagram handle from the site, as it's incorrect and we don't have one
  yet."* Nobody had ever confirmed `@drooolywheelco` existed, and it does not. Removed in
  two places: the homepage's whole Instagram section, which was built around the handle
  and a follower count (438 posts / 41.2k followers / 163 following) we never had, and the
  footer icon on all twelve pages. It is deleted rather than flagged off — a section whose
  entire content is a handle we do not own has nothing to park. `showInstagram` is retired
  in `site-flags.js` and `tools/test-pages.js` fails if the handle reappears on any page.
  If an account is opened later it comes back as new markup with the real handle and real
  counts, not by flipping a flag.

- 🟢 **4.29 · The phone number is settled — the 602 cell stays. Decided 2026-10-08.**
  Chris: *"my number isn't going to change. It's my phone number, my personal number…
  that's going to have to work for now."* This is no longer a launch blocker and nothing
  on the site moves for it. Recorded here only so it does not get re-raised: a free
  Google Voice 931 number forwarding to the same handset would give the business a local
  line without anybody changing phones, if it ever actually grates. The original finding,
  for the record:

- ~~🔴 **The header phone number is a personal cell, and its area code is wrong for
  the business.**~~ `602-332-5400` is Chris's own number, supplied as a placeholder — "we will
  change this later." It now sits in the header of all eight pages, in the footer, and in
  the `telephone` field of the homepage Store JSON-LD, which is the copy search engines and
  map listings read. Two separate problems: (a) every enquiry from the site rings a personal
  phone, and (b) **602 is Phoenix** while the business is in Grimsley, TN — a 931 or 615
  number is what a local customer expects, and a mismatched area code in structured data
  works against local search. Replace with the business line before launch; the string
  appears as both `602-332-5400` (display) and `+16023325400` / `+1-602-332-5400` (tel: and
  JSON-LD), so grep for all three.

- 🟢 **4.30 · buddy.html is gone — deleted 2026-10-11**, with Chris's confirmation, along with the eight other non-deployed pages: `button-lab.html`, `button-lab-2/3/4.html`, `button-compare.html`, `button-options.html`, `button-preview.html` and `intro-preview.html`. None were linked from anywhere and all nine are in git history if any is ever wanted back. `tools/make-og.js` reads the directory rather than a hardcoded list, so it needed no change. The original note, for the record:

  > **4.30 · buddy.html is a one-off page that must not survive launch.** Built
  > 2026-09-30 to show one person one truck: a green '73 C10 belonging to a friend of
  > Chris's, composited onto the homepage sunset plate. It is `noindex, nofollow`, it is
  > not in the nav, not in `sitemap.xml`, and nothing links to it — you only reach it if
  > you have the URL. Two things to settle before launch: **delete it** (it has nothing to
  > do with the business), and note that the photograph is a third party's vehicle supplied
  > by Chris, so the same rights question as section 1 applies to `assets/buddy-c10.jpg`
  > if it is ever reused. The original photo was uploaded to Chris's own Canva account to
  > cut the truck out of its background; that asset can be deleted there too.

- 🟡 **4.31 · 377 of 781 wheel models have no photograph.** Every `img` path that IS
  recorded resolves on disk — nothing is broken — but nearly half the catalogue has no
  art at all, and it is very unevenly spread: JTX 135 of 154 and Hardrock 24 of 25
  against American Force **32 of 287** and Liberty Forged **0 of 7**. Brand pages degrade
  honestly (Liberty shows series and "get pricing" rather than empty frames) so this is
  not a bug, but a brand page with no wheel on it does not sell a wheel. American Force
  is the one to fix first on volume alone.

- 🟡 **4.32 · Tyre brand logos are hotlinked or absent.** Of seven brands, three
  (BFGoodrich, Nitto, Toyo) load a logo from Wikipedia or the manufacturer's own server;
  **Fury Offroad's URL is dead** (`furyoffroad.com/wp-content/uploads/2021/03/fury-logo.png`
  returns nothing) and AMP, Falken and Mickey Thompson are `"logo": null` in
  `data/tires/*.json`. Those four fall back to the brand name in text. Host all seven
  locally and the rights question joins section 1.

- 🟡 **4.33 · The financing page claims an in-house credit line.** The sixth partner card
  ("Fitment line — full dually packages running $8k+? Talk to a specialist about our
  in-house extended terms and commercial fleet financing") describes a facility nobody
  has confirmed exists. Related to 2.7, which covers the financing *figures*; this is the
  existence of the product itself. The heading was corrected from "Five ways" to "Six"
  to match the six cards on the page — if the in-house line is not real, the card goes
  and the heading goes back to five.

- 🔴 **4.34 — the Facebook link is a guess.** The footer's Follow column now carries an
  Instagram mark (real: `instagram.com/drooolywheelco`) and a Facebook mark pointing at
  `facebook.com/drooolywheelco`, which was assumed from the Instagram handle and has not
  been verified. Nobody supplied a Facebook URL.

  **Checked 2026-12-02: `facebook.com/drooolywheelco` answers 400.** That page does not
  exist, so this is no longer a guess — it is a dead link live on the site. The Instagram
  mark beside it came off the same day (4.28) for the same reason; this one was left in
  place only because Chris asked specifically about Instagram and a Facebook page may
  exist at some other URL. **Decide one of two things:** supply the real Facebook URL, or
  delete the mark, which empties the footer's Follow column on all twelve pages. Leaving
  it is the one option that ships a known-404 icon on a shop's own footer.

- 🔴 **4.35 — the vehicle bolt-pattern table is researched, not verified.**
  `data/fitment/vehicle-bolt-patterns.json` carries 97 entries across 15 makes,
  1997-2026. 79 are marked `high` (widely published and consistent across
  sources) and 18 are marked `check` — mostly vans, chassis cabs and older
  compacts where a trim or chassis split could move the pattern. **Nothing in
  it has been checked against a physical vehicle.** A wrong row here does not
  produce a bad page, it produces a customer receiving wheels that will not
  bolt on, so the UI must keep saying the pattern is confirmed before the
  wheels are built rather than that they fit. Work the `check` rows first.

- 🔴 **4.36 — the wheels have no bolt patterns, so nothing can actually be
  filtered yet.** 25 of 781 models carry a `bolts` field, and all 25 are the
  UTV models scraped from Method's and Raceline's own feeds. Every truck and
  dually wheel — American Force 287, JTX 154, KG1 35, Fuel 34, Hostile 34,
  Amani 14 — has none. JTX is the one brand with a list, and only at brand
  level: 8x170, 8x180, 8x165.1, 6x135, 6x139.7, 5x150. Until this is sourced,
  the finder can tell a customer what their truck is drilled to but cannot
  honestly narrow the catalogue to it.

- 🟡 **4.37 — six brands are marked "made to order" on reasoning, not on a rep's
  word.** `data/fitment/brand-drilling.json` treats JTX, American Force, Amani,
  KG1, Fenix and Liberty as cut-per-order, which is what custom forged is and
  what Chris said of JTX. Only JTX's pattern list came from data already in the
  repo; the other five were reasoned from the product. **Confirm each brand's
  actual pattern range with the rep before launch** — especially American
  Force, which is the only brand currently claiming the 10x225 F-450 pattern,
  so an F-450 owner sees 27 wheels and all 27 rest on that one assumption.
  Three more brands carry forged lines that are probably also made to order —
  Fuel Forged, Hostile's forged range, KMC Forged — and sit in `unknown` until
  someone asks. Moving them is a sales call, not a research task.

- ✅ **4.38 — superseded by 4.39.** (Was 206 of 781 with no photograph.) American
  Force's own renders were scraped from their product pages — see 1.12 — which
  took the catalogue from 53% to 74% illustrated. What is left:
  American Force 92, JTX 19, Fuel 9, Hostile 9, Amani 8, Vision 8, Fenix 7,
  **Liberty 7 of 7**, then singles and pairs across the rest. The 92 American
  Force are models with no page in their own sitemap — discontinued, or sold
  only through the dealer portal. Those need the rep, not a scraper.

  **Do not match photos by filename alone.** It offered an American Force
  "Dynamo" a Fuel photo and an Amani "Empire" a JTX one — both would have put
  a competitor's wheel on the page. A test blocks cross-brand art.

- 🟡 **4.39 — 187 of 781 wheels still have no photograph** (was 206). JTX is
  complete at 154/154: Avalon and the whole D-200..D-217 dually run were on
  JTX's own dually-series index all along, we had just never read it — the
  earlier JTX scraper was after sizes, not pictures. The remaining gap is
  American Force 92 (no page in their own sitemap — discontinued or dealer
  portal, so a call to the rep rather than a scraper), Fuel 9, Hostile 9,
  Amani 8, Vision 8, Fenix 7, **Liberty 7 of 7**, and singles and pairs
  elsewhere.

- 🟡 **4.40 — Price Designs is eight build-to-order configurators, not a
  catalogue.** Rewritten 2026-10-02, re-verified against his live config
  2026-10-20. They sell nothing as a SKU: every product is a builder, and all of
  them are now rebuilt on our site — the 17×9 truck blank, Pro R / Turbo R,
  Maverick R, Can-Am X3, RZR, Defender & Expedition, the sand car, and his one
  stand-alone accessory, the floating center cap kit ($500, three finish steps).
  The cap kit is deliberately kept **out** of the "what are you building for?"
  machine grid and given its own row underneath, because it fits a wheel somebody
  already owns and is not an answer to that question.

  **Re-verified 2026-10-20:** every step, option, price and conditional in all
  seven machine builders was diffed against the config his storefront downloads
  today. They match exactly — the only difference is that he labels the two
  center-cap branches "POST-CUT CENTER CAP? 6" and "? 8" to tell them apart in
  his admin, and we drop the numeral because only one arm ever renders. His
  retired SAND SETUP / DIRT SETUP products (tyre packages per platform) now 404;
  he has folded them back into the wheel builders, so there is nothing of his we
  are missing. Each is generated by `tools/scrape-price-designs.js` from the config
  his storefront downloads, so the steps, the rules, the prices and the layer art
  are his, not our reading of his marketing. **They do not make dually wheels** —
  their own site says "sand" 14 times and "dually" zero — so they sit in the UTV
  and single lanes only. The bolt patterns on the UTV entries are the machine's
  own (X3 and Maverick R 4x137, RZR and Pro R 4x156, sand car 5x205), not a claim
  about what Price Designs will drill; the truck builder carries all five it cuts
  and answers "confirmed before we build".

  The four-models-sharing-one-render problem in the old version of this entry is
  gone: `tools/make-builder-cards.js` composites a card for each builder out of
  that builder's own default layer stack, and refuses to let two builders ship
  the same picture (Pro R and Expedition genuinely open on the same wheel, so Pro
  R's card shows another model from its own range).

- 🔴 **4.42 — the live render is hotlinked to Price Designs' CDN.** The builders
  reference **1,680 layer renders and 534 swatches**, about 100MB, and every file
  is his. Rather than copy that into the repo the specs store a bare filename
  against `layerBase`, which points at the Google bucket his builder app already
  serves from — both hosts it uses are the same bucket, both send
  `access-control-allow-origin: *`, and neither checks the referrer.

  **Two things follow and both need a decision before launch.** First, rights: we
  are displaying his photography, which is the same ask as 1.13 and wants Kade's
  yes in writing. Second, and more urgent operationally — **his CDN decides
  whether our builder renders.** If he moves off The Custom Product Builder, or
  the app re-keys its files, every wheel on every builder page goes blank at once
  and we hear about it from a customer. `tools/mirror-pd-art.js` pulls the lot
  local and rewrites `layerBase` in one command; it is written, tested dry, and
  deliberately not run.

- 🟡 **4.45 — one finish has no render: CAN-AM YELLOW on the Psycho face.**
  Found by driving all 2,951 options across the seven builders
  (`node tools/qc-builders.js`). It is the only option in his entire config
  that carries a swatch but no layer, and it affects the Pro R and the
  Expedition. Choosing it composites a wheel with no face.

  We neither drop it (he still builds it) nor substitute another colour (that
  would be a lie about what they picked). The spec flags it `noRender`, and the
  stage says plainly that the preview cannot show that one while the rest of
  the wheel still renders. **Ask Kade for the layer** — it is one file, and the
  tool re-detects any others automatically on the next scrape.

- 🔴 **4.44 — six of the seven machine photographs on the builder chooser are
  his.** Chris asked for the chooser to look like Price Designs'
  shop-by-collection page: a grid of photographs of MACHINES rather than of
  wheels, because someone arriving at a brand with seven configurators knows
  what they drive long before they know which face they want.

  `assets/builds/` holds 40 photographs — 21 lifted trucks, 9 duallies, 5
  lowered, 4 cars and **exactly one UTV** — so the truck tile is ours and the
  other six could not be. A Maverick R, a Pro R, an X3, a RZR, a Defender and a
  sand rail are six visually distinct machines; the ones in
  `assets/platforms/` come from his own grid, read off the live DOM on
  2026-10-03 (that page is JS-rendered, so curl sees nothing).

  Same ask as 1.13. Worth noting two of them are named
  `Screenshot_2025-02-07_at_4.03.12_PM.png`, so a real asset pack would improve
  the page as well as settle the rights — and these are the six tiles a
  customer sees first. `tools/fetch-platform-photos.js` re-cuts the set from
  whatever sources it is pointed at, so swapping in our own photography later
  is a one-line change per row plus a re-run.

- 🟡 **4.43 — the RZR builder states no wheel sizes and neither does his page.**
  Six of the seven builders ask for a wheel size and we read the real ones
  straight off them. His RZR configurator has no size step at all, so the sizes on
  that shop card (15x6, 15x7, 15x8) are **carried forward from the older
  hand-written catalogue entry and are not verified**. They are isolated in
  `CARRIED` in `tools/wire-builders.js` so there is one place to correct them.
  Ask Kade what the RZR beadlock actually comes in.

- 🟡 **4.41 — the builder has no cart and no checkout, deliberately.** Chris:
  "the payment side of it, or how you can add it to your cart, let's do that at
  the very end." So `builder.js` ends at a serialised build object which is
  stored to `localStorage.drooolyBuild` and handed to the consult form as text,
  the same way `?w=` already works from a wheel page.

  **Three things must change in `cart.js` before that seam closes**, and none are
  cosmetic. They are written out at the single call site in `builder.js`:
  (1) `cart.js:18` stores exactly `{key, brand, name, price, img, qty}` and drops
  unknown fields, so `choices`, `layers` and `notes` would vanish on the way in;
  (2) `render()` concatenates brand and name into `innerHTML` **unescaped** —
  nothing user-controlled reaches it today, but a build carrying a free-text note
  would be the first, and that is an XSS hole; (3) `key` is the dedupe identity,
  so two different builds of the same wheel would merge into one line at qty 2.
  `configId` is already the right key and the total is already integer dollars.

- 🟡 **4.46 — the size lists were a template, not a specification.** Chris:
  "make sure every page has wheels and tires listed correctly, with all the
  dimensions listed correctly." Measured before anything was changed:

  | brand | models | distinct size lists | biggest identical group |
  |---|---|---|---|
  | american-force | 287 | 2 | **255** |
  | amani | 14 | **1** | 14 |
  | kmc | 7 | **1** | 7 |
  | kg1 | 35 | 2 | 33 |
  | fittipaldi | 17 | 4 | 14 |
  | vision | 15 | 7 | 8 — and **100%** of entries were a bare diameter |
  | tis | 15 | 3 | 9 — 80% bare |
  | fenix | 10 | 4 | 7 — 80% bare |

  Real published matrices differ per model because the moulds differ. 99 size
  entries across 38 models were a bare diameter like `"22"`, which is not a
  size — it says nothing about whether the wheel clears the calipers. And
  where a width was present it was often a *dually rear* (8.25") on a model
  flagged single, which is the other face of 4.12.

  Spot-checked against the manufacturers, these were **wrong answers, not
  gaps**: TIS publish the 547 in ten sizes from 18x9 to 26x14 and not one of
  them is an 8.25; we listed `20x8.25 / 22 / 24`. Fenix build the BT001 Talon
  in 24, 26, 28 and 30; we listed a 22 they do not make and omitted the 28 and
  30 they do. American Force build the DC08 Kryptik 22x12 through 26x14; we
  listed 22x8.25 and 24x8.25.

  `tools/scrape-wheel-sizes.js` now reads each manufacturer's own published
  table — Fenix's Shopify product JSON, TIS's SIZE/OFFSET/MSRP table, Vision's
  per-finish SKU table, American Force's Part#/Size/Bolt-Pattern table — into
  `data/sizes/<brand>.json` with the source URL and capture date, and
  `tools/wire-wheel-sizes.js` merges it into `brands.js` and marks each model
  `sizeSource`. Configurations are **derived from the widths** rather than
  guessed from the model name, which is how `inferConfigs()` produced 4.12.

  Sizes, offsets and bolt patterns are specifications — facts about a part —
  so unlike the photography in 1.1/1.2/1.13 this carries no rights question.

  **Black Rhino is the cleanest case of the lot.** Twelve of our sixteen
  claimed one size, `16x6`. It turned out to be a REAL size — their Aliso
  Dually is 16x6 on 6x205, a Sprinter dually — copied onto eleven wheels it
  has nothing to do with. Their Taleo is 17x8.5, 18x9 and 20x9. Their product
  slug *is* our model name, so all sixteen resolve with no fuzzy matching at
  all, and `match` is our own name: 15 re-sized, 1 (Aliso) already correct.

  🟢 wired: **fenix, tis, vision, black-rhino** — 45 models now carry the
  manufacturer's own matrix.

  🟡 **still templated: american-force (287 models, 255 on one list),
  kg1 (35), hardrock (25), fittipaldi (17), xf (16), amani (14), fuel (34),
  arkon (9), kmc (7).** Each is one parser in the same tool.
  `node tools/qc-catalog.js` names and counts them on every run — 45 warnings
  at the time of writing, down from 57.

  🔴 **american-force is scraped but NOT wired, on purpose.** The table reads
  fine — 258 of 314 pages give a matrix, and it confirms the DC08 Kryptik is
  22x12 to 26x14 where we list 22x8.25. What cannot be done safely is MATCH
  those parts to our 287 listings: their sub-lines differ only by a suffix
  (1 Classic SS, 601 Classic SSBR, 601 Classic SD, 1 Classic DBO, 1 Classic
  DRW — a super single, a big-rig super single, a single, a bolt-on dually and
  a dually) and our names do not say which. The dry run resolved 48 of 287 and
  offered "Classic SS", a super single, four 8.25" dually rears. Wrong
  dimensions are worse than templated ones, so `tools/wire-wheel-sizes.js`
  now has a `WIRED` allowlist and a brand joins it only after someone reads
  its `--dry` output. `data/sizes/american-force.json` is real and traceable
  and waiting for a mapping pass.

- 🟢 **4.52 — every wheel page made two claims it could not support.**

  It said **"Forged to order … before anything is cut"** about every wheel in
  the catalogue. Ten of our twenty-two brands are not forged: TIS, Vision,
  Arkon, Cali, Hardrock, Hardcore, XF, Method, Raceline and Black Rhino are
  cast or flow-formed. Black Rhino's Taleo is one of their "hard alloys" — a
  cast wheel — and the page described it as forged and machined to order.

  And it advertised **JTX's finish list on every brand**. `finishes.js` is
  generated by `tools/build-finishes.js` from JTX's own renders and carries
  `brandSlug: "jtx"` to say so, but `wheel.js` read its `orderable` list
  unconditionally — so a Black Rhino Taleo, which they publish in Matte Black
  and Burnt Bronze, was offered "also built in Polished, Brushed, Black,
  Black Milled, Chrome and Custom". Both pinned in `tools/test-pages.js`.

- 🟢 **4.47 — every tire brand page was completely blank, and nothing caught
  it.** `renderTirePage` in `catalog.js` carried a "More from this brand"
  series nav copy-pasted out of `renderBrandPage`, still referencing its
  locals `avail` and `wantSeries`. Undefined there, so the function threw
  `ReferenceError` before writing anything and **all seven** tire brand pages
  rendered as a bare header and footer. `node --check` passes — the syntax is
  fine — and the data tests pass, because the data is fine.

  A second bug rode along in the same function: every tread's card linked to
  `wheel.html?brand=<tire slug>`, which looks the slug up in `BRANDS`, misses,
  and showed "we couldn't find that wheel" for all 23 treads. A tread has no
  page of its own, so the card now carries it into the enquiry form via `?w=`.

  `tools/test-pages.js` is new and exists because of this: it loads the real
  `catalog.js` against a minimal DOM, mounts every render hook for every brand
  using the ids each page actually declares, and requires that each one writes
  something and throws nothing.

- 🟢 **4.48 — the homepage lineup is hand-written, and six of its seven wheel
  cards were wrong.** The cards under "Wheels that hit different" are literal
  markup. `renderFeatured()` was mounted on an element id `featuredGrid` that
  no page has ever declared, so it never ran once — and had rotted to match,
  asking for "Master (KD001)" and "Reaper", names the catalogue does not
  carry. Dead code that looks live is a trap, so it is gone.

  Against the model each card links to: Ace was sold as 22–30" when it starts
  at 20"; Master as 22–30" Machined when KG1 publish 22–26" and no Machined
  finish; FF19 as 20–26" when Fuel build 22–28"; Crime as 20–30" when Fuel
  build 22–30"; Allora as 22–30" Gloss Black when Amani publish 22–26"
  Brushed Silver. Only HF08 Savage was right. `tools/test-pages.js` now pins
  each card's diameter range, finish and configuration to the model it links
  to.

- 🟢 **4.49 — nine wheels were listed twice and one no longer exists.** TIS
  appeared as both `547` and `TIS 547` (and 544, 556, 560, 566, 567) because
  the duplicate-matcher in `tools/build-featured.js` keys on a part code whose
  regex requires the letters to touch the digits — `TIS 547` has a space, so
  it matched nothing and neither did `547`. Vision carried `Midway` and
  `56 Midway`, and `Rocker` and `412 Rocker`; Cali carried `Summit` and
  `Summit Dually`, and the single entry already listed a 20x8.25 dually rear.
  All merged, survivor keeping the photograph and the prices.

  `tis/538` was **removed**: it is in neither TIS's sitemap nor at `/538/`, we
  hold no photograph and no price for it, and its sizes were invented — there
  was nothing true left on the card. `fenix/FDS Super Single` was not a part
  Fenix make at all; their super-single line is FDS001 Vortex through FDS022,
  so it now points at FDS001 Vortex and carries its real matrix.

  The rule is deliberately narrow, because the first version called JTX's
  `D-200` and `SS-200` the same wheel — they are the dually and the super
  single — and did the same to Method's `305 NV` / `305 NV HD` and Raceline's
  `A14 Alpha` / `A14 Alpha Beadlock`. Two entries are one wheel only when the
  names match after removing the brand's own name and a *trailing*
  configuration word. "HD", "Beadlock", "Bead Grip" and an "-R" suffix all
  name a different part.

- 🟢 **4.50 — `brands.js` had two writers and they had already diverged.**
  `tools/build-featured.js` carried its own serialiser, and `builder` was
  missing from it until 2026-10-02 — so every run silently deleted the
  build-your-own link from seven products. Both writers now go through
  `tools/lib/serialize-brands.js`, which holds one `FIELDS` list; a field
  absent from it is a field the next run drops, so `tools/test-builders.js`
  round-trips a model through the real writer rather than grepping the source
  for `m.<field>`, which is what it used to do and which stopped meaning
  anything the moment the code moved.

- 🟢 **4.51 — the copy was written in British English in places.** On a site
  called DROOOLY Wheel & **Tire**, `tyre`, `colour`, `aluminium` and `centre`
  read as typos. All user-visible instances fixed at source so a regenerate
  cannot bring them back: `tools/scrape-price-designs.js` (the builders'
  `includes`, `madeIn` and the notes placeholder, shown on all seven builder
  pages), `tools/build-finishes.js` (the finish notes on every wheel page),
  and the homepage Price Designs card ("Any colour you want"). `aluminum`
  appeared **zero** times before this; every instance was the British spelling.

  Five brand pages also titled themselves twice — "TIS Wheels Wheels",
  "Vision Wheel Wheels", "Method Race Wheels Wheels", "Raceline Wheels
  Wheels", "Toyo Tires Tires" — in the browser tab and in search results,
  because the renderer appended the noun unconditionally.

## 5. Feature debt

| # | What | Status |
|---|---|---|
| 5.1 | **Wheel visualizer removed from the site** (2026-08-27). `visualizer.html` and the superseded `fitment.html` prototype are deleted; nav, footer, sitemap and card links cleaned. Replaced by the builds gallery, which does the same job with photographs. | 🟢 |
| 5.2 | **Visualizer code and data kept, unreferenced** — `visualizer.js`, `fitment.js`, `vehicles.js`, `wheel-specs.js`, `data/specs/`, `data/plates/`, `tools/build-specs.js` and their 54 tests all remain. The spec research (real JTX sizes, F-450 fitment, tire rules) is the valuable part and still guards against invented options. | 🟡 On hold, not abandoned. Resuming needs a layered plate: background with wheels removed, separable body, foreground fender lips. |
| 5.3 | Builds gallery covers **JTX only**. The filename-parsing trick needs verifying per brand before extending it. | 🟡 |
| 5.5 | **Brand pages split by series** — singles and duallies are separate lists, because a dually wheel does not fit a single-rear truck and interleaving them invites the wrong order. A style built both ways appears in both, with the right render for each. | 🟢 |
| 5.4 | **Wheel pages now exist** (`wheel.html`). Clicking a wheel used to dump you on the homepage enquiry form; it now opens that wheel's own page with finishes, sizes, bolt patterns, price and — for JTX above the photo floor — a link to that wheel on real trucks. | 🟢 |
| 5.6 | **The shop grid was a dead end.** `productCard()` rendered an `<article>` with no link, so the one page listing all 756 wheels could not reach a single wheel page — every size, offset and bolt pattern was unreachable from it. Brand pages have always linked through with a different card component. Fixed with a full-card overlay link; the two real buttons on the card still work. | 🟢 |
| 5.7 | **Two card components still exist** — `productCard()` (shop + homepage) and `wheelCard()` (brand pages, with finish swatches). They render the same product differently. Worth collapsing into one. | 🟡 |
| 5.8 | **Find my fitment now finds something.** It used to save the truck to `localStorage` and scroll to the same grid it showed everyone. It now resolves the truck through `matchVehicle()` and lands on the dually or single-rear lane — narrowing on axle configuration, which is a fact about the truck, not a clearance claim. | 🟢 |
| 5.10 | **JTX sales page (`jtx.html`, 2026-10-10)** is the paid-traffic destination for JTX. Hero swaps on `?angle=dually\|super-single\|lifted`; builder reads `?config=` and `?style=`. All wheel data comes from `brands.js` and `finishes.js`. Shipped on assumptions, each listed here: (a) it sells JTX with no dealer account (rule 3, see 1.1); (b) it shows JTX `priceFrom` figures (rule 4, MAP undecided); (c) the hero and builds strip hotlink JTX's gallery photos (same footing as 1.3); (d) the quote form is a stub like the homepage form, wired to nothing; (e) "Financing is available on approved credit" names no partner or rate, pending 2.7 and 4.33; (f) "made in the USA" in the hero eyebrow rests on JTX's own tagline; (g) lead time, warranty and load ratings are deliberately not stated until JTX confirm them. (h) the Why Forged section states 6061-T6 aluminum, "designed, cut and finished in Texas", billet center caps as standard, widths to 16″ and concave faces on most designs, all taken from JTX's own series pages (jtxforged.com/single-series, /dually-series, /concave-series, read 2026-10-10); the pins on the Silencer render are our annotation, not JTX's. Funnel plan: internal.drooolywt.com/jtx/. | 🔴 (a)–(e) need clearing before ads run |
| 5.9 | **The homepage vehicle list is no longer hand-written.** `script.js` carried its own literal while `vehicles.js` claimed to be the single source of truth; the finder offered four makes against nine known platforms and omitted every DRW variant — the ones that matter most here. Now derived from `window.VEHICLES`. | 🟢 |

---

## 6. Verified good

- 🟢 No fitment guarantees anywhere — asserted by a language guard in `tools/test-fitment.js`,
  which now scans the whole comment-stripped source of `wheel.js`, `catalog.js`, `builds.js`
  and `script.js`, not just what `fitment.js` emits.
- 🟡 **That guard was silently broken and is worth knowing about.** It used to extract string
  literals; six trailing `//` comments contain apostrophes (`can't`, `you're`), each opened a
  bogus single-quoted string that swallowed text to the next apostrophe, and the scan walked
  out of alignment and skipped whole regions — including an injected violation, while
  reporting 766 literals found and passing. A count is not proof of coverage. Both negative
  tests now pass against two different files.
- 🟢 No warning modals or interstitials (rule 2).
- 🟢 Fitment logic isolated in one DOM-free module (`fitment.js`), 54 tests passing.
- 🟢 Product data is file-driven — `data/specs`, `data/plates`, `data/builds`, `data/tires`, `data/featured`.
- 🟢 The builds gallery hosts no images — URLs and metadata only, every tile links back to the source.
- 🟢 The gallery link only appears above a three-photo floor, so it never promises more than it delivers.
- 🟢 Mobile-first; no horizontal scroll at 375px — re-verified 2026-09-29 across index, shop,
  tires, financing, builds, brand and wheel pages, with a clear console on each.
- 🟢 No dead links or missing image files on the homepage; every in-page anchor resolves.
- 🟢 `styles.css` braces balance. A stray top-level `}` (left over from an old media query)
  was removed; browsers had been discarding it.
- 🟢 UTV sizes, bolt patterns and prices are scraped from Method's and Raceline's own
  product feeds (`tools/scrape-utv.js` → `data/specs/utv-models.json`) — published specs,
  nothing inferred. Quad sizes are kept as published and filtered at display, not deleted.
- 🟢 The UTV merge refuses to overwrite a same-named truck wheel. Raceline builds both a
  truck Hostage and a UTV A92 Hostage; the first pass collapsed them and took the truck
  wheel's sizes, finishes, price and featured rank with it. The merge now throws instead.
- 🟢 The language guard covers the new lane copy — proven by injecting a violation into
  `catalog.js` and watching the suite fail, then pass again once removed.

---

## Before flipping the switch

1. Clear or replace everything 🔴 above.
2. Restore `robots.txt` and strip the `noindex` tags — **see section 0**.
3. Re-run `node tools/test-fitment.js` (expect 81+ passing).
4. Re-run `node tools/scrape-jtx-sizes.js` — it must report every page agreeing before it writes.
5. Re-run `node tools/build-specs.js` and confirm it prints **no** uncleared-plate warning.
6. Confirm the Pages build commit matches local `HEAD`.

---

## 7. 3D configurator assets

- 🔴 **7.1 Truck bodies are CC-BY Sketchfab models, de-badged (2026-10-11).** Six bodies ship in
  `configurator/public/models/` (`f250`, `f150`, `f450`, `gm2500`, `gmc2500`, `ram1500`), each with
  its author, license and rebuild steps in `configurator/public/models/LICENSES.md`. All six are
  real OEM shapes with every badge, emblem and plate mesh deleted (F-450, Silverado HD, Sierra HD,
  RAM 1500 TRX, and since 2026-10-13 an F-250 cut down from the F-450 model and an F-150 from a
  Raptor R model; the fictional Lightbody stand-in is retired). The
  stage carries each body's CC BY credit line, which the license requires wherever the model
  is shown; keep it when restyling. Trade dress: a de-badged body is still the OEM's shape, the
  same exposure the 2D visualizers in this market carry by showing photos of real trucks. A
  trademark lawyer reads the bodies before public launch, and commissioned bodies replace any
  the lawyer flags. The Silverado body is the 2015-2019 shape standing in for the 2020+ platform.
- 🔴 **7.2 Placeholder load rating in the configurator tow check (2026-10-10).**
  `configurator/src/data/ratings.ts` sets one rating, 3,195 lb per wheel, for every JTX size.
  The summary's trailer-weight check (rule 5) compares four times that number against the
  disclosed trailer weight, which ignores axle split, tongue weight and per-size ratings. JTX
  has to confirm a rating per size, and the check needs the real per-axle rule, before the
  hard stop can be trusted.
- 🟡 **7.3 Visualizer lives at the domain root only (2026-10-10).** `configurator/` builds to
  `visualize/` with `base: "/visualize/"`, and every site page links to `/visualize/`. That is
  right on Railway staging and on drooolywt.com, and wrong on the GitHub Pages copy, which sits
  under `/drooooly-wheel-co/`. The Pages copy is not where the visualizer is reviewed. The page
  is `noindex,nofollow` like the rest of the site until launch (section 0).
- 🟡 **7.4 Scene quality deferred from the slice (2026-10-10, updated 2026-10-13).** Shipped
  since: screen-space ambient occlusion behind the frame-time guard, ambient occlusion baked per
  body into `COLOR_0` (`tools/3d/bake-ao.py`, read by `configurator/src/scene/vertexAO.ts`), a
  flake normal on metallic paints with solid paints kept flat, a planar reflection of the truck
  in the asphalt and a per-side wheel environment capture so the barrels no longer reflect open
  sky. Still open: temporal anti-aliasing and the KTX2 texture pipeline, which matter once the
  commissioned bodies (7.1) land. The offline path-traced comparison lives in
  `tools/3d/render-offline.py`; the browser cannot reach that quality and the still-library math
  (531,000 builds) rules out pre-rendering, so the plan is live 3D plus on-demand hero stills.
- 🟡 **7.5 Railway static hosting CSP blocks WASM and blob URLs (2026-10-11).** The staging
  host (`server: railway-hikari`) sends `Content-Security-Policy` with no `'wasm-unsafe-eval'`
  and no `blob:` in `connect-src`. The meshopt glTF decoder (WASM) and GLTFLoader's blob URLs
  for embedded textures are both refused, so the first deploy drew no truck. Fixed by exporting
  the stand-ins with no compression and no materials (`tools/3d/optimize-glb.sh`,
  `tools/3d/prepare-truck.py`). The commissioned bodies (7.1) will want meshopt and KTX2, so
  before they ship either the host has to allow those directives or the configurator moves to a
  host that does (the spec's Cloudflare R2 plan).
- 🟡 **7.6 Studio shot GPU renders run on a personal Modal account (2026-10-13).** The
  Railway `render` service posts each exported glTF to the Modal app `droooly-render`
  (`render-service/modal_render.py`, Blender 5.2 LTS on an NVIDIA L4), which cut the Blender
  step from 20 s on Railway's CPU to about 10 s round trip. That app lives in Matthew's
  workspace `matthew-73861` on the Starter plan (a monthly compute credit, no card on file
  for overage) and the shared key sits in the Modal secret `droooly-render` and Railway's
  `RENDER_REMOTE_KEY`. Before launch: a DROOOLY-owned Modal workspace with billing, a
  redeploy there, and the two Railway variables repointed. With `RENDER_REMOTE_URL` unset
  the service falls back to its own CPU Blender, so the feature survives the account going
  away, only slower.
- 🟢 **7.7 Accounts and sign-in email (2026-10-13).** One DROOOLY sign-in (email code, no
  password) saves builds from the visualizer and the brand builders to `garage.html`. Supabase
  project `DROOOLY` (ref `xooinsjucurjsefdtidu`) in Matthew's org holds accounts and builds;
  schema and auth settings in `supabase/`, design in
  `docs/superpowers/specs/2026-10-13-accounts-design.md`. Codes go out through Resend from
  `DROOOLY <login@drooolywt.com>`: domain verified in Resend (us-east-1) with DKIM, SPF and
  bounce records on `resend._domainkey`, `send` and `rsend` in Cloudflare, none of which touch
  the Google Workspace mail on the root domain. Supabase uses a send-only Resend key scoped to
  drooolywt.com ("Supabase auth"), pushed with `RESEND_API_KEY=... supabase config push`; the
  key is never in the repo. Cap 60 sign-in emails an hour. Open: no DMARC record on
  drooolywt.com yet (a `p=none` record would help inbox placement); the projects sit in
  Matthew's personal Supabase org and Resend account.

## 8. The real dealer catalog

Pulled from the two open dealer accounts and normalized into `data/catalog/`
by `tools/build-catalog.js`. Rebuilt 2026-12-18: 31 brands, 1,219 models,
26,785 variants, of which 24,330 are Wheel Pros and 2,455 Allied. The shape and the Shopify mapping are in
`docs/shopify-catalog.md`. Dealer cost stays in the source folder's
`_private/` and is in no file in this repo, which `tools/test-catalog.js`
checks on every run.

| # | What | Status |
|---|---|---|
| 8.1 | **The catalog is in the repo and MAP-gated.** `data/catalog/` is generated and wiped on every rebuild, so nothing hand-maintained lives there; the brand clearances sit at `data/catalog-authorized.json`. `tools/shopify-export.js` writes a Shopify import to `dist/`, which is gitignored, with every product set to `draft` and `Published FALSE`. | 🟢 |
| 8.2 | **Resolved 2026-12-19. Allied wheels now carry the brand's own advertised price.** Allied's MAP letter (2021-03, saved verbatim at `docs/suppliers/raceline/MAP-POLICY.txt`) makes MAP a **floor**: "a violation occurs when an advertised internet price ... is below the MAP advertised price", at style, finish and size, and it governs advertising only, not selling price. A price the brand itself advertises therefore cannot sit below the brand's own floor. `tools/pull-allied-advertised.mjs` reads each Allied brand's own storefront and `data/suppliers/allied-advertised.json` now prices **2,382 of 2,455 Allied variants (97%)**. The held dealer figure is the MSRP: it equals Raceline's own compare-at price on 1,318 of 1,321 joined SKUs, and Raceline advertises at exactly 85% of it on 91% of them. The MSRP is still never printed, and the logged-in dealer price stays in the source folder's `_private/`. | 🟢 Val Peura no longer blocks Allied pricing. Worth confirming the other five brands have no separate MAP letter. |
| 8.3 | **Resolved 2026-12-20. Wheel Pros SKUs with no DealerLine MAP now carry the price the supplier publishes.** 12,587 of 24,330 had no MAP. `tools/pull-wheelpros-public.mjs` reads the JSON-LD on wheelpros.com and fills **4,543** of them, so the catalog-wide figure is **8,180 of 26,785 variants, 30.3%**, down from 47.3%. See 8.19 for why that price is safe to print and what still has to be watched. | 🟢 The Allied approach did work for Wheel Pros. Remaining call-for-price SKUs are not on the public site either. |
| 8.4 | **The tow and haul hard stop cannot run on a Wheel Pros wheel.** CLAUDE.md rule 5 needs a load rating, and DealerLine's search results do not carry one: 24,339 of 26,785 variants, 90.9%, have `load_rating_lbs: null`. Allied is complete, so all 2,455 Allied variants are covered and the hard stop works there. It must not be guessed on the rest. | 🔴 A Wheel Pros dealer data feed is the fix Chris is chasing. Until it lands, those wheels must read "contact us" for towing, never a pass. |
| 8.5 | **Construction type is now stated by the supplier, and unknown on only 69 of 1,219 models.** DealerLine lists none for about 2,900 SKUs. Its seven exact spellings are mapped rather than guessed; "Forged Aluminum" is carried as plain `forged`, because the supplier says forged without saying how many pieces. Allied states none, so its description is read, and only when it names a real type: the MTX Banshee says "forged-inspired milling" and is A356 cast. Allied's `construction_tags` are style codes (MS, MO, 6S, LT_DUAL) and say nothing about construction, so they are not read. | 🟢 |
| 8.6 | **The Wheel Pros pull is now about 95% of DealerLine's count** for 6, 8 and 10 lug plus 5x127, 5x139.7, 5x150 and 5x135, so Jeep and half-ton fitments are in. | 🟢 Was: stopped at roughly 430 pages with the 5-lug truck patterns missing. |
| 8.7 | **Product photos point at Wheel Pros' and Allied's CDNs, and a third of products have none.** We are an authorized dealer for both, so using their product photography is normal dealer practice, but the site should not hotlink it. **1,063 of 3,221 products (33%) have no usable photo** and carry the `needs-photo` tag. See 8.20 for the cause and the fix. | 🔴 Mirror the photos actually used into `assets/` before launch, and leave `local_images` populated. |
| 8.8 | **Resolved 2026-12-18 by Chris: build it out as if we start selling tomorrow.** 33 brands are `cleared`; **KG1 Forged is `declined`** and is absent from the data, the theme, the brand menus and the collections. The Elite brands (Amani, XF Offroad) are cleared to appear with no dealer data behind them. `brands.js` still carries its own `authorized` flags and has not been reconciled with the gate. | 🟡 Reconcile `brands.js` with `data/catalog-authorized.json` so there is one answer, not two. |
| 8.9 | **A call-for-price variant exports at `0.00`, and the theme handles it.** Shopify needs a number in the price column. `snippets/droooly-card.liquid`, `sections/droooly-product.liquid` and `sections/droooly-cart.liquid` all check the `call-for-price` tag **before** any money filter, and the cart refuses to check out a build containing one. 8,180 variants are affected. | 🟡 Any new template, app or sales channel must do the same. Re-check on the staging theme once it is pushed. |
| 8.10 | **`ops.*` metafields name the supplier.** `ops.supplier` holds "Wheel Pros" or "Allied Wheel Components". Customers buy Fuel and MTX and must never see either name. | 🔴 Keep the `ops` namespace out of the Storefront API and out of theme output. `spec.*` is the safe one. |
| 8.11 | **Wheel Pros forbids Amazon, eBay, Walmart, Craigslist and Facebook Marketplace.** Our own site and Instagram or Facebook shops are fine. | 🟡 Worth knowing before any channel app is installed on the Shopify store. |
| 8.12 | **Backspacing and lip depth are missing on both suppliers**, and `cap_part_no`, `upc` and `weight_lbs` are missing on Wheel Pros. Allied carries all of those. They appear only on each product page. | 🟡 Same data-feed ask as 8.4. |
| 8.13 | **A dually kit has two offsets, not one.** Allied prints a combined label such as `105F/-185R`; `offset_mm` is null on those, with the real figures in `offset_front_mm` and `offset_rear_mm`, and the label is the Shopify option value. 36 variants are built this way today. | 🟢 Any quote or fitment check must read the front and rear figures, never a single offset. |
| 8.14 | **A new brand in a pull is added to the gate as `pending` automatically.** The 2026-12-18 rebuild brought in Mandrus, which went in as pending rather than silently becoming exportable. A clearance Chris has already set is never overwritten by a rebuild. | 🟢 |
| 8.15 | **Beadlock wheels are off-road only and must say so.** Raceline's own mounting sheet opens with "BEADLOCK WHEELS ARE FOR OFF-ROAD USE ONLY & ARE NOT DOT APPROVED FOR HIGHWAY USE" and "NOT SUBJECT TO ANY STRUCTURAL OR COSMETIC WARRANTY". 75 products carry the `beadlock` tag. The product page now prints that disclosure, as on-page copy next to the specs, which is what CLAUDE.md rule 2 asks for rather than a popup. The install page repeats the 25 PSI seating limit, the star-pattern torque figures and the yearly bolt replacement. | 🟢 Source sheet at `docs/suppliers/raceline/guides/beadlock-mounting-instructions.jpg`. |
| 8.16 | **The installation guidelines are SEMA's, not ours to republish.** `docs/suppliers/raceline/guides/wtc-installation-guidelines.jpg` and `wtc-wheel-cleaning-guide.jpg` are SEMA Wheel and Tire Council documents that Raceline hosts as the brand. We are a dealer. `pages/install-and-care` therefore states the facts in our own words, including the WTC torque table, and points at the source instead of reproducing the artwork. | 🟡 If we want to host the images, ask SEMA or Allied for permission first. |
| 8.17 | **Allied brand prices come from public storefronts and go stale.** `data/suppliers/allied-advertised.json` is a snapshot taken 2026-12-19. If a brand repositions and we keep advertising the old figure, we could end up below their MAP floor, which is the one thing that triggers the violation sequence (notice, then a 10% price rise and orders held). | 🔴 Re-run `node tools/pull-allied-advertised.mjs` on a schedule before launch, and before any price is published. |
| 8.18 | **73 Allied variants still have no advertised price**, mostly SKUs the brand no longer lists. They stay on call for price, which is correct. Raceline's billet line is deliberately excluded: those are made to order through an options app with no SKU and a 0.00 price, so there is no advertised figure to take. | 🟢 |
| 8.19 | **Wheel Pros prices for 4,543 SKUs come from the supplier's own published page, not from a MAP sheet.** Every style page on wheelpros.com carries a JSON-LD `ProductGroup` listing each variant's SKU, price, finish, size and image. Across every SKU priced on both sides the published figure and our dealer `map_price` agreed exactly, **120 of 120, none differing**, so the published figure is MAP. It is still labelled `supplier-published` rather than `map`, because for a SKU our dealer pull never priced, nothing has verified it against a MAP sheet, and that difference should stay legible. The join is on SKU alone: style pages cross-list other style codes, and slug matching caught only 8 of 447 when tried. A SKU our catalog does not hold is dropped, never invented. | 🟡 `data/suppliers/wheelpros-public.json` is a snapshot taken 2026-12-20 and goes stale exactly as 8.17 describes. Re-run `node tools/pull-wheelpros-public.mjs` before any price is published. |
| 8.20 | **The photo gap starts in the dealer pull, not in our pipeline.** The dealer feed itself ships **17 of 318** American Force finishes with any image, and the public site cannot fill them (8.21). The SKU join recovered only 30 products, because the photoless SKUs are not on the public site at all. The gap by brand is American Force 427 finishes, US Mags 63, Fuel 82, American Racing 26, XD 21, everything else under 15. | 🔴 Needs a re-pull from the Wheel Pros dealer portal with Chris's own login. Nothing in the public data closes it, and no photo may be substituted from a neighbouring style or finish. |
| 8.21 | **American Force's own site cannot supply the missing photos.** americanforce.com runs the same JSON-LD, but it is a made-to-order configurator: SKUs read `AFDD1` and `AFDC1` against our fully specified `AFDC23225-1-21`, finishes read "POLISHED STANDARD, CUSTOM AVAILABLE", and sizes read "Custom". The SKUs do not join, and there is no honest mapping from their "AW-1 Classic" to our "Bolt" or "Business". 314 of its pages were read and matched nothing. | 🟢 Recorded so this is not re-attempted. American Force photos come from the dealer portal or from our own photography. |
| 8.22 | **The supplier lists SKUs that are identical on every attribute we hold, and Shopify rejects a product whose variants are.** The first import silently dropped **848 of 3,221 products**; 845 of them had duplicate Size / Bolt Pattern / Offset combinations. Where the hub bore separated them it now joins the offset label, which fixed 118 products and is a real fitment spec. The rest, **3,215 groups covering 3,634 rows**, collapse to one variant each: American Force prints part numbers ending `-20` and `-21` with every field we hold identical, and a customer cannot be asked to pick between two options that read exactly alike. Every part number is kept on the variant in `ops.alternate_skus`, and the right one is chosen at fitment verification. Where collapsed SKUs disagreed on price, **231 variants went to call for price** rather than us picking a number, which cannot underquote. | 🟡 Ask the Wheel Pros rep what separates `-20` from `-21` on an American Force dually kit. If it is front versus rear, those 3,215 groups need splitting back out and the option scheme revisiting. |
| 8.23 | **A bare "-" in the tag list silently killed two products through three separate imports.** The supplier ships a few wheels with a bolt pattern of `-`. Fixing the option value was not enough: `tagsFor` still emitted the raw figure, so the product carried a tag that was a single dash, and Shopify rejected it without an error. The tell was that the Raceline wheel beside them imported fine, because its bolt pattern was blank rather than a dash and so produced no tag at all. `realBolt` now keeps a bolt pattern out of the tags unless it contains a digit, and the whole tag list is filtered so nothing empty or punctuation-only can reach it. Store is complete at **3,221 of 3,221**. | 🟢 Worth remembering that Shopify's CSV importer reports "Products imported" for a job that then silently drops products, and that its only refusal message, "Import job already in progress", looks like a data error but is not one. |

## Homepage showroom rebuild — brands shown on the rack

The rack wall shows twelve brands, six wheels each, read from `brands.js`
and copied into `showroom-3d/standalone/rack/`. Before launch:

- `brands.js` marks raceline, price-designs, american-force, fuel,
  black-rhino and kmc as `authorized: true`. Dealer notes disagree on at
  least two of those: the Raceline application is unfinished and Price
  Designs is unsigned. **Reconcile the flag with the signed agreements
  and drop any bay whose brand is not cleared.** The rack is generated
  from the data, so removing a brand is a data edit, not a layout one.
- Brand logos in `rack/logo/` are the manufacturers' marks, used to
  identify their own product. Confirm each is permitted under the
  dealer agreement before the page leaves noindex.
- Several product shots had their backgrounds knocked out so they sit on
  the dark rack. The originals are untouched under `assets/wheels/`.
