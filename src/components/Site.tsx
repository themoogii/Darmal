import {Link, useSearch, useParams, useRouterState} from "@tanstack/react-router";
import HalftoneWordmarkFooter from "./HalftoneWordmarkFooter";
import {BrandLogo} from "./BrandLogo";
import {wordParam} from "../lib/catalog";
import {explorerSearch} from "../lib/explorer";
import {comparisonPicks} from "../lib/workflow";
import {useAuth} from "../lib/auth";
import {SoundToggle} from "./SoundControls";
import {StressNav} from "./StressNav";
import {useNight} from "../lib/night";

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
  const shared = {...state, feed: undefined, font: route.slug ?? state.font, ug, cmp: picks.length ? picks.join(",") : undefined};
  const onFix = useRouterState({select: router => router.location.pathname === "/fix"});
  const fix = {...shared, activity: undefined, vector: undefined,
    ...(!onFix ? {ug: undefined, fixGlyph: "Ө" as const} : {})};
  // A family reference belongs to the library, while the tester owns /try.
  const libraryInactiveProps = {"aria-current": route.slug ? "location" as const : undefined};
  return {shared, fix, libraryInactiveProps};
}

export function SiteNav(props: Props) {
  const {user} = useAuth();
  const {shared, fix, libraryInactiveProps} = useLinks(props);
  return (
    <header className="wrap top">
      <div className="site-identity">
        <Link activeOptions={pageActiveOptions} className="brand desktop-brand" to="/" search={shared} aria-label="Дармал · Нүүр хуудас"><BrandLogo /></Link>
        <span className="brand phone-only" role="img" aria-label="Дармал"><BrandLogo /></span>
      </div>
      <StressNav state={shared} phone />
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
          aria-label = "Турших"
        >
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true"><path d="M4 4h16M12 4v16M8 20h8M4 4v3M20 4v3" /></svg>
          <span className="nav-label-wide">Турших</span><span className="nav-label-short" aria-hidden="true">Турших</span>
        </Link>
        <Link activeOptions={pageActiveOptions} className="pill page" to="/fix" search={fix} aria-label="Үсэг засах">
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="m5 19 3-9 6-6 6 6-6 6-9 3Zm3-9 6 6M5 19l6-6" /><circle cx="11" cy="13" r="1" /></svg>
          <span className="nav-label-wide">Үсэг засах</span><span className="nav-label-short" aria-hidden="true">Засах</span>
        </Link>
        <Link activeOptions={pageActiveOptions} className="pill page desktop-add" to="/add" search={shared}>
          <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>
          Ө, Ү нэмэх
        </Link>
        <StressNav state={shared} />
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
  // The halftone canvas reads its colours once, so a new night needs a new canvas.
  const night = useNight();
  return (
    <HalftoneWordmarkFooter key={night ? "night" : "day"} showContact={false} grain={0} actions={<SoundToggle />} location={<address className="hwf-address">
      Сүхбаатар дүүрэг, 1-р хороо,<br />Сөүлийн гудамж 12, 3 давхар
    </address>} secondary={<nav className="hwf-secondary" aria-label="Нэмэлт цэс">
      <Link activeOptions={pageActiveOptions} to="/add" search={shared}>Ө, Ү нэмэх</Link>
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
