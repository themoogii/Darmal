import {createContext, useContext, useEffect, useState, type ReactNode} from "react";
import {interactionAudio} from "../lib/interaction-audio";

const SoundContext = createContext<{enabled: boolean; toggle: () => void} | null>(null);
const PREFERENCE = "darmal.sound";

export function SoundProvider({children}: {children: ReactNode}) {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    let saved = true;
    try {saved = localStorage.getItem(PREFERENCE) !== "off";} catch { /* Preference storage is optional. */ }
    setEnabled(saved); interactionAudio.setEnabled(saved);
    const unlock = (event: Event) => {if (event.isTrusted) interactionAudio.activate();};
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
    const next = !enabled;
    interactionAudio.setEnabled(next);
    if (next) {
      interactionAudio.activate();
      interactionAudio.play("title", .5, .6);
    }
    setEnabled(next);
    try {localStorage.setItem(PREFERENCE, next ? "on" : "off");} catch { /* Playback works without persistence. */ }
  };
  return <SoundContext.Provider value={{enabled, toggle}}>{children}</SoundContext.Provider>;
}

export function SoundToggle() {
  const sound = useContext(SoundContext);
  if (!sound) return null;
  return <button className="sound-toggle" type="button" aria-label="Анимэйшний дуу" aria-pressed={sound.enabled} onClick={sound.toggle}>
    <span className="sound-indicator" aria-hidden="true" />
    Дуу: {sound.enabled ? "асаалттай" : "унтраалттай"}
  </button>;
}
