# DROOOLY homepage — standalone build

`index.html` is the whole homepage: no framework, no build step. Open it next to
its assets and it runs.

## What it needs beside it

| Path | What it is | Where it comes from |
|---|---|---|
| `film.txt` | the hero film, 150 frames packed into one file | `tools/pack-film` (below) |
| `logo.png`, `logo-ink.png` | wordmark, chrome and ink | `assets/` |
| `w/*.webp` | wheel product shots | `assets/wheels/<brand>/` |
| `t/*.webp` | tyre product shots | `assets/tires/venom-power/` |

## The film

Matthew's 300 frames live in `showroom-3d/public/film/hero/full/` as AVIF. The
standalone uses every second frame, graded and sharpened, at native 1920x1080
WebP, packed into one `film.txt`.

It is `.txt` because the preview host only serves a fixed set of extensions and
`.bin` is not one. The bytes are untouched: `fetch` hands back the raw stream
whatever the content type says.

Frames are stored **coarse-to-fine** (every 16th, then 8th, 4th, 2nd, all), so
reading the stream in order makes the whole move scrubbable within the first few
frames and sharpens as the rest lands. One request instead of 150.

Record layout: `[u32 LE frame index][u32 LE byte length][WebP bytes]`, repeated.

## Two things that are load-bearing

1. **The scroll-to-frame curve** (`CURVE` in the script). Matthew's film crawls
   through the doorway, which is where his frames are weakest: the bay posts read
   as two buildings and the header beam sweeps down. The curve lingers outside,
   pushes through fast, then settles inside. Changing it back to linear brings
   the fault back.

2. **The neon sign keys** (`SIGN`). Positions are fractions of the *film*, not
   the viewport, keyed to the roofline measured frame by frame (0.271 of the
   frame at rest, 0.135 by the doorway). That is what keeps it mounted on the
   building at any screen size. Re-measure if the film changes.
