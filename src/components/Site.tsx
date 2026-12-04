import {Link, useSearch, useParams} from "@tanstack/react-router";
import HalftoneWordmarkFooter from "./HalftoneWordmarkFooter";
import {wordParam} from "../lib/catalog";
import {explorerSearch} from "../lib/explorer";
import {comparisonPicks} from "../lib/workflow";
import {useAuth} from "../lib/auth";
import {SoundToggle} from "./SoundControls";

// The menu at the top and the close at the foot — the same on every page.

interface Props {
  /** The word being tried: it travels with the person from page to page. */
  word?  : string;
  /** Fonts picked for comparison (slugs). */
  cmp?   : string[];
}

const pageActiveOptions = {exact: true, includeSearch: false} as const;

function useLinks({word, cmp}: Props) {
  const current = useSearch({strict: false}) as Record<string, unknown>;
  const state = explorerSearch(current);
  const route = useParams({strict: false}) as {slug?: string};
  const ug = word === undefined ? state.ug : wordParam(word);
  const picks = cmp ?? comparisonPicks({cmp: state.cmp});
  const shared = {...state, font: route.slug ?? state.font, ug, cmp: picks.length ? picks.join(",") : undefined};
  const compare = {...shared, f: picks.join(",")};
  // A family reference belongs to the library, while the tester owns /try.
  const libraryInactiveProps = {"aria-current": route.slug ? "location" as const : undefined};
  return {shared, compare, count: picks.length, libraryInactiveProps};
}

export function SiteNav(props: Props) {
  const {user} = useAuth();
  const {shared, compare, count: n, libraryInactiveProps} = useLinks(props);
  return (
    <header className="wrap top">
      <div className="site-identity">
        <Link activeOptions={pageActiveOptions} className="brand desktop-brand" to="/" search={shared} aria-label="Дармал · Нүүр хуудас">Дармал</Link>
        <span className="brand phone-only">Дармал</span>
      </div>
      <Link activeOptions={pageActiveOptions} className="pill phone-only phone-play" to="/play" search={shared} aria-label="Стрессээ тайлах">Тайлах</Link>
      {user?.role === "admin" && <Link className="pill phone-only phone-admin" to="/admin" search={{}}>Удирдлага</Link>}
      <nav aria-label="Үндсэн цэс">
        <Link activeOptions={pageActiveOptions} className="pill page phone-only phone-discover" to="/" search={shared}>
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></svg>
          Нээх
        </Link>
        <Link activeOptions={pageActiveOptions} inactiveProps={libraryInactiveProps} className="pill page" to="/fonts" search={shared} aria-label="Фонтын сан">
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" /></svg>
          <span className="nav-label-wide">Фонтын сан</span><span className="nav-label-short" aria-hidden="true">Сан</span>
        </Link>
        <Link
          activeOptions={pageActiveOptions}
          className = "pill page"
          to        = "/try"
          search    = {shared}
          aria-label = "Үгээр турших"
        >
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M4 4h16M12 4v16M8 20h8M4 4v3M20 4v3" /></svg>
          <span className="nav-label-wide">Үгээр турших</span><span className="nav-label-short" aria-hidden="true">Турших</span>
        </Link>
        <Link activeOptions={pageActiveOptions} className="pill page" to="/compare" search={compare} aria-label={`Харьцуулах${n ? ` · ${n}` : ""}`}>
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M3 4h7v16H3zM14 4h7v16h-7z" /></svg>
          <span>Харьцуулах{n > 0 && <span className="n">{n}</span>}</span>
        </Link>
        <Link activeOptions={pageActiveOptions} className="pill page desktop-play" to="/play" search={shared} aria-label="Стрессээ тайлах">
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 12c0-6 8-9 8-3s8 3 8-3M4 18c0-6 8-9 8-3s8 3 8-3" /></svg>
          <span className="nav-label-wide">Стрессээ тайлах</span><span className="nav-label-short" aria-hidden="true">Тайлах</span>
        </Link>
        {user?.role === "admin" && <Link activeOptions={pageActiveOptions} className="pill page desktop-admin" to="/admin" search={{}}>
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M3 3h18v18H3zM3 9h18M9 9v12" /></svg>
          Удирдлага
        </Link>}
      </nav>
    </header>
  );
}

export function SiteFoot(props: Props) {
  const {shared} = useLinks(props);
  return (
    <HalftoneWordmarkFooter actions={<SoundToggle />} location={<address className="hwf-address">
      Сүхбаатар дүүрэг, 1-р хороо,<br />Сөүлийн гудамж 12, 3 давхар
    </address>} secondary={<nav className="hwf-secondary" aria-label="Нэмэлт цэс">
      <Link activeOptions={pageActiveOptions} to="/license" search={shared}>Лиценз</Link>
      <Link activeOptions={pageActiveOptions} to="/submit" search={shared}>Фонт илгээх</Link>
    </nav>}>
      <nav className="hwf-col" aria-label="Холбогдох утас">
        <ul>
          <li><a href="tel:+97677112046">7711-2046</a></li>
          <li><a href="tel:+97699113582">9911-3582</a></li>
        </ul>
        <p className="hwf-hours">Даваа–Баасан<br />10:00–19:00</p>
      </nav>
    </HalftoneWordmarkFooter>
  );
}
