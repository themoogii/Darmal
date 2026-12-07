import {Link} from "@tanstack/react-router";
import type {ExplorerSearch} from "../lib/explorer";

/** Stress has one activity, so its navigation is a direct link. */
export function StressNav({state, phone = false}: {state: ExplorerSearch; phone?: boolean}) {
  return <div className={`stress-nav ${phone ? "phone-only" : "desktop-play"}`}>
    <Link to="/play" search={{...state, activity: undefined, vector: undefined, vectorTool: undefined}}
      activeOptions={{exact: true, includeSearch: false}} className={`pill ${phone ? "phone-play" : "page"}`} aria-label="Стрессээ тайлах">
      {!phone && <svg className="site-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 12c0-6 8-9 8-3s8 3 8-3M4 18c0-6 8-9 8-3s8 3 8-3" /></svg>}
      {phone ? "Тайлах" : <><span className="nav-label-wide">Стрессээ тайлах</span><span className="nav-label-short" aria-hidden="true">Тайлах</span></>}
    </Link>
  </div>;
}
