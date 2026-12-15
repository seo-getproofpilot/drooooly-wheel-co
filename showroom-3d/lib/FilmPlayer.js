/* ======================================================================
   FilmPlayer — a numbered picture sequence scrubbed by scroll.

   The whole trick of this page is that the film must be scrubbable almost
   at once and simply get smoother while you watch, never stalling and
   never flashing. Three rules make that true, and all three matter:

   1. Load coarse to fine. Every 16th frame, then 8th, 4th, 2nd, then all.
      After the first pass the film is already scrubbable end to end.
   2. Keep the downloads compressed and decode only a window around the
      playhead, off the main thread. Decoded frames are raw bitmaps; a
      whole 300-frame film decoded at once would be hundreds of megabytes.
   3. Always draw the nearest frame that IS ready. Never wait for the exact
      one. A film that stalls on the right frame reads far worse than one
      that shows a neighbour for 30ms.
   ====================================================================== */

const LADDER = [16, 8, 4, 2, 1];
const DOWNLOADS_AT_ONCE = 4;
const DECODES_AT_ONCE = 3;
const WINDOW = 20; // decoded frames kept around the playhead

export default class FilmPlayer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} opts
   *   sets: { full, tablet, phone, phoneTall } each { count, src(i) }
   *   onFirst: called once the first frame has been drawn
   */
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.sets = opts.sets;
    this.onFirst = opts.onFirst || null;
    this.touch = opts.touch ?? matchMedia("(hover: none)").matches;

    this.blobs = new Map();   // index -> Blob, compressed, cheap to keep
    this.bitmaps = new Map(); // index -> ImageBitmap, expensive, windowed
    this.loading = new Set();
    this.decoding = new Set();
    this.queue = [];
    this.activeLoads = 0;
    this.activeDecodes = 0;

    this.goal = 0;
    this.position = 0;
    this.direction = 1;
    this.near = true;     // within a screen of the viewport
    this.far = false;     // more than a screen away: give everything back
    this.drew = false;
    this.disposed = false;

    this.pickSet();
    this.resize();
  }

  /* Which set this screen gets. An upright phone gets its own tall crop,
     because a wide frame on a tall screen only ever shows its middle. */
  pickSet() {
    const w = window.innerWidth;
    const tall = window.innerHeight > window.innerWidth;
    let key = "full";
    if (w < 768) key = tall && this.sets.phoneTall ? "phoneTall" : "phone";
    else if (w < 1200 && this.sets.tablet) key = "tablet";
    const next = this.sets[key] || this.sets.full;
    if (this.set === next) return false;
    this.set = next;
    this.setKey = key;
    this.blobs.clear();
    this.bitmaps.forEach((b) => b.close && b.close());
    this.bitmaps.clear();
    this.loading.clear();
    this.queue = [];
    this.buildQueue();
    return true;
  }

  /* The coarse-to-fine ladder, in order, with no index asked for twice. */
  buildQueue() {
    const n = this.set.count;
    const seen = new Set();
    const q = [];
    LADDER.forEach((step) => {
      for (let i = 0; i < n; i += step) {
        if (!seen.has(i)) { seen.add(i); q.push({ i, step }); }
      }
    });
    if (!seen.has(n - 1)) q.push({ i: n - 1, step: 1 });
    this.queue = q;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.draw();
  }

  setNear(near, far) {
    this.near = near;
    this.far = far;
    if (far) this.release();
    else this.pump();
  }

  /* More than a screen away: hand the decoded frames back and stop asking
     for new ones. The compressed blobs stay — they are small, and throwing
     them away would mean downloading the film twice. */
  release() {
    this.bitmaps.forEach((b) => b.close && b.close());
    this.bitmaps.clear();
  }

  setProgress(p) {
    const next = Math.max(0, Math.min(1, p));
    if (next !== this.goal) this.direction = next > this.goal ? 1 : -1;
    this.goal = next;
    if (!this.touch) this.position = next; // the page itself already glides
    this.pump();
  }

  /* Called every frame by the host component. */
  tick() {
    if (this.disposed) return;
    if (this.touch) {
      const gap = this.goal - this.position;
      /* A finger can throw the film further than it is worth easing across;
         past a third of the film, cut straight there. */
      if (Math.abs(gap) > 1 / 3) this.position = this.goal;
      else this.position += gap * 0.13;
    }
    this.draw();
  }

  frameIndex() {
    return this.position * (this.set.count - 1);
  }

  pump() {
    if (this.disposed || this.far) return;
    this.plan();
    while (this.activeLoads < DOWNLOADS_AT_ONCE) {
      const job = this.nextLoad();
      if (!job) break;
      this.load(job);
    }
  }

  /* While the film is off screen, do not go finer than every 8th frame —
     bandwidth belongs to whatever the reader is actually looking at. */
  nextLoad() {
    const limit = this.near ? 1 : 8;
    for (let k = 0; k < this.queue.length; k++) {
      const job = this.queue[k];
      if (job.step < limit) continue;
      if (this.blobs.has(job.i) || this.loading.has(job.i)) {
        this.queue.splice(k, 1); k--; continue;
      }
      this.queue.splice(k, 1);
      return job;
    }
    return null;
  }

  async load(job) {
    this.activeLoads++;
    this.loading.add(job.i);
    try {
      const res = await fetch(this.set.src(job.i), { cache: "force-cache" });
      if (res.ok) this.blobs.set(job.i, await res.blob());
    } catch (e) {
      /* a dropped frame is not fatal: the player draws its neighbour */
    } finally {
      this.activeLoads--;
      this.loading.delete(job.i);
      if (!this.disposed) this.pump();
    }
  }

  /* Decide which frames deserve to be decoded right now. Frames ahead of
     the direction of travel count as nearer than frames behind, because
     those are the ones about to be asked for. */
  plan() {
    const here = this.frameIndex();
    const scored = [];
    this.blobs.forEach((_, i) => {
      let d = Math.abs(i - here);
      if ((i - here) * this.direction < 0) d *= 2.2;
      scored.push([d, i]);
    });
    scored.sort((a, b) => a[0] - b[0]);
    const want = new Set(scored.slice(0, WINDOW).map((s) => s[1]));

    this.bitmaps.forEach((bmp, i) => {
      if (!want.has(i)) { bmp.close && bmp.close(); this.bitmaps.delete(i); }
    });

    for (const [, i] of scored.slice(0, WINDOW)) {
      if (this.activeDecodes >= DECODES_AT_ONCE) break;
      if (this.bitmaps.has(i) || this.decoding.has(i)) continue;
      this.decode(i);
    }
  }

  async decode(i) {
    const blob = this.blobs.get(i);
    if (!blob) return;
    this.activeDecodes++;
    this.decoding.add(i);
    try {
      const bmp = await createImageBitmap(blob);
      if (this.disposed || this.far) { bmp.close && bmp.close(); }
      else { this.bitmaps.set(i, bmp); this.draw(); }
    } catch (e) {
      this.blobs.delete(i);
    } finally {
      this.activeDecodes--;
      this.decoding.delete(i);
    }
  }

  nearestReady() {
    const here = this.frameIndex();
    let best = null, bestD = Infinity;
    this.bitmaps.forEach((bmp, i) => {
      const d = Math.abs(i - here);
      if (d < bestD) { bestD = d; best = bmp; }
    });
    return best;
  }

  draw() {
    if (this.disposed) return;
    const bmp = this.nearestReady();
    if (!bmp) return;
    const { ctx, canvas } = this;
    const cw = canvas.width, ch = canvas.height;
    /* cover, like a background image */
    const s = Math.max(cw / bmp.width, ch / bmp.height);
    const w = bmp.width * s, h = bmp.height * s;
    ctx.drawImage(bmp, (cw - w) / 2, (ch - h) / 2, w, h);
    if (!this.drew) { this.drew = true; this.onFirst && this.onFirst(); }
  }

  dispose() {
    this.disposed = true;
    this.release();
    this.blobs.clear();
    this.queue = [];
  }
}
