import {useEffect} from "react";
import {useRouterState} from "@tanstack/react-router";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {useAuth} from "../lib/auth";
import {auditFont} from "../server/fonts";
import type {CSSProperties} from "react";
import type {Font} from "../server/types";
import {family} from "../lib/catalog";
import {FitWord} from "./FitWord";
import {
  FILTERS, FEATURE_TAGS, GLYPHS, MONGOLIAN_SAMPLE, featureSupport, needed,
  specimenLang, specimenStyle, statusText, support, type SpecimenSearch,
} from "../lib/specimen";

type Change = (patch: SpecimenSearch & {ug?: string}) => void;
const FEATURE_NAMES = {locl: "Нутгийн хэлбэр", tnum: "Ижил өргөнтэй тоо", smcp: "Жижиг капитель"};

export function CapabilityFilters({state, onChange}: {state: SpecimenSearch; onChange: Change}) {
  const active = needed(state);
  return <div className="specimen-filters" role="group" aria-label="Үсгийн дэмжлэгээр шүүх">
    <span className="tool-label">Дэмжлэгээр шүүх</span>
    {FILTERS.map((f) => <button type="button" className="pill" key={f.id} aria-pressed={active.includes(f.id)} onClick={() => {
      const next = active.includes(f.id) ? active.filter((id) => id !== f.id) : [...active, f.id];
      onChange({needs: next.join(",") || undefined});
    }}>{f.label}</button>)}
    {active.length > 0 && <button className="pill" type="button" onClick={() => onChange({needs: undefined})}>Шүүлт цэвэрлэх</button>}
    <p className="tool-note filter-note">Шүүлт нь сорьцын зузаанд шалгасан дэмжлэгийг ашиглана. Монгол бичигт үндсэн үсэг болон залгалтын хэлбэрийг шалгана.</p>
  </div>;
}

export function SpecimenControls({state, onChange, font}: {state: SpecimenSearch; onChange: Change; font?: Font}) {
  return <div className="specimen-tools">
    <div className="tool-row" role="group" aria-label="Сорьцын чиглэл">
      <span className="tool-label">Чиглэл</span>
      <button className="pill" type="button" aria-pressed={!state.vertical} onClick={() => onChange({vertical: undefined})}>Хэвтээ</button>
      <button className="pill" type="button" aria-pressed={state.vertical === "on"} onClick={() => onChange({vertical: "on"})}>Босоо · Монгол бичиг</button>
    </div>
    <div className="tool-row" role="group" aria-label="OpenType боломжууд">
      <span className="tool-label">OpenType</span>
      {FEATURE_TAGS.map((tag) => {
        const available = font ? featureSupport(font.capabilities, tag, state) : null;
        const on = tag === "locl" ? state.locl !== "off" : state[tag] === "on";
        return <button className="pill feature-toggle" type="button" key={tag} aria-pressed={on && available !== false}
          disabled={available === false} onClick={() => onChange(tag === "locl" ? {locl: on ? "off" : undefined} : {[tag]: on ? undefined : "on"})}>
          {FEATURE_NAMES[tag]} · {tag}{font && <span className="feature-status">{statusText(available)}</span>}
        </button>;
      })}
    </div>
    <div className="tool-row" role="group" aria-label="Кирилл хэлний хувилбар">
      <span className="tool-label">Кирилл хэл</span>
      {([['mn', 'Монгол'], ['ru', 'Орос'], ['bg', 'Болгар'], ['sr', 'Серб']] as const).map(([lang, label]) =>
        <button className="pill" key={lang} type="button" aria-pressed={(state.lang ?? "mn") === lang}
          onClick={() => onChange({lang: lang === "mn" ? undefined : lang})}>{label}</button>)}
    </div>
    <div className="tool-row" role="group" aria-label="Турших бичвэр">
      <span className="tool-label">Сорил</span>
      <button className="pill" type="button" onClick={() => onChange({vertical: undefined, ug: "1 111,00 ₮ № 25"})}>₮ · Тоо</button>
      <button className="pill" type="button" onClick={() => onChange({vertical: undefined, ug: "«Өвөл» бгдпт Аа"})}>« » · Кирилл</button>
      <button className="pill" type="button" onClick={() => onChange({vertical: "on", ug: MONGOLIAN_SAMPLE})}>Монгол бичиг</button>
    </div>
    <p className="tool-note">locl нь сонгосон хэлээс хамаарна. Боломжгүй feature-ийг хөтөч дуурайлган үүсгэхгүй. Шалгаагүй дэмжлэг баталгаатай гэсэн үг биш.</p>
  </div>;
}

export function CapabilityBadges({font}: {font: Font}) {
  return <div className="capability-badges" aria-label={`${font.name} дэмжлэг`}>
    {FILTERS.map((f) => <span key={f.id} data-support={String(support(font, f.id))}>
      {f.id === "tugrik" ? "₮" : f.id === "numero" ? "№" : f.id === "quotes" ? "« »" : "Монгол бичиг"}: {statusText(support(font, f.id))}
    </span>)}
  </div>;
}

const wordMax = () => window.innerWidth < 760 ? 240 : Math.min(460, window.innerHeight * .56);
export function FontSpecimen({font, text, state, hero = false, tag = "p", className = "spec", weight}: {
  font: Font; text: string; state: SpecimenSearch; hero?: boolean; tag?: "h1" | "p"; className?: string; weight?: number;
}) {
  const style: CSSProperties = {...specimenStyle(state), fontFamily: family(font), fontWeight: weight ?? font.displayWeight};
  if (state.vertical === "on") {
    const supported = support(font, "traditional");
    return <div className={`vertical-stage ${hero ? "vertical-hero" : ""}`}>
      {hero && tag === "h1" && <h1 className="sr">{font.name} · Монгол бичиг</h1>}
      {supported === false ? <p className="missing-script">Монгол бичиг дэмждэггүй</p> :
        <p className="vertical-specimen" lang="mn-Mong" style={style}>{text}</p>}
      <span className="vertical-status">Монгол бичиг · {statusText(supported)}</span>
    </div>;
  }
  if (hero) return <><FitWord text={text} font={font} maxSize={wordMax} tag={tag}
    className="word" continuous lang={specimenLang(state)} style={style} /><MissingGlyphNotice font={font} text={text} /></>;
  return <><p className={className} lang={specimenLang(state)} style={style}>{text}</p><MissingGlyphNotice font={font} text={text} /></>;
}

export function MissingGlyphNotice({font, text}: {font: Font; text: string}) {
  const missing = [...new Set(Array.from(text).filter((ch) => font.capabilities?.glyphs[ch] === false))];
  return missing.length ? <p className="native-missing">Эх фонтод алга: {missing.join(" ")}. Хөтөч өөр фонтоор орлуулж болно.</p> : null;
}

export function GlyphInspector({font, state, onChange}: {font: Font; state: SpecimenSearch; onChange: Change}) {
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
  const style = {...specimenStyle(state), fontFamily: family(font), fontWeight: font.displayWeight};
  return <section className="glyph-inspector" aria-label="Глифийг ойроос шалгах" id="glyphs">
    <div className="san-head"><h2>Глифийг ойроос</h2><span>{font.name}</span></div>
    <div className="glyph-options" role="group" aria-label="Шалгах глиф">
      {GLYPHS.map((ch) => <button className="pill" type="button" key={ch} aria-pressed={glyph === ch}
        onClick={() => onChange({glyph: ch})}><span className={/[\u1800-\u18af]/.test(ch) ? "glyph-script-choice" : undefined}>{ch}</span></button>)}
    </div>
    <div className="glyph-layout">
      <div className={`glyph-closeup ${state.zoom === "large" ? "glyph-large" : ""}`} aria-label={`${glyph} ${code}: ${statusText(checked)}`}>
        <span style={checked === false ? undefined : style}>{checked === false ? "□" : glyph}</span>
      </div>
      <div className="glyph-facts">
        <p><strong>{glyph} · {code}</strong></p><p>{statusText(checked)}</p>
        {checked === false && <p>Фонтын файлд энэ глиф алга. Өөр фонтоор орлуулахгүй.</p>}
        {checked === undefined && <p>Өөр фонтын орлуулсан глиф харагдаж болох тул дэмжлэг гэж тооцохгүй.</p>}
        {font.capabilities && <p>Шалгасан зузаан: {font.capabilities.weight} · {new Date(font.capabilities.checkedAt).toLocaleDateString("mn-MN")}</p>}
        <div className="tool-row" role="group" aria-label="Глифийн хэмжээ">
          <button className="pill" type="button" aria-pressed={!state.zoom} onClick={() => onChange({zoom: undefined})}>Том</button>
          <button className="pill" type="button" aria-pressed={state.zoom === "large"} onClick={() => onChange({zoom: "large"})}>Маш том</button>
        </div>
        <p className="glyph-context" lang={state.lang ?? "mn"} style={style}>«Өвөлжөө» № 25<br />1 111,00 ₮<br />2 888,00 ₮<br />улаанбаатар бгдпт</p>
        <MissingGlyphNotice font={font} text="«Өвөлжөө» № 25 1 111,00 ₮ улаанбаатар бгдпт" />
        <p className="tool-note">Хэлбэр, өргөн, зайг өөрөө харьцуулна. Файлд глиф байгаа нь зураглалын чанарын үнэлгээ биш.</p>
        {user?.role === "admin" && <button type="button" className="pill" disabled={audit.isPending}
          onClick={() => audit.mutate()}>{audit.isPending ? "Шалгаж байна…" : "Дэмжлэг дахин шалгах"}</button>}
        {audit.isError && <p className="tool-note" role="alert">{audit.error instanceof Error ? audit.error.message : "Дэмжлэгийг шалгаж чадсангүй."}</p>}
      </div>
    </div>
  </section>;
}
