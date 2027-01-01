import {CompareToggle} from "../components/CompareToggle";
import {LoadingState} from "../components/LoadingState";
import {useEffect}             from "react";
import {Link, createFileRoute} from "@tanstack/react-router";
import {FontSpecimen, CapabilityBadges} from "../components/SpecimenTools";
import {specimenStyle} from "../lib/specimen";
import {explorerSearch, type ExplorerSearch} from "../lib/explorer";
import {comparisonPicks, togglePick} from "../lib/workflow";
import {PrintTry} from "../components/PrintTry";
import {SiteFoot, SiteNav}     from "../components/Site";
import {FontDownload} from "../components/FontDownload";
import {
  FALLBACK_NOTE, catLabel, family, fontStyle, isGoogleFont, money, useFonts, licenseName,
} from "../lib/catalog";
import type {Font} from "../server/types";

// Reference sheet. Editing and glyph inspection live on /try.
export const Route = createFileRoute("/font/$slug")({
  validateSearch : (s: Record<string, unknown>): ExplorerSearch & {download?: "on"} => ({...explorerSearch(s), download: s.download === "on" ? "on" : undefined}),
  head: () => ({meta: [{title: "Фонтын мэдээлэл — Дармал (Darmal)"}]}),
  component      : FontPage,
});

const UPPER  = "АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ";
const LOWER  = "абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя";
const DIGITS = "0123456789 ₮ № « » — ?!";

/** Bring in every weight of this one family; the site loads one of each. */
function useAllWeights(font: Font | undefined) {
  useEffect(() => {
    if (!font || font.weights.length < 2 || !isGoogleFont(font)) return;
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
  const navigate = Route.useNavigate();
  const {fonts, loading, failed, retry} = useFonts();
  const font  = fonts.find((f) => f.slug === slug);
  const picks = comparisonPicks({cmp: s.cmp});
  const word = "Монгол";
  useAllWeights(font);
  useEffect(() => {
    document.title = font ? `${font.name} — Дармал (Darmal)`
      : !loading && !failed ? "Фонт олдсонгүй — Дармал (Darmal)" : "Фонтын мэдээлэл — Дармал (Darmal)";
  }, [font?.name, loading, failed]);

  if (!font) {
    return (
      <>
        <SiteNav />
        <main className="wrap f-page">
          {loading && <LoadingState label="Фонтыг ачаалж байна…" />}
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
            <>
              <h1 className="f-title">Фонт олдсонгүй</h1>
              <p className="f-lead">Сангаас өөр фонт сонгоно уу.</p>
            </>
          )}
        </main>
        <SiteFoot />
      </>
    );
  }

  // A family with few weights shows more words instead of an empty sheet.
  const strips = font.weights.length > 3
    ? font.weights.map(weight => ({weight, word: "Монгол үсэг"}))
    : ["Монгол үсэг", "Хөх тэнгэр", "Үүлэн чөлөө", "Цагаан сар"].map((word, i) => ({weight: font.weights[i % font.weights.length], word}));

  return (
    <>
      <SiteNav />
      <main className="print-page">
        <div className="print-font-top">
          <div className="print-font-intro">
            <h1 className="print-title" data-long={font.name.length > 9 || undefined}>{font.name}</h1>
            {font.description && <p>{font.description}</p>}
            <p>{catLabel(font.category)}. {licenseName(font)}. <span className="price">{money(font.price)}</span>.{font.designerName ? ` ${font.designerName}.` : ""}</p>
            {font.category === "cyrillic" && <p>{FALLBACK_NOTE}</p>}
            <FontDownload key={font.id} fontId={font.id} name={font.name} open={s.download === "on"}
              onOpenChange={open => void navigate({search: prev => ({...prev, download: open ? "on" : undefined}), resetScroll: false})} />
            <div className="acts">
              <Link className="pill" to="/fix" search={{...s, font: slug, ug: undefined, fixGlyph: "Ө"}}>Үсэг засах</Link>
              <CompareToggle name={font.name} selected={picks.includes(slug)} onToggle={() => void navigate({
                search: (prev) => ({...prev, cmp: togglePick(picks, slug)}), resetScroll: false,
              })} />
            </div>
          </div>
          <ol className="print-weights" aria-label="Зузаанууд">
            {strips.map(({weight, word}, i) => <li key={i}>
              <span className="print-weight">{weight}</span>
              <span className="print-line" lang="mn" aria-hidden="true" style={{fontFamily: family(font), fontWeight: weight, fontStyle: fontStyle(font, weight)}}>{word}</span>
            </li>)}
          </ol>
        </div>

        <PrintTry key={font.id} font={font} text={s.ug} onText={ug => void navigate({search: prev => ({...prev, ug}), replace: true, resetScroll: false})} />

        <section className="wrap print-coverage">
          <h2>Юу дэмждэг вэ</h2>
          <CapabilityBadges font={font} />
          <p className="tool-note">{font.capabilities ? `Дэмжлэгийн шалгалт ${font.capabilities.weight} зузаанд хийгдсэн. Бусад зузааныг харагдах байдлаар нь харьцуулна.` : "Энэ фонтын дэмжлэгийг хараахан шалгаагүй."}</p>
          {(font.licenseNotes || font.licenseUrl) && <div className="reference-license" role="group" aria-label="Ашиглах эрх">
            <h3>{licenseName(font)}</h3>
            {font.licenseNotes && <p>{font.licenseNotes}</p>}
            {font.licenseUrl && font.licenseUrl !== font.sourceUrl && <a className="pill" href={font.licenseUrl} target="_blank" rel="noopener noreferrer">Лицензийн нөхцөл ↗</a>}
          </div>}
        </section>

        {font.faces?.some(f => f.style === "italic") && <section className="wrap weights">
          <h2>Зузаан ба налуу</h2>
          {font.faces.flatMap(f => f.weights.map(w => ({weight: w, style: f.style}))).map(({weight: w, style}) => (
            <div className="wrow" key={`${w}-${style}`}>
              <span className="w">{w}{style === "italic" ? " Italic" : ""}</span>
              <FontSpecimen font={font} text={word} state={{}} weight={w} faceStyle={style} />
            </div>
          ))}
        </section>}

        <section className="abc">
          <div
            className = "wrap"
            style     = {{...specimenStyle({}), fontFamily: family(font), fontWeight: font.displayWeight, fontStyle: fontStyle(font, font.displayWeight)}}
          >
            <h2 style={{fontFamily: "var(--font-poster)", fontStyle: "normal"}}>Цагаан толгой</h2>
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
