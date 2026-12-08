import {useRef} from "react";
import {Link} from "@tanstack/react-router";
import {LoadingState} from "../components/LoadingState";
import {ProximityTitle} from "../components/ProximityTitle";
import {SiteFoot, SiteNav} from "../components/Site";
import {CATEGORIES, coverageNote, useFonts} from "../lib/catalog";
import {MONGOLIAN_SAMPLE, support} from "../lib/specimen";
import {FontShowcase} from "../components/FontShowcase";
import {useHomeMotion} from "../lib/home-motion";
import type {ExplorerSearch} from "../lib/explorer";
import {usePhoneLayout} from "../lib/phone-layout";
import {PhoneFontFeed} from "../components/PhoneFontFeed";

/** Discover the library and choose a workflow. Editing lives on /try. */
export default function HomePage({state}: {state: ExplorerSearch}) {
  const {fonts, loading, failed, retry} = useFonts();
  const phone = usePhoneLayout();
  const root = useRef<HTMLElement>(null);
  useHomeMotion(root, !loading, phone);
  // Spread a small preview across the catalogue's own ordering. No editorial
  // ranking, popularity claims or hardcoded families when the owner replaces it.
  const preview = [...new Set([0, Math.floor(fonts.length / 2), fonts.length - 1])]
    .map((i) => fonts[i]).filter(Boolean);
  const browse = {...state, q: undefined, needs: undefined, cats: undefined};

  if (phone) return <PhoneFontFeed state={state} fonts={fonts} loading={loading} failed={failed} retry={retry} />;

  return <>
    <SiteNav />
    <main className="home-page" ref={root}>
      <section className="wrap home-hero" aria-labelledby="home-purpose">
        <p className="home-kicker">Таны дараагийн бүтээлийн үсэг</p>
        <div id="home-purpose"><ProximityTitle as="h1" className="home-title">Монгол кирилл фонт.</ProximityTitle></div>
        <div className="home-intro">
          <p>Фонт хайж, өөрийн үгээр туршаад харьцуул.</p>
        </div>

      </section>

      <section className="wrap home-library" aria-labelledby="home-library-title">
        <div className="home-section-head">
          <div id="home-library-title"><ProximityTitle>Фонтын жишээ</ProximityTitle></div>
          <span className="home-section-rule" aria-hidden="true" />
        </div>
        {loading && <LoadingState label="Фонтуудыг ачаалж байна…" />}
        {failed && <div className="state" role="alert"><p>Фонтын санг ачаалж чадсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
        {!loading && !failed && !fonts.length && <p className="state">Фонтын сан одоогоор хоосон байна.</p>}
        <FontShowcase fonts={preview} state={state} />
        <div className="home-category-links">
          {CATEGORIES.map((category) => <Link key={category.id} className="home-category" data-primary={category.id === "mongolian"} to="/fonts"
            search={{...browse, cats: category.id}}>
            <h3>{category.label} ↗</h3><p>{coverageNote(category.id)}</p>
          </Link>)}
        </div>
      </section>

      <section className="wrap home-projects" aria-labelledby="home-projects-title">
        <div className="home-section-head">
          <div id="home-projects-title"><ProximityTitle>Хэрэглээгээр хайх</ProximityTitle></div>
          <span className="home-section-rule" aria-hidden="true" />
        </div>
        <div className="home-project-list">
          <Link className="home-project" to="/fonts" search={{...browse, needs: "tugrik,numero", vertical: undefined, tnum: "on", ug: "1 250 000 ₮ № 25"}}>
            <div><h3>Дэлгэц ба санхүү</h3><p>Төгрөгийн тэмдэг, дугаар, тоон мэдээлэлтэй ажилд.</p></div>
            <p className="home-project-sample" aria-hidden="true">1 250 000 ₮</p>
            <span className="home-project-link">₮, №-гоор хайх ↗</span>
          </Link>
          <Link className="home-project" to="/fonts" search={{...browse, needs: "quotes", vertical: undefined, ug: "«Монгол үг»"}}>
            <div><h3>Хэвлэл ба редакц</h3><p>Хашилттай гарчиг, нийтлэл, урт бичвэрт.</p></div>
            <p className="home-project-sample" aria-hidden="true">«Монгол үг»</p>
            <span className="home-project-link">« »-оор хайх ↗</span>
          </Link>
          <Link className="home-project" to="/fonts" search={{...browse, needs: "traditional", vertical: "on", ug: MONGOLIAN_SAMPLE}}>
            <div><h3>Монгол бичиг</h3><p>{!loading && !failed && !fonts.some(font => support(font, "traditional") === true) ? "Баталгаажсан фонт одоогоор алга." : "Босоо бичиг, үсгийн залгалтаар хайх."}</p></div>
            <p className="home-project-sample home-mongolian-reference" lang="mn-Mong" aria-hidden="true">ᠮᠣᠩᠭᠣᠯ</p>
            <span className="home-project-link">Монгол бичгээр хайх ↗</span>
          </Link>
        </div>
      </section>


    </main>
    <SiteFoot />
  </>;
}
