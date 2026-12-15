"use client";
import { useEffect, useRef, useState } from "react";
import "./Odometer.css";

export default function Odometer({ to, duration = 1050 }) {
  const el = useRef(null);
  const [run, setRun] = useState(false);
  const digits = String(to).split("");

  /* Entrances play once, when the number first comes into view. */
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRun(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) { setRun(true); io.disconnect(); }
        });
      },
      { threshold: 0.4 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <span className="odo" ref={el} aria-label={String(to)}>
      {digits.map((d, i) => (
        <span className="odo__drum" key={i} aria-hidden="true">
          <span
            className="odo__strip"
            style={{
              transform: `translateY(${run ? -Number(d) : 0}em)`,
              transitionDelay: `${i * 70}ms`,
              transitionDuration: `${duration}ms`,
            }}
          >
            {[0,1,2,3,4,5,6,7,8,9].map((n) => <span key={n}>{n}</span>)}
          </span>
        </span>
      ))}
    </span>
  );
}
