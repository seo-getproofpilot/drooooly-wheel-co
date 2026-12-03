/* ============================================================
   DEMO MODE — every flag is ON as of 2026-11-09, Chris's call.

   WHY. The site is being shown to someone as a demonstration of what DROOOLY
   is, so it has to show the whole thing: every brand, the financing story,
   the build gallery, the full tyre line-up. Everything below was switched off
   before launch for a specific reason, and those reasons have not gone away —
   they are recorded per flag and in PARKED.md. This is a demo, not a launch.

   WHAT IS REAL AND WHAT IS NOT, because the difference matters if anyone
   asks:

     REAL      — prices (authorised-dealer listing figures), the 682-model
                 catalogue, every wheel photograph, the Price Designs
                 builders and their option trees and prices, fitment data.
     NOT OURS  — manufacturer logos and product renders for the 21 brands we
                 hold no dealer account with. Nominative use, covered by the
                 footer disclaimer and terms.html.
     INVENTED  — "4.9 · 1,200+ trucks fitted", the Instagram follower and post
                 counts, the financing figures ($0 down, terms, APR), and the
                 build-gallery captions. A shop that has not opened has not
                 fitted 1,200 trucks. These are demonstration placeholders.

   BEFORE LAUNCH, the invented four go back off — showTrustStats,
   showFinancingClaims and showGalleryCaptions — unless they
   have been made true by then. Each is one line here.
   ============================================================ */

/* site-flags.js — the one switchboard for everything we are hiding pre-launch.
 *
 * WHY THIS EXISTS. Most of what came off the site on 2026-10-11 is coming back:
 * prices once MAP terms are confirmed per brand, financing once a lender
 * approves us, the trust stats once they are real, mount and balance once we
 * actually offer it. None of it was deleted. It is tagged, gated, and recorded
 * in PARKED.md with the original wording.
 *
 * TURNING SOMETHING BACK ON IS ONE LINE HERE. If you ever find yourself
 * rebuilding a thing rather than flipping a flag, something has gone wrong and
 * PARKED.md is where the original lives.
 *
 * LOADS FIRST, on every page, before any other script — the renderers read
 * these at module scope and the static-markup sweep runs on DOMContentLoaded.
 */
window.DROOOLY_FLAGS = {
  /* Dollar figures anywhere a customer can see them.

     ON as of 2026-10-21, Chris's call. What this does and does not assume:
     the figures are NOT invented — they were read off authorised-dealer
     listings (LAUNCH-CHECKLIST 2.3), and the Price Designs numbers are his
     own published retail on the one line we are an authorised dealer for.
     What is still open is 2.2: MAP terms are not confirmed per brand, and a
     few brands forbid advertising a price at all. The exposure is therefore a
     takedown request from one of the other brands, not a false claim to a
     customer. Flip to false and every figure on the site becomes "Get a
     quote" again with no other change.

     531 of the 682 catalogue models hold no price at all; those keep saying
     "Priced on request" either way. */
  showPrices: true,

  /* "0% financing available", "$0 down", "terms up to 24 months", the lender
     logo row, and the APR fine print. Off until a lender actually approves us
     — displaying their marks without a merchant agreement is the problem, not
     the copy (LAUNCH-CHECKLIST 1.10, 2.7). */
  showFinancingClaims: true,

  /* "4.9 · 1,200+ trucks fitted" and the Instagram counts. A shop that has not
     opened has not fitted 1,200 trucks. Off until the numbers are real. */
  showTrustStats: true,

  /* We are launching drop-ship and unmounted. Off until we have a bay and
     actually mount wheels. */
  showMountBalance: true,

  /* Manufacturer logos for brands we hold no dealer account with. Price
     Designs is signed; everyone else shows as plain type until they are.

     ON as of 2026-10-12, Chris's call. The footer disclaimer and terms.html
     are what make this defensible: they say in writing that we are an
     independent retailer, that the marks belong to their owners, that they
     appear only to identify products we can source, and that we will take a
     listing down on request. That is nominative use, not a claim of
     endorsement. Flip it back to false and every mark becomes plain type
     again with no other change. */
  showUnsignedBrandLogos: true,

  /* No mailing list yet. Note there is currently NO newsletter markup on any
     page — script.js's `.news form` handler matches nothing and has done for
     a while. The flag is here so that whoever adds the markup back has an
     obvious gate to hang it on rather than shipping a signup to nowhere. */
  showNewsletter: true,

  /* RETIRED 2026-12-02 — the markup is gone, nothing reads this.

     Chris: "remove the Instagram handle from the site, as it's incorrect and
     we don't have one yet." The section was built entirely around the handle
     @drooolywheelco and a follower count we never had, so hiding it behind a
     flag was no longer the right answer — it is deleted, not parked. The
     footer's Instagram icon went with it on all twelve pages.

     If an account is opened later this comes back as new markup with the real
     handle and real counts, not by flipping a flag. The key stays so nothing
     reading it breaks; delete it once you are sure nothing does. */
  showInstagram: false,

  /* The whole financing story, not just its claims. Off until a lender has
     approved us -- see PAYMENTS.md. showFinancingClaims below still governs
     the individual numbers if the section ever comes back partially. */
  showFinancing: true,

  /* The build gallery photographs. Not the captions -- the pictures. They are
     other people's trucks and we have not licensed them
     (LAUNCH-CHECKLIST section 1). Off until the gallery is our own work,
     which the local trucks fitted between November and March will supply. */
  showBuildGallery: true,

  /* OFF as of 2026-12-02, Chris's call. The tyre wall shows the four makers
     we are actually pursuing — Fury, Venom Power, Falken and BFGoodrich — and
     not Nitto, Toyo, Mickey Thompson or AMP, which were never chased and
     whose logos on our page would claim a line we cannot source. The four
     live ones are listed in catalog.js's TIRE_LIVE; flipping this to true
     shows all eight again. All eight stay in tires.js and data/tires/. */
  showAllTireBrands: false,

  /* RETIRED 2026-11-09 — nothing reads this any more.

     It existed because the gallery captions were invented: "Ford F-250 · 6\"
     lift · 24×14 · 37s" was written to look plausible rather than read off
     anything, so there had to be a switch to hide it. The gallery is now
     generated by tools/build-gallery.js from data/builds/*.json, and a photo
     only qualifies if its lane names the brand it came from. Every caption is
     the record's own vehicle, width and wheel. A true caption needs no gate.

     The key stays so nothing reading it breaks; delete it once you are sure
     nothing does. */
  showGalleryCaptions: true
};

/* Small shared API so render code reads the same way everywhere. */
window.DROOOLY = window.DROOOLY || {};
window.DROOOLY.flag = function (name) {
  return !!(window.DROOOLY_FLAGS && window.DROOOLY_FLAGS[name]);
};
/* The standard replacement wherever a figure used to sit. */
window.DROOOLY.QUOTE = "Get a quote";
window.DROOOLY.QUOTE_LONG = "Priced on your quote";

/* Static markup: tag an element data-flag="showPrices" and it disappears when
   that flag is false. The CSS rule below is injected rather than living in
   styles.css so a page that forgets the stylesheet still hides correctly, and
   it runs before first paint so nothing flashes on screen and then vanishes. */
(function () {
  "use strict";
  var F = window.DROOOLY_FLAGS || {};
  var off = Object.keys(F).filter(function (k) { return !F[k]; });
  var on = Object.keys(F).filter(function (k) { return !!F[k]; });
  /* data-flag       — show only while the flag is ON  (hidden now)
     data-flag-not   — show only while the flag is OFF (the stand-in copy),
                       so a section that would otherwise read empty can say
                       something honest instead of disappearing. */
  var css = off.map(function (k) { return '[data-flag="' + k + '"]'; })
    .concat(on.map(function (k) { return '[data-flag-not="' + k + '"]'; }))
    .join(",") + "{display:none!important}";
  var el = document.createElement("style");
  el.id = "drooooly-flags";
  el.textContent = css;
  (document.head || document.documentElement).appendChild(el);

  /* <option> ignores display:none in several browsers, so a flagged option
     has to actually leave the DOM or the customer can still pick "Price:
     low to high" on a site with no prices. */
  document.addEventListener("DOMContentLoaded", function () {
    off.forEach(function (k) {
      document.querySelectorAll('option[data-flag="' + k + '"]').forEach(function (o) {
        o.remove();
      });
    });
  });
})();
