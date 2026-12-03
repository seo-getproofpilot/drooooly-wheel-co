#!/usr/bin/env node
'use strict';
/* ============================================================
   DROOOLY — every page renderer, on every brand, headless

   WHY THIS EXISTS. tire.html shipped completely blank. renderTirePage in
   catalog.js carried a "More from this brand" series nav that had been
   copy-pasted out of renderBrandPage and still referenced ITS locals,
   `avail` and `wantSeries`. In renderTirePage those are undefined, so the
   function threw ReferenceError before it wrote anything, and all SEVEN
   tire brand pages rendered as a bare header and footer. Nothing caught it:
   node --check passes (the syntax is fine), the data tests pass (the data
   is fine), and the page is only reachable from a card on tires.html.

   A second bug rode along in the same function: every tread's card linked to
   wheel.html?brand=<tire slug>, which looks the slug up in BRANDS, misses,
   and shows "we couldn't find that wheel" — all 23 treads.

   So: load the real catalog.js against a DOM small enough to be honest
   about what it is, mount every render hook for every brand, and require
   that each one writes something and throws nothing. This is a SMOKE test.
   It does not check layout — it checks that the renderer runs at all, which
   is the thing that was broken.

   Usage:  node tools/test-pages.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, got, want) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; return; }
  fail++;
  console.log('  FAIL ' + name + '\n       got  ' + g + '\n       want ' + w);
}
function section(n) { console.log('\n' + n); }

/* ---- a DOM just big enough to run a renderer ------------------------------
   Deliberately thin. Anything a renderer needs that is missing here shows up
   as a loud failure, which is the point: a renderer that reaches for more of
   the document than this should say so. */
function makeEl(tag) {
  const el = {
    tagName: String(tag || 'div').toUpperCase(),
    innerHTML: '', textContent: '', className: '', id: '',
    style: {}, children: [], attrs: {},
    classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c) { this.children.push(c); return c; },
    removeChild(c) { this.children = this.children.filter(x => x !== c); },
    addEventListener() {}, removeEventListener() {},
    querySelector(sel) {
      const m = /^#([\w-]+)$/.exec(String(sel || ''));
      if (!m) return null;
      if (String(this.innerHTML).indexOf('id="' + m[1] + '"') < 0) return null;
      return (this._stubs[m[1]] = this._stubs[m[1]] || makeEl('div'));
    },
    querySelectorAll() { return []; },
    closest() { return null; }, focus() {}, click() {},
    /* Resolve "#id" against the markup this element was just given, the way a
       browser would. wheel.js paints its HTML and then reaches for
       root.querySelector("#wFin") to attach the finish buttons; without this
       the shim hands it null and reports a crash that cannot happen. */
    _stubs: {},
    getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 }; },
    scrollIntoView() {}
  };
  return el;
}

/* Every id= a page declares. Handing the renderer exactly these means a
   renderer that reaches for an element its own page does not carry fails
   here rather than in front of a customer — catalog.js writes straight to
   .innerHTML on shopTitle, shopSub and shopCrumbNow with no null guard, so
   losing one of those ids from shop.html would blank the page the way
   `avail` blanked tire.html. */
function idsOf(page) {
  const h = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const out = [];
  (h.match(/\sid="[^"]+"/g) || []).forEach(m => out.push(m.replace(/\sid="|"/g, '')));
  return out;
}

function run(pageHooks, search, scripts) {
  const hooks = {};
  pageHooks.forEach(id => { hooks[id] = makeEl('main'); hooks[id].id = id; });
  const listeners = [];
  const doc = {
    title: '',
    body: makeEl('body'),
    documentElement: makeEl('html'),
    getElementById: function (id) {
      if (hooks[id]) return hooks[id];
      /* An id the renderer wrote into a hook's innerHTML a moment ago. In a
         browser that element exists; without this the shim invents failures
         in renderShop, which injects its filter panel and then looks up
         clearF and shopSort by id. */
      const written = Object.keys(hooks).some(function (k) {
        return String(hooks[k].innerHTML).indexOf('id="' + id + '"') > -1;
      });
      if (!written) return null;
      hooks[id] = makeEl('div');
      hooks[id].id = id;
      return hooks[id];
    },
    createElement: makeEl,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: (ev, fn) => { if (ev === 'DOMContentLoaded') listeners.push(fn); },
    removeEventListener() {}
  };
  const win = {
    location: { search: search || '', hash: '', href: 'http://localhost/' + (search || '') },
    URLSearchParams: global.URLSearchParams,
    addEventListener() {}, removeEventListener() {},
    scrollTo() {}, pageYOffset: 0,
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    requestAnimationFrame: fn => fn(),
    IntersectionObserver: function () { this.observe = function () {}; this.disconnect = function () {}; },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    console: console
  };
  const ctx = {
    window: win, document: doc, location: win.location,
    URLSearchParams: global.URLSearchParams, console: console,
    IntersectionObserver: win.IntersectionObserver,
    requestAnimationFrame: win.requestAnimationFrame,
    setTimeout: setTimeout, clearTimeout: clearTimeout, Image: function () {}
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  /* The data files and the renderer, in the order the pages load them. */
  (scripts || ['brands.js', 'tires.js', 'builds-data.js', 'fitment-data.js', 'finishes.js',
   'wheel-faces.js', 'wheel-specs.js', 'fitment.js', 'catalog.js'])
    .forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  let err = null;
  try { listeners.forEach(fn => fn()); } catch (e) { err = e; }
  return { hooks: hooks, err: err, title: doc.title, win: win };
}

/* ---- the catalogue, for the slugs to sweep ---- */
const dctx = { window: {} };
vm.createContext(dctx);
['brands.js', 'tires.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), dctx));
const BRANDS = dctx.window.BRANDS, TIRES = dctx.window.TIRES;

section('the renderer runs at all');
{
  const probe = run(idsOf('index.html'), '');
  ok('catalog.js loads and mounts', probe.err ? String(probe.err.message) : null, null);
  if (probe.err) console.log('       ' + probe.err.stack.split('\n').slice(0, 3).join('\n       '));
  ok('the brand grid writes something', probe.hooks.brandGrid.innerHTML.length > 50, true);
}

section('every tire brand page renders — tire.html was blank for all 7');
{
  /* Only the brands actually shown. catalog.js filters the lineup with
     TIRE_LIVE while showAllTireBrands is false; the rest are still in
     tires.js and render nothing, so asserting their sizes appear would fail
     on a page that is correctly empty. Kept in sync with TIRE_LIVE.

     Chris, 2026-12-02: Nitto, Toyo, Mickey Thompson and AMP came off — we
     hold no account with any of them and a logo on the tyre wall claims a
     line we can source. Fury, Venom Power, Falken and BFGoodrich stay. */
  const TIRE_LIVE = ['fury', 'venom-power', 'falken', 'bfgoodrich'];
  const LIVE = TIRES.filter(b => TIRE_LIVE.indexOf(b.slug) >= 0);
  ok('the live tyre lineup is the four we are pursuing',
    LIVE.map(b => b.slug).sort(), ['bfgoodrich', 'falken', 'fury', 'venom-power']);
  /* A tyre brand we show must have a mark to show — AMP had none, which is
     part of why it came off. */
  ok('and every live brand has a logo on disk',
    LIVE.filter(b => !b.logo || !fs.existsSync(path.join(ROOT, b.logo)))
      .map(b => b.slug), []);
  /* Read the real array rather than matching a hardcoded spelling of it, so
     changing the lineup means editing TIRE_LIVE and this list, not a regex. */
  const catSrc = fs.readFileSync(path.join(ROOT, 'catalog.js'), 'utf8');
  const m = catSrc.match(/TIRE_LIVE\s*=\s*\[([^\]]*)\]/);
  const inCatalog = m
    ? m[1].split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean).sort()
    : ['TIRE_LIVE not found in catalog.js'];
  ok('and catalog.js agrees with this list', inCatalog, TIRE_LIVE.slice().sort());

  const broke = [], empty = [], badLink = [];
  LIVE.forEach(b => {
    const r = run(idsOf('tire.html'), '?brand=' + b.slug);
    if (r.err) { broke.push(b.slug + ': ' + r.err.message); return; }
    const html = r.hooks.tirePage.innerHTML;
    if (html.length < 200) { empty.push(b.slug + ' (' + html.length + ' chars)'); return; }
    /* a tread has no page of its own, so its card must not point at one */
    if (/wheel\.html\?brand=/.test(html)) badLink.push(b.slug);
    /* and every size it lists must be on the card */
    b.models.forEach(m => (m.sizes || []).forEach(sz => {
      if (html.indexOf(sz) < 0) badLink.push(b.slug + '/' + m.model + ' omits ' + sz);
    }));
  });
  ok('no tire brand page throws', broke, []);
  ok('no tire brand page renders empty', empty, []);
  ok('no tread links to a wheel page, and every size is printed', badLink, []);
}

section('every wheel brand page renders');
{
  const broke = [], empty = [];
  BRANDS.forEach(b => {
    const r = run(idsOf('brand.html'), '?brand=' + b.slug);
    if (r.err) { broke.push(b.slug + ': ' + r.err.message); return; }
    if (r.hooks.brandPage.innerHTML.length < 200) empty.push(b.slug);
  });
  ok('no wheel brand page throws', broke, []);
  ok('no wheel brand page renders empty', empty, []);
}

section('the shop, the grids and an unknown slug');
{
  [['shopGrid', 'shop.html'], ['shopTitle', 'shop.html'], ['brandGrid', 'index.html'],
   ['tireBrandGrid', 'tires.html'], ['wheelsBrands', 'index.html']].forEach(pair => {
    const r = run(idsOf(pair[1]), '');
    const el = r.hooks[pair[0]];
    /* "All wheels" is a legitimate ten-character heading, so the bar is
       "wrote something", not "wrote a lot". */
    ok(pair[0] + ' renders (' + pair[1] + ')',
       r.err ? r.err.message : !el ? 'no #' + pair[0] + ' on ' + pair[1] : el.innerHTML.length > 3, true);
  });

  /* EVERY render hook catalog.js dispatches on must exist on some page, or
     the renderer behind it is dead code. renderFeatured was mounted on
     "featuredGrid" and no page has ever declared that id — the homepage
     lineup is hand-written markup, so the function never ran. */
  const dispatch = fs.readFileSync(path.join(ROOT, 'catalog.js'), 'utf8');
  const dispatched = [];
  const re = /var \w+ = document\.getElementById\("(\w+)"\);/g;
  let hit;
  while ((hit = re.exec(dispatch))) dispatched.push(hit[1]);
  const everyId = new Set();
  fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).forEach(f => idsOf(f).forEach(i => everyId.add(i)));
  /* ids the renderer writes itself are not page hooks */
  dispatch.replace(/id="(\w+)"/g, function (_, i) { everyId.add(i); return _; });
  ok('every render hook exists on some page', dispatched.filter(d => !everyId.has(d)), []);
  /* a bad slug must say so, not throw and not render blank */
  [['tirePage', 'tire.html'], ['brandPage', 'brand.html']].forEach(pair => {
    const r = run(idsOf(pair[1]), '?brand=not-a-real-brand');
    ok(pair[0] + ' handles an unknown brand',
       r.err ? r.err.message : r.hooks[pair[0]].innerHTML.length > 50, true);
  });
}

section('the page title never says the noun twice');
{
  const doubled = [];
  BRANDS.forEach(b => {
    const r = run(idsOf('brand.html'), '?brand=' + b.slug);
    if (!r.err && /\b(Wheels?)\s+Wheels\b/i.test(r.title)) doubled.push(b.slug + ': ' + r.title);
  });
  TIRES.forEach(b => {
    const r = run(idsOf('tire.html'), '?brand=' + b.slug);
    if (!r.err && /\b(Tires?)\s+Tires\b/i.test(r.title)) doubled.push(b.slug + ': ' + r.title);
  });
  ok('"TIS Wheels Wheels" and "Toyo Tires Tires" stay fixed', doubled, []);
}

section('every wheel photograph belongs to the wheel it is on');
{
  /* A model's art must live under ITS OWN brand folder. Three models were
     pointed at generic stand-ins with nothing tying the art to the model —
     jtx/Major at assets/wheel-face-1.png, american-force/Independence SS at
     a screenshot still carrying a grey backdrop and a "NEW" badge, and
     hostile/H401 Sprocket at a stock Hostile wheel. Each was a real wheel by
     that brand and none was necessarily THE wheel named on the card.
     tools/fix-wheel-art.js replaced all three from the model's own product
     page and records the page in `imgSource`. */
  const stray = [], gone = [], shared = {};
  BRANDS.forEach(b => (b.models || []).forEach(m => {
    if (!m.img) return;
    if (m.img.indexOf('assets/wheels/' + b.slug + '/') !== 0) {
      stray.push(b.slug + '/' + m.model + ' -> ' + m.img);
    }
    if (!fs.existsSync(path.join(ROOT, m.img))) gone.push(b.slug + '/' + m.model + ' -> ' + m.img);
    (shared[m.img] = shared[m.img] || []).push(b.slug + '/' + m.model);
  }));
  ok('every photograph sits in its own brand folder', stray, []);
  ok('every photograph is on disk', gone, []);
  ok('no photograph is reused by two models',
     Object.keys(shared).filter(k => shared[k].length > 1).map(k => k + ': ' + shared[k].join(', ')), []);
}

section('the pre-launch flags are wired, and prices really are off');
{
  /* The quote-first pass of 2026-10-11. Three ways this silently breaks:
     a new page forgets to load site-flags.js and ships prices; someone
     flips a flag back without meaning to; or a render path gets added that
     does not check DF(). The first is the likely one, so it is checked per
     page rather than in aggregate. PARKED.md says what each flag holds. */
  const flagsSrc = fs.readFileSync(path.join(ROOT, 'site-flags.js'), 'utf8');

  /* every flag ships false — this is what "quote-first" means in one place */
  const declared = {};
  (flagsSrc.match(/^\s{2}(show\w+):\s*(true|false)/gm) || []).forEach(l => {
    const m = /(show\w+):\s*(true|false)/.exec(l);
    declared[m[1]] = m[2] === 'true';
  });
  ok('site-flags.js declares some flags', Object.keys(declared).length >= 6, true);

  /* Pin the EXACT configuration rather than "all off". showUnsignedBrandLogos
     was turned on deliberately on 2026-10-12 -- the footer disclaimer and
     terms.html are what make showing a manufacturer's mark defensible. Naming
     the expected value of every flag means an accidental flip of any one of
     them fails here, which "all off" stopped being able to catch. */
  /* DEMO MODE as of 2026-11-09, Chris's call: the site is being shown to
     someone as a demonstration of the whole thing, so every flag is on.

     This test still earns its place — it catches a flag moving without anyone
     meaning it to. What it can no longer do is tell you the site is safe to
     launch, so the four below that are INVENTED are asserted separately and
     named, rather than hidden inside a list of eleven trues. */
  const EXPECTED = {
    showPrices: true, showFinancingClaims: true, showTrustStats: true,
    showMountBalance: true, showUnsignedBrandLogos: true, showNewsletter: true,
    showInstagram: false, showFinancing: true, showBuildGallery: true,
    showAllTireBrands: false, showGalleryCaptions: true
  };
  ok('every flag is at its intended launch value',
    Object.keys(EXPECTED).filter(k => declared[k] !== EXPECTED[k])
      .map(k => k + ' is ' + declared[k] + ', expected ' + EXPECTED[k]), []);

  /* The ones that are demonstration placeholders, not facts. A shop that has
     not opened has not fitted 1,200 trucks; we have no lender, no Instagram
     account of our own, and the gallery captions were invented before
     tools/build-gallery.js started reading them off the brand records.
     This does not fail while the site is a demo — it prints the list so the
     answer to "what has to come off before launch" is never a memory. */
  const INVENTED = ['showTrustStats', 'showFinancingClaims'];
  const liveInvented = INVENTED.filter(k => declared[k]);
  if (liveInvented.length) {
    console.log('  NOTE demo-only claims currently visible: ' + liveInvented.join(', '));
    console.log('       turn these off in site-flags.js before launch day.');
  }
  ok('no flag exists that this test does not know about',
    Object.keys(declared).filter(k => !(k in EXPECTED)), []);

  /* site-flags.js must load FIRST, before any renderer reads it */
  const CUSTOMER = ['index.html', 'shop.html', 'brand.html', 'wheel.html', 'build.html',
                    'builds.html', 'tires.html', 'tire.html', 'jtx.html',
                    'financing.html', 'terms.html'];
  const missing = [], notFirst = [];
  CUSTOMER.forEach(f => {
    const h = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (h.indexOf('site-flags.js') < 0) { missing.push(f); return; }
    const first = (/<script src="([^"]+)"/.exec(h) || [])[1] || '';
    if (first.indexOf('site-flags.js') !== 0) notFirst.push(f + ' loads ' + first + ' first');
  });
  ok('every customer page loads site-flags.js', missing, []);
  ok('and loads it before anything else', notFirst, []);

  /* the renderers that print money must each consult the flag */
  [['catalog.js', 4], ['wheel.js', 1], ['jtx.js', 3], ['builder.js', 6], ['cart.js', 4]]
    .forEach(([f, least]) => {
      const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
      const n = (src.match(/DF\("show/g) || []).length;
      ok(f + ' gates its price output (' + n + ' checks)', n >= least, true);
    });

  /* and nothing fakes a form success any more */
  const sj = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
  ok('script.js shows success only after a real response',
    /r\.ok/.test(sj) && !/ok\.hidden = false;\s*\n\s*form\.querySelector\('button\[type=submit\]'\)\.textContent = 'Sent/.test(sj), true);
  ok('there is a single form endpoint config',
    fs.existsSync(path.join(ROOT, 'form-config.js')), true);

  /* Price Designs is the only authorized line */
  const auth = BRANDS.filter(b => b.authorized === true).map(b => b.slug);
  ok('exactly one authorized brand', auth, ['price-designs']);
  ok('every brand states it either way',
    BRANDS.filter(b => typeof b.authorized !== 'boolean').map(b => b.slug), []);
}

section('brand marks, and the five that cannot be blacked');
{
  /* Measured on 2026-10-12 by rendering each logo at card size with
     filter:brightness(0) and reading its ink coverage off a canvas. Five come
     out as solid slabs — american-force.svg, fenix.jpg and fittipaldi.png
     have no alpha channel at all, raceline.png survives as a bar, tis.webp is
     a filled block beside the word. Those brands show their NAME instead, so
     a customer never sees a black smear over the model name. */
  const cat = fs.readFileSync(path.join(ROOT, 'catalog.js'), 'utf8');
  const m = /LOGO_BLOBS = \[([^\]]*)\]/.exec(cat);
  ok('catalog.js declares the blob list', !!m, true);
  const blobs = m ? m[1].split(',').map(x => x.trim().replace(/"/g, '')).filter(Boolean) : [];
  ok('and it is the five that were measured', blobs.sort(),
    ['american-force', 'fenix', 'fittipaldi', 'raceline', 'tis']);

  /* each one is a real brand, or the list is stale */
  ok('every blob slug is a brand we carry',
    blobs.filter(sl => !BRANDS.some(b => b.slug === sl)), []);

  /* the two surfaces need opposite filters; one blanket rule blacked out the
     hero marquee once already */
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  ok('the dark marquee inverts its marks',
    /\.mq-card__logo\{filter:brightness\(0\) invert\(1\)/.test(css), true);
  ok('white surfaces black theirs at full strength',
    /\.wheelmore__logo\{filter:brightness\(0\)!important;opacity:1\}/.test(css), true);

  /* the card is the link, so the whole card responds — not just the button */
  ok('the card has its own hover state', /\.prod:hover,\s*\n?\.prod:focus-within\{/.test(css), true);
}

section('every wheel photograph is its own, and filed under its own brand');
{
  /* Two ways a wheel ends up wearing the wrong picture: the same file gets
     reused across models, or a file lands in another brand's folder. Both are
     checkable without looking at the images. */
  const byImg = {}, wrongDir = [];
  BRANDS.forEach(b => (b.models || []).forEach(mo => {
    if (!mo.img) return;
    (byImg[mo.img] = byImg[mo.img] || []).push(b.slug + '/' + mo.model);
    const dir = mo.img.split('/').slice(-2)[0];
    if (dir !== b.slug) wrongDir.push(b.slug + '/' + mo.model + ' -> ' + mo.img);
  }));
  ok('no photograph is shared between two models',
    Object.keys(byImg).filter(k => byImg[k].length > 1)
      .map(k => k + ' on ' + byImg[k].join(' + ')), []);
  ok('every photograph sits in its own brand folder', wrongDir, []);

  /* and the filename should relate to the model, or it is somebody else's wheel */
  const norm = x => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
  const ALLOW = ['pd-truck-17x9-card', 'pd-x3-card'];   // named by builder id
  const odd = [];
  BRANDS.forEach(b => (b.models || []).forEach(mo => {
    if (!mo.img) return;
    const file = mo.img.split('/').pop().replace(/\.[a-z]+$/, '');
    if (ALLOW.indexOf(file) >= 0) return;
    const nm = norm(mo.model), fn = norm(file);
    if (fn.indexOf(nm) >= 0 || nm.indexOf(fn) >= 0) return;
    const tok = String(mo.model).split(/[^A-Za-z0-9]+/).filter(t => t.length > 2).map(norm);
    if (tok.some(t => fn.indexOf(t) >= 0)) return;
    odd.push(b.slug + '/' + mo.model + ' -> ' + file);
  }));
  ok('every filename matches the model it is on', odd, []);
}

section('no page invents a price');
{
  /* Until v413 the shop grid priced every card with a formula over brand kind
     and smallest diameter, plus a hash for jitter. It never read the real
     figure, so all 144 models that had one were contradicted by their own
     wheel page — Fittipaldi FT100 at $1,400 on the grid against $225 on its
     page — and the 538 with no price at all still got a confident number.

     Two things have to stay true: the catalogue may only publish a price the
     BRAND is cleared for and the MODEL actually carries, and wherever the
     grid and the wheel page both show one, they must agree. */
  const src = fs.readFileSync(path.join(ROOT, 'catalog.js'), 'utf8');
  ok('the price formula is gone', /function\s+priceEach/.test(src), false);
  ok('...and so is the invented star rating', /function\s+rating/.test(src), false);
  ok('...and the hash that made both look unplanned', /function\s+hash/.test(src), false);

  /* Drive the real renderer over every model and compare what the two
     surfaces would print. */
  const mismatches = [], invented = [];
  BRANDS.forEach(b => (b.models || []).forEach(m => {
    const publishable = b.pricing === 'from' && typeof m.priceFrom === 'number' && m.priceFrom > 0;
    if (!publishable && typeof m.priceFrom === 'number' && b.pricing === 'from') {
      invented.push(b.slug + '/' + m.model);
    }
    /* a model the brand is not cleared to price must carry no figure a page
       could print as its own */
    if (b.pricing !== 'from' && typeof m.priceFrom === 'number') {
      mismatches.push(b.slug + '/' + m.model + ': brand is quote-only but carries priceFrom ' + m.priceFrom);
    }
  }));
  ok('no quote-only brand carries a publishable price', mismatches, []);

  const r = run(idsOf('shop.html'), '?brand=fittipaldi', null);
  const html = r.err ? '' : r.hooks.shopGrid.innerHTML;
  ok('the shop grid renders', html.length > 100, true);
  /* every figure the grid prints must be one the catalogue holds */
  const shown = [...new Set((html.match(/From \$([0-9,]+)/g) || [])
    .map(x => +x.replace(/[^0-9]/g, '')))];
  const real = new Set((BRANDS.filter(b => b.slug === 'fittipaldi')[0].models || [])
    .map(m => m.priceFrom).filter(n => typeof n === 'number'));
  ok('every price on the grid is a price the catalogue holds',
     shown.filter(n => !real.has(n)), []);
}

section('the wheel page does not claim how a wheel was made');
{
  /* Two over-claims that were on every wheel page in the catalogue.

     1. "Forged to order ... before anything is cut" was hardcoded, and ten of
        our twenty-two brands are not forged — TIS, Vision, Arkon, Cali,
        Hardrock, Hardcore, XF, Method, Raceline and Black Rhino are cast or
        flow-formed. Black Rhino's Taleo is one of their "hard alloys", a cast
        wheel, and the page said it was forged and machined to order.

     2. finishes.js is generated from JTX's own renders and says so with
        `brandSlug: "jtx"`, but wheel.js read its `orderable` list for EVERY
        brand — so a Black Rhino Taleo was advertised as "also built in
        Polished, Brushed, Black, Black Milled, Chrome and Custom", which is
        JTX's list, not Black Rhino's. */
  const WHEEL_SCRIPTS = ['brands.js', 'fitment-data.js', 'fitment.js',
    'wheel-specs.js', 'finishes.js', 'builds-data.js', 'wheel-faces.js', 'wheel.js'];
  const ids = idsOf('wheel.html');
  const forgedClaim = [], finishLeak = [];

  const fctx = { window: {} };
  vm.createContext(fctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'finishes.js'), 'utf8'), fctx);
  const JTX_ORDERABLE = ((fctx.window.WHEEL_FINISHES || {}).orderable || []).map(x => x.toLowerCase());

  BRANDS.forEach(b => {
    const m = (b.models || [])[0];
    if (!m) return;
    const r = run(ids, '?brand=' + b.slug + '&model=' + encodeURIComponent(m.model), WHEEL_SCRIPTS);
    if (r.err) { forgedClaim.push(b.slug + ' threw: ' + r.err.message); return; }
    const html = r.hooks.wheelPage.innerHTML;
    if (!html) return;
    if (b.kind !== 'Forged' && /Forged to order/.test(html)) {
      forgedClaim.push(b.slug + ' (' + b.kind + ') says "Forged to order"');
    }
    /* Read the finishes the PAGE offers out of its own sentence and compare
       whole names. Matching substrings instead flagged "black" inside
       "Gloss Black" on fifteen brands, which is the page being right. */
    if (b.slug !== 'jtx') {
      const own = (m.finishes || []).map(x => x.toLowerCase().trim());
      const sentence = (/also built in ([^.]*)\./i.exec(html) || [])[1] || '';
      sentence.split(/,| and /).map(x => x.replace(/<[^>]*>/g, '').toLowerCase().trim())
        .filter(Boolean)
        .forEach(f => {
          if (own.indexOf(f) < 0) {
            finishLeak.push(b.slug + '/' + m.model + ' offers "' + f +
              '", which it does not list [' + (m.finishes || []).join(', ') + ']');
          }
        });
    }
  });
  ok('no cast or flow-formed brand is described as forged', forgedClaim, []);
  ok("no brand inherits JTX's finish list", finishLeak, []);
}

section('the hero headline counts what the catalogue actually holds');
{
  /* It read "22 Forged Brands · 780+ Models". Both halves were wrong: 10 of
     the 22 brands are cast or flow-formed, which is an odd thing to get wrong
     in front of a rep from one of them, and 780+ became false the moment 93
     discontinued wheels came off. catalog.js now renders this line from
     brands.js; the markup carries the same figures for the moment before JS
     runs, and this test is what keeps the two honest. */
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const line = (/class="cine__util[^"]*"[^>]*>([^<]*)</.exec(html) || [])[1] || '';
  const models = BRANDS.reduce((a, b) => a + b.models.length, 0);
  const forged = BRANDS.filter(b => b.kind === 'Forged').length;

  ok('the brand count is the real one', /\b22 wheel brands\b/.test(line), true);
  ok('the model count is the real one',
    new RegExp('\\b' + models + ' models\\b').test(line), true);
  ok('it does not call every brand forged',
    forged === BRANDS.length || !/forged/i.test(line), true);

  /* and each configuration it names is one some wheel is actually built in */
  const have = {};
  BRANDS.forEach(b => (b.models || []).forEach(m =>
    (m.configs || []).forEach(c => { have[c] = true; })));
  const claimed = [];
  if (/\bsingle\b/i.test(line) && !have.single) claimed.push('single');
  if (/\bdually\b/i.test(line) && !have.dually) claimed.push('dually');
  if (/super single/i.test(line) && !have['super single']) claimed.push('super single');
  if (/side-by-side|utv/i.test(line) && !have.utv) claimed.push('side-by-side');
  ok('every configuration the hero names exists in the catalogue', claimed, []);
}

section('the hand-written homepage lineup agrees with the catalogue');
{
  /* The eight cards under "Wheels that hit different" are literal markup, not
     rendered from brands.js — renderFeatured was wired to a "featuredGrid"
     id that no page has ever declared, so it never ran. Hand-written claims
     drift, and these had: six of the seven wheel cards stated a diameter
     range, a configuration or a finish the catalogue contradicts. Ace was
     sold as 22-30 when it starts at 20; Master as Machined, a finish KG1 do
     not list for it; Allora as Gloss Black 22-30 when Amani publish Brushed
     Silver 22-26.

     Each card carries the model's own link, so the link is the source of
     truth for which wheel the card is about. */
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const bySlug = {};
  BRANDS.forEach(b => { bySlug[b.slug] = b; });
  const cards = [];
  const re = /<article class="show2-card[^]*?<\/article>/g;
  (html.match(/<article class="show2-card[\s\S]*?<\/article>/g) || []).forEach(block => {
    const link = /href="wheel\.html\?brand=([^&"]+)&(?:amp;)?model=([^"]+)"/.exec(block);
    const meta = /class="show2-meta">([^<]*)</.exec(block);
    const name = /class="show2-name">([^<]*)</.exec(block);
    if (!link || !meta) return;
    cards.push({
      slug: decodeURIComponent(link[1]),
      model: decodeURIComponent(link[2].replace(/&amp;/g, '&')),
      meta: meta[1].replace(/&amp;/g, '&'),
      name: name ? name[1] : '',
      img: (/<img class="show2-img" src="([^"]+)"/.exec(block) || [])[1] || ''
    });
  });
  ok('every wheel card was found', cards.length > 0, true);

  const wrongModel = [], wrongRange = [], wrongFinish = [], wrongConfig = [];
  cards.forEach(c => {
    const b = bySlug[c.slug];
    const m = b && (b.models || []).filter(x => x.model === c.model)[0];
    if (!m) { wrongModel.push(c.slug + '/' + c.model); return; }

    /* the diameter range the card prints must be the model's real one */
    const dia = [...new Set((m.sizes || []).map(s => +String(s).split('x')[0]))].sort((a, z) => a - z);
    const shown = (c.meta.match(/(\d+)\u2033\u2013(\d+)\u2033/) || []);
    if (shown.length) {
      if (+shown[1] !== dia[0] || +shown[2] !== dia[dia.length - 1]) {
        wrongRange.push(c.name + ': card ' + shown[1] + '-' + shown[2] +
          ', catalogue ' + dia[0] + '-' + dia[dia.length - 1]);
      }
    }

    /* the finish it names must be one the brand actually offers */
    const parts = c.meta.split(' \u00b7 ').map(x => x.trim());
    const fin = (m.finishes || []).map(f => f.toLowerCase());
    parts.forEach(pt => {
      const low = pt.toLowerCase();
      if (/\u2033/.test(pt)) return;                       // the size range
      if (/^(single|dually|super single|concave|utv)/i.test(low.replace(/ & /g, ' '))) return;
      if (fin.length && fin.indexOf(low) < 0 && /black|polish|brush|machin|chrome|bronze|silver|gray|grey|gold/.test(low)) {
        wrongFinish.push(c.name + ': card "' + pt + '", catalogue [' + (m.finishes || []).join(', ') + ']');
      }
    });

    /* and a configuration it claims must be one the model is built in */
    parts.forEach(pt => {
      pt.split(' & ').forEach(w => {
        const k = w.trim().toLowerCase();
        if (['single', 'dually', 'super single', 'utv'].indexOf(k) > -1 &&
            (m.configs || []).indexOf(k) < 0) {
          wrongConfig.push(c.name + ': card says "' + k + '", catalogue [' + (m.configs || []).join(', ') + ']');
        }
      });
    });
  });
  ok('every card links to a model that exists', wrongModel, []);

  /* THE CARD AND THE WHEEL PAGE MUST SHOW THE SAME WHEEL. Chris: "you click
     on them, and the first image looks different than the wheels after you
     click on it. It pulls up a totally different wheel."

     The cards carried hand-placed photographs at
     assets/wheels/<brand>-<model>.png while the wheel page used the
     catalogue's at assets/wheels/<brand>/<model>.png, and five of the seven
     were two different files — the Allora card was a black dually pair and
     its page a polished single. */
  const wrongImg = [];
  cards.forEach(c => {
    const b = bySlug[c.slug];
    const m = b && (b.models || []).filter(x => x.model === c.model)[0];
    if (!m) return;
    if (c.img && m.img && c.img !== m.img) {
      wrongImg.push(c.name + ': card shows ' + c.img + ', wheel page shows ' + m.img);
    }
  });
  ok('every card shows the same photograph as its wheel page', wrongImg, []);
  ok('every card states the catalogue diameter range', wrongRange, []);
  ok('every card names a finish the brand offers', wrongFinish, []);
  ok('every card names a configuration the model is built in', wrongConfig, []);
}

section('the hand-written homepage prices are the catalogue’s, not a copywriter’s');
{
  /* WHY. Turning showPrices on in 2026-10-21 revealed that seven of the eight
     showcase cards printed "As low as $312/mo" — a MONTHLY FINANCING payment,
     on a site with no lender, gated behind showPrices instead of
     showFinancingClaims (LAUNCH-CHECKLIST 2.7). Worse, seven of those eight
     models hold no price in the catalogue at all, and the "404" card was
     reusing the Ace's $312 verbatim.

     The existing "no page invents a price" section could not catch it: it
     drives catalog.js over the data and never reads the hand-written HTML.
     This does read it, because index.html is the one place a figure can be
     typed by hand rather than rendered from brands.js. */
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const cards = html.match(/<article class="show2-card[\s\S]*?<\/article>/g) || [];
  ok('the showcase lineup is still there', cards.length > 0, true);

  const bySlug = {};
  BRANDS.forEach(b => { bySlug[b.slug] = b; });

  /* Every figure a showcase card prints, and where it has to come from. */
  const financing = [], unbacked = [];
  cards.forEach(c => {
    const name = (c.match(/show2-name">(.*?)</) || [])[1] || '?';
    const blocks = c.match(/<div class="show2-mo[\s\S]*?<\/div>/g) || [];
    blocks.forEach(blk => {
      /* A per-month figure is a financing claim wherever it appears. */
      if (/\/mo|as low as/i.test(blk)) financing.push(name);

      const figs = blk.match(/\$[\d,]+/g) || [];
      if (!figs.length) return;                       // "Get a quote" — fine
      const href = (c.match(/href="([^"]+)"/) || [])[1] || '';
      const bm = href.match(/brand=([^&]+)&amp;model=(.+)$/);
      figs.forEach(f => {
        const n = Number(f.replace(/[$,]/g, ''));
        if (!bm) {
          /* The builder card: its figure must be a real builder base price. */
          const bsrc = fs.readFileSync(path.join(ROOT, 'builders-data.js'), 'utf8');
          const bsand = { window: {} };
          bsand.window.window = bsand.window;
          vm.runInNewContext(bsrc, bsand);
          const B = bsand.window ? bsand.window.BUILDERS : bsand.BUILDERS;
          const bases = Object.keys(B || {}).map(k => B[k].basePrice);
          if (bases.indexOf(n) < 0) unbacked.push(name + ' prints ' + f + ', no builder charges it');
          return;
        }
        const b = bySlug[bm[1]];
        const m = b && (b.models || []).filter(
          x => x.model === decodeURIComponent(bm[2]))[0];
        if (!m) { unbacked.push(name + ' prints ' + f + ' for a model not in the catalogue'); return; }
        if (n !== m.priceFrom && n !== m.priceSet) {
          unbacked.push(name + ' prints ' + f + ' but the catalogue holds from=' +
            m.priceFrom + ' set=' + m.priceSet);
        }
      });
    });
  });

  ok('no card quotes a monthly payment', financing, []);
  ok('every figure traces to the catalogue or a builder base', unbacked, []);
}

section('the showcase lineup is one row of wheels, not a row plus a photograph');
{
  /* WHY. The Price Designs card used to be the one PHOTOGRAPH in a row of
     eight floating wheel renders: it covered its stage edge to edge via
     .show2-card--photo and switched the stage glow off, so it read as a
     different KIND of tile rather than another wheel. An earlier cutout
     attempt was abandoned because the only transparent art then available was
     a frame lifted from a marketing GIF. His builder layers solved that — they
     are clean studio renders on transparency, which is what every other card
     on the row already is.

     Two things keep it consistent: nothing may reintroduce the photo variant,
     and every card's art must carry real transparency so it floats on the
     stage instead of sitting in a box of its own background. */
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const cards = html.match(/<article class="show2-card[\s\S]*?<\/article>/g) || [];
  ok('the lineup is present', cards.length > 0, true);
  ok('no card uses the edge-to-edge photo variant',
    /show2-card--photo|show2-stage--photo/.test(html), false);

  const opaque = [], missing = [];
  cards.forEach(c => {
    const name = (c.match(/show2-name">(.*?)</) || [])[1] || '?';
    const src = (c.match(/class="show2-img" src="([^"]+)"/) || [])[1];
    if (!src) { missing.push(name + ': no image'); return; }
    const file = path.join(ROOT, src.split('?')[0]);
    if (!fs.existsSync(file)) { missing.push(name + ': ' + src); return; }
    /* A PNG with no alpha channel would render as a solid rectangle on the
       stage — the exact thing the photo card used to do. */
    const buf = fs.readFileSync(file);
    const isPng = buf.slice(1, 4).toString() === 'PNG';
    if (!isPng) { opaque.push(name + ': ' + src + ' is not a PNG'); return; }
    /* IHDR colour type sits at byte 25: 3 = palette (alpha via tRNS),
       4 = grey+alpha, 6 = RGBA. 0 and 2 have no alpha at all. */
    const colourType = buf[25];
    const hasTrns = buf.includes(Buffer.from('tRNS'));
    if (![4, 6].includes(colourType) && !(colourType === 3 && hasTrns)) {
      opaque.push(name + ': ' + src + ' has no transparency (colour type ' + colourType + ')');
    }
  });
  ok('every card has its art on disk', missing, []);
  ok('every card floats on the stage rather than filling it', opaque, []);
}

section('the site claims no social account we do not have');
{
  /* Chris, 2026-12-02: "remove the Instagram handle from the site, as it's
     incorrect and we don't have one yet." The handle @drooolywheelco was on
     every page twice — the homepage's Instagram section, built around it and
     a follower count we never had, and the footer icon on all twelve pages.

     This guards the handle itself rather than the word "instagram", because
     the icon asset and the word are fine; naming an account we do not own is
     not. If an account is opened later, update the handle here with it. */
  const HANDLE = 'drooolywheelco';
  const offenders = [];
  fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort().forEach(f => {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    /* Facebook carries the same handle and the same problem — it answers 400
       — but Chris asked about Instagram, so only Instagram is asserted here.
       Widen this to the bare handle once he has decided on Facebook. */
    const hay = html.toLowerCase();
    if (hay.includes('instagram.com/' + HANDLE) || hay.includes('@' + HANDLE)) {
      offenders.push(f);
    }
  });
  ok('no page links an Instagram account we do not own', offenders, []);

  const flags = fs.readFileSync(path.join(ROOT, 'site-flags.js'), 'utf8');
  ok('and the flag that used to show it stays off',
    /showInstagram:\s*false/.test(flags), true);
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
