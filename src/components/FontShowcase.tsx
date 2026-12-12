import {useEffect, useId, useRef, useState} from "react";
import {Link} from "@tanstack/react-router";
import {fontStyle, family} from "../lib/catalog";
import {support} from "../lib/specimen";
import {SupportBadge} from "./SupportBadge";
import type {ExplorerSearch} from "../lib/explorer";
import type {Font} from "../server/types";

/** Native horizontal scrolling keeps every real specimen reachable without motion. */
export function FontShowcase({fonts, state}: {fonts: Font[]; state: ExplorerSearch}) {
  const track = useRef<HTMLDivElement>(null), id = useId();
  const [edges, setEdges] = useState({previous: false, next: false});
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => setEdges(old => {
      const next = {previous: el.scrollLeft > 2, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 2};
      return old.previous === next.previous && old.next === next.next ? old : next;
    });
    const resize = new ResizeObserver(update);
    resize.observe(el);update();el.addEventListener("scroll", update, {passive: true});
    return () => {resize.disconnect();el.removeEventListener("scroll", update);};
  }, [fonts.length]);
  const step = (direction: number) => {
    const el = track.current;
    if (!el) return;
    const cards = Array.from(el.children) as HTMLElement[];
    const next = direction > 0
      ? cards.find(card => card.offsetLeft > el.scrollLeft + 2)
      : cards.reverse().find(card => card.offsetLeft < el.scrollLeft - 2);
    if (next) el.scrollTo({left: next.offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  };
  if (!fonts.length) return null;
  return <div className="home-showcase">
    <div className="home-gallery-controls" role="group" aria-label="Жишээ үзэх">
      <p>Гүйлгэж фонт бүрийг үзээрэй.</p>
      <div><button className="pill" type="button" aria-controls={id} disabled={!edges.previous} onClick={() => step(-1)}>← Өмнөх</button>
        <button className="pill" type="button" aria-controls={id} disabled={!edges.next} onClick={() => step(1)}>Дараах →</button></div>
    </div>
    <div id={id} ref={track} className="home-font-grid" role="region" aria-label="Фонтын жишээний галерей" tabIndex={0}>
      {fonts.map(font => <article className="home-font" key={font.slug}>
        <div className="home-font-caption"><span>{font.license}</span><span aria-hidden="true">Aa</span></div>
        <p className="home-font-word" lang="mn" style={{fontFamily: family(font), fontStyle: fontStyle(font, font.displayWeight), fontWeight: font.displayWeight}}>Монгол</p>
        <div className="home-font-end">
          <h3><Link to="/font/$slug" params={{slug: font.slug}} search={{...state, font: font.slug}}>{font.name} ↗</Link></h3>
          <p className="home-font-support"><SupportBadge label="Ө/Ү" value={font.category === "mongolian"} /><SupportBadge label="₮" value={support(font, "tugrik")} /></p>
        </div>
      </article>)}
    </div>
  </div>;
}
