import {ProximityTitle} from "../components/ProximityTitle";
import {useCallback, useLayoutEffect, useRef, useState} from "react";
import {Link, createFileRoute, useRouterState} from "@tanstack/react-router";
import {SpecimenControls, FontSpecimen, CapabilityBadges, MissingGlyphNotice} from "../components/SpecimenTools";
import {specimenStyle, specimenWord} from "../lib/specimen";
import {explorerSearch, type ExplorerSearch} from "../lib/explorer";
import {comparisonPicks, togglePick} from "../lib/workflow";
import {useRefit}          from "../components/FitWord";
import {SiteFoot, SiteNav} from "../components/Site";
import {
  coverageLabel, FALLBACK_NOTE, DEFAULT_WORD, MAX_WORD, PRESETS, catLabel, family, money,
  shownWord, str, useFonts, wordParam,
} from "../lib/catalog";
import type {Font} from "../server/types";

// Харьцуулах: one word in the chosen fonts, one under another at the SAME
// size, so the difference is the fonts' own. The address holds the word and
// the fonts — that address is the link a person sends.
interface CompareSearch extends ExplorerSearch {
  f?  : string;
}

export const Route = createFileRoute("/compare")({
  validateSearch : (raw: Record<string, unknown>): CompareSearch => {
    const state = explorerSearch(raw);
    const csv = comparisonPicks({f: str(raw.f), cmp: state.cmp}).join(",");
    return {...state, cmp: csv || undefined, f: csv};
  },
  head: () => ({meta: [{title: "Харьцуулах — Дармал (Darmal)"}]}),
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
  const picks = comparisonPicks(s);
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
  const remove = (slug: string) => {
    const csv = togglePick(picks, slug);
    set({f: csv ?? "", cmp: csv});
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
      <SiteNav cmp={picks} />
      <main>
        <div className="wrap page-head">
          <ProximityTitle as="h1" className="h2">Харьцуулах</ProximityTitle>
          <p className="category-intro">Сангаас сонгосон фонтуудаа ижил бичвэр, ижил хэмжээгээр харьцуул.</p>
          <div className="acts"><Link className="pill" to="/fonts" search={s}>Сангаас фонт нэмэх ↗</Link></div>
          {shown.length > 0 && <div className="controls">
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
          </div>}
        </div>

        <div className="wrap">
          {shown.length > 0 && <SpecimenControls state={s} onChange={set} />}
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
          {!loading && !failed && shown.length < 2 && (
            <p className="state">
              Харьцуулахын тулд сангаас дор хаяж хоёр фонт сонгоно уу.
            </p>
          )}
          {!loading && !failed && picks.length > shown.length && <div className="state">
            <p>Зарим сонгосон фонт санд байхгүй байна.</p>
            <button className="filter-reset" type="button" onClick={() => {
              const csv = shown.map((f) => f.slug).join(",");
              set({f: csv, cmp: csv || undefined});
            }}>Олдохгүй сонголтыг хасах</button>
          </div>}
          <Rows word={word} fonts={shown} onRemove={remove} state={s} />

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

        <SiteFoot cmp={picks} />
      </main>
    </>
  );
}

function Rows({word, fonts, onRemove, state}: {
  word     : string;
  fonts    : Font[];
  onRemove : (slug: string) => void;
  state    : CompareSearch;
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
              search    = {{...state, font: f.slug}}
            >
              {f.name}
            </Link>
            <span>{catLabel(f.category)}</span>
            <span className="ok">{coverageLabel(f.category)}</span>
            <span className="price">{money(f.price)}</span>
            <Link className="pill" to="/try" search={{...state, font: f.slug}}>Турших ↗</Link>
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
