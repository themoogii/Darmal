import {ProximityTitle} from "../components/ProximityTitle";
import {useEffect, useRef, useState, type FormEvent} from "react";
import {Link, useNavigate} from "@tanstack/react-router";
import {CapabilityFilters, SpecimenControls, FontSpecimen, GlyphInspector, CapabilityBadges} from "../components/SpecimenTools";
import {matchesNeeds, specimenWord, type SpecimenSearch} from "../lib/specimen";
import {SiteFoot, SiteNav}     from "../components/Site";
import {
  CATEGORIES, DEFAULT_WORD, FALLBACK_FONT, MAX_WORD, PRESETS, catLabel,
  coverageLabel, coverageNote, FALLBACK_NOTE, family, money, motionOK, parseList, shownWord, useFonts, wordParam,
  type Face,
} from "../lib/catalog";
import type {Font} from "../server/types";
import type {ExplorerSearch} from "../lib/explorer";
import {LicenseSection} from "../components/LicenseSection";

export default function ExplorerPage({s, onChange, mode = "home"}: {
  s: ExplorerSearch;
  onChange: (patch: ExplorerSearch, replace?: boolean) => void;
  mode?: "home" | "fonts" | "try";
}) {
  const navigate = useNavigate();
  const {fonts: allFonts, loading, failed, retry} = useFonts();
  const fonts = allFonts.filter((f) => matchesNeeds(f, s));
  const hasPreview = fonts.length > 0;
  const list  = fonts.length ? fonts : [FALLBACK_FONT];
  const fi    = Math.max(0, list.findIndex((f) => f.slug === s.font));
  const font  = list[fi];
  const typed = specimenWord(s, s.ug, DEFAULT_WORD).slice(0, MAX_WORD);
  const word  = shownWord(typed);
  const cmp   = parseList(s.cmp);
  const view  = s.view === "grid" ? "grid" : "list";
  const input = useRef<HTMLInputElement>(null);
  const pills = useRef<HTMLDivElement>(null);
  const open = s.cats === undefined ? ["cyrillic", "mongolian"] : parseList(s.cats);
  const setOpen = (cats: string[]) => onChange({cats: cats.join(",")});

  const set = onChange;
  const setWord = (w: string) => set({ug: wordParam(w)}, true);
  const setFont = (i: number) => {
    const next = list[(i + list.length) % list.length];
    set({font: next.slug === list[0].slug ? undefined : next.slug});
  };
  const toggleCmp = (slug: string) => {
    const next = cmp.includes(slug)
      ? cmp.filter((x) => x !== slug)
      : [...cmp, slug];
    set({cmp: next.length ? next.join(",") : undefined});
  };

  // ← → change the font from anywhere but a text field.
  const step = useRef(setFont);
  step.current = setFont;
  const at = useRef(fi);
  at.current = fi;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") step.current(at.current + 1);
      else if (e.key === "ArrowLeft") step.current(at.current - 1);
    };
    if (mode === "fonts") return;
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mode]);

  // On a phone the chosen font's pill stays in sight.
  useEffect(() => {
    const row = pills.current;
    const on  = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on && window.innerWidth < 760) {
      row.scrollTo({
        left     : on.offsetLeft - 60,
        behavior : motionOK() ? "smooth" : "auto",
      });
    }
  }, [fi]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "try") {
      void navigate({to: "/fonts", search: {...s, cats: CATEGORIES.map((c) => c.id).join(",")}});
      return;
    }
    setOpen(CATEGORIES.map((c) => c.id));
    document.getElementById("san")?.scrollIntoView({
      behavior: motionOK() ? "smooth" : "auto",
    });
  };

  return (
    <>
      <SiteNav word={word} cmp={cmp} />
      <main>
        <div className="wrap preview-head"><CapabilityFilters state={s} onChange={(patch) => onChange({...patch, font: undefined})} /></div>
        {mode !== "fonts" && <div className="wrap hero" id="turshih">
          {mode === "try" && <ProximityTitle as="h1" className="h2 explorer-title">Үгээр турших</ProximityTitle>}
          {hasPreview ? <FontSpecimen font={font} text={word} state={s} hero tag={mode === "home" ? "h1" : "p"} /> :
            <p className="state">{loading ? "Фонтуудыг ачаалж байна…" : "Шүүлтэд тохирох фонт алга."}</p>}

          <div className="controls">
            <form className="type" onSubmit={onSubmit}>
              <label className="sr" htmlFor="ug">Өөрийн үгээ бич</label>
              <input
                id           = "ug"
                ref          = {input}
                type         = "text"
                value        = {typed}
                maxLength    = {MAX_WORD}
                placeholder  = "Үгээ энд бич"
                autoComplete = "off"
                spellCheck   = {false}
                onChange     = {(e) => setWord(e.target.value)}
              />
              <button className="pill solid" type="submit">Үгээр турших</button>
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
            <div
              className  = "pills fonts"
              ref        = {pills}
              role       = "group"
              aria-label = "Фонт сонгох"
            >
              <button
                className  = "pill"
                type       = "button"
                aria-label = "Өмнөх фонт"
                disabled   = {!hasPreview}
                onClick    = {() => setFont(fi - 1)}
              >
                ←
              </button>
              {fonts.map((f, i) => (
                <button
                  key          = {f.slug}
                  className    = "pill"
                  type         = "button"
                  aria-pressed = {i === fi}
                  onClick      = {() => setFont(i)}
                >
                  {f.name}
                </button>
              ))}
              <button
                className  = "pill"
                type       = "button"
                aria-label = "Дараагийн фонт"
                disabled   = {!hasPreview}
                onClick    = {() => setFont(fi + 1)}
              >
                →
              </button>
            </div>
          </div>

          <SpecimenControls state={s} onChange={set} font={hasPreview ? font : undefined} />
          {hasPreview && <CapabilityBadges font={font} />}
          {hasPreview && <div className="fact">
            <span>
              {fonts.length > 0 && (
                <><Link to="/fonts" search={s}>{fonts.length} фонт</Link> · </>
              )}
              Кирилл фонт · Ө/Ү дэмжлэгээр хоёр ангилал
            </span>
            <span className="now">
              <Link
                to     = "/font/$slug"
                params = {{slug: font.slug}}
                search = {{...s, ug: wordParam(word)}}
              >
                {font.name}
              </Link>
              {" · "}{catLabel(font.category)}{" · "}
              <span className="price">{money(font.price)}</span>
            </span>
            <p className="lede">
              Монгол кирилл фонтын сан, Улаанбаатар. Үгээ бичээд фонт бүрээр
              нь зэрэгцүүлж хар — зүүн, баруун сумаар фонт солигдоно.
            </p>
          </div>}
          {hasPreview && font.category === "cyrillic" && <p className="coverage-note" role="note">{FALLBACK_NOTE}</p>}
        </div>}

        {mode === "try" && hasPreview && <div className="wrap"><GlyphInspector font={font} state={s} onChange={set} /></div>}

        {mode !== "try" && <section className={mode === "fonts" ? "wrap san catalogue-page" : "wrap san"} id="san">
          <div className="san-head">
            <ProximityTitle as={mode === "fonts" ? "h1" : "h2"} className="h2">Фонтын сан</ProximityTitle>
            <div className="toggle" role="group" aria-label="Харагдах байдал">
              <button
                type         = "button"
                aria-pressed = {view === "grid"}
                onClick      = {() => set({view: "grid"})}
              >
                Тор
              </button>
              <button
                type         = "button"
                aria-pressed = {view === "list"}
                onClick      = {() => set({view: undefined})}
              >
                Жагсаалт
              </button>
            </div>
          </div>
          <p className="category-intro">Кирилл фонтуудыг Ө/Ү үсгийг дэмждэг эсэхээр нь ангилна.
            Inter, Roboto зэрэг өргөн хэрэглээний кирилл фонтууд ч энэ санд багтана.</p>
          {mode === "fonts" && <form className="type catalogue-input" onSubmit={(e) => e.preventDefault()}>
            <label className="sr" htmlFor="catalogue-word">Өөрийн үгээ бич</label>
            <input id="catalogue-word" value={typed} maxLength={MAX_WORD}
              placeholder="Үгээ энд бич" autoComplete="off" spellCheck={false}
              onChange={(e) => setWord(e.target.value)} />
          </form>}
          {mode === "fonts" && <SpecimenControls state={s} onChange={set} />}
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
          <div className={view === "grid" ? "is-grid" : undefined}>
            {CATEGORIES.map((c) => {
              const items = fonts.filter((f) => f.category === c.id);

              const isOpen = open.includes(c.id);
              return (
                <div className="cat" key={c.id}>
                  <button
                    className     = "cat-h"
                    type          = "button"
                    aria-expanded = {isOpen}
                    onClick       = {() => setOpen(isOpen
                      ? open.filter((x) => x !== c.id)
                      : [...open, c.id])}
                  >
                    <span>{c.label}</span>
                    <span className="count">{items.length}</span>
                  </button>
                  {isOpen && (
                    <div className="cat-b">
                      <p className="category-note">{coverageNote(c.id)}</p>
                      {!loading && !failed && !items.length && <p className="category-note">Энэ ангилалд одоогоор фонт алга.</p>}
                      {items.map((f) => (
                        <FontRow
                          key      = {f.slug}
                          font     = {f}
                          word     = {word}
                          picked   = {cmp.includes(f.slug)}
                          onToggle = {() => toggleCmp(f.slug)}
                          state    = {s}
                          onChange = {set}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {cmp.length > 0 && (
            <div className="state">
              <Link
                className = "pill solid big"
                to        = "/compare"
                search    = {{...s, ug: wordParam(word), f: cmp.join(",")}}
              >
                Сонгосон {cmp.length} фонтыг харьцуулах
              </Link>
            </div>
          )}
        </section>}

        {mode !== "fonts" && hasPreview && <section className="check" id="shalgalt">
          <div className="wrap in">
            <div>
              <Pair font={font} />
              <h2>Кирилл ба Ө, Ү</h2>
              <p>
                Кирилл үсэгтэй фонт бүр Ө, ө, Ү, ү үсэгтэй байдаггүй. Санд
                эдгээр үсгийг дэмждэг болон бүрэн дэмждэггүй фонтууд хоёулаа багтана.
              </p>
              <p>{coverageLabel(font.category)}. {font.category === "cyrillic" ? FALLBACK_NOTE : "Ө, ө, Ү, ү үсгийн хэлбэрийг өөрийн үгээр туршаарай."}</p>
            </div>
            <figure>
              <img
                src     = "/img/1-case.png"
                width   = {1200}
                height  = {1500}
                alt     = "Хар тугалган үсгээр дүүрэн хуучин хэвлэлийн үсгийн хайрцаг"
                loading = "lazy"
              />
            </figure>
          </div>
        </section>}

        {mode === "home" && <LicenseSection />}

        {mode === "home" && <section className="wrap send" id="ilgeeh">
          <div className="panel">
            <img
              src     = "/img/1-proof.png"
              width   = {1680}
              height  = {720}
              alt     = "Хэвлэсэн сорилын хуудсан дээр харандаагаар засвар тэмдэглэж буй гар"
              loading = "lazy"
            />
            <div className="txt">
              <ProximityTitle>Зурсан фонтоо илгээ</ProximityTitle>
              <div>
                <p>
                  Кирилл фонтоо илгээгээрэй. Ө/Ү үсгийг дэмждэг эсэхээс
                  үл хамааран хүлээн авна. Фонтын дэмжлэгт тохирох хоёр
                  ангиллын аль нэгийг сонгоорой.
                </p>
                <Link className="pill solid" to="/submit">Фонт илгээх</Link>
              </div>
            </div>
          </div>
        </section>}

        <SiteFoot word={word} cmp={cmp} />
      </main>
    </>
  );
}

function FontRow({font, word, picked, onToggle, state, onChange}: {
  font     : Font;
  word     : string;
  picked   : boolean;
  onToggle : () => void;
  state    : SpecimenSearch;
  onChange : (patch: SpecimenSearch) => void;
}) {
  return (
    <div className="fnt">
      <FontSpecimen font={font} text={word} state={state} />
      <CapabilityBadges font={font} />
      <div className="meta">
        <Link
          className = "name"
          to        = "/font/$slug"
          params    = {{slug: font.slug}}
          search    = {{...state, ug: wordParam(word)}}
        >
          {font.name}
        </Link>
        <span className="ok">{coverageLabel(font.category)}</span>
        <span className="price">{money(font.price)}</span>
      </div>
      <div className="card-actions">
      <button className="pill" type="button" aria-pressed={state.vertical === "on"}
        onClick={() => onChange({vertical: state.vertical === "on" ? undefined : "on"})}>Босоо сорьц</button>
      <Link className="pill" to="/font/$slug" params={{slug: font.slug}} search={{...state, ug: wordParam(word)}} hash="glyphs">Глиф шалгах</Link>
      <button
        className    = "pill"
        type         = "button"
        aria-pressed = {picked}
        onClick      = {onToggle}
      >
        {picked ? "Харьцуулалтад нэмсэн" : "Харьцуулалтад нэмэх"}
      </button>
      </div>
    </div>
  );
}

// Ө and Ү, set giant in the chosen font. When they first come into view
// each letter passes through two other fonts.
const PAIR_FACES: Face[] = [
  {name: "Noto Serif", displayWeight: 900},
  {name: "JetBrains Mono", displayWeight: 800},
];

function Pair({font}: {font: Face}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [faces, setFaces] = useState<(Face | null)[]>([null, null]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !motionOK() || !("IntersectionObserver" in window)) return;
    const timers: number[] = [];
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      [0, 1].forEach((i) => {
        [...PAIR_FACES, null].forEach((face, k) => {
          timers.push(window.setTimeout(() => {
            setFaces((prev) => prev.map((x, j) => (j === i ? face : x)));
          }, i * 160 + k * 170));
        });
      });
    }, {rootMargin: "0px 0px -20% 0px"});
    seen.observe(el);
    return () => {
      seen.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <p className="pair" ref={ref} aria-hidden="true">
      {["Ө", "Ү"].map((ch, i) => {
        const f = faces[i] ?? font;
        return (
          <span
            key   = {ch}
            style = {{fontFamily: family(f), fontWeight: f.displayWeight}}
          >
            {ch}
          </span>
        );
      })}
    </p>
  );
}
