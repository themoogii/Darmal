import {useEffect}             from "react";
import {Link, createFileRoute} from "@tanstack/react-router";
import {FontSpecimen, CapabilityBadges} from "../components/SpecimenTools";
import {specimenStyle} from "../lib/specimen";
import {explorerSearch} from "../lib/explorer";
import {comparisonPicks} from "../lib/workflow";
import {ProximityTitle} from "../components/ProximityTitle";
import {SiteFoot, SiteNav}     from "../components/Site";
import {
  coverageLabel, FALLBACK_NOTE, catLabel, family, money, useFonts,
} from "../lib/catalog";
import type {Font} from "../server/types";

// Reference sheet. Editing and glyph inspection live on /try.
export const Route = createFileRoute("/font/$slug")({
  validateSearch : explorerSearch,
  component      : FontPage,
});

const UPPER  = "АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ";
const LOWER  = "абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя";
const DIGITS = "0123456789 ₮ № « » — ?!";

/** Bring in every weight of this one family; the site loads one of each. */
function useAllWeights(font: Font | undefined) {
  useEffect(() => {
    if (!font || font.weights.length < 2 || !font.sourceUrl.startsWith("https://fonts.google.com/specimen/")) return;
    const link = document.createElement("link");
    link.rel   = "stylesheet";
    link.href  = "https://fonts.googleapis.com/css2?family=" +
      `${font.name.replace(/ /g, "+")}:wght@${font.weights.join(";")}` +
      "&display=swap";
    document.head.appendChild(link);
    return () => link.remove();
  }, [font]);
}

function FontPage() {
  const {slug}   = Route.useParams();
  const s        = Route.useSearch();
  const {fonts, loading, failed, retry} = useFonts();
  const font  = fonts.find((f) => f.slug === slug);
  const state = {...s, font: slug};
  const picks = comparisonPicks(s);
  const shortlist = [...new Set([...picks, slug])].join(",");
  const word = "Монгол";
  useAllWeights(font);

  if (!font) {
    return (
      <>
        <SiteNav />
        <main className="wrap">
          {loading && <p className="state">Фонтыг ачаалж байна…</p>}
          {failed && (
            <div className="state" role="alert">
              Фонт ачаалагдсангүй.
              <br />
              <button className="pill" type="button" onClick={retry}>
                Дахин оролдох
              </button>
            </div>
          )}
          {!loading && !failed && (
            <div className="state">
              Ийм фонт санд алга.
              <br />
              <Link className="pill" to="/fonts" search={state}>Фонтын сан</Link>
            </div>
          )}
        </main>
        <SiteFoot />
      </>
    );
  }

  return (
    <>
      <SiteNav />
      <main>
        <div className="wrap hero reference-page">
          <Link className="home-text-link" to="/fonts" search={state}>← Фонтын сан</Link>
          <ProximityTitle as="h1" className="h2">{font.name}</ProximityTitle>
          <p className="category-intro">Гэр бүл, зузаан, үсгийн дэмжлэг, лицензийн мэдээлэл.</p>
          <FontSpecimen font={font} text={word} state={{}} hero />
          <CapabilityBadges font={font} />
          <div className="fact">
            <span>
              {font.name} · {catLabel(font.category)} ·{" "}
              <a href="#zuzaan">{font.weights.length} зузаан</a>
            </span>
            <span className="now">
              {coverageLabel(font.category)}
              {" · "}{font.license}{" · "}
              <span className="price">{money(font.price)}</span>
            </span>
          </div>
          {font.category === "cyrillic" && <p className="coverage-note">{FALLBACK_NOTE}</p>}
          <div className="acts">
            <Link className="pill solid big" to="/try" search={state}>Өөрийн үгээр турших ↗</Link>
            <Link className="pill big" to="/try" search={state} hash="glyphs">Глиф шалгах</Link>
            <a
              className = "pill big"
              href      = {font.sourceUrl}
              target    = "_blank"
              rel       = "noopener noreferrer"
            >
              {font.name} татах
            </a>
            <Link
              className = "pill big"
              to        = "/fonts"
              search    = {{...state, cmp: shortlist}}
            >
              {picks.includes(slug) ? "Харьцуулах сонголтоо үзэх" : "Харьцуулахад сонгох"}
            </Link>
          </div>
        </div>

        <section className="wrap weights" id="zuzaan">
          <h2>Зузаанууд</h2>
          <p className="tool-note">{font.capabilities ? `Дэмжлэгийн шалгалт ${font.capabilities.weight} зузаанд хийгдсэн. Бусад зузааныг харагдах байдлаар нь харьцуулна.` : "Энэ фонтын дэмжлэгийг хараахан шалгаагүй."}</p>
          {font.weights.map((w) => (
            <div className="wrow" key={w}>
              <span className="w">{w}</span>
              <FontSpecimen font={font} text={word} state={{}} weight={w} />
            </div>
          ))}
        </section>

        <section className="abc">
          <div
            className = "wrap"
            style     = {{...specimenStyle({}), fontFamily: family(font), fontWeight: font.displayWeight}}
          >
            <h2 style={{fontFamily: "var(--font-display)"}}>Цагаан толгой</h2>
            {font.category === "cyrillic" && <p className="abc-note">{FALLBACK_NOTE}</p>}
            <p>{UPPER}</p>
            <p>{LOWER}</p>
            <p>{DIGITS}</p>
          </div>
        </section>

        <SiteFoot />
      </main>
    </>
  );
}
