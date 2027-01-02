import {DotMark, DotText} from "../components/Dots";
import {CompareToggle} from "../components/CompareToggle";
import {LoadingState} from "../components/LoadingState";
import {useEffect}             from "react";
import {Link, createFileRoute} from "@tanstack/react-router";
import {CapabilityBadges} from "../components/SpecimenTools";
import {specimenStyle} from "../lib/specimen";
import {explorerSearch, type ExplorerSearch} from "../lib/explorer";
import {comparisonPicks, togglePick} from "../lib/workflow";
import {PrintTry} from "../components/PrintTry";
import {SiteFoot, SiteNav}     from "../components/Site";
import {FontDownload} from "../components/FontDownload";
import {
  FALLBACK_NOTE, catLabel, family, fontStyle, money, useFonts, licenseName,
} from "../lib/catalog";
import {inStyle, relatedFonts, stylesOf, useFamilyWeights} from "../lib/family";

// Reference sheet. Editing and glyph inspection live on /try.
export const Route = createFileRoute("/font/$slug")({
  validateSearch : (s: Record<string, unknown>): ExplorerSearch & {download?: "on"} => ({...explorerSearch(s), download: s.download === "on" ? "on" : undefined}),
  head: () => ({meta: [{title: "Фонтын мэдээлэл — Дармал (Darmal)"}]}),
  component      : FontPage,
});

const UPPER  = "АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ";
const LOWER  = "абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя";
const DIGITS = "0123456789 ₮ № « » — ?!";

function FontPage() {
  const {slug}   = Route.useParams();
  const s        = Route.useSearch();
  const navigate = Route.useNavigate();
  const {fonts, loading, failed, retry} = useFonts();
  const font  = fonts.find((f) => f.slug === slug);
  const picks = comparisonPicks({cmp: s.cmp});
  useFamilyWeights(font ? [font] : []);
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

  const styles = stylesOf(font), drawn = inStyle(font, s.face), related = relatedFonts(font, fonts);
  // A family with few styles shows more words instead of an empty sheet.
  const strips = styles.length > 3
    ? styles.map(style => ({style, word: "Монгол үсэг"}))
    : ["Монгол үсэг", "Хөх тэнгэр", "Үүлэн чөлөө", "Цагаан сар"].map((word, i) => ({style: styles[i % styles.length], word}));

  return (
    <>
      <SiteNav />
      <main className="print-page">
        <div className="print-font-top">
          <div className="print-font-intro">
            <h1 className="print-title" data-long={font.name.length > 9 || undefined}>{font.name}</h1>
            {font.description && <p>{font.description}</p>}
            <p>{catLabel(font.category)}. <DotText>{styles.length}</DotText> загвар. {licenseName(font)}. <span className="price">{money(font.price)}</span>.{font.designerName ? ` ${font.designerName}.` : ""}</p>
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
          <ol className="print-weights" aria-label="Загварууд">
            {strips.map(({style, word}, i) => <li key={i}>
              <span className="print-weight">{style.name} <DotText>{style.weight}</DotText></span>
              <span className="print-line" lang="mn" aria-hidden="true" style={{fontFamily: family(font), fontWeight: style.weight, fontStyle: style.style}}>{word}</span>
            </li>)}
          </ol>
        </div>

        <PrintTry key={font.id} font={font} text={s.ug} face={s.face} onFace={face => void navigate({search: prev => ({...prev, face}), replace: true, resetScroll: false})} onText={ug => void navigate({search: prev => ({...prev, ug}), replace: true, resetScroll: false})} />

        <section className="wrap print-coverage">
          <h2>Юу дэмждэг вэ</h2>
          <CapabilityBadges font={font} />
          <p className="tool-note">{font.capabilities ? `Дэмжлэгийн шалгалт ${font.capabilities.weight} зузаанд хийгдсэн. Бусад зузааныг харагдах байдлаар нь харьцуулна.` : "Энэ фонтын дэмжлэгийг хараахан шалгаагүй."}</p>
          {(font.licenseNotes || font.licenseUrl) && <div className="reference-license" role="group" aria-label="Ашиглах эрх">
            <h3>{licenseName(font)}</h3>
            {font.licenseNotes && <p>{font.licenseNotes}</p>}
            {font.licenseUrl && font.licenseUrl !== font.sourceUrl && <a className="pill" href={font.licenseUrl} target="_blank" rel="noopener noreferrer">Лицензийн нөхцөл <DotMark name="out" /></a>}
          </div>}
        </section>

        {related.length > 0 && <section className="wrap related-fonts">
          <h2>Ойролцоо гэр бүл</h2>
          <div className="card-actions">{related.map(f => <Link className="pill" key={f.slug} to="/font/$slug" params={{slug: f.slug}} search={{...s, font: f.slug, download: undefined}}>{f.name}</Link>)}</div>
        </section>}

        <section className="abc">
          <div
            className = "wrap"
            style     = {{...specimenStyle({}), fontFamily: family(font), fontWeight: drawn.displayWeight, fontStyle: fontStyle(drawn, drawn.displayWeight)}}
          >
            <h2 style={{fontFamily: "var(--font-display)", fontStyle: "normal"}}>Цагаан толгой</h2>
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
