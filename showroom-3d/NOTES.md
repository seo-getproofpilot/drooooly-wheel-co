# DROOOLY 3D — Chris's build notes, and what is actually done

Status against every note Chris gave on Matthew's demo. Honest: most of the
list belongs to sections that are not built yet.

Key: **DONE** · **PARTIAL** · **TODO** · **N/A**

## Homepage / hero film

| # | Note | Status | Where it lives |
|---|---|---|---|
| 1 | There is a second doorway in the garage | **DONE** | not frames: the bay posts at k=28-36. Retimed to push through fast, plus an edge vignette that closes in exactly there |
| 2 | Garage door sweeps down as you pass under it | **DONE** | same fix: the sweep is now 5% of the scroll instead of 10%, and masked at its worst |
| 3 | Make the road look real | **DONE (inherited)** | Matthew's frame 0 already has wet asphalt, lane line, real reflections |
| 4 | Make the logo correct and cleaner | **PARTIAL** | nav uses the ink wordmark cut from the opaque original; preloader uses the chrome cut |
| 5 | Neon DROOOLY above the building | **DONE** | white neon with a blue bloom, not blue: the roofline is already blue and a blue sign sank into it. Keyed to the measured roofline (0.268 of frame at rest, 0.137 by the doorway) so it rides the building |
| 6 | Interior lighting quality out on the exterior | **DONE** | exterior frames graded: contrast, colour and a bloom off the bay lights and the blue strip, blended out by k=30 so there is no step |

Both 1 and 2 are baked into frames, not into code. All 300 frames are now
extracted, so the fix is to find the exact frames and repair those, rather
than re-render the film.

## Choose your wheel (section 2) — NOT BUILT

| # | Note | Status |
|---|---|---|
| 5 | Wheels have black through them, look 2D pasted on the tire | **TODO** |
| 6 | The wheel should turn with you a little as you scroll | **TODO** |
| 7 | Show a few of our dually wheels first | **TODO** |
| 8 | Then a lifted single setup — call it **wides**, not "lifted" | **TODO** |
| 9 | Side-by-side is Price Designs | **TODO** |
| 10 | Price Designs colourways: black/machined, black/chrome, purple/black | **TODO** |
| 11 | Do not put two lookalike wheels back to back | **TODO** |
| 12 | Do JTX, do a Baller wheel | **TODO** |
| 13 | Some wheels look broken, spokes look broken | **TODO** |
| 14 | 8-lug HD — do not turn away from showing JTX | **TODO** |
| 15 | Fuel is not the first one I want to show | **TODO** |

Note 5 is the big one and the method answers it: each wheel is its cut-out
photo plus a generated normal/depth map, displaced on a fine mesh and lit in
three.js (key, ambient fill, rim, strip), mirrored in the floor. That is what
stops it reading as a sticker, and the transparency between the spokes is
what makes it see-through.

## Shop / the floor (section 3) — NOT BUILT

| # | Note | Status |
|---|---|---|
| 16 | As you scroll, the shelf scrolls upward and reveals a new set of wheels | **TODO** |

## Brands (section 6) — NOT BUILT

| # | Note | Status |
|---|---|---|
| 17 | Overlap: you can see the next card's colour before hovering it | **TODO** |
| 18 | We offer 48 brands, the demo says 22 | **OPEN QUESTION** — which number is right? |

## Inside the wheel (section 5) — NOT BUILT

| # | Note | Status |
|---|---|---|
| 19 | The inside-the-wheel section is cool but needs more detail | **TODO** |
| 20 | Floater centre caps | **TODO** |

## Tires — NOT BUILT

| # | Note | Status |
|---|---|---|
| 21 | Ridge Grappler is great | **TODO** |

## Not from Chris's list — found while rebuilding

| Problem | Status |
|---|---|
| Opening headline invisible until you scrolled (ScrollTrigger does not fire at rest) | **FIXED** |
| "Scroll into the shop" printed twice | **FIXED** |
| Phone film sets were larger than the laptop set (JPEG vs AVIF) | **FIXED** |
| "Side-by-side." wrapped mid-word at opener size | **FIXED** |

## Open questions for Chris

- 22 brands or 48? The demo says 22; Chris said we offer 48.
- Shopping: the demo has a Quote section, not a cart. Is launch quote-only?
