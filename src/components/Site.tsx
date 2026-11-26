import {Link, useSearch, useParams} from "@tanstack/react-router";
import HalftoneWordmarkFooter from "./HalftoneWordmarkFooter";
import {str, wordParam} from "../lib/catalog";
import {explorerSearch} from "../lib/explorer";
import {comparisonPicks} from "../lib/workflow";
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
  const picks = cmp ?? comparisonPicks({cmp: state.cmp, f: str(current.f)});
  const shared = {...state, font: route.slug ?? state.font, ug, cmp: picks.length ? picks.join(",") : undefined};
  const compare = {...shared, f: picks.join(",")};
  // A family reference belongs to the library, while the tester owns /try.
  const libraryInactiveProps = {"aria-current": route.slug ? "location" as const : undefined};
  return {shared, compare, count: picks.length, libraryInactiveProps};
}

export function SiteNav(props: Props) {
  const {shared, compare, count: n, libraryInactiveProps} = useLinks(props);
  return (
    <header className="wrap top">
      <div className="site-identity">
        <Link activeOptions={pageActiveOptions} className="brand" to="/" search={shared}>Дармал</Link>
        <SoundToggle />
      </div>
      <nav aria-label="Үндсэн цэс">
        <Link activeOptions={pageActiveOptions} inactiveProps={libraryInactiveProps} className="pill page" to="/fonts" search={shared}>
          Фонтын сан
        </Link>
        <Link
          activeOptions={pageActiveOptions}
          className = "pill page"
          to        = "/try"
          search    = {shared}
        >
          Үгээр турших
        </Link>
        <Link activeOptions={pageActiveOptions} className="pill page" to="/compare" search={compare}>
          Харьцуулах{n > 0 && <span className="n">· {n}</span>}
        </Link>
        <Link activeOptions={pageActiveOptions} className="pill page" to="/license" search={shared}>
          Лиценз
        </Link>
        <Link activeOptions={pageActiveOptions} className="pill page" to="/submit" search={shared}>Фонт илгээх</Link>
        <Link activeOptions={pageActiveOptions} className="pill page" to="/contact" search={shared}>Холбоо барих</Link>
      </nav>
    </header>
  );
}

export function SiteFoot(props: Props & {hideContact?: boolean}) {
  const {shared, compare, libraryInactiveProps} = useLinks(props);
  return (
    <HalftoneWordmarkFooter>
      <nav className="hwf-col" aria-label="Фонтын цэс">
        <h3>Фонт</h3>
        <ul>
          <li><Link activeOptions={pageActiveOptions} inactiveProps={libraryInactiveProps} to="/fonts" search={shared}>Фонтын сан</Link></li>
          <li><Link activeOptions={pageActiveOptions} to="/try" search={shared}>Үгээр турших</Link></li>
          <li><Link activeOptions={pageActiveOptions} to="/compare" search={compare}>Харьцуулах</Link></li>
        </ul>
      </nav>
      <nav className="hwf-col" aria-label="Мэдээллийн цэс">
        <h3>Дармал</h3>
        <ul>
          <li><Link activeOptions={pageActiveOptions} to="/license" search={shared}>Лиценз</Link></li>
          <li><Link activeOptions={pageActiveOptions} to="/submit" search={shared}>Фонт илгээх</Link></li>
          <li><Link activeOptions={pageActiveOptions} to="/contact" search={shared}>Холбоо барих</Link></li>
        </ul>
      </nav>
      {!props.hideContact && <nav className="hwf-col" aria-label="Холбогдох утас">
        <h3>Холбогдох</h3>
        <ul>
          <li><a href="tel:+97677112046">7711-2046</a></li>
          <li><a href="tel:+97699113582">9911-3582</a></li>
        </ul>
        <p className="hwf-hours">Даваа–Баасан<br />10:00–19:00</p>
      </nav>}
    </HalftoneWordmarkFooter>
  );
}

export function ContactDetails() {
  return (
    <>
        <div>
          <h3>Хаяг</h3>
          Сүхбаатар дүүрэг, 1-р хороо,<br />
          Сөүлийн гудамж 12, 3 давхар<br />
          Улаанбаатар
        </div>
        <div className="tel">
          <h3>Утас · лицензийн асуулт</h3>
          <a href="tel:+97677112046">7711-2046</a>
          <a href="tel:+97699113582">9911-3582</a><br />
          Даваа–Баасан 10:00–19:00
        </div>
    </>
  );
}
