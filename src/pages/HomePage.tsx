import {DotText} from "../components/Dots";
import {Link, useNavigate} from "@tanstack/react-router";
import {DotLetter} from "../components/DotLetter";
import {LoadingState} from "../components/LoadingState";
import {NightSwitch} from "../components/NightSwitch";
import {PhoneFontFeed} from "../components/PhoneFontFeed";
import {PrintStrip} from "../components/PrintStrip";
import {SiteFoot, SiteNav} from "../components/Site";
import {SupportBadge} from "../components/SupportBadge";
import {CATEGORIES, MAX_WORD, coverageNote, money, useFonts} from "../lib/catalog";
import {MONGOLIAN_SAMPLE, support} from "../lib/specimen";
import type {ExplorerSearch} from "../lib/explorer";
import {stylesOf} from "../lib/family";
import {usePhoneLayout} from "../lib/phone-layout";

/** The home page prints the first fonts of the catalogue; the library has all. */
const PRINTED = 9;
// Words of the print shop: letter, ink, paper, book, colour, line, margin…
const WORDS = ["Үсэг", "Бэх", "Цаас", "Дармал", "Өнгө", "Мөр", "Хөвөө", "Хэвлэл", "Үг"];

/** Discover the library and choose a workflow. Editing lives on /try. */
export default function HomePage({state}: {state: ExplorerSearch}) {
  const {fonts, loading, failed, retry} = useFonts();
  const phone = usePhoneLayout();
  const navigate = useNavigate({from: "/"});
  const printed = fonts.slice(0, PRINTED);
  const own = state.ug?.trim() ? state.ug.slice(0, MAX_WORD) : "";
  const browse = {...state, q: undefined, needs: undefined, styles: undefined, cats: undefined, feed: undefined};

  if (phone && state.feed === "on")
    return <PhoneFontFeed state={state} fonts={fonts} loading={loading} failed={failed} retry={retry} />;

  return <>
    <SiteNav />
    <main className="print-page">
      <section className="print-top" aria-labelledby="home-purpose">
        <h1 className="print-title" id="home-purpose">Монгол фонтууд</h1>
        <DotLetter />
        <div className="print-intro">
          <p>Фонт хайж, өөрийн үгээр туршаад харьцуул.</p>
          <label className="print-own"><span>Өөрийн үгээ хэвлэ</span>
            <input value={state.ug ?? ""} maxLength={MAX_WORD} placeholder="Өвөлжөө" spellCheck={false} autoComplete="off"
              onChange={e => void navigate({search: prev => ({...prev, ug: e.target.value || undefined}), replace: true, resetScroll: false})} /></label>
          <NightSwitch />
        </div>
      </section>

      {loading && <LoadingState label="Фонтуудыг ачаалж байна…" />}
      {failed && <div className="state" role="alert"><p>Фонтын санг ачаалж чадсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
      {!loading && !failed && !fonts.length && <p className="state">Фонтын сан одоогоор хоосон байна.</p>}
      {printed.length > 0 && <section className="print-ground" aria-label="Фонтууд">
        {printed.map((font, i) => {
          const to = {to: "/font/$slug", params: {slug: font.slug}, search: {...state, feed: undefined, font: font.slug}} as const;
          return <article key={font.slug}>
            <h2><Link {...to}>{font.name}</Link></h2>
            <Link {...to} className="print-drop" tabIndex={-1} aria-hidden="true"><PrintStrip font={font} text={own || WORDS[i % WORDS.length]} order={i} /></Link>
            <div className="print-facts">
              <p><DotText>{stylesOf(font).length}</DotText> загвар. {money(font.price)}.{font.designerName ? ` ${font.designerName}.` : ""}</p>
              <p className="print-support"><SupportBadge label="Ө/Ү" value={font.category === "mongolian"} /><SupportBadge label="₮" value={support(font, "tugrik")} /></p>
              <Link {...to} className="print-button" aria-label={`${font.name} фонтыг үзэх`}>Фонтыг үзэх</Link>
            </div>
          </article>;
        })}
        {fonts.length > printed.length && <Link className="print-button print-all" to="/fonts" search={browse}>Бүх <DotText>{fonts.length}</DotText> фонтыг үзэх</Link>}
      </section>}

      <section className="print-more" aria-labelledby="home-library-title">
        <h2 id="home-library-title">Сангаас хайх</h2>
        <div className="print-links">
          {CATEGORIES.map(category => <Link key={category.id} to="/fonts" search={{...browse, cats: category.id}}>
            <h3>{category.label}</h3><p>{coverageNote(category.id)}</p><b aria-hidden="true"><DotText>{category.id === "mongolian" ? "Өө Үү" : "Оо Уу"}</DotText></b>
          </Link>)}
          <Link to="/fonts" search={{...browse, needs: "tugrik,numero", vertical: undefined, tnum: "on", ug: "1 250 000 ₮ № 25"}}>
            <h3>Дэлгэц ба санхүү</h3><p>Төгрөгийн тэмдэг, дугаар, тоон мэдээлэлтэй ажилд.</p><b aria-hidden="true"><DotText>₮ №</DotText></b>
          </Link>
          <Link to="/fonts" search={{...browse, needs: "quotes", vertical: undefined, ug: "«Монгол үг»"}}>
            <h3>Хэвлэл ба редакц</h3><p>Хашилттай гарчиг, нийтлэл, урт бичвэрт.</p><b aria-hidden="true"><DotText>« »</DotText></b>
          </Link>
          <Link to="/fonts" search={{...browse, needs: "traditional", vertical: "on", ug: MONGOLIAN_SAMPLE}}>
            <h3>Монгол бичиг</h3><p>{!loading && !failed && !fonts.some(font => support(font, "traditional") === true) ? "Баталгаажсан фонт одоогоор алга." : "Босоо бичиг, үсгийн залгалтаар хайх."}</p>
            <b className="print-bichig" lang="mn-Mong" aria-hidden="true">ᠮᠣᠩᠭᠣᠯ</b>
          </Link>
        </div>
        <Link className="print-button" to="/add" search={browse}>Өөрийн фонтод Ө, Ү нэмэх</Link>
        {phone && fonts.length > 0 && <Link className="print-button" to="/" search={{...state, feed: "on"}}>Нэг нэгээр нь шударч үзэх</Link>}
      </section>
    </main>
    <SiteFoot />
  </>;
}
