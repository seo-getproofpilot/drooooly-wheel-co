"""Letters in the DROOOLY wordmark style, built from the wordmark itself.

The wordmark is custom lettering, not a font, so there is nothing to type a
name in. This module straightens the wordmark's italic, measures it, and
builds the letters a name needs from its own parts:

  R      lifted straight out of the wordmark
  C      the wordmark's D mirrored (the logo D is an open-left C already)
  I, H   the L's upright stroke; H adds a crossbar at the R's bar weight
  S      drawn from the measured bar/stroke weights and corner radius
  O      lifted straight out of the wordmark

Measurements (assets/logo-filled.png, 1180x190): cap height 57, top bar 15,
bottom bar 13, upright 21-23, outer corner radius ~9, italic 0.38 px/px,
letter gap ~8. Anything else raises KeyError rather than faking a glyph.
"""
import numpy as np
from PIL import Image, ImageDraw

SRC = 'assets/logo-filled.png'
K = 0.38          # italic: px of rightward lean per px of height
TOP, BOT = 59, 116
UP = 4            # working supersample over source pixels

def _deslant(im, k, y0):
    w, h = im.size
    pad = int(k * h) + 4
    return im.transform((w + pad, h), Image.AFFINE, (1, -k, k * y0, 0, 1, 0), Image.BICUBIC)

def _load():
    im = Image.open(SRC).convert('RGBA')
    im = im.resize((im.width * UP, im.height * UP), Image.LANCZOS)
    d = _deslant(im, K, TOP * UP)
    band = np.asarray(d)[TOP * UP:BOT * UP].astype(np.float32)
    return band

def _segments(alpha):
    ink = (alpha > 64).any(0)
    segs, s = [], None
    for x, v in enumerate(ink):
        if v and s is None: s = x
        if not v and s is not None: segs.append((s, x)); s = None
    return [g for g in segs if g[1] - g[0] > 8 * UP]

def build():
    band = _load()
    alpha = band[..., 3]
    segs = _segments(alpha)
    # L and Y share a baseline bar, so they come out as one piece
    names = ['D', 'R', 'O', 'O', 'O', 'LY']
    if len(segs) != len(names):
        raise RuntimeError(f'expected {len(names)} pieces, found {len(segs)}: {segs}')
    g = {}
    for n, (a, b) in zip(names, segs):
        g.setdefault(n, alpha[:, a:b].copy())
    # chrome profile: mean colour per row across the three O's
    rgb = band[..., :3]
    o = np.concatenate([np.arange(a, b) for n, (a, b) in zip(names, segs) if n == 'O'])
    w = alpha[:, o] / 255
    prof = (rgb[:, o] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-3)[..., None]

    H = alpha.shape[0]
    L = g['LY'][:, :45 * UP]
    # L's upright: columns where the L is inked all the way down its top third
    full = np.where((L[:H // 3] > 128).all(0))[0]
    st = L[:, full.min():full.max() + 1].copy()
    stw = st.shape[1]
    stem = st.copy()
    # square the stem's foot where it joined the L's bar, round to match the head
    foot = stem[:H // 2][::-1]
    stem[H - foot.shape[0]:] = foot[:, ::-1]

    def rounded(w, h, parts, r):
        im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im)
        for (x0, y0, x1, y1, corners) in parts:
            d.rounded_rectangle((x0, y0, x1, y1), radius=r, fill=255, corners=corners)
        return np.asarray(im).astype(np.float32)

    r = 9 * UP
    topb, botb, bar = 15 * UP, 13 * UP, 15 * UP
    Ow = g['O'].shape[1]

    # I
    g['I'] = stem
    # H: two uprights + crossbar centred on the cap height
    hw = int(Ow * .92)
    Hm = np.zeros((H, hw), np.float32)
    Hm[:, :stw] = stem; Hm[:, hw - stw:] = stem[:, ::-1]
    cy = H // 2
    Hm[cy - bar // 2: cy + bar - bar // 2, :] = 255
    g['H'] = Hm
    # C: mirror of D
    g['C'] = g['D'][:, ::-1].copy()
    # S: top bar + left upright to mid + mid bar + right upright to foot + bottom bar
    sw = Ow
    mid0 = (H - bar) // 2; mid1 = mid0 + bar
    sv = stw - 2 * UP
    g['S'] = rounded(sw, H, [
        (0, 0, sw - 1, topb, (True, False, False, False)),            # top bar, round top-left
        (0, 0, sv, mid1, (True, False, False, True)),                  # left upright, round outer corners
        (0, mid0, sw - 1, mid1, (False, True, False, True)),            # mid bar
        (sw - 1 - sv, mid0, sw - 1, H - 1, (False, True, True, False)), # right upright
        (0, H - 1 - botb, sw - 1, H - 1, (False, False, True, False)),  # bottom bar, round bottom-right
    ], r)
    return g, prof, H

def render(word, height_px, gap=8):
    """Return (rgb uint8 HxWx3, alpha uint8 HxW) for `word`, italic restored."""
    g, prof, H = build()
    gap *= UP
    parts = [g[c] for c in word.upper()]
    W = sum(p.shape[1] for p in parts) + gap * (len(parts) - 1)
    a = np.zeros((H, W), np.float32); x = 0
    for p in parts:
        a[:, x:x + p.shape[1]] = np.maximum(a[:, x:x + p.shape[1]], p); x += p.shape[1] + gap
    col = np.repeat(prof[:, None, :], W, 1)
    rgba = np.dstack([col, a]).clip(0, 255).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    # restore the italic
    pad = int(K * H) + 4
    im2 = Image.new('RGBA', (W + pad, H), (0, 0, 0, 0)); im2.paste(im, (pad, 0))
    im2 = im2.transform(im2.size, Image.AFFINE, (1, K, 0, 0, 1, 0), Image.BICUBIC)
    im2 = im2.crop(im2.getbbox())
    s = height_px / im2.height
    im2 = im2.resize((round(im2.width * s), height_px), Image.LANCZOS)
    arr = np.asarray(im2)
    return arr[..., :3], arr[..., 3]

if __name__ == '__main__':
    import sys
    rgb, al = render(sys.argv[1] if len(sys.argv) > 1 else 'CHRIS', 120)
    out = Image.new('RGB', (rgb.shape[1] + 40, rgb.shape[0] + 40))
    out.paste(Image.fromarray(rgb), (20, 20), Image.fromarray(al))
    out.save(sys.argv[2] if len(sys.argv) > 2 else 'letters.png')
