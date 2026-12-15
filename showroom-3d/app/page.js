"use client";
import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header/Header";
import Preloader from "@/components/Preloader/Preloader";
import Hero from "@/components/Hero/Hero";
import { initScroll, watchSections, measureBar } from "@/lib/scroll";
import { FILM } from "@/lib/film-sets";

export default function Page() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    measureBar();
    initScroll();
    const stop = watchSections();
    const onResize = () => measureBar();
    window.addEventListener("resize", onResize);
    return () => { stop(); window.removeEventListener("resize", onResize); };
  }, []);

  const onLoaded = useCallback(() => setReady(true), []);

  return (
    <>
      <Preloader onDone={onLoaded} />
      <Header />
      <main data-ready={ready}>
        <Hero sets={FILM.hero} firstFrame={FILM.hero.first} />

        {/* The sections below are next, in Matthew's order. Each is one
            screen and carries the id the menu links to. */}
        <section className="section section--screen" id="wheels" data-section />
        <section className="section section--screen" id="shop" data-section />
        <section className="section section--screen" id="types" data-section />
        <section className="section section--screen" id="inside" data-section />
        <section className="section section--screen" id="brands" data-section />
        <section className="section section--screen" id="tires" data-section />
        <section className="section section--screen" id="quote" data-section />
      </main>
    </>
  );
}
