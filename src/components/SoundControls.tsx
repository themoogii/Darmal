import {createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode} from "react";
import {interactionAudio} from "../lib/interaction-audio";
import {DotMark} from "./Dots";
import {positionHint} from "./CompareToggle";

const SoundContext = createContext<{active: boolean; toggle: () => void} | null>(null);
const PREFERENCE = "darmal.sound";

export function SoundProvider({children}: {children: ReactNode}) {
  const [enabled, setEnabled] = useState(true);
  const running = useSyncExternalStore(interactionAudio.subscribe, interactionAudio.isRunning, () => false);
  useEffect(() => {
    let saved = true;
    try {saved = localStorage.getItem(PREFERENCE) !== "off";} catch { /* Preference storage is optional. */ }
    setEnabled(saved); interactionAudio.setEnabled(saved);
    const unlock = (event: Event) => {
      if (event.isTrusted && !(event.target instanceof Element && event.target.closest(".sound-toggle"))) interactionAudio.activate();
    };
    const visibility = () => {if (document.hidden) interactionAudio.suspend(); else interactionAudio.resume();};
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      document.removeEventListener("visibilitychange", visibility);
      interactionAudio.close();
    };
  }, []);
  const toggle = () => {
    const next = !enabled || !interactionAudio.isRunning();
    interactionAudio.setEnabled(next);
    if (next) {
      interactionAudio.activate();
      interactionAudio.play("enable");
    }
    setEnabled(next);
    try {localStorage.setItem(PREFERENCE, next ? "on" : "off");} catch { /* Playback works without persistence. */ }
  };
  return <SoundContext.Provider value={{active: enabled && running, toggle}}>{children}</SoundContext.Provider>;
}

export function SoundToggle() {
  const sound = useContext(SoundContext);
  if (!sound) return null;
  return <button className="sound-toggle hardware-icon" type="button" aria-label={sound.active ? "Дуу хаах" : "Дуу нээх"} aria-pressed={sound.active} onClick={sound.toggle}
    onPointerEnter={(e) => positionHint(e.currentTarget)} onFocus={(e) => positionHint(e.currentTarget)}>
    <DotMark name={sound.active ? "sound" : "silent"} />
    <span className="compare-toggle-hint" aria-hidden="true">{sound.active ? "Дуу хаах" : "Дуу нээх"}</span>
  </button>;
}
