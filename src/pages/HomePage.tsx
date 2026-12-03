import {Link} from "@tanstack/react-router";
import {LoadingState} from "../components/LoadingState";
import {ProximityTitle} from "../components/ProximityTitle";
import {SiteFoot, SiteNav} from "../components/Site";
import {CATEGORIES, coverageLabel, coverageNote, family, useFonts} from "../lib/catalog";
import {MONGOLIAN_SAMPLE, statusText, support} from "../lib/specimen";
import type {ExplorerSearch} from "../lib/explorer";

/** Discover the library and choose a workflow. Editing lives on /try. */
export default function HomePage({state}: {state: ExplorerSearch}) {
  const {fonts, loading, failed, retry} = useFonts();
  // Spread a small preview across the catalogue's own ordering. No editorial
  // ranking, popularity claims or hardcoded families when the owner replaces it.
  const preview = [...new Set([0, Math.floor(fonts.length / 2), fonts.length - 1])]
    .map((i) => fonts[i]).filter(Boolean);
  const browse = {...state, q: undefined, needs: undefined, cats: undefined};

  return <>
    <SiteNav />
    <main className="home-page">
      <section className="wrap home-hero" aria-labelledby="home-purpose">
        <div id="home-purpose"><ProximityTitle as="h1" className="home-title">Монгол үгэнд таарах фонт.</ProximityTitle></div>
        <div className="home-intro">
          <p>Ө/Ү-тэй, Ө/Ү-гүй кирилл фонтуудыг нэг дор. ₮, №, « » болон
            Монгол бичгийн дэмжлэгээ нягтлаад, ажилдаа тохирох фонтоо ол.</p>
          <div className="home-actions">
            <Link className="pill solid" to="/fonts" search={browse}>Фонтын сан ↗</Link>
            <Link className="pill" to="/try" search={state}>Үгээр турших ↗</Link>
          </div>
        </div>
        <div className="home-signature">
          <div className="home-instrument-label"><span>Дармал · Монгол фонтын сан</span><span>Ө · Ү · ₮ · №</span></div>
          <span className="home-signature-type" aria-hidden="true">Өө Үү ₮</span>
          <div className="home-instrument-foot"><span>Үсэг бүрийн дэмжлэгийг нягтал.</span><Link to="/try" search={{...state, ug: "Өө Үү ₮ №"}}>Өөрийн үгээр турших ↗</Link></div>
        </div>
      </section>

      <section className="wrap home-projects" aria-labelledby="home-projects-title">
        <div className="home-section-head">
          <div id="home-projects-title"><ProximityTitle>Ажлаасаа эхэл.</ProximityTitle></div>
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
            <div><h3>Монгол бичиг ба брэнд</h3><p>Босоо бичиг, үсгийн залгалттай ажилд.</p></div>
            <p className="home-project-sample home-mongolian-reference" lang="mn-Mong" aria-hidden="true">ᠮᠣᠩᠭᠣᠯ</p>
            <span className="home-project-link">Монгол бичгээр хайх ↗</span>
          </Link>
        </div>
      </section>

      <section className="wrap home-library" aria-labelledby="home-library-title">
        <div className="home-section-head">
          <div id="home-library-title"><ProximityTitle>Сангаас нэг харц.</ProximityTitle></div>
        </div>
        {loading && <LoadingState label="Фонтуудыг ачаалж байна…" />}
        {failed && <div className="state" role="alert"><p>Фонтын санг ачаалж чадсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
        {!loading && !failed && !fonts.length && <p className="state">Фонтын сан одоогоор хоосон байна.</p>}
        <div className="home-font-grid">
          {preview.map((font) => <article className="home-font" key={font.slug}>
            <p className="home-font-word" lang="mn" style={{fontFamily: family(font), fontWeight: font.displayWeight}}>Монгол</p>
            <h3><Link to="/font/$slug" params={{slug: font.slug}} search={{...state, font: font.slug}}>{font.name} ↗</Link></h3>
            <p className="home-font-support">{coverageLabel(font.category)} · ₮: {statusText(support(font, "tugrik"))}</p>
          </article>)}
        </div>
        <div className="home-category-links">
          {CATEGORIES.map((category) => <Link key={category.id} className="home-category" to="/fonts"
            search={{...browse, cats: category.id}}>
            <h3>{category.label} ↗</h3><p>{coverageNote(category.id)}</p>
          </Link>)}
        </div>
      </section>

    </main>
    <SiteFoot />
  </>;
}
