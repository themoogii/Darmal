import {Link} from "@tanstack/react-router";
import {ProximityTitle} from "../components/ProximityTitle";
import {SiteFoot, SiteNav} from "../components/Site";
import {CATEGORIES, coverageLabel, coverageNote, family, useFonts, wordParam} from "../lib/catalog";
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
        <p className="home-kicker">Дармал / Монгол дизайнерын фонтын сан</p>
        <div id="home-purpose"><ProximityTitle as="h1" className="home-title">Монгол үгэнд таарах фонт.</ProximityTitle></div>
        <div className="home-intro">
          <p>Ө/Ү-тэй, Ө/Ү-гүй кирилл фонтуудыг нэг дор. ₮, №, « » болон
            Монгол бичгийн дэмжлэгээ нягтлаад, ажилдаа тохирох фонтоо ол.</p>
          <div className="home-actions">
            <Link className="pill solid big" to="/fonts" search={browse}>Санг нээх ↗</Link>
            <Link className="pill big" to="/try" search={state}>Өөрийн үгээр турших</Link>
          </div>
        </div>
        <div className="home-signature">
          <span className="home-signature-type" aria-hidden="true">Өө Үү ₮</span>
          <p><strong>Хэлбэрээс гадна дэмжлэг.</strong><br />Гоё харагдах нь эхлэл. Монгол үсэг, тэмдэг бүр нь ажиллах ёстой.</p>
        </div>
      </section>

      <section className="wrap home-projects" aria-labelledby="home-projects-title">
        <div className="home-section-head">
          <div id="home-projects-title"><ProximityTitle>Ажлаасаа эхэл.</ProximityTitle></div>
          <p>Ямар ажилд фонт хайж байна?</p>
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
          <Link className="home-text-link" to="/fonts" search={browse}>Бүх фонтыг үзэх ↗</Link>
        </div>
        {loading && <p className="state" role="status">Фонтуудыг ачаалж байна…</p>}
        {failed && <div className="state" role="alert"><p>Фонтын санг ачаалж чадсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
        {!loading && !failed && !fonts.length && <p className="state">Фонтын сан одоогоор хоосон байна.</p>}
        <div className="home-font-grid">
          {preview.map((font) => <article className="home-font" key={font.slug}>
            <p className="home-font-word" lang="mn" style={{fontFamily: family(font), fontWeight: font.displayWeight}}>Монгол</p>
            <h3>{font.name}</h3>
            <p className="home-font-support">{coverageLabel(font.category)} · ₮: {statusText(support(font, "tugrik"))}</p>
            <Link className="home-text-link" to="/font/$slug" params={{slug: font.slug}}
              search={{...state, ug: state.ug ?? wordParam("Монгол")}} aria-label={`${font.name} фонтыг үзэх`}>Фонт үзэх ↗</Link>
          </article>)}
        </div>
        <div className="home-category-links">
          {CATEGORIES.map((category) => <Link key={category.id} className="home-category" to="/fonts"
            search={{...browse, cats: category.id}}>
            <h3>{category.label}</h3><p>{coverageNote(category.id)}</p><span className="home-text-link">Ангиллыг нээх ↗</span>
          </Link>)}
        </div>
      </section>

      <section className="wrap home-notes">
        <article>
          <p className="home-kicker">Хэрэглэхийн өмнө</p><h2>Хэрэглэх эрхээ мэд.</h2>
          <p>Хувийн болон арилжааны хэрэглээний нөхцөлийг фонтын эх лицензээс нягтлаарай.</p>
          <Link className="home-text-link" to="/license" search={state}>Лицензээ нягтлах ↗</Link>
        </article>
        <article>
          <p className="home-kicker">Фонт бүтээгчдэд</p><h2>Санг хамт бүтээе.</h2>
          <p>Кирилл фонтоо илгээж, Ө/Ү дэмжлэгт нь тохирох ангиллыг сонгоорой.</p>
          <Link className="home-text-link" to="/submit" search={state}>Өөрийн фонтыг илгээх ↗</Link>
        </article>
      </section>
    </main>
    <SiteFoot />
  </>;
}
