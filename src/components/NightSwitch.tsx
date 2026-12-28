import {toggleNight, useNight} from "../lib/night";

export function NightSwitch() {
  const night = useNight();
  return <button className="night-switch" type="button" onClick={toggleNight}>
    <span>{night ? "Өдрөөр харах" : "Шөнөөр харах"}</span><i aria-hidden="true" />
  </button>;
}
