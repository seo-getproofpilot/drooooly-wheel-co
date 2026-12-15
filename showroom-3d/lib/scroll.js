"use client";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let lenis = null;
let started = false;

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/* One clock for the whole page.
   Lenis runs off the GSAP ticker rather than its own rAF, so scrolling and
   animation can never disagree about what time it is — two loops drift and
   the drift shows up as judder on a scrubbed film. GSAP's lag smoothing is
   off for the same reason: it silently rescales time after a slow frame,
   which makes a scrubbed film jump. */
export function initScroll() {
  if (started || typeof window === "undefined") return lenis;
  started = true;
  gsap.registerPlugin(ScrollTrigger);

  if (prefersReducedMotion()) {
    ScrollTrigger.refresh();
    return null;
  }

  lenis = new Lenis({
    lerp: 0.11,
    smoothWheel: true,
    /* Leave the phone's own scrolling alone: it is already smooth, it is
       handled off the main thread, and taking it over costs more than it
       buys. */
    smoothTouch: false,
    syncTouch: false,
  });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function getLenis() {
  return lenis;
}

/* The one way anything on the page moves the page. Every link, button and
   menu item goes through here, so behaviour cannot drift between them. */
export function scrollToTarget(target, opts = {}) {
  const offset = opts.offset ?? 0;
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: opts.duration ?? 1.1, ...opts });
    return;
  }
  const el = typeof target === "string" ? document.querySelector(target) : target;
  if (typeof target === "number") {
    window.scrollTo({ top: target + offset, behavior: "smooth" });
  } else if (el) {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: "smooth" });
  }
}

/* One observer for every section. Anything more than a little out of view
   gets data-asleep, and every decorative loop inside it stops. */
export function watchSections(onChange) {
  if (typeof window === "undefined") return () => {};
  const sections = Array.from(document.querySelectorAll("[data-section]"));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        const asleep = !e.isIntersecting;
        e.target.setAttribute("data-asleep", asleep ? "true" : "false");
        if (onChange) onChange(e.target, !asleep);
      });
    },
    { rootMargin: "25% 0px 25% 0px", threshold: 0 }
  );
  sections.forEach((s) => io.observe(s));
  return () => io.disconnect();
}

/* The address bar covers this much of a pinned section on a phone, so
   anything standing on the bottom edge has to clear it. Measured once,
   and only again when the page changes shape. */
export function measureBar() {
  if (typeof window === "undefined") return;
  const svh = window.innerHeight;
  const lvh = window.screen?.height || svh;
  const bar = Math.max(0, Math.min(120, lvh - svh));
  document.documentElement.style.setProperty("--bar", bar + "px");
}
