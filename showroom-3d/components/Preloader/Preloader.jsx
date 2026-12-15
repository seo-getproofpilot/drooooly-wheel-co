"use client";
import { useEffect, useRef, useState } from "react";
import "./Preloader.css";

/* The page must never wait for this.
   It leaves when the film ends; it is skipped if nothing is running after
   1.4s (slow line, autoplay refused); and whatever happens it is gone at
   3.2s. The time behind it is spent laying out the sections below the
   hero, one per idle moment, so the first paint is fast and the page is
   still ready when the mark finishes. */
export default function Preloader({ onDone }) {
  const [out, setOut] = useState(false);
  const [pct, setPct] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (done.current) return;
      done.current = true;
      setPct(100);
      setOut(true);
      document.documentElement.style.overflow = "";
      setTimeout(() => onDone && onDone(), 600);
    };

    document.documentElement.style.overflow = "hidden";

    const start = Date.now();
    const tick = setInterval(() => {
      setPct(Math.min(96, ((Date.now() - start) / 2000) * 100));
    }, 120);

    const natural = setTimeout(finish, 2000);
    const hard = setTimeout(finish, 3200);

    /* lay the rest of the page out in idle moments behind the mark */
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
    idle(() => {
      document.querySelectorAll("[data-section]").forEach((s, i) => {
        idle(() => s.setAttribute("data-laid", String(i)));
      });
    });

    return () => {
      clearInterval(tick);
      clearTimeout(natural);
      clearTimeout(hard);
      document.documentElement.style.overflow = "";
    };
  }, [onDone]);

  return (
    <div className="pre" data-out={out ? "true" : "false"} aria-hidden={out}>
      <img className="pre__mark" src="/logo-wordmark.png" alt="DROOOLY Wheel &amp; Tire" />
      <span className="pre__bar"><i style={{ width: pct + "%" }} /></span>
    </div>
  );
}
