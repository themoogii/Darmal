import {useEffect, useRef, useState, type FormEvent} from "react";
import {Link, createFileRoute} from "@tanstack/react-router";
import {FitWord}               from "../components/FitWord";
import {SiteFoot, SiteNav}     from "../components/Site";
import {
  CATEGORIES, DEFAULT_WORD, FALLBACK_FONT, MAX_WORD, PRESETS, catLabel,
  family, money, motionOK, parseList, shownWord, str, useFonts, wordParam,
  type Face,
} from "../lib/catalog";
import type {Font, FontCategory} from "../server/types";

// The home page: your word, as large as the screen, in every font of the
// collection. All of what you see is in the address — the word, the font,
// the view and the fonts picked to compare — so a link shows the same.
interface HomeSearch {
  ug?   : string;
  font? : string;
  view? : "grid";
  cmp?  : string;
}

export const Route = createFileRoute("/")({
  validateSearch : (s: Record<string, unknown>): HomeSearch => ({
    ug   : str(s.ug),
    font : str(s.font),
    view : s.view === "grid" ? "grid" : undefined,
    cmp  : str(s.cmp),
  }),
  component      : Home,
});

const wordMax = () => window.innerWidth < 760
  ? 240
  : Math.min(460, window.innerHeight * .56);

function Home() {
  const s        = Route.useSearch();
  const navigate = Route.useNavigate();
  const {fonts, loading, failed, retry} = useFonts();
  const list  = fonts.length ? fonts : [FALLBACK_FONT];
  const fi    = Math.max(0, list.findIndex((f) => f.slug === s.font));
  const font  = list[fi];
  const typed = (s.ug ?? DEFAULT_WORD).slice(0, MAX_WORD);
  const word  = shownWord(s.ug);
  const cmp   = parseList(s.cmp);
  const view  = s.view === "grid" ? "grid" : "list";
  const input = useRef<HTMLInputElement>(null);
  const pills = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<FontCategory[]>(["grotesk"]);

  const set = (patch: HomeSearch) => void navigate({
    search      : (prev) => ({...prev, ...patch}),
    replace     : true,
    resetScroll : false,
  });
  const setWord = (w: string) => set({ug: wordParam(w)});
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
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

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

  const onTry = () => {
    window.scrollTo({top: 0, behavior: motionOK() ? "smooth" : "auto"});
    input.current?.focus({preventScroll: true});
    input.current?.select();
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setOpen(CATEGORIES.map((c) => c.id));
    document.getElementById("san")?.scrollIntoView({
      behavior: motionOK() ? "smooth" : "auto",
    });
  };

  return (
    <>
      <SiteNav word={word} cmp={cmp} onTry={onTry} keep />
      <main>
        <div className="wrap hero" id="turshih">
          <FitWord
            tag       = "h1"
            className = "word"
            text      = {word}
            font      = {font}
            maxSize   = {wordMax}
            entrance
          />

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
                onClick    = {() => setFont(fi - 1)}
              >
                ←
              </button>
              {list.map((f, i) => (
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
                onClick    = {() => setFont(fi + 1)}
              >
                →
              </button>
            </div>
          </div>

          <div className="fact">
            <span>
              {fonts.length > 0 && (
                <><a href="#san">{fonts.length} фонт</a> · </>
              )}
              Ө, Ү бүрийг шалгасан{" "}
              <span className="chk" aria-hidden="true">✓</span>
            </span>
            <span className="now">
              <Link
                to     = "/font/$slug"
                params = {{slug: font.slug}}
                search = {{ug: wordParam(word)}}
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
          </div>
        </div>

        <section className="wrap san" id="san">
          <div className="san-head">
            <h2>Фонтын сан</h2>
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
              if (!items.length) return null;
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
                      {items.map((f) => (
                        <FontRow
                          key      = {f.slug}
                          font     = {f}
                          word     = {word}
                          picked   = {cmp.includes(f.slug)}
                          onToggle = {() => toggleCmp(f.slug)}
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
                search    = {{ug: wordParam(word), f: cmp.join(",")}}
              >
                Сонгосон {cmp.length} фонтыг харьцуулах
              </Link>
            </div>
          )}
        </section>

        <section className="check" id="shalgalt">
          <div className="wrap in">
            <div>
              <Pair font={font} />
              <h2>Ө, Ү шалгалт</h2>
              <p>
                Фонт бүрийг санд оруулахын өмнө Ө, Ү-г том, жижиг үсгээр, бүх
                зузаанаар нь хэвлэж, О, У-тай нь зэрэгцүүлэн тавьж шалгадаг.
              </p>
              <p>
                Хөндлөн зураас нь дутуу, муруй эсвэл өөр фонтоос орлож гарсан
                бол тэр фонт санд орохгүй.
              </p>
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
        </section>

        <section className="wrap lic" id="litsenz">
          <h2>Лиценз</h2>
          <ol>
            <li>
              <span className="s">Нээлттэй лицензтэй фонтыг чөлөөтэй тат</span>
              <span className="price">{money(0)}</span>
            </li>
            <li>
              <span className="s">
                Монгол дизайнерын зохиогчийн фонтыг хувийн ажилдаа хэрэглэ
              </span>
              <span className="price">{money(45000)}</span>
            </li>
            <li>
              <span className="s">Мөн фонтыг арилжааны лицензтэй ав</span>
              <span className="price">{money(180000)}</span>
            </li>
            <li>
              <span className="s">
                Фонтын бүтэн гэр бүлийг бүх зузаантай нь ав
              </span>
              <span className="price">{money(320000)}</span>
            </li>
          </ol>
          <p className="note">
            Одоо санд байгаа фонтууд бүгд нээлттэй лицензтэй. Лицензийн
            асуултад Даваа–Баасан 10:00–19:00 хариулна.
          </p>
        </section>

        <section className="wrap send" id="ilgeeh">
          <div className="panel">
            <img
              src     = "/img/1-proof.png"
              width   = {1680}
              height  = {720}
              alt     = "Хэвлэсэн сорилын хуудсан дээр харандаагаар засвар тэмдэглэж буй гар"
              loading = "lazy"
            />
            <div className="txt">
              <h2>Зурсан фонтоо илгээ</h2>
              <div>
                <p>
                  Монгол кириллээ бүрэн зурсан бол илгээгээрэй. Ө, Ү-г нь
                  шалгаад, засах зүйлийг сорилын хуудсан дээр тэмдэглэж
                  буцаана. Тэнцсэн фонт таны нэр, таны сонгосон лицензтэй
                  санд гарна.
                </p>
                <Link className="pill solid" to="/submit">Фонт илгээх</Link>
              </div>
            </div>
          </div>
        </section>

        <SiteFoot word={word} cmp={cmp} onTry={onTry} keep />
      </main>
    </>
  );
}

function FontRow({font, word, picked, onToggle}: {
  font     : Font;
  word     : string;
  picked   : boolean;
  onToggle : () => void;
}) {
  return (
    <div className="fnt">
      <div
        className = "spec"
        style     = {{fontFamily: family(font), fontWeight: font.displayWeight}}
      >
        {word}
      </div>
      <div className="meta">
        <Link
          className = "name"
          to        = "/font/$slug"
          params    = {{slug: font.slug}}
          search    = {{ug: wordParam(word)}}
        >
          {font.name}
        </Link>
        <span className="ok">Ө <b>✓</b> Ү <b>✓</b></span>
        <span className="price">{money(font.price)}</span>
      </div>
      <button
        className    = "pill"
        type         = "button"
        aria-pressed = {picked}
        onClick      = {onToggle}
      >
        {picked ? "Харьцуулалтад нэмсэн" : "Харьцуулалтад нэмэх"}
      </button>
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
