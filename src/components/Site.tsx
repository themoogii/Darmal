import type {MouseEvent} from "react";
import {Link}            from "@tanstack/react-router";
import {FitWord}         from "./FitWord";
import {wordParam, type Face} from "../lib/catalog";

// The menu at the top and the close at the foot — the same on every page.

interface Props {
  /** The word being tried: it travels with the person from page to page. */
  word?  : string;
  /** Fonts picked for comparison (slugs). */
  cmp?   : string[];
  /** On the home page «Үгээр турших» puts the cursor in the word field. */
  onTry? : () => void;
  /** Home page: keep the whole address (font, view, picks) on its links. */
  keep?  : boolean;
}

const BRAND: Face = {name: "Onest", displayWeight: 800};
const closeMax = () => 520;

function useLinks({word, cmp = [], onTry, keep}: Props) {
  const ug   = word ? wordParam(word) : undefined;
  const home = keep ? (true as const) : {ug};
  const tryClick = onTry
    ? (e: MouseEvent) => {
      e.preventDefault();
      onTry();
    }
    : undefined;
  const compare = {ug, f: cmp.length ? cmp.join(",") : undefined};
  return {home, tryClick, compare};
}

export function SiteNav(props: Props) {
  const {home, tryClick, compare} = useLinks(props);
  const n = props.cmp?.length ?? 0;
  return (
    <header className="wrap top">
      <Link className="brand" to="/" search={home}>Дармал</Link>
      <nav aria-label="Үндсэн цэс">
        <Link className="pill" to="/" hash="san" search={home}>
          Фонтын сан
        </Link>
        <Link
          className = "pill solid"
          to        = "/"
          hash      = "turshih"
          search    = {home}
          onClick   = {tryClick}
        >
          Үгээр турших
        </Link>
        <Link className="pill page" to="/compare" search={compare}>
          Харьцуулах{n > 0 && <span className="n">· {n}</span>}
        </Link>
        <Link className="pill" to="/" hash="litsenz" search={home}>
          Лиценз
        </Link>
        <Link className="pill page" to="/submit">Фонт илгээх</Link>
        <a className="pill" href="#holboo">Холбоо барих</a>
      </nav>
    </header>
  );
}

export function SiteFoot(props: Props) {
  const {home, tryClick, compare} = useLinks(props);
  return (
    <section className="wrap close" id="holboo">
      <FitWord
        text      = "Дармал"
        font      = {BRAND}
        maxSize   = {closeMax}
        className = "name"
        hidden
      />
      <div className="act">
        <Link
          className = "pill solid big"
          to        = "/"
          hash      = "turshih"
          search    = {home}
          onClick   = {tryClick}
        >
          Үгээр турших
        </Link>
        <span>Сайт өдөр шөнөгүй ажиллана.</span>
      </div>
      <footer className="foot">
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
        <div>
          <h3>Цэс</h3>
          <ul>
            <li><Link to="/" hash="san" search={home}>Фонтын сан</Link></li>
            <li>
              <Link to="/" hash="turshih" search={home} onClick={tryClick}>
                Үгээр турших
              </Link>
            </li>
            <li><Link to="/compare" search={compare}>Харьцуулах</Link></li>
            <li><Link to="/" hash="litsenz" search={home}>Лиценз</Link></li>
            <li><Link to="/submit">Фонт илгээх</Link></li>
            <li><a href="#holboo">Холбоо барих</a></li>
          </ul>
        </div>
      </footer>
    </section>
  );
}
