#!/usr/bin/env python3
"""
Bake a wheel photo into the depth + normal map the relief shader reads.

The encoding is Matthew's, recovered from his studio maps:
  B = depth, 0.45 is the plane the camera rests on, higher is toward you
  R = surface normal x, 128 is flat
  G = surface normal y, 128 is flat

Depth is not invented. A wheel is radially organised, so radius gives the
gross structure (hub, spoke face, barrel, rim lip, tyre), and the photo's
own shading separates a raised polished spoke from the dark barrel behind
it. The two are combined, smoothed, then differentiated for the normal.
"""
import sys, os, numpy as np
from PIL import Image, ImageFilter

# radius -> depth, measured off Matthew's five bakes rather than guessed.
# It is a smooth dome: proud at the hub, curving away to the tyre's edge.
# None of a wheel's detail lives here, it all comes from the photograph.
PROFILE = np.array([
    [0.0078, 0.8179],
    [0.0391, 0.8118],
    [0.0703, 0.7922],
    [0.1016, 0.7870],
    [0.1328, 0.7856],
    [0.1641, 0.7833],
    [0.1953, 0.7671],
    [0.2266, 0.7286],
    [0.2578, 0.7057],
    [0.2891, 0.6873],
    [0.3203, 0.6634],
    [0.3516, 0.6471],
    [0.3828, 0.6449],
    [0.4141, 0.6252],
    [0.4453, 0.6229],
    [0.4766, 0.6175],
    [0.5078, 0.5869],
    [0.5391, 0.5609],
    [0.5703, 0.5518],
    [0.6016, 0.5497],
    [0.6328, 0.5456],
    [0.6641, 0.5498],
    [0.6953, 0.5687],
    [0.7266, 0.5347],
    [0.7578, 0.5195],
    [0.7891, 0.5017],
    [0.8203, 0.4666],
    [0.8516, 0.4560],
    [0.8828, 0.4423],
    [0.9141, 0.4154],
    [0.9453, 0.3765],
    [0.9766, 0.3270],
])

def bake(src, dst, size=960):
    im = Image.open(src).convert("RGBA")
    a = np.asarray(im.getchannel("A"), dtype=np.float32) / 255.0
    if a.max() < 0.5:                      # no usable alpha: treat it as full
        a = np.ones_like(a)
    # The map is sampled with the photo's own texture coordinates, so it
    # MUST keep the photo's framing. Cropping to the wheel moves every
    # depth value onto the wrong pixel. Only the radius is measured from
    # the silhouette; the frame itself is left alone.
    ys, xs = np.nonzero(a > 0.35)
    if len(xs) == 0: return False
    cx, cy = (xs.min() + xs.max()) / 2.0, (ys.min() + ys.max()) / 2.0
    w0, h0 = im.size
    # A source photo is rarely square. Resizing it to one stretches the
    # wheel into an ellipse, so the radius has to be measured per axis;
    # a single radius would lay a circular dome over an oval wheel and
    # push a vertical band of it at the viewer.
    radx = max((xs.max() - xs.min()) / 2.0, 1.0) * size / w0
    rady = max((ys.max() - ys.min()) / 2.0, 1.0) * size / h0
    im = im.resize((size, size), Image.LANCZOS)
    cx, cy = cx * size / w0, cy * size / h0

    rgba = np.asarray(im, dtype=np.float32) / 255.0
    alpha = rgba[..., 3]
    lum = (0.299 * rgba[..., 0] + 0.587 * rgba[..., 1] + 0.114 * rgba[..., 2])

    Y, X = np.mgrid[0:size, 0:size].astype(np.float32)
    R = np.clip(np.hypot((X - cx) / radx, (Y - cy) / rady), 0, 1)

    depth = np.interp(R, PROFILE[:, 0], PROFILE[:, 1]).astype(np.float32)

    # The photo's own shading, used only where the wheel face is: a bright
    # spoke stands forward of the shadowed barrel it sits in front of.
    # The photograph carries the detail everywhere, not just on the face:
    # the tread blocks on the tyre are as much relief as the spokes are.
    face = np.where(R < 0.72, 1.0, 1.35).astype(np.float32)
    lit = lum.copy()
    inside = alpha > 0.5
    if inside.sum() > 64:
        lo, hi = np.percentile(lum[inside], (4, 96))
        lit = np.clip((lum - lo) / max(hi - lo, 1e-3), 0, 1)
    depth += (lit - 0.5) * 0.52 * face

    # holes between the spokes read as the barrel, not as the page behind
    # A gap between the spokes is a hole you see through, not a panel.
    # Driving it to the back of the range is what lets the eye fall into
    # the barrel instead of reading the wheel as a sticker.
    hole = np.clip(alpha / 0.5, 0, 1)
    depth = depth * hole + 0.03 * (1.0 - hole)
    depth = np.clip(depth, 0.03, 0.97)

    # Two depths out of one surface. The fine one keeps every spoke edge
    # and tread block and is what the normal is differentiated from, so
    # the lighting stays sharp. The coarse one is what actually moves
    # vertices: displacing on the fine detail crumples the mesh into a
    # blob once a camera views it from any angle.
    fine = np.asarray(Image.fromarray((depth * 255).astype(np.uint8), "L")
                      .filter(ImageFilter.GaussianBlur(0.9)),
                      dtype=np.float32) / 255.0
    coarse = np.asarray(Image.fromarray((depth * 255).astype(np.uint8), "L")
                        .filter(ImageFilter.GaussianBlur(size / 30.0)),
                        dtype=np.float32) / 255.0
    # the silhouette must stay crisp or the wheel's rim melts outward
    coarse = np.where(alpha < 0.5, np.minimum(coarse, 0.30), coarse)
    depth = coarse

    # normal from the FINE depth, in the same 128-is-flat encoding
    gy, gx = np.gradient(fine)
    scale = 46.0
    nx, ny = -gx * scale, gy * scale
    nz = np.ones_like(nx)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx, ny = nx / ln, ny / ln

    out = np.zeros((size, size, 3), dtype=np.uint8)
    out[..., 0] = np.clip(nx * 127.5 + 127.5, 0, 255).astype(np.uint8)
    out[..., 1] = np.clip(ny * 127.5 + 127.5, 0, 255).astype(np.uint8)
    out[..., 2] = (depth * 255).astype(np.uint8)
    Image.fromarray(out, "RGB").save(dst, "WEBP", quality=88, method=5)
    return True

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    os.makedirs(os.path.dirname(dst) or ".", exist_ok=True)
    sys.exit(0 if bake(src, dst) else 1)
