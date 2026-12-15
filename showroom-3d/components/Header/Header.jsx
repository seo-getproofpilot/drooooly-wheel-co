"use client";
import { useEffect, useRef, useState } from "react";
import { scrollToTarget } from "@/lib/scroll";
import "./Header.css";

const LINKS = [
  { id: "home", label: "Home" },
  { id: "wheels", label: "Wheels" },
  { id: "shop", label: "Shop" },
  { id: "types", label: "Types" },
  { id: "inside", label: "Inside" },
  { id: "brands", label: "Brands" },
  { id: "tires", label: "Tires" },
  { id: "quote", label: "Quote" },
];

export default function Header() {
  const bar = useRef(null);
  const linksRef = useRef(null);
  const pill = useRef(null);
  const ghost = useRef(null);
  const prog = useRef(null);
  const lastY = useRef(0);
  const holding = useRef(false); // a menu click is scrolling the page
  const spots = useRef([]);
  const [small, setSmall] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");

  /* Section positions are measured only when the page changes size.
     Reading them while scrolling forces a fresh layout every frame. */
  useEffect(() => {
    const measure = () => {
      spots.current = LINKS.map((l) => {
        const el = document.getElementById(l.id);
        if (!el) return { id: l.id, top: Infinity };
        return { id: l.id, top: el.getBoundingClientRect().top + window.scrollY };
      });
    };
    measure();
    window.addEventListener("resize", measure);
    const t = setTimeout(measure, 1200);
    return () => { window.removeEventListener("resize", measure); clearTimeout(t); };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setSmall(y > 24);
      if (!holding.current) {
        if (y > 320 && y > lastY.current) setHidden(true);
        else if (y < lastY.current) setHidden(false);
      }
      lastY.current = y;

      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight || 1;
      if (prog.current) prog.current.style.width = Math.min(100, (y / max) * 100) + "%";

      /* a section counts as current once its top passes 45% of the screen */
      const line = y + window.innerHeight * 0.45;
      let found = LINKS[0].id;
      spots.current.forEach((s) => { if (s.top <= line) found = s.id; });
      setActive((p) => (p === found ? p : found));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* move the dark pill onto the active link */
  useEffect(() => {
    const row = linksRef.current;
    const p = pill.current;
    if (!row || !p) return;
    const el = row.querySelector(`a[data-id="${active}"]`);
    if (!el) return;
    p.style.width = el.offsetWidth + "px";
    p.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [active, small]);

  const onEnterLink = (e) => {
    const g = ghost.current;
    if (!g) return;
    g.style.width = e.currentTarget.offsetWidth + "px";
    g.style.transform = `translateX(${e.currentTarget.offsetLeft}px)`;
  };

  const go = (e, id) => {
    e.preventDefault();
    setOpen(false);
    holding.current = true;
    setHidden(false);
    scrollToTarget("#" + id);
    setTimeout(() => { holding.current = false; }, 1200);
  };

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <nav className="hdr" ref={bar} data-small={small} data-hidden={hidden && !open}>
        <a className="hdr__logo" href="#home" onClick={(e) => go(e, "home")}
           aria-label="DROOOLY Wheel &amp; Tire">
          <img src="/logo-wordmark-ink.png" alt="DROOOLY Wheel &amp; Tire" />
        </a>

        <div className="hdr__links" ref={linksRef}>
          <span className="hdr__ghost" ref={ghost} aria-hidden="true" />
          <span className="hdr__pill" ref={pill} aria-hidden="true" />
          {LINKS.map((l) => (
            <a key={l.id} href={"#" + l.id} data-id={l.id}
               data-on={active === l.id ? "true" : "false"}
               onMouseEnter={onEnterLink}
               onClick={(e) => go(e, l.id)}>
              {l.label}
            </a>
          ))}
        </div>

        <a className="hdr__call" href="tel:+16023325400">Call <i>&#8599;</i></a>

        <button className="hdr__burger" aria-label="Menu" aria-expanded={open}
                onClick={() => setOpen(true)}><span /></button>

        <span className="hdr__prog" aria-hidden="true"><i ref={prog} /></span>
      </nav>

      <div className="sheet" data-open={open} aria-hidden={!open}>
        <button className="sheet__close" aria-label="Close menu" onClick={() => setOpen(false)}>
          &#10005;
        </button>
        {LINKS.map((l, i) => (
          <a key={l.id} href={"#" + l.id} onClick={(e) => go(e, l.id)}>
            <i>{String(i + 1).padStart(2, "0")}</i><b>{l.label}</b>
          </a>
        ))}
      </div>
    </>
  );
}
