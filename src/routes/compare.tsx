import {ProximityTitle} from "../components/ProximityTitle";
import {useCallback, useLayoutEffect, useRef, useState} from "react";
import {Link, createFileRoute, useRouterState} from "@tanstack/react-router";
import {SpecimenControls, FontSpecimen, CapabilityBadges, MissingGlyphNotice} from "../components/SpecimenTools";
import {specimenSearch, specimenStyle, specimenWord, type SpecimenSearch} from "../lib/specimen";
import {useRefit}          from "../components/FitWord";
import {SiteFoot, SiteNav} from "../components/Site";
import {
  coverageLabel, FALLBACK_NOTE, DEFAULT_WORD, MAX_WORD, PRESETS, catLabel, family, money, parseList,
  shownWord, str, useFonts, wordParam,
} from "../lib/catalog";
import type {Font} from "../server/types";

// Харьцуулах: one word in the chosen fonts, one under another at the SAME
// size, so the difference is the fonts' own. The address holds the word and
// the fonts — that address is the link a person sends.
interface CompareSearch extends SpecimenSearch {
  ug? : string;
  f?  : string;
}

const DEFAULT_PICK = ["inter", "literata"];

export const Route = createFileRoute("/compare")({
  validateSearch : (s: Record<string, unknown>): CompareSearch => ({
    ...specimenSearch(s),
    ug : str(s.ug),
    f  : str(s.f),
  }),
  component      : Compare,
});

const rowMax = () => window.innerWidth < 760
  ? 200
  : Math.min(320, window.innerHeight * .4);

function Compare() {
  const s        = Route.useSearch();
  const navigate = Route.useNavigate();
  const {fonts, loading, failed, retry} = useFonts();
  const typed = specimenWord(s, s.ug, DEFAULT_WORD).slice(0, MAX_WORD);
  const word  = shownWord(typed);
  const picks = s.f === undefined ? DEFAULT_PICK : parseList(s.f);
  const shown = picks
    .map((slug) => fonts.find((f) => f.slug === slug))
    .filter((f): f is Font => !!f);
  const href  = useRouterState({select: (st) => st.location.href});
  const link  = typeof window === "undefined"
    ? href
    : window.location.origin + href;
  const [said, setSaid] = useState("");

  const set = (patch: CompareSearch, replace = false) => void navigate({
    search      : (prev) => ({...prev, ...patch}),
    replace,
    resetScroll : false,
  });
  const toggle = (slug: string) => {
    const next = picks.includes(slug)
      ? picks.filter((x) => x !== slug)
      : [...picks, slug];
    set({f: next.join(",")});
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setSaid("Холбоос хуулагдлаа");
    } catch {
      setSaid("Холбоосыг талбараас нь сонгоод хуулна уу");
    }
    window.setTimeout(() => setSaid(""), 2600);
  };

  return (
    <>
      <SiteNav word={word} cmp={picks} />
      <main>
        <div className="wrap page-head">
          <ProximityTitle as="h1" className="h2">Харьцуулах</ProximityTitle>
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
                onChange     = {(e) => set({ug: wordParam(e.target.value)}, true)}
              />
            </form>
            <div className="pills words" role="group" aria-label="Бэлэн үгс">
              {PRESETS.map((w) => (
                <button
                  key          = {w}
                  className    = "pill"
                  type         = "button"
                  aria-pressed = {w === word}
                  onClick      = {() => set({ug: wordParam(w)})}
                >
                  {w}
                </button>
              ))}
            </div>
            <div
              className  = "pills fonts"
              role       = "group"
              aria-label = "Харьцуулах фонтууд"
            >
              {fonts.map((f) => (
                <button
                  key          = {f.slug}
                  className    = "pill"
                  type         = "button"
                  aria-pressed = {picks.includes(f.slug)}
                  onClick      = {() => toggle(f.slug)}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="wrap">
          <SpecimenControls state={s} onChange={set} />
          {loading && <p className="state">Фонтуудыг ачаалж байна…</p>}
          {failed && (
            <div className="state" role="alert">
              Фонтын жагсаалт ачаалагдсангүй.
              <br />
              <button className="pill" type="button" onClick={retry}>
                Дахин оролдох
              </button>
            </div>
          )}
          {!loading && !failed && shown.length === 0 && (
            <p className="state">
              Дээрх фонтуудаас хоёрыг сонгоход энд зэрэгцэж гарна.
            </p>
          )}
          <Rows word={word} fonts={shown} onRemove={toggle} state={s} />

          {shown.length > 0 && (
            <div className="share">
              <label className="sr" htmlFor="link">Энэ харьцуулалтын холбоос</label>
              <input
                id       = "link"
                type     = "text"
                value    = {link}
                readOnly
                onFocus  = {(e) => e.target.select()}
              />
              <button
                className = "pill solid big"
                type      = "button"
                onClick   = {() => void copy()}
              >
                Холбоос хуулах
              </button>
              <span className="said" role="status">{said}</span>
            </div>
          )}
        </div>

        <SiteFoot word={word} cmp={picks} />
      </main>
    </>
  );
}

function Rows({word, fonts, onRemove, state}: {
  word     : string;
  fonts    : Font[];
  onRemove : (slug: string) => void;
  state    : SpecimenSearch;
}) {
  const root = useRef<HTMLDivElement>(null);

  // Every row gets the size of the one that needs the most room.
  const fit = useCallback(() => {
    const els = Array.from(
      root.current?.querySelectorAll<HTMLElement>(".cmp-word") ?? [],
    );
    if (!els.length) return;
    let size = rowMax();
    for (const el of els) {
      el.style.fontSize = "100px";
      const inner = el.firstElementChild as HTMLElement | null;
      const w     = inner?.getBoundingClientRect().width ?? 0;
      const width = el.clientWidth;
      if (w && width) size = Math.min(size, Math.floor(100 * width / w * .992));
    }
    for (const el of els) el.style.fontSize = `${Math.max(24, size)}px`;
  }, []);

  useLayoutEffect(fit);
  useRefit(fit);

  return (
    <div className="cmp-rows" ref={root}>
      {fonts.map((f) => (
        <article className="cmp-row" key={f.slug}>
          {state.vertical === "on" ? <FontSpecimen font={f} text={word} state={state} /> :
            <p className="cmp-word" lang={state.lang ?? "mn"} style={{...specimenStyle(state), fontFamily: family(f), fontWeight: f.displayWeight}}><span className="fitin">{word}</span></p>}
          {state.vertical !== "on" && <MissingGlyphNotice font={f} text={word} />}
          <CapabilityBadges font={f} />
          {f.category === "cyrillic" && <p className="coverage-note">{FALLBACK_NOTE}</p>}
          <div className="meta">
            <Link
              className = "name"
              to        = "/font/$slug"
              params    = {{slug: f.slug}}
              search    = {{...state, ug: wordParam(word)}}
            >
              {f.name}
            </Link>
            <span>{catLabel(f.category)}</span>
            <span className="ok">{coverageLabel(f.category)}</span>
            <span className="price">{money(f.price)}</span>
            <button
              className = "pill"
              type      = "button"
              onClick   = {() => onRemove(f.slug)}
            >
              Хасах
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
