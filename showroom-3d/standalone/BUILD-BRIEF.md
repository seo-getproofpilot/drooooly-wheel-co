# Build brief — DROOOLY homepage, sections below the hero

Target: replicate `https://demo.proofpilotapps.com/droooly-3d/`. The hero is
already done and must not be rewritten. Build sections 2-8 to match it.

## Ground rules

- `index.html` is the whole site: one file, no framework, no build step, plain
  ES5-safe JavaScript in one IIFE per concern. Keep that.
- three.js is allowed from `https://cdn.jsdelivr.net/npm/three@0.171.0/...` as an
  ES module. Nothing else from a CDN except the Google Font already linked.
- Assets load by RELATIVE path only.
- Invent nothing. Every wheel name, price, size and brand must come from the
  data block in this brief. If something is missing, leave a clearly marked TODO
  rather than making it up.
- Copy rules: never promise fitment as a guarantee. "We check fitment before you
  order", never "guaranteed to fit". No popups, modals or interstitials. No em
  dashes in copy.
- Prices are per wheel and only where given below.

## Assets on disk, beside index.html

```
studio/<name>.webp         960x960 transparent wheel photo
studio/<name>-map.webp     960x960 map: surface normal in R+G, depth in B
wheels/<name>-front-black.webp
wheels/<name>-front-polished.webp
wheels/silencer-rear-polished.webp
film.txt                   the hero film pack (already wired, do not touch)
logo.png, logo-ink.png
```
`<name>` is one of: silencer, flight, capo, centerfire, combat.

## The relief technique (this is the important one)

A wheel is NOT a flat image. For each wheel build a plane subdivided about
156x120. In the vertex shader, push every point along its line of sight to the
resting camera by `(depth - 0.45) * relief`, where `depth` is the blue channel
of the map. From the resting camera the photo is pixel-perfect; any camera move
produces real parallax, so the wheel reads as an object with depth.

Light it in the fragment shader from the R+G normal: ambient fill, a bounce off
the floor, a key light wrapped into the shade, a rim light at the silhouette,
and a travelling strip light. Mirror it in the floor with a blur that grows with
distance from the tyre, and lay a soft contact shadow that starts exactly under
the tyre, not behind it.

This is what stops a wheel looking like a photo pasted onto a card. Do not
substitute a CSS drop-shadow.

## Section 2 — `#wheels`, "Choose your wheel."

Height about 1.9 screens, inner `.screen` pinned.

Five wheels STANDING ON A FLOOR against a blue corrugated wall, staggered so
they do not sit on one line, each reflected in the floor. Under each: model name
in the display face and the price line.

| Model | Price line |
|---|---|
| Silencer | From $897 per wheel |
| Flight | From $1,373 per wheel |
| Capo | From $897 per wheel |
| Centerfire | From $897 per wheel |
| Combat | From $1,373 per wheel |

Heading "Choose your wheel." with the words animating in. Sub copy: "Pick a JTX
Forged wheel to build your setup."

Clicking a wheel opens `aside.panel`, a configurator over the scene:
- back button
- model name
- **Diameter**: 5 choices (22, 24, 26, 28, 30 inch)
- **Finish**: 2 choices (Polished, Black) - swaps to the matching `wheels/` art
- **Lighting**: 3 choices
- **Setup**: 3 choices (Dually, Super single, Wides)
- actions: "See it on the truck" and a quote action

A `.drag` readout shows the chosen diameter big (e.g. "26") with the hint "Drag
the wheel to look around." Dragging orbits the camera a little; the relief makes
it parallax. It must not spin like a turntable.

## Section 3 — `#shop`, the drive-through showroom

The biggest section: about 8.6 screens, pinned, one three.js canvas.

A curving road recedes into a bright showroom. The camera travels along the road
as you scroll. Along it: tall wall panels carrying wheel art and labels, and
wheels standing on the road, each with a label plate and a CONFIGURE or QUOTE
button. Lane markings on the road, a bright ceiling, blue swept wall forms.

Four stops, as buttons at the bottom that also jump the scroll: **Dually**,
**Lifted**, **Side-by-side**, **Tires**. Each stop is a point along the road
with its own products.

Keep a `.accessible` block in the DOM carrying the same information as text,
for anyone without the canvas: heading "Leave 'em drooling.", the product list,
and "We check fitment before you order."

## Section 4 — `#types`

One screen. Horizontal panels that move sideways with scroll: DUALLY, SUPER
SINGLE, LIFTED, 8-LUG HD, SIDE-BY-SIDE. The centre panel is cream with the type
name set huge in blue, a wheel, and a card: model, size range, price, "Get a
quote". Neighbouring panels are blue. A marquee band of text runs above.

## Section 5 — `#inside`, the exploded wheel

About 4 screens, pinned. Three beats as you scroll:
1. "Inside the wheel." - assembled
2. "Five parts." - the wheel separates into Hub, Tire, Wheel, Lug nuts, Center
   cap, each labelled with a thin leader line
3. "Back together." - it reassembles

Dark background. End with "We check fitment before you order."

## Section 6 — `#brands`

One screen. Heading "Wheel brands", sub "22 brands. Pick a wheel to see a size
and ask about fitment.", and a steer control of three buttons: previous, pause,
next.

A ring of 22 brand cards in perspective, rotating slowly, pausable. Each card is
tall, with brand art and the brand name under it. The 22 names, in order:

JTX Forged, American Force, KG1 Forged, Fuel, Hostile, Amani Forged, Fenix
Forged, Liberty Forged, AXE Offroad, Arkon Off-Road, Cali Off-Road, Hardrock
Offroad, Hardcore Off-Road, Fittipaldi Off Road, Vision Wheel, XF Offroad,
Method Race Wheels, Black Rhino, KMC Forged, Raceline Wheels, TIS Wheels,
Price Designs

## Section 7 — `#tires`

Heading "Truck tires.", sub "Tell us where you drive and what you tow."

Three tyres as articles: **Ridge Grappler**, **Mud Terrain Attack M/T A**,
**Country Hunter M/T**. Each with art, a short description and a quote button.

Then an `.ordering` block: "How to order" as a 3-step ordered list, and "FAQ" as
four `<details>` items.

## Section 8 — `#quote`, the footer

A `.steel` panel containing: a heading, a request block, a pickup block, a road
graphic, a directory of links in two groups, "Back to top", and a small print
line marking this as a demo page.

## Order of work

Build in this order, verifying each in a browser before moving on: wheels,
inside, types, brands, tires, quote, then shop last because it is the largest.
