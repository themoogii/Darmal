import {Link} from "@tanstack/react-router";
import {ProximityTitle} from "../components/ProximityTitle";
import {SiteFoot, SiteNav} from "../components/Site";
import {CapabilityFilters, FontSpecimen, CapabilityBadges} from "../components/SpecimenTools";
import {CATEGORIES, coverageLabel, coverageNote, money, parseList, useFonts} from "../lib/catalog";
import type {ExplorerSearch} from "../lib/explorer";
import {FILTERS, matchesNeeds, MONGOLIAN_SAMPLE, needed} from "../lib/specimen";
import {comparisonPicks, togglePick} from "../lib/workflow";

export default function LibraryPage({s, onChange: set}: {
  s: ExplorerSearch;
  onChange: (patch: ExplorerSearch, replace?: boolean) => void;
}) {
  const {fonts, loading, failed, retry} = useFonts();
  const query = (s.q ?? "").trim().toLocaleLowerCase();
  const filtered = fonts.filter((f) => f.name.toLocaleLowerCase().includes(query) && matchesNeeds(f, s));
  const picks = comparisonPicks(s);
  const available = picks.filter((slug) => fonts.some((f) => f.slug === slug));
  const open = s.cats === undefined ? CATEGORIES.map((c) => c.id) : parseList(s.cats);
  const specimen = s.vertical === "on" ? {vertical: "on" as const} : {};
  const sample = s.vertical === "on" ? MONGOLIAN_SAMPLE : "Монгол";
  const activeFilters = needed(s);
  const filtersOpen = s.filters === "on";

  return <>
    <SiteNav />
    <main className="wrap san catalogue-page" id="san">
      <div className="san-head">
        <ProximityTitle as="h1" className="h2">Фонтын сан</ProximityTitle>
        <div className="toggle" role="group" aria-label="Харагдах байдал">
          <button type="button" aria-pressed={s.view === "grid"} onClick={() => set({view: "grid"})}>Тор</button>
          <button type="button" aria-pressed={!s.view} onClick={() => set({view: undefined})}>Жагсаалт</button>
        </div>
      </div>
      <p className="category-intro">Фонтоо хайж, дэмжлэгээр нь шүүгээд сонго. Өөрийн бичвэр болон үсгийн тохиргоог «Үгээр турших» хуудсанд шалгана.</p>
      <div className="library-toolbar">
        <form className="library-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <label className="sr" htmlFor="font-search">Фонтын нэрээр хайх</label>
          <div className="type"><input id="font-search" type="search" value={s.q ?? ""} maxLength={100}
            placeholder="Фонтын нэрээр хайх" autoComplete="off" onChange={(e) => set({q: e.target.value || undefined}, true)} /></div>
        </form>
        <button className="sample-choice disclosure-toggle" type="button" aria-expanded={filtersOpen} aria-controls="library-filters"
          onClick={() => set({filters: filtersOpen ? undefined : "on"})}>
          Дэмжлэгээр шүүх{activeFilters.length ? ` (${activeFilters.length})` : ""}<span aria-hidden="true">{filtersOpen ? "−" : "+"}</span>
        </button>
        <div className="library-preview-choice setting-options" role="group" aria-label="Каталогийн сорьц">
          <span className="setting-label">Сорьц</span>
          <button className="setting-choice" type="button" aria-pressed={!s.vertical} onClick={() => set({vertical: undefined})}>Кирилл</button>
          <button className="setting-choice" type="button" aria-pressed={s.vertical === "on"} onClick={() => set({vertical: "on"})}>Босоо · Монгол бичиг</button>
        </div>
      </div>
      <div id="library-filters" hidden={!filtersOpen}><CapabilityFilters state={s} onChange={set} /></div>
      {!filtersOpen && activeFilters.length > 0 && <div className="active-filter-summary" aria-label="Сонгосон шүүлт">
        {FILTERS.filter((f) => activeFilters.includes(f.id)).map((filter) => <button key={filter.id} className="sample-choice" type="button"
          aria-label={`${filter.label} шүүлт хасах`} onClick={() => set({needs: activeFilters.filter((id) => id !== filter.id).join(",") || undefined})}>{filter.label} ×</button>)}
        <button className="filter-reset" type="button" onClick={() => set({needs: undefined})}>Цэвэрлэх</button>
      </div>}
      {picks.length > 0 && <section className="shortlist" aria-label="Харьцуулах сонголт">
        <h2>Харьцуулах сонголт</h2>
        <div className="card-actions">
          {picks.map((slug) => <button className="sample-choice" type="button" key={slug}
            onClick={() => set({cmp: togglePick(picks, slug)})} aria-label={`${fonts.find((f) => f.slug === slug)?.name ?? "Олдохгүй фонт"} хасах`}>
            {fonts.find((f) => f.slug === slug)?.name ?? "Олдохгүй фонт"} ×
          </button>)}
          <button className="filter-reset" type="button" onClick={() => set({cmp: undefined})}>Бүгдийг цэвэрлэх</button>
          {available.length >= 2 && <Link className="pill solid" to="/compare" search={{...s, f: available.join(","), cmp: available.join(",")}}>Сонгосон {available.length} фонтыг харьцуулах ↗</Link>}
        </div>
        {available.length < 2 && <p className="tool-note">Харьцуулахын тулд сангаас дор хаяж хоёр фонт сонгоно уу.</p>}
        {!loading && !failed && picks.length !== available.length && <p className="tool-note">Зарим сонгосон фонт санд байхгүй байна. Сонголтоос хасаж болно.</p>}
      </section>}
      {loading && <p className="state" role="status">Фонтуудыг ачаалж байна…</p>}
      {failed && <div className="state" role="alert"><p>Фонтын жагсаалт ачаалагдсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
      {!loading && !failed && !filtered.length && <div className="state">
        <p>{fonts.length ? "Хайлт, шүүлтэд тохирох фонт алга." : "Фонтын сан одоогоор хоосон байна."}</p>
        {(s.q || s.needs) && <button className="filter-reset" type="button" onClick={() => set({q: undefined, needs: undefined})}>Хайлт, шүүлт цэвэрлэх</button>}
      </div>}
      <div className={s.view === "grid" ? "is-grid" : undefined}>
        {CATEGORIES.map((category) => {
          const items = filtered.filter((f) => f.category === category.id);
          const expanded = open.includes(category.id);
          return <div className="cat" key={category.id}>
            <button className="cat-h" type="button" aria-expanded={expanded} aria-controls={`category-${category.id}`}
              onClick={() => set({cats: (expanded ? open.filter((c) => c !== category.id) : [...open, category.id]).join(",")})}>
              <span>{category.label}</span><span className="count">{items.length}</span>
            </button>
            {expanded && <div className="cat-b" id={`category-${category.id}`}>
              <p className="category-note">{!loading && !failed && !items.length ? "Энэ ангилалд тохирох фонт алга." : coverageNote(category.id)}</p>
              {items.map((font) => <article className="fnt" key={font.slug}>
                <FontSpecimen font={font} text={sample} state={specimen} />
                <CapabilityBadges font={font} />
                <div className="meta">
                  <Link className="name" to="/font/$slug" params={{slug: font.slug}} search={{...s, font: font.slug}}>{font.name}</Link>
                  <span className="ok">{coverageLabel(font.category)}</span><span className="price">{money(font.price)}</span>
                </div>
                <div className="card-actions">
                  <Link className="pill solid" to="/try" search={{...s, font: font.slug}} aria-label={`${font.name} турших`}>Турших ↗</Link>
                  <Link className="pill" to="/font/$slug" params={{slug: font.slug}} search={{...s, font: font.slug}} aria-label={`${font.name} дэлгэрэнгүй`}>Дэлгэрэнгүй</Link>
                  <button className="sample-choice" type="button" aria-pressed={picks.includes(font.slug)}
                    onClick={() => set({cmp: togglePick(picks, font.slug)})}>{picks.includes(font.slug) ? "Сонгосон · Хасах" : "Харьцуулахад сонгох"}</button>
                </div>
              </article>)}
            </div>}
          </div>;
        })}
      </div>
    </main>
    <SiteFoot />
  </>;
}
