import {DotText} from "./Dots";
import {useEffect, useId} from "react";
import {useRouterState} from "@tanstack/react-router";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {useAuth} from "../lib/auth";
import {auditFont} from "../server/fonts";
import type {CSSProperties} from "react";
import type {Font} from "../server/types";
import {fontStyle, family} from "../lib/catalog";
import {FitWord} from "./FitWord";
import {SupportBadge} from "./SupportBadge";
import {
  FILTERS, FEATURE_TAGS, GLYPHS, GLYPH_ZOOM, MONGOLIAN_SAMPLE, featureSupport, needed,
  specimenLang, specimenStyle, statusText, support, type SpecimenSearch,
} from "../lib/specimen";

type Change = (patch: SpecimenSearch & {ug?: string}, replace?: boolean) => void;
const FEATURE_NAMES = {locl: "Нутгийн хэлбэр", tnum: "Ижил өргөнтэй тоо", smcp: "Жижиг капитель"};

export function CapabilityFilters({state, onChange}: {state: SpecimenSearch; onChange: Change}) {
  const active = needed(state), chosen = active.length + Number(state.styles === "on");
  const detail = {tugrik: "U+20AE", numero: "U+2116", quotes: "U+00AB · U+00BB", traditional: "Үндсэн үсэг · Залгалт"};
  return <fieldset className="font-filter-panel">
    <legend className="sr">Үсгийн дэмжлэгээр шүүх</legend>
    {chosen > 1 && <div className="filter-heading">
      <button className="filter-reset" type="button" aria-label="Шүүлт цэвэрлэх"
        onClick={() => onChange({needs: undefined, styles: undefined})}>
        Цэвэрлэх ({chosen})
      </button>
    </div>}
    <div className="filter-options">
      {FILTERS.map((f) => <label className="filter-option" key={f.id} data-checked={active.includes(f.id)}>
        <input className="filter-input" type="checkbox" checked={active.includes(f.id)} aria-label={`${f.label} бүхий фонт`}
          onChange={() => {
            const next = active.includes(f.id) ? active.filter((id) => id !== f.id) : [...active, f.id];
            onChange({needs: next.join(",") || undefined});
          }} />
        <span className="filter-checkbox" aria-hidden="true">{active.includes(f.id) ? "✓" : ""}</span>
        <span className="filter-copy"><strong>{f.label}</strong><span>{detail[f.id]}</span></span>
      </label>)}
      <label className="filter-option" data-checked={state.styles === "on"}>
        <input className="filter-input" type="checkbox" checked={state.styles === "on"} aria-label="Олон загвартай гэр бүл"
          onChange={() => onChange({styles: state.styles === "on" ? undefined : "on"})} />
        <span className="filter-checkbox" aria-hidden="true">{state.styles === "on" ? "✓" : ""}</span>
        <span className="filter-copy"><strong>Гэр бүл</strong><span>2 ба түүнээс олон загвар</span></span>
      </label>
    </div>
    <p className="tool-note filter-note">Сонгосон тэмдэг, бичигтэй фонтоор шүүнэ.</p>
  </fieldset>;
}

export function SpecimenControls({state, onChange, font}: {state: SpecimenSearch; onChange: Change; font?: Font}) {
  const panelId = useId();
  const expanded = state.settings === "on";
  const summary = [state.locl === "off" && "locl унтраалттай", state.tnum === "on" && "tnum", state.smcp === "on" && "smcp",
    state.lang && {ru: "Орос", bg: "Болгар", sr: "Серб"}[state.lang]].filter(Boolean).join(" · ");
  return <div className="specimen-tools" role="group" aria-label="Сорьцын тохиргоо">
    <div className="specimen-toolbar">
      <div className="setting-options specimen-direction" role="group" aria-label="Сорьцын чиглэл">
        <div className="setting-options">
          <button className="setting-choice" type="button" aria-pressed={!state.vertical} onClick={() => onChange({vertical: undefined})}>Хэвтээ</button>
          <button className="setting-choice" type="button" aria-pressed={state.vertical === "on"} onClick={() => onChange({vertical: "on"})}>Монгол бичиг</button>
        </div>
      </div>
      <button className="sample-choice disclosure-toggle" type="button" aria-expanded={expanded} aria-controls={panelId}
        onClick={() => onChange({settings: expanded ? undefined : "on"})}>Хэл ба үсгийн тохиргоо<span aria-hidden="true">{expanded ? "−" : "+"}</span></button>
    </div>
    {!expanded && summary && <p className="tool-note settings-summary">Сонголт: {summary}</p>}
    <div id={panelId} hidden={!expanded}>
      <div className="setting-row" role="group" aria-label="OpenType боломжууд">
        <span className="setting-label">OpenType</span>
        <div className="setting-options feature-options">
          {FEATURE_TAGS.map((tag) => {
            const available = font ? featureSupport(font.capabilities, tag, state) : null;
            const on = tag === "locl" ? state.locl !== "off" : state[tag] === "on";
            return <button className="feature-control" type="button" key={tag} aria-pressed={on && available !== false}
              disabled={available === false} onClick={() => onChange(tag === "locl" ? {locl: on ? "off" : undefined} : {[tag]: on ? undefined : "on"})}>
              <span className="feature-copy"><span>{FEATURE_NAMES[tag]} <span className="feature-tag">{tag}</span></span>
                {font && <SupportBadge label={FEATURE_NAMES[tag]} value={available} iconOnly />}
              </span>
              <span className="feature-switch" aria-hidden="true" />
            </button>;
          })}
        </div>
      </div>
      <div className="setting-row" role="group" aria-label="Кирилл хэлний хувилбар">
        <span className="setting-label">Кирилл хэл</span>
        <div className="setting-options">
          {([['mn', 'Монгол'], ['ru', 'Орос'], ['bg', 'Болгар'], ['sr', 'Серб']] as const).map(([lang, label]) =>
            <button className="setting-choice" key={lang} type="button" aria-pressed={(state.lang ?? "mn") === lang}
              onClick={() => onChange({lang: lang === "mn" ? undefined : lang})}>{label}</button>)}
        </div>
      </div>
      <div className="setting-row" role="group" aria-label="Турших бичвэр">
        <span className="setting-label">Сорил</span>
        <div className="setting-options">
          <button className="sample-choice" type="button" onClick={() => onChange({vertical: undefined, ug: "1 111,00 ₮ № 25"})}>₮ · Тоо</button>
          <button className="sample-choice" type="button" onClick={() => onChange({vertical: undefined, ug: "«Өвөл» бгдпт Аа"})}>« » · Кирилл</button>
          <button className="sample-choice" type="button" onClick={() => onChange({vertical: "on", ug: MONGOLIAN_SAMPLE})}>Монгол бичиг</button>
        </div>
      </div>
      <p className="tool-note">locl нь сонгосон хэлээс хамаарна. «Шалгаагүй» нь баталгаажаагүй дэмжлэг.</p>
    </div>
  </div>;
}

export function CapabilityBadges({font}: {font: Font}) {
  return <div className="capability-badges" aria-label={`${font.name} дэмжлэг`}>
    {FILTERS.map((f) => {
      const available = support(font, f.id);
      const symbol = f.id === "tugrik" ? "₮" : f.id === "numero" ? "№" : f.id === "quotes" ? "« »" : "Монгол бичиг";
      return <SupportBadge key={f.id} label={symbol} value={available} />;
    })}
  </div>;
}

const wordMax = () => Math.min(
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--word-fit-max")),
  window.innerHeight * .4,
);
export function FontSpecimen({font, text, state, hero = false, tag = "p", className = "spec", weight, faceStyle}: {
  font: Font; text: string; state: SpecimenSearch; hero?: boolean; tag?: "h1" | "p"; className?: string; weight?: number; faceStyle?: "normal" | "italic";
}) {
  const style: CSSProperties = {...specimenStyle(state), fontFamily: family(font), fontStyle: faceStyle ?? fontStyle(font, weight ?? font.displayWeight), fontWeight: weight ?? font.displayWeight};
  if (state.vertical === "on") {
    const supported = support(font, "traditional");
    return <div className={`vertical-stage ${hero ? "vertical-hero" : ""}`}>
      {hero && tag === "h1" && <h1 className="sr">{font.name} · Монгол бичиг</h1>}
      {supported === false ? <div className="missing-script"><SupportBadge label="Монгол бичиг" value={false} /></div> :
        <p className="vertical-specimen" lang="mn-Mong" style={style}>{text}</p>}
      {supported !== false && <span className="vertical-status"><SupportBadge label="Монгол бичиг" value={supported} /></span>}
    </div>;
  }
  if (hero) return <><FitWord text={text} font={font} maxSize={wordMax} tag={tag}
    className="word" continuous lang={specimenLang(state)} style={style} /><MissingGlyphNotice font={font} text={text} /></>;
  return <><p className={className} lang={specimenLang(state)} style={style}>{text}</p><MissingGlyphNotice font={font} text={text} /></>;
}

export function MissingGlyphNotice({font, text}: {font: Font; text: string}) {
  const missing = [...new Set(Array.from(text).filter((ch) => font.capabilities?.glyphs[ch] === false))];
  return missing.length ? <p className="native-missing">Дутуу үсэг: {missing.join(" ")}. Орлуулах фонт харагдаж болно.</p> : null;
}

export function GlyphInspector({font, state, onChange}: {font: Font; state: SpecimenSearch; onChange: Change}) {
  const zoomId = useId();
  const zoom = state.zoom ?? GLYPH_ZOOM.default;
  const hash = useRouterState({select: (r) => r.location.hash});
  useEffect(() => {
    if (hash !== "glyphs") return;
    let alive = true;
    const scroll = () => {if (alive) document.getElementById("glyphs")?.scrollIntoView({block: "start"});};
    const frame = requestAnimationFrame(scroll);
    void document.fonts.ready.then(scroll);
    return () => {alive = false; cancelAnimationFrame(frame);};
  }, [hash, font.slug]);
  const {user} = useAuth();
  const client = useQueryClient();
  const audit = useMutation({mutationFn: () => auditFont({data: {id: font.id}}),
    onSuccess: () => client.invalidateQueries({queryKey: ["fonts"]})});
  const glyph = state.glyph ?? "₮";
  const checked = font.capabilities?.glyphs[glyph];
  const code = `U+${glyph.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`;
  const style = {...specimenStyle(state), fontFamily: family(font), fontStyle: fontStyle(font, font.displayWeight), fontWeight: font.displayWeight};
  return <section className="glyph-inspector" aria-label="Глифийг ойроос шалгах" id="glyphs">
    <div className="san-head"><h2>Үсгийн дэмжлэг</h2></div>
    <div className="glyph-options" role="group" aria-label="Шалгах глиф">
      {GLYPHS.map((ch) => <button className="pill" type="button" key={ch} aria-pressed={glyph === ch}
        onClick={() => onChange({glyph: ch})}><span className={/[\u1800-\u18af]/.test(ch) ? "glyph-script-choice" : undefined}>{ch}</span></button>)}
    </div>
    <div className="glyph-layout">
      <div className="glyph-closeup" style={{"--glyph-scale": zoom / 100} as CSSProperties} aria-label={`${glyph} ${code}: ${statusText(checked)}`}>
        <span style={checked === false ? undefined : style}>{checked === false ? "□" : glyph}</span>
      </div>
      <div className="glyph-facts">
        <p><strong>{glyph} · {code}</strong></p><SupportBadge label={glyph} value={checked} />
        <div className="support-legend" aria-label="Тэмдгийн тайлбар">
          <span>✓ Байгаа</span><span>× Байхгүй</span><span>? Шалгаагүй</span>
        </div>
        {checked === false && <p>Фонтын файлд энэ глиф алга. Өөр фонтоор орлуулахгүй.</p>}
        {checked === undefined && <p>Өөр фонтын орлуулсан глиф харагдаж болох тул дэмжлэг гэж тооцохгүй.</p>}
        {font.capabilities && <p>Шалгасан зузаан: {font.capabilities.weight} · {new Date(font.capabilities.checkedAt).toLocaleDateString("mn-MN")}</p>}
        <div className="glyph-zoom">
          <div className="glyph-zoom-label"><label htmlFor={zoomId}>Глифийн хэмжээ</label><output htmlFor={zoomId}><DotText>{`${zoom}%`}</DotText></output></div>
          <input id={zoomId} type="range" min={GLYPH_ZOOM.min} max={GLYPH_ZOOM.max} step={1} value={zoom}
            aria-valuetext={`${zoom}%`} onChange={(e) => {
              const value = Number(e.currentTarget.value);
              onChange({zoom: value === GLYPH_ZOOM.default ? undefined : value}, true);
            }} />
        </div>
        <p className="glyph-context" lang={state.lang ?? "mn"} style={style}>«Өвөлжөө» № 25<br />1 111,00 ₮<br />2 888,00 ₮<br />улаанбаатар бгдпт</p>
        <MissingGlyphNotice font={font} text="«Өвөлжөө» № 25 1 111,00 ₮ улаанбаатар бгдпт" />
        <p className="tool-note">Дэмжлэг болон үсгийн хэлбэрийг тусад нь шалгаарай.</p>
        {user?.role === "admin" && <button type="button" className="pill" disabled={audit.isPending}
          onClick={() => audit.mutate()}>{audit.isPending ? "Шалгаж байна…" : "Дэмжлэг дахин шалгах"}</button>}
        {audit.isError && <p className="tool-note" role="alert">{audit.error instanceof Error ? audit.error.message : "Дэмжлэгийг шалгаж чадсангүй."}</p>}
      </div>
    </div>
  </section>;
}
