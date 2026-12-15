"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import FilmPlayer from "@/lib/FilmPlayer";
import Odometer from "@/components/Text/Odometer";
import "./Hero.css";

/* Four messages, one at a time, by scroll progress through the film.
   The last one stays and scrolls away with the film. */
const MESSAGES = [
  {
    at: [0, 0.14], where: "centre",
    kicker: "DROOOLY Wheel &amp; Tire",
    h: "Make &rsquo;em stare.<br/><em>Make &rsquo;em drool.</em>",
    /* no sub: the invitation to scroll lives on the cue at the bottom
       edge, where Matthew puts it. Having both printed it twice. */
  },
  {
    at: [0.18, 0.42], where: "left",
    h: "Built for <em>8-lug HD</em>",
    sub: "Duallys, super singles and heavy-duty 8-lug, forged and built to order. The setups other shops turn away.",
  },
  {
    at: [0.46, 0.7], where: "right",
    h: "Dually. Wides.<br/><em>Side-by-side.</em>",
    sub: "22s through 30s, in the widths and offsets that actually sit right under a lifted truck.",
  },
  {
    at: [0.74, 1.01], where: "left",
    h: "Fitment verified<br/><em>before we build it.</em>",
    sub: "We check the rim width, the offset and the load rating against your truck, then we build the set.",
  },
];

const STATS = [
  { icon: "◆", to: 22, suffix: "", label: "Wheel brands" },
  { icon: "⚑", to: 50, suffix: "", label: "States we ship to" },
  { icon: "○", to: 30, prefix: "22–", label: "Inches" },
];

function messageAt(p) {
  for (let i = 0; i < MESSAGES.length; i++) {
    if (p >= MESSAGES[i].at[0] && p < MESSAGES[i].at[1]) return i;
  }
  return MESSAGES.length - 1; // the last one stays and leaves with the film
}

export default function Hero({ sets, firstFrame }) {
  const wrap = useRef(null);
  const pin = useRef(null);
  const canvas = useRef(null);
  const film = useRef(null);
  /* Starts at 0, not -1: ScrollTrigger's onUpdate does not fire while the
     page sits still at the top, so a -1 start meant the opening headline
     was invisible until you scrolled — and it is the first thing a visitor
     is meant to see. */
  const [live, setLive] = useState(0);
  const [drew, setDrew] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const player = new FilmPlayer(canvas.current, {
      sets,
      onFirst: () => setDrew(true),
    });
    film.current = player;

    const tick = () => player.tick();
    gsap.ticker.add(tick);

    const st = ScrollTrigger.create({
      trigger: wrap.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        player.setProgress(self.progress);
        setLive((prev) => {
          const found = messageAt(self.progress);
          return prev === found ? prev : found;
        });
      },
    });

    /* Set the opening state from where the page actually is, so a reload
       part-way down shows the right message rather than the first one. */
    const startProgress = Math.max(0, Math.min(1,
      (window.scrollY - wrap.current.offsetTop) /
      Math.max(1, wrap.current.offsetHeight - window.innerHeight)));
    player.setProgress(startProgress);
    setLive(messageAt(startProgress));

    /* The film gives its decoded frames back once it is more than a screen
       away, and stops asking for new ones. */
    const watch = ScrollTrigger.create({
      trigger: wrap.current,
      start: "top bottom+=100%",
      end: "bottom top-=100%",
      onToggle: (self) => player.setNear(self.isActive, !self.isActive),
    });

    const onResize = () => {
      if (player.pickSet()) player.pump();
      player.resize();
    };
    window.addEventListener("resize", onResize);

    return () => {
      gsap.ticker.remove(tick);
      st.kill(); watch.kill();
      window.removeEventListener("resize", onResize);
      player.dispose();
    };
  }, [sets]);

  return (
    <section className="hero section" id="home" data-section ref={wrap}>
      <div className="hero__pin" ref={pin}>
        <canvas className="hero__canvas" ref={canvas} aria-hidden="true" />
        {firstFrame ? (
          <img className="hero__first" src={firstFrame} alt="" data-done={drew ? "true" : "false"} />
        ) : null}
        <span className="hero__scrim" aria-hidden="true" />

        <div className="hero__msgs">
          {MESSAGES.map((m, i) => (
            <div
              key={i}
              className={`hero__msg hero__msg--${m.where}`}
              data-on={live === i ? "true" : "false"}
              aria-hidden={live === i ? "false" : "true"}
            >
              {m.kicker ? (
                <p className="t-eyebrow" dangerouslySetInnerHTML={{ __html: m.kicker }} />
              ) : null}
              <h1 className="h-display hero__h" dangerouslySetInnerHTML={{ __html: m.h }} />
              {m.sub ? (
                <p className="hero__sub" dangerouslySetInnerHTML={{ __html: m.sub }} />
              ) : null}
            </div>
          ))}
        </div>

        <div className="hero__feet">
          <div className="hero__cue" data-gone={live > 0 ? "true" : "false"}>
            <span>Scroll into the shop</span>
            <span className="hero__arrows" aria-hidden="true"><span /><span /></span>
          </div>
          <div className="hero__stats">
            {STATS.map((s) => (
              <div className="hero__stat" key={s.label}>
                <i aria-hidden="true">{s.icon}</i>
                <div>
                  <b>
                    {s.prefix || ""}
                    <Odometer to={s.to} />
                    {s.suffix || ""}
                  </b>
                  <span>{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
