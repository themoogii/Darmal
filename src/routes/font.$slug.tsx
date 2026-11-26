import {useEffect}             from "react";
import {Link, createFileRoute} from "@tanstack/react-router";
import {FitWord}               from "../components/FitWord";
import {SiteFoot, SiteNav}     from "../components/Site";
import {
  coverageLabel, FALLBACK_NOTE, DEFAULT_WORD, MAX_WORD, PRESETS, catLabel, family, money, shownWord, str,
  useFonts, wordParam,
} from "../lib/catalog";
import type {Font} from "../server/types";

// One font: your word in it, every weight, the whole Mongolian alphabet.
interface FontSearch {
  ug? : string;
}

export const Route = createFileRoute("/font/$slug")({
  validateSearch : (s: Record<string, unknown>): FontSearch => ({
    ug: str(s.ug),
  }),
  component      : FontPage,
});

const UPPER  = "АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ";
const LOWER  = "абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя";
const DIGITS = "0123456789 ₮ № « » — ?!";

const wordMax = () => window.innerWidth < 760
  ? 240
  : Math.min(460, window.innerHeight * .56);

/** Bring in every weight of this one family; the site loads one of each. */
function useAllWeights(font: Font | undefined) {
  useEffect(() => {
    if (!font || font.weights.length < 2) return;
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
  const typed = (s.ug ?? DEFAULT_WORD).slice(0, MAX_WORD);
  const word  = shownWord(s.ug);
  useAllWeights(font);

  const setWord = (w: string) => void navigate({
    search      : () => ({ug: wordParam(w)}),
    replace     : true,
    resetScroll : false,
  });

  if (!font) {
    return (
      <>
        <SiteNav word={word} />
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
              <Link className="pill" to="/fonts">Фонтын сан</Link>
            </div>
          )}
        </main>
        <SiteFoot word={word} />
      </>
    );
  }

  const other = slug === "inter" ? "literata" : "inter";
  return (
    <>
      <SiteNav word={word} />
      <main>
        <div className="wrap hero">
          <FitWord
            tag       = "h1"
            className = "word"
            text      = {word}
            font      = {font}
            maxSize   = {wordMax}
          />
          <div className="controls">
            <form className="type" onSubmit={(e) => e.preventDefault()}>
              <label className="sr" htmlFor="ug">Өөрийн үгээ бич</label>
              <input
                id           = "ug"
                type         = "text"
                value        = {typed}
                maxLength    = {MAX_WORD}
                placeholder  = "Үгээ энд бич"
                autoComplete = "off"
                spellCheck   = {false}
                onChange     = {(e) => setWord(e.target.value)}
              />
            </form>
            <div className="pills words" role="group" aria-label="Бэлэн үгс">
              {PRESETS.map((w) => (
                <button
                  key          = {w}
                  className    = "pill"
                  type         = "button"
                  aria-pressed = {w === word}
                  onClick      = {() => setWord(w)}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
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
            <a
              className = "pill solid big"
              href      = {font.sourceUrl}
              target    = "_blank"
              rel       = "noopener noreferrer"
            >
              {font.name} татах
            </a>
            <Link
              className = "pill big"
              to        = "/compare"
              search    = {{ug: wordParam(word), f: `${slug},${other}`}}
            >
              Харьцуулалтад нэмэх
            </Link>
          </div>
        </div>

        <section className="wrap weights" id="zuzaan">
          <h2>Зузаанууд</h2>
          {font.weights.map((w) => (
            <div className="wrow" key={w}>
              <span className="w">{w}</span>
              <div
                className = "spec"
                style     = {{fontFamily: family(font), fontWeight: w}}
              >
                {word}
              </div>
            </div>
          ))}
        </section>

        <section className="abc">
          <div
            className = "wrap"
            style     = {{fontFamily: family(font), fontWeight: 400}}
          >
            <h2 style={{fontFamily: "var(--font-display)"}}>Цагаан толгой</h2>
            {font.category === "cyrillic" && <p className="abc-note">{FALLBACK_NOTE}</p>}
            <p>{UPPER}</p>
            <p>{LOWER}</p>
            <p>{DIGITS}</p>
          </div>
        </section>

        <SiteFoot word={word} />
      </main>
    </>
  );
}
