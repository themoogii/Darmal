import {DotMark, DotText} from "../components/Dots";
import {useSavedLibrary, SavedLibraryPanel, SaveFontActions} from "../components/SavedLibrary";
import {CompareToggle, positionHint} from "../components/CompareToggle";
import {LoadingState} from "../components/LoadingState";
import {useState} from "react";
import {Link} from "@tanstack/react-router";
import {ProximityTitle} from "../components/ProximityTitle";
import {ScriptSwitch} from "../components/ui/ScriptSwitch";
import {SiteFoot, SiteNav} from "../components/Site";
import {CapabilityFilters, FontSpecimen, CapabilityBadges} from "../components/SpecimenTools";
import {CATEGORIES, licenseName, money, parseList, useFonts} from "../lib/catalog";
import type {ExplorerSearch} from "../lib/explorer";
import {styleCount, stylesOf} from "../lib/family";
import type {Font} from "../server/types";
import {FILTERS, matchesLibraryFont, MONGOLIAN_SAMPLE, needed, support} from "../lib/specimen";
import {comparisonPicks, togglePick} from "../lib/workflow";

/** The styles of a small family, each opening in the tester. */
function StyleLinks({font, s}: {font: Font; s: ExplorerSearch}) {
  const styles = stylesOf(font);
  if (styles.length < 2 || styles.length > 4) return null;
  return <p className="library-styles">{styles.map(style => <Link key={style.key} to="/try" search={{...s, font: font.slug, mode: undefined, face: style.key}}
    aria-label={`${font.name} ${style.name} турших`}>{style.name}</Link>)}</p>;
}

/** Rows drawn per group at a time; each one downloads its own font. */
const PAGE = 48;

export default function LibraryPage({s, onChange: set}: {
  s: ExplorerSearch;
  onChange: (patch: ExplorerSearch, replace?: boolean) => void;
}) {
  const {fonts, loading, failed, retry} = useFonts();
  const saved = useSavedLibrary();
  const [pages, setPages] = useState<Record<string, number>>({});
  const savedIds = s.saved === "favourites" ? saved.data?.favourites : s.saved === "collections" ? saved.data?.collections.find(c => c.id === s.collection)?.fontIds : undefined;
  const filtered = fonts.filter((font) => matchesLibraryFont(font, s) && (!s.saved || !!savedIds?.includes(font.id)));
  const picks = comparisonPicks({cmp: s.cmp});
  const available = picks.filter((slug) => fonts.some((f) => f.slug === slug));
  // A link can ask for one group; otherwise every group that has fonts is shown.
  const only = parseList(s.cats);
  const groups = CATEGORIES.filter(category => only.length ? only.includes(category.id) : filtered.some(font => font.category === category.id));
  const visibleSlugs = new Set(filtered.filter((font) => groups.some(group => group.id === font.category)).map((font) => font.slug));
  const specimen = s.vertical === "on" ? {vertical: "on" as const} : {};
  const sample = s.vertical === "on" ? MONGOLIAN_SAMPLE : "Монгол";
  const activeFilters = needed(s), filterCount = activeFilters.length + Number(s.styles === "on");
  const filtersOpen = s.filters === "on";

  return <>
    <SiteNav />
    <main className="wrap san catalogue-page" id="san">
      <div className="san-head">
        <ProximityTitle as="h1" className="h2">Фонтын сан</ProximityTitle>
        <div className="toggle view-toggle" role="group" aria-label="Харагдах байдал">
          <button className="hardware-icon" type="button" aria-label="Тор" aria-pressed={s.view === "grid"} onClick={() => set({view: "grid"})}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span className="view-toggle-hint" aria-hidden="true">Тор</span>
          </button>
          <button className="hardware-icon" type="button" aria-label="Жагсаалт" aria-pressed={!s.view} onClick={() => set({view: undefined})}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M9 6h12M9 12h12M9 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" />
            </svg>
            <span className="view-toggle-hint" aria-hidden="true">Жагсаалт</span>
          </button>
        </div>
      </div>
      <SavedLibraryPanel saved={saved} s={s} onChange={set} />
      <div className="library-toolbar">
        <form className="library-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <label className="sr" htmlFor="font-search">Фонтын нэрээр хайх</label>
          <div className="type"><input id="font-search" type="search" value={s.q ?? ""} maxLength={100}
            placeholder="Фонтын нэрээр хайх" autoComplete="off" onChange={(e) => set({q: e.target.value || undefined}, true)} /></div>
        </form>
        <button className="sample-choice library-filter-toggle hardware-icon" type="button" aria-expanded={filtersOpen} aria-controls="library-filters"
          aria-label={`Дэмжлэгээр шүүх${filterCount ? ` · ${filterCount} сонгосон` : ""}`} data-active={filterCount > 0}
          onPointerEnter={(e) => positionHint(e.currentTarget, ".view-toggle-hint")} onFocus={(e) => positionHint(e.currentTarget, ".view-toggle-hint")}
          onClick={() => set({filters: filtersOpen ? undefined : "on"})}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" />
          </svg>
          {filterCount > 0 && <span className="library-filter-count" aria-hidden="true">{filterCount}</span>}
          <span className="view-toggle-hint" aria-hidden="true">Дэмжлэгээр шүүх</span>
        </button>
        <div className="library-preview-choice setting-options" role="group" aria-label="Бичгээр шүүх">
          <ScriptSwitch checked={s.vertical === "on"} onCheckedChange={(checked) => set({vertical: checked ? "on" : undefined})} />
        </div>
      </div>
      <div id="library-filters" hidden={!filtersOpen}><CapabilityFilters state={s} onChange={set} /></div>
      {!filtersOpen && filterCount > 0 && <div className="active-filter-summary" aria-label="Сонгосон шүүлт">
        {FILTERS.filter((f) => activeFilters.includes(f.id)).map((filter) => <button key={filter.id} className="sample-choice" type="button"
          aria-label={`${filter.label} шүүлт хасах`} onClick={() => set({needs: activeFilters.filter((id) => id !== filter.id).join(",") || undefined})}>{filter.label} ×</button>)}
        {s.styles === "on" && <button className="sample-choice" type="button" aria-label="Гэр бүлийн шүүлт хасах" onClick={() => set({styles: undefined})}>Гэр бүл ×</button>}
        {filterCount > 1 && <button className="filter-reset" type="button" onClick={() => set({needs: undefined, styles: undefined})}>Цэвэрлэх</button>}
      </div>}
      {loading && <LoadingState label="Фонтуудыг ачаалж байна…" />}
      {failed && <div className="state" role="alert"><p>Фонтын жагсаалт ачаалагдсангүй.</p><button className="pill" type="button" onClick={retry}>Дахин оролдох</button></div>}
      {!loading && !failed && (!s.saved || (saved.user && saved.query.isSuccess)) && !filtered.length && <div className="state">
        <p>{s.saved ? "No fonts here yet. Save fonts from All fonts, or adjust your search and filters." : !fonts.length ? "Фонтын сан одоогоор хоосон байна." : s.vertical === "on" && !fonts.some((font) => support(font, "traditional") === true)
          ? "Монгол бичгийн баталгаажсан фонт одоогоор алга." : "Хайлт, шүүлтэд тохирох фонт алга."}</p>
      </div>}
      <div className={s.view === "grid" ? "is-grid" : undefined}>
        {groups.map((category) => {
          const items = filtered.filter((f) => f.category === category.id);
          const shown = PAGE * (pages[category.id] ?? 1);
          return <section className="cat" key={category.id} aria-labelledby={`category-${category.id}`}>
            <div className="cat-title"><h2 id={`category-${category.id}`}>{category.label}</h2><span className="count"><DotText large>{items.length}</DotText></span>
              {only.length > 0 && <button className="filter-reset" type="button" onClick={() => set({cats: undefined})}>Бүх фонтыг үзэх</button>}</div>
            <div className="cat-b">
              {!loading && !failed && !items.length && fonts.length > 0 && <p className="category-note">Энэ ангилалд фонт алга.</p>}
              {items.slice(0, shown).map((font) => <article className="fnt" key={font.slug}>
                <div className="library-specimen" data-traditional={String(support(font, "traditional"))}>
                  <FontSpecimen font={font} text={sample} state={specimen} />
                </div>
                <div className="library-font-identity">
                  <h3 className="library-font-name"><Link className="name" to="/font/$slug" params={{slug: font.slug}} search={{...s, font: font.slug}}>{font.name}</Link></h3>
                  <div className="library-font-details">
                    {font.designerName && <span>{font.designerName}</span>}
                    <span><DotText>{stylesOf(font).length}</DotText> загвар</span>
                    <span className="library-license-tag">{licenseName(font)}</span>
                  </div>
                  <StyleLinks font={font} s={s} />
                  <div className="library-stickers">
                    <CapabilityBadges font={font} />
                  </div>
                </div>
                <div className="library-card-end">
                  {font.price > 0 && <span className="price">{money(font.price)}</span>}
                  <SaveFontActions font={font} saved={saved} />
                  <div className="card-actions">
                    <Link className="pill solid library-try" to="/try" search={{...s, font: font.slug, mode: undefined}} aria-label={`${font.name} турших`}>Турших <DotMark name="out" /></Link>
                    <CompareToggle name={font.name} selected={picks.includes(font.slug)}
                      onToggle={() => set({cmp: togglePick(picks, font.slug)})} />
                  </div>
                </div>
              </article>)}
            </div>
            {items.length > shown && <div className="card-actions library-more"><button className="pill" type="button"
              onClick={() => setPages((old) => ({...old, [category.id]: (old[category.id] ?? 1) + 1}))}>Дараагийн {Math.min(PAGE, items.length - shown)} фонт</button>
              <span className="tool-note">{shown} / {items.length}</span></div>}
          </section>;
        })}
      </div>
      {picks.length > 0 && <section className="shortlist" aria-label="Харьцуулах сонголт">
        <h2>Харьцуулах сонголт</h2>
        <div className="card-actions">
          {picks.map((slug) => visibleSlugs.has(slug)
            ? <span className="shortlist-name" key={slug}>{fonts.find((f) => f.slug === slug)?.name}</span>
            : <button className="sample-choice" type="button" key={slug}
            onClick={() => set({cmp: togglePick(picks, slug)})} aria-label={`${fonts.find((f) => f.slug === slug)?.name ?? "Олдохгүй фонт"} хасах`}>
            {fonts.find((f) => f.slug === slug)?.name ?? "Олдохгүй фонт"} ×
          </button>)}
          {picks.length > 1 && <button className="filter-reset" type="button" onClick={() => set({cmp: undefined})}>Бүгдийг цэвэрлэх</button>}
        </div>
        <Link className="pill solid" to="/try" search={{...s, mode: "compare"}}>Харьцуулж турших <DotMark name="out" /></Link>
        {available.length < 2 && <p className="tool-note">Харьцуулахын тулд сангаас дор хаяж хоёр фонт сонгоно уу.</p>}
        {!loading && !failed && picks.length !== available.length && <p className="tool-note">Зарим сонгосон фонт санд байхгүй байна. Сонголтоос хасаж болно.</p>}
      </section>}
    </main>
    <SiteFoot />
  </>;
}
